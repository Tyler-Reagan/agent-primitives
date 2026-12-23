/**
 * Goal Extension
 *
 * Session-log-backed long-running objective mode. All state transitions are
 * appended as custom session entries and reconstructed from the active branch
 * on reload/tree navigation; no external database is used.
 *
 * Adapted from mitsuhiko/agent-stuff (https://github.com/mitsuhiko/agent-stuff),
 * Copyright (c) Armin Ronacher and contributors, licensed under the Apache
 * License 2.0. Modifications: extracted pure logic into ./lib/goal-core.ts and
 * replaced the pi-ai StringEnum helper with a typebox literal union.
 */

import { randomUUID } from "node:crypto";
import type { ExtensionAPI, ExtensionContext } from "@earendil-works/pi-coding-agent";
import { Type } from "typebox";

import {
  activeGoalSystemPrompt,
  assistantUsageTokens,
  budgetLimitMessage,
  cloneGoal,
  continuationPrompt,
  formatElapsedSeconds,
  formatTokensCompact,
  goalResponse,
  goalStopStatusForAssistantError,
  goalSummary,
  isUnfinishedGoal,
  lastAssistantMessage,
  normalizeGoal,
  nowSeconds,
  statusAfterObjectiveEdit,
  statusLabel,
  validateObjective,
  validateTokenBudget,
  wasLastAssistantAborted,
  type Goal,
  type GoalStatus,
  type PersistedGoalState,
} from "./lib/goal-core";

const STATE_TYPE = "goal";
const UI_MESSAGE_TYPE = "goal-ui";
const CONTINUATION_MESSAGE_TYPE = "goal-continuation";

const CreateGoalParams = Type.Object({
  objective: Type.String({
    description:
      "Required. The concrete objective to start pursuing. This starts a new active goal when no unfinished goal exists. If the previous goal is complete, it is replaced.",
  }),
  token_budget: Type.Optional(
    Type.Number({ description: "Optional positive integer token budget for the new goal. Omit unless explicitly requested." }),
  ),
});

const UpdateGoalParams = Type.Object({
  status: Type.Union([Type.Literal("complete"), Type.Literal("blocked")]),
});

