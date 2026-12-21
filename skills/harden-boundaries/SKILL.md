---
name: harden-boundaries
description: Moves validation to real system boundaries, drops redundant internal guards, and parses boundary data into explicit domain types. Use when auditing defensive checks, error handling, or loose types in a diff, or in /tidy.
license: MIT
metadata:
  author: Tyler Reagan (https://github.com/Tyler-Reagan), after Lauren Tan (pstack/principle-boundary-discipline & principle-type-system-discipline)
---

# Harden Boundaries

## Overview

AI-built code commonly over-guards trusted internal codepaths (redundant null checks, defensive `try/catch` blocks, repeated validation) while letting raw transport shapes leak inward. Apply two tests to the diff: classify every guard as boundary or internal, and parse once at real boundaries into explicit domain types.

## When to Use

- In the Tidy phase (`/tidy`) on any changed production code before `simplify-code` (removing redundant internal guards flattens control flow first).
- When a diff introduces defensive `try/catch` blocks, null/undefined checks on already-typed internal values, or repeated validation across callers and callees.
- When raw transport/framework shapes, hand-rolled duplicate models, or unchecked variant cases cross a boundary.
- Not for stripping legitimate error handling or input validation at actual external boundaries.

## Scope

Default to the current diff against the default branch, plus uncommitted changes.

## Process

1. **Audit every guard and `try/catch` in the diff.** For each validation check, null/type guard, fallback default, or `try/catch` block added or modified, ask:
   - *Is this data crossing a system boundary right now?* (CLI args, config files, env vars, HTTP/RPC payloads, network I/O, database rows, third-party API responses, user input.)
   - **If yes:** keep it, and parse raw data into a typed domain shape right at the boundary instead of leaking raw transport/framework types inward.
   - **If no (internal, already-validated codepath):** remove the redundant guard, abnormal `try/catch`, or defensive fallback that masks bugs or contradicts surrounding codebase conventions.
2. **Design domain types behind boundaries.** Derive types from authoritative schemas (`.proto`, OpenAPI, DB schema, Zod/JSON Schema) instead of duplicating them by hand; use distinct domain types where shared primitive meanings risk mix-ups; exhaust variants (e.g., `switch` / pattern matching) instead of silently swallowing unknown cases with a catch-all default.
3. **Keep business logic pure where practical.** If a changed function mixes framework/transport glue with core logic, check whether the core logic can stay a pure function called by a thin boundary shell without widening scope.
4. **Verify types when standalone.** When run standalone, run the project's typechecker / compiler (when available) to confirm zero new type errors or swallowed failures. Inside `/tidy`, skip redundant full-suite runs here; the caller or external builder verifies the full suite once all tidy passes settle.
5. **Report concisely.** Summarize which redundant internal guards were removed, which boundary validations were kept or tightened, and which domain types or schema derivations changed.

## Common Rationalizations

| Rationalization | Reality |
|---|---|
| "An extra null check or `try/catch` can't hurt." | Silent fallbacks on impossible internal states hide real bugs, inflate branching, and rot tests. |
| "I should validate inputs in every helper to be safe." | Re-validating inside trusted layers spreads boundary logic everywhere; parse once at the boundary and trust the type inside. |
| "The surrounding file uses loose types, so I'll leave mine loose." | Match project conventions, not laziness. Tighten the types on the lines you introduced without refactoring unrelated code. |

## Red Flags

- Removing error handling or validation at a real external boundary (CLI, network, config, user input, external API).
- Leaving a `try/catch` that swallows errors silently or logs-and-returns a fake default on an internal call.
- Rewriting unrelated files to "fix all types in the repo" instead of staying scoped to the diff.

## Verification

- [ ] Every surviving guard or `try/catch` in the diff sits at a real system boundary or matches an explicit error-recovery requirement.
- [ ] Boundary data is parsed into explicit domain types; no hand-rolled duplicate of an authoritative schema remains in the diff.
- [ ] When run standalone, typecheck passes with no new warnings or errors (or not-run reason is stated); inside `/tidy`, full-suite verification defers to the caller or external builder.
