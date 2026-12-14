---
name: no-prose
description: Audits unstructured agent-facing prose in instructions, rules, and skills, replaces mechanically enforceable claims with types, lints, or tests, and prunes dead text. Use when auditing or trimming AGENTS.md, CLAUDE.md, rules, skills, or agent-facing docs, or in the Tidy phase (/tidy) when agent instructions changed.
license: MIT
metadata:
  author: Tyler Reagan (https://github.com/Tyler-Reagan), after Lauren Tan (pstack/no-prose & principle-encode-lessons-in-structure)
---

# No Prose

## Overview

Unstructured agent-facing prose bloats context windows and goes stale silently because nothing fails when an agent skips a sentence. Audit agent instructions claim by claim: delete prose that restates code, replace mechanically enforceable rules with executable checks, and keep only concise judgment calls that earn their space.

## When to Use

- In the Tidy phase (`/tidy`) whenever the diff adds or modifies `AGENTS.md`, `CLAUDE.md`, rules files, skill files, or architecture/process docs written for agents.
- When agent instruction files have grown long, repetitive, or full of rules that a linter, type, or test could enforce directly.
- Not for deleting operational, runtime, or security guardrails before real enforcing code exists and passes verification.

## Scope

Defaults to the agent-facing files modified in the current diff (when invoked from `/tidy`), or the repository root / paths the user named (when invoked directly).

## Process

1. **Inventory and classify.** List every unstructured agent-facing file in scope (`AGENTS.md`, `CLAUDE.md`, rules folders, `skills/**`, agent-facing architecture or spec docs). For multi-file audits, record each file's byte size before and after edits. Classify each individual claim (rather than whole files) into one of three buckets:
   - **Restates code or types** (already obvious from the codebase, package scripts, or existing compiler/lint checks).
   - **Mechanically enforceable** (a type, typed API, lint rule, validation script, or test could catch violations automatically).
   - **Irreducible judgment call** (taste, policy, operational guardrail, or process sequencing no static check can express).
2. **Delete dead prose and enforce what can be enforced.**
   - Delete every claim that restates code, types, scripts, or rules an existing linter or validator already checks.
   - For mechanically enforceable claims in scope, convert them into types, typed APIs, lints whose error message names the fix, or tests. Verify each new check fails on a real violation, then delete the replaced prose completely; never leave duplicate prose beside the check.
   - Never delete an operational, runtime, or security guardrail based on a speculative sketch for code you did not inspect or edit. Keep policy and risk guardrails until real enforcing code exists and passes verification.
   - Shrink always-on root files (`AGENTS.md`, `CLAUDE.md`) to concise survivors that checks cannot catch. Keep task-specific judgment calls in on-demand skills or path-scoped rules instead of root files.
3. **Stop early when nothing remains to justify.** If zero prose survives Step 2, or if you audited a single short file whose only survivors are concise unencodable guardrails, stop here and reply concisely. When auditing multiple docs and surviving prose still needs proof, note the option to run a blinded ablation check.
4. **Optional blinded ablation on surviving prose (when requested or for large instruction suites).**
   - Pick 1 or 2 representative real tasks with an objective rubric and automated probe tests.
   - Pre-register the prune rule before running (for example: drop the larger text set unless its median beats the smaller set by a clear margin with no probe regressions).
   - Run fresh isolated replicates across conditions (full instructions vs. domain-only vs. minimal root instructions) on clean commits differing only in the text under test.
   - Inspect raw transcripts for actual file opens and cross-run leaks, grade blinded diffs/artifacts, delete any doc or rule that fails the prune rule, and encode recurring failures into checks instead of adding prose.
5. **Report concisely.** List audited files, byte counts before/after (for multi-file audits), deleted claims, checks added (with proof they fail on a violation), and surviving irreducible guardrails.

## Common Rationalizations

| Rationalization | Reality |
|---|---|
| "Keeping the prose next to the new lint check reinforces it." | Duplicate prose rots when the check evolves and wastes context tokens on every turn. Delete the prose once the check enforces it. |
| "It's faster to add a sentence to `AGENTS.md` than write a check." | Sentences are suggestions that agents skip under load; checks fail loudly every time. |
| "This rule feels important, even if the compiler already checks it." | If the compiler or validator already rejects violations, the sentence adds zero safety. |

## Red Flags

- Deleting a security, operational, or policy guardrail without verified enforcing code in place.
- Leaving duplicate prose after adding a lint, type, or test for the same rule.
- Moving task-specific judgment calls into always-on root files (`AGENTS.md`, `CLAUDE.md`).
- Adding a new check without proving it fails on a real violation.

## Verification

- [ ] Every claim in scope was classified (restates code, mechanically enforceable, or irreducible judgment call).
- [ ] Claims restating code/checks were deleted.
- [ ] Any new check added to replace prose was proven to fail on a violation, and its prose duplicate was removed.
- [ ] No operational or security guardrail was removed without verified enforcement.
