import { test } from "node:test";
import assert from "node:assert/strict";

import {
  MAX_OBJECTIVE_CHARS,
  assistantUsageTokens,
  goalStopStatusForAssistantError,
  isUnfinishedGoal,
  normalizeGoal,
  normalizeStatus,
  statusAfterObjectiveEdit,
  validateObjective,
  validateTokenBudget,
  wasLastAssistantAborted,
} from "../goal-core.ts";

test("validateObjective trims and rejects empty", () => {
  assert.equal(validateObjective("  ship it  "), "ship it");
  assert.throws(() => validateObjective(""), /must not be empty/);
  assert.throws(() => validateObjective("   \n  "), /must not be empty/);
});

test("validateObjective enforces the length limit at the boundary", () => {
  assert.equal(validateObjective("x".repeat(MAX_OBJECTIVE_CHARS)).length, MAX_OBJECTIVE_CHARS);
  assert.throws(() => validateObjective("x".repeat(MAX_OBJECTIVE_CHARS + 1)), /too long/);
});

test("validateTokenBudget accepts only positive integers", () => {
  assert.equal(validateTokenBudget(undefined), undefined);
  assert.equal(validateTokenBudget(1000), 1000);
  assert.throws(() => validateTokenBudget(0), /positive integers/);
  assert.throws(() => validateTokenBudget(-5), /positive integers/);
  assert.throws(() => validateTokenBudget(1.5), /positive integers/);
});

test("normalizeStatus maps every wire value", () => {
  assert.equal(normalizeStatus("active"), "active");
  assert.equal(normalizeStatus("paused"), "paused");
  assert.equal(normalizeStatus("blocked"), "blocked");
  assert.equal(normalizeStatus("complete"), "complete");
  assert.equal(normalizeStatus("usageLimited"), "usageLimited");
  assert.equal(normalizeStatus("usage_limited"), "usageLimited");
  assert.equal(normalizeStatus("budgetLimited"), "budgetLimited");
  assert.equal(normalizeStatus("budget_limited"), "budgetLimited");
  assert.equal(normalizeStatus("nonsense"), "active");
});

test("normalizeGoal rejects non-goals and missing objectives", () => {
  assert.equal(normalizeGoal(null), null);
  assert.equal(normalizeGoal(undefined), null);
  assert.equal(normalizeGoal({}), null);
  assert.equal(normalizeGoal({ objective: "" }), null);
});

test("normalizeGoal coerces fields and fills an id", () => {
  const goal = normalizeGoal({ objective: " do the thing ", status: "usage_limited", tokenBudget: -1, tokensUsed: -3 });
  assert.ok(goal);
  assert.equal(goal.objective, " do the thing ");
  assert.equal(goal.status, "usageLimited");
  assert.equal(goal.tokenBudget, undefined);
  assert.equal(goal.tokensUsed, 0);
  assert.ok(goal.id.length > 0);
});

test("assistantUsageTokens sums measured usage and ignores other roles", () => {
  assert.equal(assistantUsageTokens([]), 0);
  assert.equal(
    assistantUsageTokens([
      { role: "user", usage: { input: 100, output: 100 } },
      { role: "assistant", usage: { input: 1000, cacheRead: 200, output: 50 } },
      { role: "assistant", usage: { input: 100, cacheRead: 100, output: 0, totalTokens: 999 } },
    ]),
    // (1000 - 200) + 50  = 850; second assistant measured 0 → falls back to totalTokens 999
    850 + 999,
  );
});

test("isUnfinishedGoal is false only for complete", () => {
  assert.equal(isUnfinishedGoal({ status: "complete" } as never), false);
  assert.equal(isUnfinishedGoal({ status: "active" } as never), true);
  assert.equal(isUnfinishedGoal({ status: "paused" } as never), true);
});

test("statusAfterObjectiveEdit reactivates terminal states only", () => {
  assert.equal(statusAfterObjectiveEdit("complete"), "active");
  assert.equal(statusAfterObjectiveEdit("budgetLimited"), "active");
  assert.equal(statusAfterObjectiveEdit("paused"), "paused");
  assert.equal(statusAfterObjectiveEdit("blocked"), "blocked");
  assert.equal(statusAfterObjectiveEdit("active"), "active");
  assert.equal(statusAfterObjectiveEdit("usageLimited"), "usageLimited");
});

test("wasLastAssistantAborted reads only the last assistant message", () => {
  assert.equal(wasLastAssistantAborted([{ role: "assistant", stopReason: "aborted" }]), true);
  assert.equal(wasLastAssistantAborted([{ role: "assistant", stopReason: "stop" }]), false);
  assert.equal(wasLastAssistantAborted([]), false);
});

test("goalStopStatusForAssistantError treats usage-like errors as usageLimited", () => {
  assert.equal(goalStopStatusForAssistantError({ errorMessage: "rate limit exceeded" }), "usageLimited");
  assert.equal(goalStopStatusForAssistantError({ errorMessage: "quota exhausted" }), "usageLimited");
  assert.equal(goalStopStatusForAssistantError({ errorMessage: "unexpected EOF" }), "blocked");
  assert.equal(goalStopStatusForAssistantError(undefined), "blocked");
});
