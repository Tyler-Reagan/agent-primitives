---
name: unslop-comments
description: Audits and deletes unnecessary comments and lint or type suppressions in a change, and flags internal surprises and claimed constraints for downstream specialists. Use when removing unnecessary comments or suppressions from a diff, branch, or path, or in the Tidy phase (/tidy).
license: MIT
metadata:
  author: Tyler Reagan (https://github.com/Tyler-Reagan), after Lauren Tan (pstack)
---

# Unslop Comments

## Overview

Comments that narrate code, defend workarounds, or duplicate what types and names already say rot faster than the code around them. Delegate the first pass to the `comment-hater` agent so a fresh, skeptical reader deletes noise, kills commented-out code and bad suppressions, and flags internal surprises without touching application code.

## When to Use

- Cleaning up comments, commented-out code, and lint/type suppressions in the Tidy phase (`/tidy`) before higher-inference passes.
- Auditing a diff, branch, or path that has accumulated narration comments, commented-out corpses, workaround justifications, or `@ts-ignore` / `eslint-disable` / `# noqa` suppressions.
- Not for deleting public API doc comments, legal headers, or proven external/vendor constraints, and not for reshaping application code or writing guardrails directly (hand those off to `simplify-code` and `encode-guardrails`).

## Scope

Use the files or diff the user gave. Otherwise use the current diff against the default branch, plus uncommitted changes.

## Process

1. **Spawn Comment Hater.** Run the `comment-hater` agent on the scoped files or diff (if your harness does not load `agents/`, spawn a fresh subagent briefed with [references/comment-hater.md](references/comment-hater.md)). Pass only the scope; do not dilute or restate its rules.
2. **Audit its report and diff.** Defer to Comment Hater's fresh perspective, but reject:
   - Any edits to application code (Comment Hater only deletes comments/suppressions and flags symbols).
   - Scope escapes outside the target files/diff.
   - Deletions that broke a strict keep-list exception (legal header, proven external/vendor constraint, public API contract, formatter directive, or issue/RFC link).
   - Misstated `MUST KILL` reasons or flags that treat kept intentional code as guilty.
   - Missed scoped lint or type suppressions (`eslint-disable`, `@ts-ignore`, `@ts-expect-error`, `# noqa`, `#[allow(...)]`): correctness or safety suppressions stay actionable `MUST KILL`s.
   - Before accepting thin `IMPORTANT` or `do not remove` kills or keeps, trace the symbol or its git history. Restore a deletion only with an exact keep-list exception and scoped proof. If a kill is ambiguous, do not restore. If a keep is refuted or still ambiguous, delete it.
   - If the report is rejected, revert its edits and rerun once with the specific failure named. If a second run fails, revert, report it open, and stop.
3. **Classify surviving follow-ups (do not reshape code or encode guardrails here).** Group accepted flags from the audited report into two buckets:
   - **Reshape targets (`MUST KILL`):** Internal surprises, workarounds, and deleted correctness/safety suppressions whose underlying code needs reshaping (`file:line`, symbol, and one-line reason).
   - **Claimed internal constraints:** Deleted comments claiming `do not remove`, `do not change wording`, or `talk to X before changing` about code we own (`file:line`, symbol, and the claimed invariant).
4. **Hand off to downstream specialists.**
   - **When run standalone:** Invoke `simplify-code` directly with the accepted `MUST KILL` reshape targets, and invoke `encode-guardrails` directly with any claimed internal constraints (or ask the user before adding new checks).
   - **When run inside `/tidy`:** Do not invoke downstream skills here. Return the structured handoff items (`MUST KILL` targets for `simplify-code`, claimed internal constraints for `encode-guardrails`) so `/tidy` batches them into a single pass per specialist with zero double-runs.
5. **Report concisely.** List touched files, comment/suppression deletion count, restored comments (if any), reruns, and structured handoff items (`MUST KILL` targets for `simplify-code`, claimed internal constraints for `encode-guardrails`) plus any open items.

## Common Rationalizations

| Rationalization | Reality |
|---|---|
| "I'll audit the comments myself instead of spawning Comment Hater." | The author of the change defends their own comments. A fresh, hostile pass catches alibis you overlook. |
| "I'll shorten the workaround comment instead of deleting it." | A shorter alibi is still an alibi. Delete the comment and hand off the underlying surprise. |
| "I'll just reshape the flagged code or add a lint rule right here." | Keep this pass strictly on comment and suppression deletion so `simplify-code` and `encode-guardrails` handle code design and enforcement once without overlap. |
| "Let's keep the `IMPORTANT` comment just in case." | Verify the claim in code or git history. Unproven warnings mislead future readers; proven internal constraints go to `encode-guardrails`. |

## Red Flags

- Editing application code inside the `comment-hater` pass or inside `unslop-comments` itself.
- Restoring deleted comments without naming the exact keep-list exception and proving it applies.
- Polishing a narration or workaround comment into a shorter comment instead of deleting it.
- Leaving correctness or type-safety suppressions intact without killing and flagging them.
- Writing lint rules, tests, or types directly inside `unslop-comments` instead of handing them off to `encode-guardrails`.

## Verification

- [ ] `comment-hater` ran in a fresh context on the scoped diff (or `references/comment-hater.md` was used as fallback).
- [ ] Zero application code was edited in this pass.
- [ ] Every restored comment (if any) cites an exact keep-list exception verified in code or git history.
- [ ] Accepted `MUST KILL` targets and claimed internal constraints were handed off directly (standalone) or returned as structured handoff items (`/tidy`).
- [ ] Final report states deletion count, restored comments, reruns, handoffs, and open items.
