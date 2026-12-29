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
import type { AgentEndEvent, ExtensionAPI, ExtensionCommandContext, ExtensionContext } from "@earendil-works/pi-coding-agent";
import type { Component, EditorTheme, Focusable, TUI } from "@earendil-works/pi-tui";
import { Type } from "typebox";

import {
  activeLoopSystemPrompt,
  assistantUsageTokens,
  budgetLimitMessage,
  cloneLoop,
  continuationPrompt,
  decodeLoopStartPayload,
  encodeLoopStartPayload,
  formatElapsedSeconds,
  formatTokensCompact,
  loopResponse,
  loopStopStatusForAssistantError,
  loopSummary,
  isUnfinishedLoop,
  lastAssistantMessage,
  normalizeLoop,
  nowSeconds,
  openTodoTasksFromBranch,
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

type LoopStep = "objective" | "budget" | "fork";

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

  const parseBudget = (rawInput: string): number | undefined => {
    const raw = rawInput.trim();
    if (raw && !/^\d+$/.test(raw)) {
      throw new Error("Token budget must be a positive integer.");
    }
    return validateTokenBudget(raw ? Number(raw) : undefined);
  };

  const BUDGET_OPTIONS = [
    { label: "100k tokens — short task", value: 100_000 },
    { label: "250k tokens — multi-step", value: 250_000 },
    { label: "500k tokens — larger task", value: 500_000 },
    { label: "1M tokens — long run", value: 1_000_000 },
    { label: "No limit — trust audit", value: null },
  ] as const;
  const CUSTOM_BUDGET_INDEX = BUDGET_OPTIONS.length;
  const BUDGET_OPTION_COUNT = BUDGET_OPTIONS.length + 1;

  class LoopFormComponent implements Component, Focusable {
    private tui: TUI;
    private theme: LoopFormTheme;
    private done: (result: LoopDraft | null) => void;
    private current: Loop | null;
    private canFork: boolean;
    private steps: LoopStep[];
    private stepIndex = 0;
    private showingConfirmation = false;
    private objectiveText: string;
    private budgetText = "";
    private budgetChoice = 0;
    private budgetEditingCustom = false;
    private forkChecked = false;
    private error = "";
    private _focused = true;
    private finished = false;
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
      this.steps = canFork ? ["objective", "budget", "fork"] : ["objective", "budget"];
      this.objectiveText = initial;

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
      if (initial) this.editor.setText(initial);
      this.editor.onChange = () => {
        this.error = "";
        this.invalidate();
        this.tui.requestRender();
      };

      this.budgetInput = new Input({
        prompt: "",
        placeholder: "Enter a positive integer",
        placeholderStyle: (text) => this.theme.fg("dim", text),
      });
      this.syncFocus();
    }

    get focused(): boolean {
      return this._focused;
    }

    set focused(value: boolean) {
      this._focused = value;
      this.syncFocus();
    }

    private syncFocus(): void {
      const step = this.showingConfirmation ? null : this.currentStep();
      this.editor.focused = this._focused && step === "objective";
      this.budgetInput.focused = this._focused && step === "budget" && this.budgetEditingCustom;
    }

    invalidate(): void {
      this.cachedWidth = undefined;
      this.cachedLines = undefined;
    }

    private currentStep(): LoopStep {
      return this.steps[this.stepIndex]!;
    }

    private saveCurrentStep(): void {
      if (this.currentStep() === "objective") this.objectiveText = this.editor.getText();
      else if (this.currentStep() === "budget" && this.budgetEditingCustom) {
        this.budgetText = this.budgetInput.getValue();
      }
    }

    private selectedTokenBudget(): number | undefined {
      if (this.budgetChoice === CUSTOM_BUDGET_INDEX) {
        if (!this.budgetText.trim()) {
          throw new Error("Enter a positive integer token budget, or press Esc to choose No limit.");
        }
        return parseBudget(this.budgetText);
      }
      return BUDGET_OPTIONS[this.budgetChoice]!.value ?? undefined;
    }

    private budgetSummary(): string {
      if (this.budgetChoice === CUSTOM_BUDGET_INDEX) {
        const raw = this.budgetText.trim();
        return raw ? `${raw} tokens (custom)` : "Custom";
      }
      return BUDGET_OPTIONS[this.budgetChoice]!.label;
    }

    private navigateTo(index: number): void {
      if (index < 0 || index >= this.steps.length) return;
      this.saveCurrentStep();
      this.stepIndex = index;
      this.editor.setText(this.objectiveText);
      this.budgetInput.setValue(this.budgetText);
      this.budgetEditingCustom = false;
      this.showingConfirmation = false;
      this.error = "";
      this.syncFocus();
      this.invalidate();
      this.tui.requestRender();
    }

    private validateCurrentStep(): boolean {
      try {
        if (this.currentStep() === "objective") validateObjective(this.objectiveText);
        else if (this.currentStep() === "budget" && this.budgetChoice === CUSTOM_BUDGET_INDEX) {
          this.selectedTokenBudget();
        }
        return true;
      } catch (err) {
        this.error = err instanceof Error ? err.message : String(err);
        this.invalidate();
        this.tui.requestRender();
        return false;
      }
    }

    private nextStep(): void {
      if (
        this.currentStep() === "budget" &&
        !this.budgetEditingCustom &&
        this.budgetChoice === CUSTOM_BUDGET_INDEX
      ) {
        this.budgetEditingCustom = true;
        this.error = "";
        this.budgetInput.setValue(this.budgetText);
        this.syncFocus();
        this.invalidate();
        this.tui.requestRender();
        return;
      }
      this.saveCurrentStep();
      if (!this.validateCurrentStep()) return;
      if (this.stepIndex < this.steps.length - 1) {
        this.navigateTo(this.stepIndex + 1);
        return;
      }
      this.showingConfirmation = true;
      this.error = "";
      this.syncFocus();
      this.invalidate();
      this.tui.requestRender();
    }

    private prevStep(): void {
      if (this.showingConfirmation) {
        this.showingConfirmation = false;
        this.error = "";
        this.syncFocus();
        this.invalidate();
        this.tui.requestRender();
        return;
      }
      if (this.stepIndex > 0) this.navigateTo(this.stepIndex - 1);
    }

    private finish(result: LoopDraft | null): void {
      if (this.finished) return;
      this.finished = true;
      this.done(result);
    }

    private submit(): void {
      this.saveCurrentStep();
      try {
        const objective = validateObjective(this.objectiveText);
        const tokenBudget = this.selectedTokenBudget();
        if (this.forkChecked && !this.canFork) {
          throw new Error("This session has no history to fork yet.");
        }
        this.finish({ objective, tokenBudget, fork: this.forkChecked });
      } catch (err) {
        this.showingConfirmation = false;
        this.error = err instanceof Error ? err.message : String(err);
        this.syncFocus();
        this.invalidate();
        this.tui.requestRender();
      }
    }

    handleInput(data: string): void {
      if (this.showingConfirmation) {
        const key = data.toLowerCase();
        if (matchesKey(data, Key.enter) || key === "y") {
          this.submit();
          return;
        }
        if (matchesKey(data, Key.escape) || matchesKey(data, Key.ctrl("c")) || key === "n") {
          this.prevStep();
          return;
        }
        return;
      }

      const step = this.currentStep();
      if (step === "budget" && this.budgetEditingCustom && matchesKey(data, Key.escape)) {
        this.budgetEditingCustom = false;
        this.error = "";
        this.syncFocus();
        this.invalidate();
        this.tui.requestRender();
        return;
      }
      if (matchesKey(data, Key.escape) || matchesKey(data, Key.ctrl("c"))) {
        this.finish(null);
        return;
      }
      if (matchesKey(data, Key.tab)) {
        this.nextStep();
        return;
      }
      if (matchesKey(data, Key.shift("tab"))) {
        this.prevStep();
        return;
      }

      if (step === "objective") {
        if (matchesKey(data, Key.enter) && !matchesKey(data, Key.shift("enter"))) {
          this.nextStep();
          return;
        }
        this.editor.handleInput(data);
        this.error = "";
        this.invalidate();
        this.tui.requestRender();
        return;
      }

      if (step === "budget" && this.budgetEditingCustom) {
        if (matchesKey(data, Key.enter)) {
          this.nextStep();
          return;
        }
        this.budgetInput.handleInput(data);
        this.error = "";
        this.invalidate();
        this.tui.requestRender();
        return;
      }

      if (step === "budget") {
        if (matchesKey(data, Key.up)) {
          this.budgetChoice = (this.budgetChoice - 1 + BUDGET_OPTION_COUNT) % BUDGET_OPTION_COUNT;
        } else if (matchesKey(data, Key.down)) {
          this.budgetChoice = (this.budgetChoice + 1) % BUDGET_OPTION_COUNT;
        } else if (matchesKey(data, Key.enter)) {
          this.nextStep();
          return;
        } else {
          return;
        }
        this.error = "";
        this.invalidate();
        this.tui.requestRender();
        return;
      }

      if (matchesKey(data, Key.enter)) {
        this.nextStep();
        return;
      }
      if (matchesKey(data, Key.space)) {
        this.forkChecked = !this.forkChecked;
      } else if (data.toLowerCase() === "y") {
        this.forkChecked = true;
      } else if (data.toLowerCase() === "n") {
        this.forkChecked = false;
      } else {
        return;
      }
      this.error = "";
      this.invalidate();
      this.tui.requestRender();
    }

    render(width: number): string[] {
      if (this.cachedLines && this.cachedWidth === width) return this.cachedLines;

      const boxWidth = Math.max(1, Math.min(Math.max(30, width - 4), 120, width));
      const contentWidth = Math.max(1, boxWidth - 4);
      const border = (left: string, right: string) =>
        this.theme.fg("border", left + "─".repeat(Math.max(0, boxWidth - 2)) + right);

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
        const wrapWidth = Math.max(1, contentWidth - indent);
        for (const line of wrapTextWithAnsi(content, wrapWidth)) {
          lines.push(padToWidth(boxLine(line, indent)));
        }
      };

      const summarize = (text: string): string => truncateToWidth(text.replace(/\s+/g, " ").trim(), 140);

      const lines: string[] = [];
      lines.push(padToWidth(border("╭", "╮")));
      const titleText = this.theme.fg("accent", "Start a loop");
      const title = this.theme.bold ? this.theme.bold(titleText) : titleText;
      lines.push(
        padToWidth(boxLine(`${title} ${this.theme.fg("dim", `(${this.stepIndex + 1}/${this.steps.length})`)}`)),
      );
      const progress = this.steps
        .map((_, index) =>
          index === this.stepIndex
            ? this.theme.fg("accent", "●")
            : index < this.stepIndex
              ? this.theme.fg("success", "●")
              : this.theme.fg("dim", "○"),
        )
        .join(" ");
      lines.push(padToWidth(boxLine(progress)));
      lines.push(padToWidth(border("├", "┤")));

      const existingWarning = (): string | null => {
        if (!this.current || !isUnfinishedLoop(this.current)) return null;
        const existing = `${statusLabel(this.current.status)} loop: ${summarize(this.current.objective)}`;
        return this.forkChecked && this.canFork
          ? this.theme.fg("dim", `Starts in a fork; this branch keeps its existing ${existing}`)
          : this.theme.fg("warning", `Replaces the existing ${existing}`);
      };

      const emptyLine = (): void => {
        lines.push(padToWidth(boxLine("")));
      };

      if (this.showingConfirmation) {
        lines.push(padToWidth(boxLine(this.theme.fg("accent", "Confirm loop"))));
        emptyLine();
        addWrapped(`${this.theme.fg("dim", "Objective:")} ${summarize(this.objectiveText)}`);
        addWrapped(`${this.theme.fg("dim", "Token budget:")} ${this.budgetSummary()}`);
        const forkSummary = this.canFork ? (this.forkChecked ? "Yes" : "No") : "No (no session history)";
        addWrapped(`${this.theme.fg("dim", "Start in a fork:")} ${forkSummary}`);
        const warning = existingWarning();
        if (warning) addWrapped(warning);
      } else if (this.currentStep() === "objective") {
        lines.push(
          padToWidth(
            boxLine(
              this.theme.fg("accent", "Objective") +
                this.theme.fg("dim", " (required; Shift+Enter for newline)"),
            ),
          ),
        );
        emptyLine();
        const editorLines = this.editor.render(contentWidth);
        for (let i = 1; i < editorLines.length - 1; i++) {
          lines.push(padToWidth(boxLine(editorLines[i] ?? "")));
        }
      } else if (this.currentStep() === "budget") {
        if (this.budgetEditingCustom) {
          lines.push(
            padToWidth(
              boxLine(
                this.theme.fg("accent", "Custom token budget") +
                  this.theme.fg("dim", " (positive integer)"),
              ),
            ),
          );
          emptyLine();
          const budgetLines = this.budgetInput.render(contentWidth);
          lines.push(padToWidth(boxLine(budgetLines[0] ?? "")));
        } else {
          lines.push(
            padToWidth(
              boxLine(this.theme.fg("accent", "Token budget") + this.theme.fg("dim", " (optional)")),
            ),
          );
          emptyLine();
          addWrapped(
            this.theme.fg(
              "dim",
              "Cap total tokens across the loop. Pick a preset or enter a custom amount. No limit relies on the completion audit.",
            ),
          );
          emptyLine();
          for (let i = 0; i < BUDGET_OPTIONS.length; i++) {
            const selected = i === this.budgetChoice;
            const option = BUDGET_OPTIONS[i]!;
            const text = `${selected ? "▶ " : "  "}${option.label}`;
            lines.push(padToWidth(boxLine(selected ? this.theme.fg("accent", text) : text)));
          }
          const customSelected = this.budgetChoice === CUSTOM_BUDGET_INDEX;
          const customText = `${customSelected ? "▶ " : "  "}Custom amount…`;
          lines.push(
            padToWidth(boxLine(customSelected ? this.theme.fg("accent", customText) : customText)),
          );
        }
      } else {
        lines.push(padToWidth(boxLine(this.theme.fg("accent", "Start in a fork?"))));
        emptyLine();
        const checkbox = `[${this.forkChecked ? "x" : " "}] Start in a fork`;
        lines.push(padToWidth(boxLine(this.theme.fg(this.forkChecked ? "accent" : "dim", checkbox))));
        addWrapped(
          this.theme.fg(
            "dim",
            "Forks this session at the current point; the loop runs in the fork and does not continue here.",
          ),
          1,
        );
        const warning = existingWarning();
        if (warning) addWrapped(warning);
      }

      if (this.error) {
        addWrapped(this.theme.fg("error", `Error: ${this.error}`));
      }

      lines.push(padToWidth(border("├", "┤")));
      const hint = this.showingConfirmation
        ? "Enter/y confirm · Esc/n back"
        : this.currentStep() === "objective"
          ? "Enter/Tab next · Shift+Enter newline · Shift+Tab prev · Esc cancel"
          : this.currentStep() === "fork"
            ? "Space/y/n toggle · Enter next · Shift+Tab prev · Esc cancel"
            : this.budgetEditingCustom
              ? "Enter/Tab next · Esc presets · Shift+Tab prev · Ctrl+C cancel"
              : "↑/↓ choose · Enter next · Shift+Tab prev · Esc cancel";
      addWrapped(this.theme.fg("dim", hint));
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
  let activeLoopIdAtTurnStart: string | null = null;
  let lastRunMessages: AgentEndEvent["messages"] = [];
  let runLoopRules: string | null = null;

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
    return loop;
  }

  function restartExhaustedBudget(target: Loop): void {
    if (target.tokenBudget !== undefined && target.tokensUsed >= target.tokenBudget) target.tokensUsed = 0;
  }

  function editLoopObjective(objectiveInput: string): Loop {
    if (!loop) {
      throw new Error("cannot edit loop because no loop exists");
    }
    const objective = validateObjective(objectiveInput);
    if (loop.status === "active") accountElapsed();
    const nextStatus = statusAfterObjectiveEdit(loop.status);
    if (nextStatus === "active" && loop.status !== "active") {
      restartExhaustedBudget(loop);
      activeSinceMs = Date.now();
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
      restartExhaustedBudget(loop);
      activeSinceMs = Date.now();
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
    activeLoopIdAtTurnStart = null;
    return true;
  }

  function maybeApplyBudgetLimit(): boolean {
    if (!loop || loop.status !== "active" || loop.tokenBudget === undefined) return false;
    if (loop.tokensUsed < loop.tokenBudget) return false;
    accountElapsed();
    loop.status = "budgetLimited";
    loop.updatedAt = nowSeconds();
    activeSinceMs = null;
    return true;
  }

  function continuationMessage(snapshot: Loop) {
    const rules = activeLoopSystemPrompt(snapshot);
    const prompt = continuationPrompt(snapshot);
    return {
      customType: CONTINUATION_MESSAGE_TYPE,
      // A loop created or edited mid-run is missing from the system prompt of that run.
      content: runLoopRules === rules ? prompt : `${rules}\n\n${prompt}`,
      display: false,
      details: { loopId: snapshot.id },
    };
  }

  // Starts a run for a loop that no run is pursuing. During a run, agent_before_settle continues the loop instead.
  async function startRunWhenIdle(ctx: ExtensionCommandContext): Promise<void> {
    try {
      do {
        await ctx.waitForIdle();
        // Lets whoever else waited for idle, such as /compact or /new, go first.
        await new Promise(setImmediate);
      } while (!ctx.isIdle());
      if (loop?.status !== "active") return;
      runLoopRules = activeLoopSystemPrompt(loop); // before_agent_start adds them to this run
      pi.sendMessage(continuationMessage(currentLoopSnapshot()!), { triggerTurn: true });
    } catch {
      // ctx throws once its session has been replaced; that session has nothing to continue.
    }
  }

  function reconstructState(ctx: ExtensionContext): void {
    loop = null;
    activeSinceMs = null;
    activeLoopIdAtTurnStart = null;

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

  // A session being torn down is briefly idle; don't start a run in it.
  pi.on("session_shutdown", async () => {
    loop = null;
  });

  pi.on("before_agent_start", async (event) => {
    runLoopRules = loop?.status === "active" ? activeLoopSystemPrompt(loop) : null;
    if (!runLoopRules) return;
    return { systemPrompt: `${event.systemPrompt}\n\n${runLoopRules}` };
  });

  pi.on("turn_start", async () => {
    activeLoopIdAtTurnStart = loop?.status === "active" ? loop.id : null;
  });

  pi.on("turn_end", async (event, ctx) => {
    if (!loop) return;
    // Counts a turn that itself completes or pauses the loop, but not the turn that creates it.
    const tokens = activeLoopIdAtTurnStart === loop.id ? assistantUsageTokens([event.message]) : 0;
    loop.tokensUsed += tokens;
    const elapsed = accountElapsed();
    const limited = maybeApplyBudgetLimit();
    if (tokens > 0 || elapsed || limited) {
      loop.updatedAt = nowSeconds();
      persist("account");
    }
    updateStatus(ctx);
    if (!limited) return;
    showLoopMessage(budgetLimitMessage(loop));
    // Tool results, or an error or truncated answer that pi retries, would trigger another model call; a final answer ends the run by itself.
    const truncated = event.message.role === "assistant" && event.message.stopReason === "length";
    if (event.toolResults.length > 0 || event.outcome === "error" || truncated) ctx.abort();
  });

  pi.on("agent_end", async (event) => {
    lastRunMessages = event.messages;
  });

  // Continuing inside the run keeps print and RPC mode waiting for the loop, and lets an abort end it.
  pi.on("agent_before_settle", async (event) => {
    const snapshot = currentLoopSnapshot();
    if (snapshot?.status !== "active" || event.outcome !== "completed") return;
    return {
      entries: [...event.entries, { type: "custom_message" as const, ...continuationMessage(snapshot) }],
      continue: true,
    };
  });

  // agent_end fires before auto-retry and overflow compaction; only agent_settled is final.
  pi.on("agent_settled", async (event, ctx) => {
    const messages = lastRunMessages;
    lastRunMessages = [];
    if (!loop || loop.status !== "active") return;

    const aborted = event.aborted || wasLastAssistantAborted(messages);
    const lastAssistant = lastAssistantMessage(messages);
    if (!aborted && lastAssistant?.stopReason === "error") {
      const status = loopStopStatusForAssistantError(lastAssistant);
      setLoopStatus(status);
      persist("status");
      showLoopMessage(
        `Loop ${statusLabel(status)}\n\nThe last loop turn ended with an error, so automatic continuation was stopped.\n\n${loopSummary(loop)}`,
      );
      updateStatus(ctx);
      return;
    }

    if (aborted) {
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
      // A message sent from here would run before pi reports idle and block the /compact or /new that aborted.
      // A command runs after this event and can wait for idle.
      pi.sendUserMessage("/loop resume", { expandPromptTemplates: true });
    }
  });

  pi.on("context", async (event) => {
    // Keep every continuation of the active loop: dropping old ones invalidates the prompt cache.
    return {
      messages: event.messages.filter((message) => {
        const msg = message as { customType?: string; details?: { loopId?: string } };
        if (msg.customType === UI_MESSAGE_TYPE) return false;
        if (msg.customType === CONTINUATION_MESSAGE_TYPE) {
          return loop?.status === "active" && msg.details?.loopId === loop.id;
        }
        return true;
      }),
    };
  });

  function startLoopNow(ctx: ExtensionCommandContext, objectiveInput: string, tokenBudgetInput?: number): void {
    setLoop(objectiveInput, tokenBudgetInput);
    persist("set");
    showLoopMessage(`Loop active\n\n${loopSummary(loop!)}`);
    updateStatus(ctx);
    void startRunWhenIdle(ctx);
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
          const payload = decodeLoopStartPayload(trimmed.slice("__start ".length).trim());
          startLoopNow(ctx, payload.objective, payload.tokenBudget);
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
            void startRunWhenIdle(ctx);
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
            if (loop?.status === "active") void startRunWhenIdle(ctx);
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
        const payload = encodeLoopStartPayload(draft);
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
        content: [
          { type: "text", text: JSON.stringify(response, null, 2) },
          // The current run started without the loop rules in its system prompt.
          { type: "text", text: activeLoopSystemPrompt(loop!) },
        ],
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
      if (params.status === "complete") {
        const openTodos = openTodoTasksFromBranch(ctx.sessionManager.getBranch());
        if (openTodos.length > 0) {
          const lines = openTodos.slice(0, 10).map((task) => `#${task.id} [${task.status}] ${task.subject}`);
          if (openTodos.length > 10) lines.push(`… and ${openTodos.length - 10} more`);
          throw new Error(
            `cannot complete the loop while the todo list has open tasks:\n${lines.join("\n")}\nUpdate the todo list (complete or delete finished tasks) before marking the loop complete.`,
          );
        }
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
