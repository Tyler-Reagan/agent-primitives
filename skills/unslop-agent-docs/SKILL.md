---
name: unslop-agent-docs
description: Audits agent-facing instructions, rules, and skills for context-window bloat, deletes claims that restate code or existing checks, and hands off mechanically enforceable rules to encode-guardrails. Use when auditing or trimming AGENTS.md, CLAUDE.md, rules, skills, or agent-facing docs, or in the Tidy phase (/tidy) when agent instructions changed.
license: MIT
metadata:
  author: Tyler Reagan (https://github.com/Tyler-Reagan), after Lauren Tan (pstack/principle-encode-lessons-in-structure)
---

# Unslop Agent Docs

## Overview

Unstructured agent-facing prose bloats context windows and goes stale silently because nothing fails when an agent skips a sentence. Audit agent instructions claim by claim: delete prose that restates code or existing checks, shrink always-on root files into on-demand skills, keep irreducible judgment calls and unencoded safety guardrails, and hand off mechanically enforceable rules to `encode-guardrails`.

## When to Use

- In the Tidy phase (`/tidy`) whenever the diff adds or modifies `AGENTS.md`, `CLAUDE.md`, rules files, skill files, or architecture/process docs written for agents.
- When agent instruction files have grown long, repetitive, or full of rules that a linter, type, or test could enforce directly.
- Not for deleting operational, runtime, or security guardrails before real enforcing code exists and passes verification, and not for writing checks directly here (hand those off to `encode-guardrails`).

## Scope

Defaults to the agent-facing files modified in the current diff (when invoked from `/tidy`), or the repository root / paths the user named (when invoked directly).

## Process

1. **Inventory and classify.** List every unstructured agent-facing file in scope (`AGENTS.md`, `CLAUDE.md`, rules folders, `skills/**`, agent-facing architecture or spec docs). For multi-file audits, record each file's byte size before and after edits. Classify each individual claim (rather than whole files) into one of three buckets:
   - **Restates code or existing checks** (already obvious from the codebase, package scripts, or existing compiler/lint/validator checks).
   - **Mechanically enforceable** (a type, typed API, lint rule, validation script, or test could catch violations automatically, and none exists yet).
   - **Irreducible judgment call** (taste, policy, operational guardrail, or process sequencing no static check can express).
2. **Delete dead prose and shrink always-on root files.**
   - Delete every claim that restates code, types, scripts, or rules an existing linter or validator already checks.
   - Never delete an operational, runtime, or security guardrail based on a speculative sketch for code you did not inspect or edit. Keep policy, operational, and risk guardrails intact until real enforcing code exists and passes verification.
   - Shrink always-on root files (`AGENTS.md`, `CLAUDE.md`) to concise survivors that checks cannot catch. Keep task-specific judgment calls in on-demand skills or path-scoped rules instead of root files.
3. **Hand off mechanically enforceable claims (do not write checks here).**
   - **When run standalone:** Invoke `encode-guardrails` directly with the mechanically enforceable claims (`file:line` and rule statement). Only delete the replaced prose after `encode-guardrails` verifies the new check fails on a real violation; never leave duplicate prose beside a verified check.
   - **When run inside `/tidy`:** Do not invoke `encode-guardrails` here. Keep any operational/runtime/security prose intact for now and return structured handoff items (`file:line`, claim, and prose lines to delete once verified) so `/tidy` runs `encode-guardrails` once over all batched constraints and deletes replaced prose only after verification.
4. **Stop early when nothing remains to justify.** If zero prose survives Step 2, or if you audited a single short file whose only survivors are concise unencodable guardrails, stop here and reply concisely. When auditing multiple docs and surviving prose still needs proof, note the option to run a blinded ablation check.
5. **Optional blinded ablation on surviving prose (when requested or for large instruction suites).**
   - Pick 1 or 2 representative real tasks with an objective rubric and automated probe tests.
   - Pre-register the prune rule before running (for example: drop the larger text set unless its median beats the smaller set by a clear margin with no probe regressions).
   - Run fresh isolated replicates across conditions (full instructions vs. domain-only vs. minimal root instructions) on clean commits differing only in the text under test.
   - Inspect raw transcripts for actual file opens and cross-run leaks, grade blinded diffs/artifacts, delete any doc or rule that fails the prune rule, and hand off recurring failures to `encode-guardrails` instead of adding prose.
6. **Report concisely.** List audited files, byte counts before/after (for multi-file audits), deleted claims, structured handoff items for `encode-guardrails`, and surviving irreducible guardrails.

## Common Rationalizations

| Rationalization | Reality |
|---|---|
| "Keeping the prose next to an existing lint check reinforces it." | Duplicate prose rots when the check evolves and wastes context tokens on every turn. Delete prose that an existing check already enforces. |
| "It's faster to add a sentence to `AGENTS.md` than hand off a check." | Sentences are suggestions that agents skip under load; structural checks fail loudly every time. |
| "This rule feels important, even if the compiler already checks it." | If the compiler or validator already rejects violations, the sentence adds zero safety. |
| "I'll delete this security rule now and note a follow-up check." | Never delete operational, runtime, or security guardrails until verified enforcing code exists. |

## Red Flags

- Deleting a security, operational, or policy guardrail without verified enforcing code in place.
- Leaving duplicate prose after an existing or newly verified check enforces the same rule.
- Moving task-specific judgment calls into always-on root files (`AGENTS.md`, `CLAUDE.md`).
- Writing lint rules, types, or tests directly inside `unslop-agent-docs` instead of handing them off to `encode-guardrails`.

## Verification

- [ ] Every claim in scope was classified (restates code/checks, mechanically enforceable, or irreducible judgment call).
- [ ] Claims restating code or existing checks were deleted, and multi-file byte counts were recorded.
- [ ] Mechanically enforceable claims were handed off directly to `encode-guardrails` (standalone) or returned as structured handoff items (`/tidy`).
- [ ] No operational, runtime, or security guardrail was removed without verified enforcement.