export default function goalExtension(pi: ExtensionAPI) {
  let goal: Goal | null = null;
  let activeSinceMs: number | null = null;
  let activeGoalIdAtAgentStart: string | null = null;
  let continuationQueued = false;

  function currentGoalSnapshot(): Goal | null {
    if (!goal) return null;
    const snapshot = cloneGoal(goal);
    if (snapshot.status === "active" && activeSinceMs !== null) {
      snapshot.timeUsedSeconds += Math.max(0, Math.floor((Date.now() - activeSinceMs) / 1000));
    }
    return snapshot;
  }

  function accountElapsed(): boolean {
    if (!goal || goal.status !== "active" || activeSinceMs === null) return false;
    const seconds = Math.max(0, Math.floor((Date.now() - activeSinceMs) / 1000));
    if (seconds <= 0) return false;
    goal.timeUsedSeconds += seconds;
    goal.updatedAt = nowSeconds();
    activeSinceMs += seconds * 1000;
    return true;
  }

  function persist(action: PersistedGoalState["action"]): void {
    pi.appendEntry(STATE_TYPE, {
      version: 2,
      action,
      goal: goal ? cloneGoal(goal) : null,
    } satisfies PersistedGoalState);
  }

  function updateStatus(ctx: ExtensionContext): void {
    if (!ctx.hasUI) return;
    if (!goal) {
      ctx.ui.setStatus("goal", undefined);
      return;
    }
    const theme = ctx.ui.theme;
    switch (goal.status) {
      case "active": {
        const snapshot = currentGoalSnapshot() ?? goal;
        const usage =
          snapshot.tokenBudget === undefined
            ? ` (${formatElapsedSeconds(snapshot.timeUsedSeconds)})`
            : ` (${formatTokensCompact(snapshot.tokensUsed)} / ${formatTokensCompact(snapshot.tokenBudget)})`;
        ctx.ui.setStatus("goal", theme.fg("accent", `Pursuing goal${usage}`));
        break;
      }
      case "paused":
        ctx.ui.setStatus("goal", theme.fg("warning", "Goal paused (/goal resume)"));
        break;
      case "blocked":
        ctx.ui.setStatus("goal", theme.fg("warning", "Goal blocked (/goal resume)"));
        break;
      case "usageLimited":
        ctx.ui.setStatus("goal", theme.fg("warning", "Goal hit usage limits (/goal resume)"));
        break;
      case "budgetLimited":
        ctx.ui.setStatus("goal", theme.fg("warning", "Goal budget reached"));
        break;
      case "complete":
        ctx.ui.setStatus("goal", theme.fg("success", "Goal complete"));
        break;
    }
  }

  function showGoalMessage(content: string): void {
    pi.sendMessage(
      {
        customType: UI_MESSAGE_TYPE,
        content,
        display: true,
      },
      { triggerTurn: false },
    );
  }

  function setGoal(objectiveInput: string, tokenBudgetInput?: number): Goal {
    const objective = validateObjective(objectiveInput);
    const tokenBudget = validateTokenBudget(tokenBudgetInput);
    const ts = nowSeconds();
    goal = {
      id: randomUUID(),
      objective,
      status: "active",
      tokenBudget,
      tokensUsed: 0,
      timeUsedSeconds: 0,
      createdAt: ts,
      updatedAt: ts,
    };
    activeSinceMs = Date.now();
    continuationQueued = false;
    return goal;
  }

  function editGoalObjective(objectiveInput: string): Goal {
    if (!goal) {
      throw new Error("cannot edit goal because no goal exists");
    }
    const objective = validateObjective(objectiveInput);
    if (goal.status === "active") accountElapsed();
    const nextStatus = statusAfterObjectiveEdit(goal.status);
    if (nextStatus === "active" && goal.status !== "active") {
      if (goal.status === "budgetLimited") goal.tokenBudget = undefined;
      activeSinceMs = Date.now();
      continuationQueued = false;
    }
    goal.objective = objective;
    goal.status = nextStatus;
    goal.updatedAt = nowSeconds();
    return goal;
  }

  function setGoalStatus(status: GoalStatus): Goal {
    if (!goal) {
      throw new Error("cannot update goal because no goal exists");
    }
    if (goal.status === "active" && status !== "active") {
      accountElapsed();
      activeSinceMs = null;
    }
    if (status === "active" && goal.status !== "active") {
      if (goal.status === "budgetLimited") goal.tokenBudget = undefined;
      activeSinceMs = Date.now();
      continuationQueued = false;
    }
    if (status !== "active") {
      continuationQueued = false;
    }
    goal.status = status;
    goal.updatedAt = nowSeconds();
    return goal;
  }

  function clearGoal(): boolean {
    if (!goal) return false;
    if (goal.status === "active") accountElapsed();
    goal = null;
    activeSinceMs = null;
    activeGoalIdAtAgentStart = null;
    continuationQueued = false;
    return true;
  }

  function maybeApplyBudgetLimit(): boolean {
    if (!goal || goal.status !== "active" || goal.tokenBudget === undefined) return false;
    if (goal.tokensUsed < goal.tokenBudget) return false;
    accountElapsed();
    goal.status = "budgetLimited";
    goal.updatedAt = nowSeconds();
    activeSinceMs = null;
    continuationQueued = false;
    return true;
  }

  function queueContinuation(ctx: ExtensionContext): void {
    const snapshot = currentGoalSnapshot();
    if (!snapshot || snapshot.status !== "active") return;
    if (continuationQueued || ctx.hasPendingMessages()) return;

    continuationQueued = true;
    const message = {
      customType: CONTINUATION_MESSAGE_TYPE,
      content: continuationPrompt(snapshot),
      display: false,
      details: { goalId: snapshot.id },
    };
    try {
      if (ctx.isIdle()) {
        pi.sendMessage(message, { triggerTurn: true });
      } else {
        pi.sendMessage(message, { triggerTurn: true, deliverAs: "followUp" });
      }
    } catch (err) {
      continuationQueued = false;
      ctx.ui.notify(`Failed to queue goal continuation: ${err instanceof Error ? err.message : String(err)}`, "error");
    }
  }

  function reconstructState(ctx: ExtensionContext): void {
    goal = null;
    activeSinceMs = null;
    activeGoalIdAtAgentStart = null;
    continuationQueued = false;

    for (const entry of ctx.sessionManager.getBranch()) {
      if (entry.type !== "custom" || entry.customType !== STATE_TYPE) continue;
      const data = entry.data as Partial<PersistedGoalState> | undefined;
      goal = normalizeGoal(data?.goal);
    }
    if (goal?.status === "active") {
      activeSinceMs = Date.now();
    }
    updateStatus(ctx);
  }

  pi.on("session_start", async (_event, ctx) => reconstructState(ctx));
  pi.on("session_tree", async (_event, ctx) => reconstructState(ctx));

  pi.on("before_agent_start", async (event) => {
    const snapshot = currentGoalSnapshot();
    if (!snapshot || snapshot.status !== "active") return;
    return {
      systemPrompt: `${event.systemPrompt}\n\n${activeGoalSystemPrompt(snapshot)}`,
    };
  });

  pi.on("agent_start", async (_event, _ctx) => {
    continuationQueued = false;
    activeGoalIdAtAgentStart = goal?.status === "active" ? goal.id : null;
  });

  pi.on("agent_end", async (event, ctx) => {
    if (!goal) return;
    let changed = false;
    if (activeGoalIdAtAgentStart === goal.id) {
      const tokens = assistantUsageTokens(event.messages as unknown[]);
      if (tokens > 0) {
        goal.tokensUsed += tokens;
        goal.updatedAt = nowSeconds();
        changed = true;
      }
    }
    if (goal.status === "active" && accountElapsed()) {
      changed = true;
    }
    if (maybeApplyBudgetLimit()) {
      changed = true;
      showGoalMessage(budgetLimitMessage(goal));
    }
    if (changed) persist("account");
    updateStatus(ctx);
    activeGoalIdAtAgentStart = null;

    if (goal.status !== "active") return;

    const lastAssistant = lastAssistantMessage(event.messages);
    if (lastAssistant?.stopReason === "error") {
      const status = goalStopStatusForAssistantError(lastAssistant);
      setGoalStatus(status);
      persist("status");
      showGoalMessage(
        `Goal ${statusLabel(status)}\n\nThe last goal turn ended with an error, so automatic continuation was stopped.\n\n${goalSummary(goal)}`,
      );
      updateStatus(ctx);
      return;
    }

    if (wasLastAssistantAborted(event.messages)) {
      if (!ctx.hasUI) {
        setGoalStatus("paused");
        persist("status");
        updateStatus(ctx);
        return;
      }
      const pause = await ctx.ui.confirm(
        "Pause active goal?",
        "Operation aborted. Pause this goal instead of automatically continuing?",
      );
      if (pause) {
        setGoalStatus("paused");
        persist("status");
        showGoalMessage(`Goal paused\n\n${goalSummary(goal)}`);
        updateStatus(ctx);
        return;
      }
    }

    queueContinuation(ctx);
  });

  pi.on("context", async (event) => {
    let lastContinuationIndex = -1;
    for (let i = 0; i < event.messages.length; i++) {
      const msg = event.messages[i] as { customType?: string; details?: { goalId?: string } };
      if (msg.customType === CONTINUATION_MESSAGE_TYPE && msg.details?.goalId === goal?.id) {
        lastContinuationIndex = i;
      }
    }

    return {
      messages: event.messages.filter((message, index) => {
        const msg = message as { customType?: string; details?: { goalId?: string } };
        if (msg.customType === UI_MESSAGE_TYPE) return false;
        if (msg.customType === CONTINUATION_MESSAGE_TYPE) {
          return goal?.status === "active" && msg.details?.goalId === goal.id && index === lastContinuationIndex;
        }
        return true;
      }),
    };
  });

  pi.registerCommand("goal", {
    description: "Set or view the goal for a long-running task",
    getArgumentCompletions: (prefix: string) => {
      const items = [
        { value: "clear", label: "clear", description: "clear the current goal" },
        { value: "edit", label: "edit", description: "edit the current goal objective" },
        { value: "pause", label: "pause", description: "pause the current goal" },
        { value: "resume", label: "resume", description: "resume the current goal" },
      ];
      const filtered = items.filter((item) => item.value.startsWith(prefix.trimStart()));
      return filtered.length > 0 ? filtered : null;
    },
    handler: async (args, ctx) => {
      const trimmed = args.trim();
      if (!trimmed) {
        const snapshot = currentGoalSnapshot();
        showGoalMessage(snapshot ? goalSummary(snapshot) : "Usage: /goal <objective>\n\nNo goal is currently set.");
        updateStatus(ctx);
        return;
      }

      switch (trimmed.toLowerCase()) {
        case "clear": {
          const cleared = clearGoal();
          persist("clear");
          showGoalMessage(cleared ? "Goal cleared" : "No goal to clear\n\nThis thread does not currently have a goal.");
          updateStatus(ctx);
          return;
        }
        case "pause": {
          try {
            setGoalStatus("paused");
            persist("status");
            showGoalMessage(`Goal paused\n\n${goalSummary(goal!)}`);
            updateStatus(ctx);
          } catch (err) {
            showGoalMessage(`Failed to update thread goal: ${err instanceof Error ? err.message : String(err)}`);
          }
          return;
        }
        case "resume": {
          try {
            setGoalStatus("active");
            persist("status");
            showGoalMessage(`Goal active\n\n${goalSummary(currentGoalSnapshot()!)}`);
            updateStatus(ctx);
            queueContinuation(ctx);
          } catch (err) {
            showGoalMessage(`Failed to update thread goal: ${err instanceof Error ? err.message : String(err)}`);
          }
          return;
        }
        case "edit": {
          if (!goal) {
            showGoalMessage("No goal is currently set.\n\nUsage: /goal <objective>");
            return;
          }
          if (!ctx.hasUI) {
            showGoalMessage("/goal edit requires interactive mode. Use /goal <objective> to replace the current goal.");
            return;
          }
          const edited = await ctx.ui.editor("Edit goal objective:", goal.objective);
          if (edited === undefined) {
            ctx.ui.notify("Goal edit cancelled", "info");
            return;
          }
          try {
            editGoalObjective(edited);
            persist("edit");
            showGoalMessage(`Goal ${statusLabel(goal!.status)}\n\n${goalSummary(currentGoalSnapshot()!)}`);
            updateStatus(ctx);
            if (goal?.status === "active") queueContinuation(ctx);
          } catch (err) {
            showGoalMessage(`Failed to edit thread goal: ${err instanceof Error ? err.message : String(err)}`);
          }
          return;
        }
      }

      let objective: string;
      try {
        objective = validateObjective(args);
      } catch (err) {
        showGoalMessage(err instanceof Error ? err.message : String(err));
        return;
      }

      if (goal && isUnfinishedGoal(goal)) {
        if (!ctx.hasUI) {
          showGoalMessage("An unfinished goal already exists. Run /goal clear first, or use interactive mode to confirm replacement.");
          return;
        }
        const replace = await ctx.ui.confirm("Replace goal?", `New objective: ${objective}`);
        if (!replace) return;
      }

      setGoal(objective);
      persist("set");
      showGoalMessage(`Goal active\n\n${goalSummary(goal!)}`);
      updateStatus(ctx);
      queueContinuation(ctx);
    },
  });

  pi.registerTool({
    name: "get_goal",
    label: "Get Goal",
    description:
      "Get the current goal for this thread, including status, budgets, token and elapsed-time usage, and remaining token budget.",
    promptSnippet: "Get the current long-running thread goal and its usage/budget state",
    parameters: Type.Object({}),
    async execute(_toolCallId, _params, _signal, _onUpdate, ctx) {
      const snapshot = currentGoalSnapshot();
      const response = goalResponse(snapshot, ctx.sessionManager.getSessionId());
      return {
        content: [{ type: "text", text: JSON.stringify(response, null, 2) }],
        details: response,
      };
    },
  });

  pi.registerTool({
    name: "create_goal",
    label: "Create Goal",
    description:
      "Create a goal only when explicitly requested by the user or system/developer instructions; do not infer goals from ordinary tasks. Set token_budget only when an explicit token budget is requested. Fails if an unfinished goal exists; if the previous goal is complete, it is replaced.",
    promptSnippet: "Create a new active long-running thread goal when explicitly requested",
    promptGuidelines: [
      "Use create_goal only when the user explicitly asks to create a long-running goal; do not infer goals from ordinary tasks.",
      "Use update_goal with status complete only when the active goal is actually achieved and no required work remains.",
      "Use update_goal with status blocked only when the strict blocked audit is satisfied.",
    ],
    parameters: CreateGoalParams,
    async execute(_toolCallId, params, _signal, _onUpdate, ctx) {
      if (goal && isUnfinishedGoal(goal)) {
        throw new Error(
          "cannot create a new goal because this thread already has an unfinished goal; complete it with update_goal or ask the user to clear or replace it",
        );
      }
      setGoal(params.objective, params.token_budget);
      persist("set");
      updateStatus(ctx);
      const response = goalResponse(currentGoalSnapshot(), ctx.sessionManager.getSessionId());
      return {
        content: [{ type: "text", text: JSON.stringify(response, null, 2) }],
        details: response,
      };
    },
  });

  pi.registerTool({
    name: "update_goal",
    label: "Update Goal",
    description:
      "Update the existing goal. Use this tool only to mark the goal achieved or genuinely blocked. Set status to complete only when the objective has actually been achieved and no required work remains. Set status to blocked only when the same blocking condition has repeated for at least three consecutive goal turns and the agent is at an impasse. Do not mark a goal complete merely because its budget is nearly exhausted or because you are stopping work.",
    promptSnippet: "Mark the current goal complete or blocked after verifying the required conditions",
    promptGuidelines: [
      "Use update_goal only to mark the active goal complete or blocked after verifying the required conditions; never use it for pause, resume, budget-limit, or usage-limit changes.",
    ],
    parameters: UpdateGoalParams,
    async execute(_toolCallId, params, _signal, _onUpdate, ctx) {
      if (params.status !== "complete" && params.status !== "blocked") {
        throw new Error(
          "update_goal can only mark the existing goal complete or blocked; pause, resume, budget-limited, and usage-limited status changes are controlled by the user or system",
        );
      }
      setGoalStatus(params.status);
      persist("status");
      updateStatus(ctx);
      const response = goalResponse(currentGoalSnapshot(), ctx.sessionManager.getSessionId(), params.status === "complete");
      return {
        content: [{ type: "text", text: JSON.stringify(response, null, 2) }],
        details: response,
      };
    },
  });
}
