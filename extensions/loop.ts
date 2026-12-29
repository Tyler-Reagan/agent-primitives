/**
 * Loop Extension
 *
 * Session-log-backed long-running objective mode. All state transitions are
 * appended as custom session entries and reconstructed from the active branch
 * on reload/tree navigation; no external database is used.
 *
 * Adapted from mitsuhiko/agent-stuff (https://github.com/mitsuhiko/agent-stuff),
 * Copyright (c) Armin Ronacher and contributors, licensed under the Apache
 * License 2.0. Modifications: extracted pure logic into ./lib/loop-core.ts and
 * replaced the pi-ai StringEnum helper with a typebox literal union.
 */

import { randomUUID } from "node:crypto";
import type { ExtensionAPI, ExtensionContext } from "@earendil-works/pi-coding-agent";
import type { Component, EditorTheme, TUI } from "@earendil-works/pi-tui";
import { Type } from "typebox";

import {
  activeLoopSystemPrompt,
  assistantUsageTokens,
  budgetLimitMessage,
  cloneLoop,
  continuationPrompt,
  formatElapsedSeconds,
  formatTokensCompact,
  loopResponse,
  loopStopStatusForAssistantError,
  loopSummary,
  isUnfinishedLoop,
  lastAssistantMessage,
  normalizeLoop,
  nowSeconds,
  statusAfterObjectiveEdit,
  statusLabel,
  validateObjective,
  validateTokenBudget,
  wasLastAssistantAborted,
  type Loop,
  type LoopStatus,
  type PersistedLoopState,
} from "./lib/loop-core";

const STATE_TYPE = "loop";
const UI_MESSAGE_TYPE = "loop-ui";
const CONTINUATION_MESSAGE_TYPE = "loop-continuation";

const CreateLoopParams = Type.Object({
  objective: Type.String({
    description:
      "Required. The concrete objective to start pursuing. This starts a new active loop when no unfinished loop exists. If the previous loop is complete, it is replaced.",
  }),
  token_budget: Type.Optional(
    Type.Number({ description: "Optional positive integer token budget for the new loop. Omit unless explicitly requested." }),
  ),
});

const UpdateLoopParams = Type.Object({
  status: Type.Union([Type.Literal("complete"), Type.Literal("blocked")]),
});

interface LoopDraft {
  objective: string;
  tokenBudget?: number;
  fork: boolean;
}

type LoopFormFocus = "objective" | "budget" | "fork" | "start";

type LoopFormTheme = {
  fg(color: "accent" | "warning" | "success" | "dim" | "muted" | "error" | "border", text: string): string;
  bold?(text: string): string;
};

async function showLoopForm(
  ctx: ExtensionContext,
  initialObjective: string,
  current: Loop | null,
): Promise<LoopDraft | null> {
  const { Editor, Input, Key, matchesKey, truncateToWidth, visibleWidth, wrapTextWithAnsi } = await import(
    "@earendil-works/pi-tui"
  );

  class LoopFormComponent implements Component {
    private tui: TUI;
    private theme: LoopFormTheme;
    private done: (result: LoopDraft | null) => void;
    private current: Loop | null;
    private canFork: boolean;
    private forkChecked = false;
    private focus: LoopFormFocus = "objective";
    private error = "";
    private editor: InstanceType<typeof Editor>;
    private budgetInput: InstanceType<typeof Input>;
    private cachedWidth?: number;
    private cachedLines?: string[];

    constructor(
      tui: TUI,
      theme: LoopFormTheme,
      initial: string,
      current: Loop | null,
      canFork: boolean,
      done: (result: LoopDraft | null) => void,
    ) {
      this.tui = tui;
      this.theme = theme;
      this.current = current;
      this.canFork = canFork;
      this.done = done;

      const editorTheme: EditorTheme = {
        borderColor: (text) => this.theme.fg("dim", text),
        selectList: {
          selectedPrefix: (text) => this.theme.fg("accent", text),
          selectedText: (text) => this.theme.fg("accent", text),
          description: (text) => this.theme.fg("dim", text),
          scrollInfo: (text) => this.theme.fg("dim", text),
          noMatch: (text) => this.theme.fg("warning", text),
        },
      };

      this.editor = new Editor(tui, editorTheme);
      this.editor.disableSubmit = true;
      this.editor.focused = true;
      if (initial) this.editor.setText(initial);
      this.editor.onChange = () => {
        this.error = "";
        this.invalidate();
        this.tui.requestRender();
      };

      this.budgetInput = new Input({
        prompt: "",
        placeholder: "Optional: positive integer token budget",
        placeholderStyle: (text) => this.theme.fg("dim", text),
      });
      this.budgetInput.focused = false;
    }

    invalidate(): void {
      this.cachedWidth = undefined;
      this.cachedLines = undefined;
    }

    private focusOrder(): LoopFormFocus[] {
      return this.canFork ? ["objective", "budget", "fork", "start"] : ["objective", "budget", "start"];
    }

    private moveFocus(delta: number): void {
      const order = this.focusOrder();
      const index = order.indexOf(this.focus);
      this.focus = order[(index + delta + order.length) % order.length]!;
      this.editor.focused = this.focus === "objective";
      this.budgetInput.focused = this.focus === "budget";
      this.invalidate();
      this.tui.requestRender();
    }

    private submit(): void {
      let objective: string;
      let tokenBudget: number | undefined;
      try {
        objective = validateObjective(this.editor.getText());
        const rawBudget = this.budgetInput.getValue().trim();
        if (rawBudget && !/^\d+$/.test(rawBudget)) {
          throw new Error("Token budget must be a positive integer, or leave it blank.");
        }
        tokenBudget = validateTokenBudget(rawBudget ? Number(rawBudget) : undefined);
        if (this.forkChecked && !this.canFork) {
          throw new Error("This session has no history to fork yet.");
        }
      } catch (err) {
        this.error = err instanceof Error ? err.message : String(err);
        this.invalidate();
        this.tui.requestRender();
        return;
      }
      this.done({ objective, tokenBudget, fork: this.forkChecked });
    }

    handleInput(data: string): void {
      if (matchesKey(data, Key.escape) || matchesKey(data, Key.ctrl("c"))) {
        this.done(null);
        return;
      }
      if (matchesKey(data, Key.tab)) {
        this.moveFocus(1);
        return;
      }
      if (matchesKey(data, Key.shift("tab"))) {
        this.moveFocus(-1);
        return;
      }

      if (this.focus === "objective") {
        if (matchesKey(data, Key.enter) && !matchesKey(data, Key.shift("enter"))) {
          this.moveFocus(1);
          return;
        }
        this.editor.handleInput(data);
        this.invalidate();
        this.tui.requestRender();
        return;
      }

      if (this.focus === "budget") {
        if (matchesKey(data, Key.enter)) {
          this.moveFocus(1);
          return;
        }
        this.budgetInput.handleInput(data);
        this.error = "";
        this.invalidate();
        this.tui.requestRender();
        return;
      }

      if (this.focus === "fork") {
        if ((matchesKey(data, Key.enter) || matchesKey(data, Key.space)) && this.canFork) {
          this.forkChecked = !this.forkChecked;
          this.error = "";
        } else if (matchesKey(data, Key.up)) {
          this.moveFocus(-1);
          return;
        } else if (matchesKey(data, Key.down)) {
          this.moveFocus(1);
          return;
        }
        this.invalidate();
        this.tui.requestRender();
        return;
      }

      if (this.focus === "start") {
        if (matchesKey(data, Key.enter) || matchesKey(data, Key.space)) {
          this.submit();
        } else if (matchesKey(data, Key.up)) {
          this.moveFocus(-1);
        } else if (matchesKey(data, Key.down)) {
          this.moveFocus(1);
        }
      }
    }

    render(width: number): string[] {
      if (this.cachedLines && this.cachedWidth === width) return this.cachedLines;

      const boxWidth = Math.min(Math.max(30, width - 4), 120);
      const contentWidth = Math.max(16, boxWidth - 4);
      const border = (left: string, right: string) =>
        this.theme.fg("border", left + "─".repeat(boxWidth - 2) + right);

      const boxLine = (content: string, indent = 0): string => {
        const leftPad = 2 + indent;
        const available = Math.max(1, boxWidth - 2 - leftPad);
        const text = truncateToWidth(content, available);
        const padded = " ".repeat(leftPad) + text;
        const rightPad = " ".repeat(Math.max(0, boxWidth - 2 - visibleWidth(padded)));
        return this.theme.fg("border", "│") + padded + rightPad + this.theme.fg("border", "│");
      };

      const padToWidth = (line: string): string =>
        line + " ".repeat(Math.max(0, width - visibleWidth(line)));

      const addWrapped = (content: string, indent = 0): void => {
        const wrapWidth = Math.max(8, contentWidth - indent);
        for (const line of wrapTextWithAnsi(content, wrapWidth)) {
          lines.push(padToWidth(boxLine(line, indent)));
        }
      };

      const lines: string[] = [];
      lines.push(padToWidth(border("╭", "╮")));
      const heading = this.theme.bold ? this.theme.bold("Start a loop") : "Start a loop";
      lines.push(padToWidth(boxLine(this.theme.fg("accent", heading))));
      if (this.current && isUnfinishedLoop(this.current)) {
        const objective =
          this.current.objective.length > 140 ? `${this.current.objective.slice(0, 137)}...` : this.current.objective;
        addWrapped(
          this.theme.fg(
            "warning",
            `Replaces the existing ${statusLabel(this.current.status)} loop: ${objective}`,
          ),
        );
      }
      lines.push(padToWidth(border("├", "┤")));

      lines.push(padToWidth(boxLine(this.theme.fg("accent", "Objective") + this.theme.fg("dim", " (required; Shift+Enter for newline)"))));
      const editorLines = this.editor.render(contentWidth);
      for (let i = 1; i < editorLines.length - 1; i++) {
        lines.push(padToWidth(boxLine(editorLines[i] ?? "")));
      }

      lines.push(padToWidth(boxLine(this.theme.fg("accent", "Token budget") + this.theme.fg("dim", " (optional; blank = unbounded)"))));
      const budgetLines = this.budgetInput.render(contentWidth);
      lines.push(padToWidth(boxLine(budgetLines[0] ?? "")));

      if (this.canFork) {
        const checkbox = `[${this.forkChecked ? "x" : " "}] Start in a fork`;
        lines.push(padToWidth(boxLine(this.focus === "fork" ? this.theme.fg("accent", checkbox) : checkbox)));
        addWrapped(
          this.theme.fg(
            "dim",
            "Forks this session at the current point; the loop runs in the fork and does not continue here.",
          ),
          1,
        );
      } else {
        lines.push(padToWidth(boxLine(this.theme.fg("dim", "[ ] Start in a fork (unavailable: no session history yet)"))));
      }

      lines.push(padToWidth(boxLine(this.focus === "start" ? this.theme.fg("accent", "▶ Start loop") : "  Start loop")));
      if (this.error) {
        addWrapped(this.theme.fg("error", `Error: ${this.error}`));
      }

      lines.push(padToWidth(border("├", "┤")));
      addWrapped(
        this.theme.fg("dim", "Tab/Shift+Tab move · Enter next/toggle/start · Shift+Enter newline · Esc cancel"),
      );
      lines.push(padToWidth(border("╰", "╯")));

      this.cachedWidth = width;
      this.cachedLines = lines;
      return lines;
    }
  }

  return ctx.ui.custom<LoopDraft | null>(
    (tui, theme, _keybindings, done) =>
      new LoopFormComponent(
        tui,
        theme,
        initialObjective,
        current,
        ctx.sessionManager.getLeafId() !== null,
        done,
      ),
    { blocked: { kind: "question", message: "Set up a loop" } },
  );
}

export default function loopExtension(pi: ExtensionAPI) {
  let loop: Loop | null = null;
  let activeSinceMs: number | null = null;
  let activeLoopIdAtAgentStart: string | null = null;
  let continuationQueued = false;

  function currentLoopSnapshot(): Loop | null {
    if (!loop) return null;
    const snapshot = cloneLoop(loop);
    if (snapshot.status === "active" && activeSinceMs !== null) {
      snapshot.timeUsedSeconds += Math.max(0, Math.floor((Date.now() - activeSinceMs) / 1000));
    }
    return snapshot;
  }

  function accountElapsed(): boolean {
    if (!loop || loop.status !== "active" || activeSinceMs === null) return false;
    const seconds = Math.max(0, Math.floor((Date.now() - activeSinceMs) / 1000));
    if (seconds <= 0) return false;
    loop.timeUsedSeconds += seconds;
    loop.updatedAt = nowSeconds();
    activeSinceMs += seconds * 1000;
    return true;
  }

  function persist(action: PersistedLoopState["action"]): void {
    pi.appendEntry(STATE_TYPE, {
      version: 2,
      action,
      loop: loop ? cloneLoop(loop) : null,
    } satisfies PersistedLoopState);
  }

  function updateStatus(ctx: ExtensionContext): void {
    if (!ctx.hasUI) return;
    if (!loop) {
      ctx.ui.setStatus("loop", undefined);
      return;
    }
    const theme = ctx.ui.theme;
    switch (loop.status) {
      case "active": {
        const snapshot = currentLoopSnapshot() ?? loop;
        const usage =
          snapshot.tokenBudget === undefined
            ? ` (${formatElapsedSeconds(snapshot.timeUsedSeconds)})`
            : ` (${formatTokensCompact(snapshot.tokensUsed)} / ${formatTokensCompact(snapshot.tokenBudget)})`;
        ctx.ui.setStatus("loop", theme.fg("accent", `Pursuing loop${usage}`));
        break;
      }
      case "paused":
        ctx.ui.setStatus("loop", theme.fg("warning", "Loop paused (/loop resume)"));
        break;
      case "blocked":
        ctx.ui.setStatus("loop", theme.fg("warning", "Loop blocked (/loop resume)"));
        break;
      case "usageLimited":
        ctx.ui.setStatus("loop", theme.fg("warning", "Loop hit usage limits (/loop resume)"));
        break;
      case "budgetLimited":
        ctx.ui.setStatus("loop", theme.fg("warning", "Loop budget reached"));
        break;
      case "complete":
        ctx.ui.setStatus("loop", theme.fg("success", "Loop complete"));
        break;
    }
  }

  function showLoopMessage(content: string): void {
    pi.sendMessage(
      {
        customType: UI_MESSAGE_TYPE,
        content,
        display: true,
      },
      { triggerTurn: false },
    );
  }

  function setLoop(objectiveInput: string, tokenBudgetInput?: number): Loop {
    const objective = validateObjective(objectiveInput);
    const tokenBudget = validateTokenBudget(tokenBudgetInput);
    const ts = nowSeconds();
    loop = {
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
    return loop;
  }

  function editLoopObjective(objectiveInput: string): Loop {
    if (!loop) {
      throw new Error("cannot edit loop because no loop exists");
    }
    const objective = validateObjective(objectiveInput);
    if (loop.status === "active") accountElapsed();
    const nextStatus = statusAfterObjectiveEdit(loop.status);
    if (nextStatus === "active" && loop.status !== "active") {
      if (loop.status === "budgetLimited") loop.tokenBudget = undefined;
      activeSinceMs = Date.now();
      continuationQueued = false;
    }
    loop.objective = objective;
    loop.status = nextStatus;
    loop.updatedAt = nowSeconds();
    return loop;
  }

  function setLoopStatus(status: LoopStatus): Loop {
    if (!loop) {
      throw new Error("cannot update loop because no loop exists");
    }
    if (loop.status === "active" && status !== "active") {
      accountElapsed();
      activeSinceMs = null;
    }
    if (status === "active" && loop.status !== "active") {
      if (loop.status === "budgetLimited") loop.tokenBudget = undefined;
      activeSinceMs = Date.now();
      continuationQueued = false;
    }
    if (status !== "active") {
      continuationQueued = false;
    }
    loop.status = status;
    loop.updatedAt = nowSeconds();
    return loop;
  }

  function clearLoop(): boolean {
    if (!loop) return false;
    if (loop.status === "active") accountElapsed();
    loop = null;
    activeSinceMs = null;
    activeLoopIdAtAgentStart = null;
    continuationQueued = false;
    return true;
  }

  function maybeApplyBudgetLimit(): boolean {
    if (!loop || loop.status !== "active" || loop.tokenBudget === undefined) return false;
    if (loop.tokensUsed < loop.tokenBudget) return false;
    accountElapsed();
    loop.status = "budgetLimited";
    loop.updatedAt = nowSeconds();
    activeSinceMs = null;
    continuationQueued = false;
    return true;
  }

  function queueContinuation(ctx: ExtensionContext): void {
    const snapshot = currentLoopSnapshot();
    if (!snapshot || snapshot.status !== "active") return;
    if (continuationQueued || ctx.hasPendingMessages()) return;

    continuationQueued = true;
    const message = {
      customType: CONTINUATION_MESSAGE_TYPE,
      content: continuationPrompt(snapshot),
      display: false,
      details: { loopId: snapshot.id },
    };
    try {
      if (ctx.isIdle()) {
        pi.sendMessage(message, { triggerTurn: true });
      } else {
        pi.sendMessage(message, { triggerTurn: true, deliverAs: "followUp" });
      }
    } catch (err) {
      continuationQueued = false;
      ctx.ui.notify(`Failed to queue loop continuation: ${err instanceof Error ? err.message : String(err)}`, "error");
    }
  }

  function reconstructState(ctx: ExtensionContext): void {
    loop = null;
    activeSinceMs = null;
    activeLoopIdAtAgentStart = null;
    continuationQueued = false;

    for (const entry of ctx.sessionManager.getBranch()) {
      if (entry.type !== "custom" || entry.customType !== STATE_TYPE) continue;
      const data = entry.data as Partial<PersistedLoopState> | undefined;
      loop = normalizeLoop(data?.loop);
    }
    if (loop?.status === "active") {
      activeSinceMs = Date.now();
    }
    updateStatus(ctx);
  }

  pi.on("session_start", async (_event, ctx) => reconstructState(ctx));
  pi.on("session_tree", async (_event, ctx) => reconstructState(ctx));

  pi.on("before_agent_start", async (event) => {
    const snapshot = currentLoopSnapshot();
    if (!snapshot || snapshot.status !== "active") return;
    return {
      systemPrompt: `${event.systemPrompt}\n\n${activeLoopSystemPrompt(snapshot)}`,
    };
  });

  pi.on("agent_start", async (_event, _ctx) => {
    continuationQueued = false;
    activeLoopIdAtAgentStart = loop?.status === "active" ? loop.id : null;
  });

  pi.on("agent_end", async (event, ctx) => {
    if (!loop) return;
    let changed = false;
    if (activeLoopIdAtAgentStart === loop.id) {
      const tokens = assistantUsageTokens(event.messages as unknown[]);
      if (tokens > 0) {
        loop.tokensUsed += tokens;
        loop.updatedAt = nowSeconds();
        changed = true;
      }
    }
    if (loop.status === "active" && accountElapsed()) {
      changed = true;
    }
    if (maybeApplyBudgetLimit()) {
      changed = true;
      showLoopMessage(budgetLimitMessage(loop));
    }
    if (changed) persist("account");
    updateStatus(ctx);
    activeLoopIdAtAgentStart = null;

    if (loop.status !== "active") return;

    const lastAssistant = lastAssistantMessage(event.messages);
    if (lastAssistant?.stopReason === "error") {
      const status = loopStopStatusForAssistantError(lastAssistant);
      setLoopStatus(status);
      persist("status");
      showLoopMessage(
        `Loop ${statusLabel(status)}\n\nThe last loop turn ended with an error, so automatic continuation was stopped.\n\n${loopSummary(loop)}`,
      );
      updateStatus(ctx);
      return;
    }

    if (wasLastAssistantAborted(event.messages)) {
      if (!ctx.hasUI) {
        setLoopStatus("paused");
        persist("status");
        updateStatus(ctx);
        return;
      }
      const pause = await ctx.ui.confirm(
        "Pause active loop?",
        "Operation aborted. Pause this loop instead of automatically continuing?",
      );
      if (pause) {
        setLoopStatus("paused");
        persist("status");
        showLoopMessage(`Loop paused\n\n${loopSummary(loop)}`);
        updateStatus(ctx);
        return;
      }
    }

    queueContinuation(ctx);
  });

  pi.on("context", async (event) => {
    let lastContinuationIndex = -1;
    for (let i = 0; i < event.messages.length; i++) {
      const msg = event.messages[i] as { customType?: string; details?: { loopId?: string } };
      if (msg.customType === CONTINUATION_MESSAGE_TYPE && msg.details?.loopId === loop?.id) {
        lastContinuationIndex = i;
      }
    }

    return {
      messages: event.messages.filter((message, index) => {
        const msg = message as { customType?: string; details?: { loopId?: string } };
        if (msg.customType === UI_MESSAGE_TYPE) return false;
        if (msg.customType === CONTINUATION_MESSAGE_TYPE) {
          return loop?.status === "active" && msg.details?.loopId === loop.id && index === lastContinuationIndex;
        }
        return true;
      }),
    };
  });

  function startLoopNow(ctx: ExtensionContext, objectiveInput: string, tokenBudgetInput?: number): void {
    setLoop(objectiveInput, tokenBudgetInput);
    persist("set");
    showLoopMessage(`Loop active\n\n${loopSummary(loop!)}`);
    updateStatus(ctx);
    queueContinuation(ctx);
  }

  pi.registerCommand("loop", {
    description: "Start a loop from an explicit settings dialog, or view/manage the current loop",
    getArgumentCompletions: (prefix: string) => {
      const items = [
        { value: "clear", label: "clear", description: "clear the current loop" },
        { value: "edit", label: "edit", description: "edit the current loop objective" },
        { value: "pause", label: "pause", description: "pause the current loop" },
        { value: "resume", label: "resume", description: "resume the current loop" },
        { value: "status", label: "status", description: "show the current loop status" },
      ];
      const filtered = items.filter((item) => item.value.startsWith(prefix.trimStart()));
      return filtered.length > 0 ? filtered : null;
    },
    handler: async (args, ctx) => {
      const trimmed = args.trim();

      if (trimmed.startsWith("__start ")) {
        try {
          const raw = JSON.parse(Buffer.from(trimmed.slice("__start ".length).trim(), "base64url").toString("utf8"));
          if (!raw || typeof raw.objective !== "string") {
            throw new Error("missing objective");
          }
          const tokenBudget =
            raw.tokenBudget === undefined ? undefined : typeof raw.tokenBudget === "number" ? raw.tokenBudget : NaN;
          startLoopNow(ctx, raw.objective, tokenBudget);
        } catch (err) {
          showLoopMessage(`Failed to start forked loop: ${err instanceof Error ? err.message : String(err)}`);
        }
        return;
      }

      switch (trimmed.toLowerCase()) {
        case "status": {
          const snapshot = currentLoopSnapshot();
          showLoopMessage(snapshot ? loopSummary(snapshot) : "No loop is currently set.\n\nRun /loop to start one.");
          updateStatus(ctx);
          return;
        }
        case "clear": {
          const cleared = clearLoop();
          persist("clear");
          showLoopMessage(cleared ? "Loop cleared" : "No loop to clear\n\nThis thread does not currently have a loop.");
          updateStatus(ctx);
          return;
        }
        case "pause": {
          try {
            setLoopStatus("paused");
            persist("status");
            showLoopMessage(`Loop paused\n\n${loopSummary(loop!)}`);
            updateStatus(ctx);
          } catch (err) {
            showLoopMessage(`Failed to update thread loop: ${err instanceof Error ? err.message : String(err)}`);
          }
          return;
        }
        case "resume": {
          try {
            setLoopStatus("active");
            persist("status");
            showLoopMessage(`Loop active\n\n${loopSummary(currentLoopSnapshot()!)}`);
            updateStatus(ctx);
            queueContinuation(ctx);
          } catch (err) {
            showLoopMessage(`Failed to update thread loop: ${err instanceof Error ? err.message : String(err)}`);
          }
          return;
        }
        case "edit": {
          if (!loop) {
            showLoopMessage("No loop is currently set.\n\nRun /loop to start one.");
            return;
          }
          if (!ctx.hasUI) {
            showLoopMessage("/loop edit requires interactive mode.");
            return;
          }
          const edited = await ctx.ui.editor("Edit loop objective:", loop.objective);
          if (edited === undefined) {
            ctx.ui.notify("Loop edit cancelled", "info");
            return;
          }
          try {
            editLoopObjective(edited);
            persist("edit");
            showLoopMessage(`Loop ${statusLabel(loop!.status)}\n\n${loopSummary(currentLoopSnapshot()!)}`);
            updateStatus(ctx);
            if (loop?.status === "active") queueContinuation(ctx);
          } catch (err) {
            showLoopMessage(`Failed to edit thread loop: ${err instanceof Error ? err.message : String(err)}`);
          }
          return;
        }
      }

      if (ctx.mode !== "tui" || !ctx.hasUI) {
        showLoopMessage(
          "Starting a loop requires the interactive setup dialog. Run /loop in TUI mode, or use the create_loop tool non-interactively.",
        );
        return;
      }

      const current = currentLoopSnapshot();
      const draft = await showLoopForm(ctx, trimmed, current);
      if (!draft) {
        ctx.ui.notify("Loop start cancelled", "info");
        return;
      }

      if (draft.fork) {
        const entryId = ctx.sessionManager.getLeafId();
        if (!entryId) {
          ctx.ui.notify("This session has no history to fork yet; loop not started.", "error");
          return;
        }
        const payload = Buffer.from(
          JSON.stringify({ objective: draft.objective, tokenBudget: draft.tokenBudget }),
        ).toString("base64url");
        try {
          const result = await ctx.fork(entryId, {
            position: "at",
            withSession: async (forkCtx) => {
              await forkCtx.sendUserMessage(`/loop __start ${payload}`, { expandPromptTemplates: true });
            },
          });
          if (result.cancelled) {
            ctx.ui.notify("Fork cancelled; loop not started.", "info");
          }
        } catch (err) {
          ctx.ui.notify(`Failed to start loop in fork: ${err instanceof Error ? err.message : String(err)}`, "error");
        }
        return;
      }

      if (current && isUnfinishedLoop(current)) {
        const replace = await ctx.ui.confirm(
          "Replace unfinished loop?",
          `Current loop (${statusLabel(current.status)}): ${current.objective}\n\nNew objective: ${draft.objective}`,
        );
        if (!replace) return;
      }

      try {
        startLoopNow(ctx, draft.objective, draft.tokenBudget);
      } catch (err) {
        showLoopMessage(`Failed to start loop: ${err instanceof Error ? err.message : String(err)}`);
      }
    },
  });

  pi.registerTool({
    name: "get_loop",
    label: "Get Loop",
    description:
      "Get the current loop for this thread, including status, budgets, token and elapsed-time usage, and remaining token budget.",
    promptSnippet: "Get the current long-running thread loop and its usage/budget state",
    parameters: Type.Object({}),
    async execute(_toolCallId, _params, _signal, _onUpdate, ctx) {
      const snapshot = currentLoopSnapshot();
      const response = loopResponse(snapshot, ctx.sessionManager.getSessionId());
      return {
        content: [{ type: "text", text: JSON.stringify(response, null, 2) }],
        details: response,
      };
    },
  });

  pi.registerTool({
    name: "create_loop",
    label: "Create Loop",
    description:
      "Create a loop only when explicitly requested by the user or system/developer instructions; do not infer loops from ordinary tasks. Set token_budget only when an explicit token budget is requested. Fails if an unfinished loop exists; if the previous loop is complete, it is replaced.",
    promptSnippet: "Create a new active long-running thread loop when explicitly requested",
    promptGuidelines: [
      "Use create_loop only when the user explicitly asks to create a long-running loop; do not infer loops from ordinary tasks.",
      "Use update_loop with status complete only when the active loop is actually achieved and no required work remains.",
      "Use update_loop with status blocked only when the strict blocked audit is satisfied.",
    ],
    parameters: CreateLoopParams,
    async execute(_toolCallId, params, _signal, _onUpdate, ctx) {
      if (loop && isUnfinishedLoop(loop)) {
        throw new Error(
          "cannot create a new loop because this thread already has an unfinished loop; complete it with update_loop or ask the user to clear or replace it",
        );
      }
      setLoop(params.objective, params.token_budget);
      persist("set");
      updateStatus(ctx);
      const response = loopResponse(currentLoopSnapshot(), ctx.sessionManager.getSessionId());
      return {
        content: [{ type: "text", text: JSON.stringify(response, null, 2) }],
        details: response,
      };
    },
  });

  pi.registerTool({
    name: "update_loop",
    label: "Update Loop",
    description:
      "Update the existing loop. Use this tool only to mark the loop achieved or genuinely blocked. Set status to complete only when the objective has actually been achieved and no required work remains. Set status to blocked only when the same blocking condition has repeated for at least three consecutive loop turns and the agent is at an impasse. Do not mark a loop complete merely because its budget is nearly exhausted or because you are stopping work.",
    promptSnippet: "Mark the current loop complete or blocked after verifying the required conditions",
    promptGuidelines: [
      "Use update_loop only to mark the active loop complete or blocked after verifying the required conditions; never use it for pause, resume, budget-limit, or usage-limit changes.",
    ],
    parameters: UpdateLoopParams,
    async execute(_toolCallId, params, _signal, _onUpdate, ctx) {
      if (params.status !== "complete" && params.status !== "blocked") {
        throw new Error(
          "update_loop can only mark the existing loop complete or blocked; pause, resume, budget-limited, and usage-limited status changes are controlled by the user or system",
        );
      }
      setLoopStatus(params.status);
      persist("status");
      updateStatus(ctx);
      const response = loopResponse(currentLoopSnapshot(), ctx.sessionManager.getSessionId(), params.status === "complete");
      return {
        content: [{ type: "text", text: JSON.stringify(response, null, 2) }],
        details: response,
      };
    },
  });
}
