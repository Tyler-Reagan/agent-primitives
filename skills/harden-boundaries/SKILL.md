---
name: harden-boundaries
description: Removes redundant internal defensive guards and try/catch blocks while concentrating validation at real system boundaries, and eliminates type escapes such as any casts and blind assertions introduced in a change. Use when auditing defensive checks, error handling, or sloppy types in a diff, branch, or path, or in the Tidy phase (/tidy).
license: MIT
metadata:
  author: Tyler Reagan (https://github.com/Tyler-Reagan), after Lauren Tan (pstack/principle-boundary-discipline & principle-type-system-discipline)
---

# Harden Boundaries

## Overview

AI-built code commonly over-guards trusted internal codepaths (redundant null checks, defensive `try/catch` blocks, repeated validation) while cutting corners on types (`any`, blind casts, unvalidated external shapes). Apply two tests to the diff: parse once at real system boundaries, and let the type system enforce invariants inside.

## When to Use

- In the Tidy phase (`/tidy`) on any changed production code before `simplify-code` (removing redundant internal guards flattens control flow first).
- When a diff introduces defensive `try/catch` blocks, null/undefined checks on already-typed internal values, or repeated validation across callers and callees.
- When a diff introduces `any`, `as unknown as`, non-null assertions (`!`), or loose string/primitive plumbing to get past the compiler.
- Not for stripping legitimate error handling or input validation at actual external boundaries.

## Scope

Default to the current diff against the default branch, plus uncommitted changes.

## Process

1. **Audit every guard and `try/catch` in the diff.** For each validation check, null/type guard, fallback default, or `try/catch` block added or modified, ask:
   - *Is this data crossing a system boundary right now?* (CLI args, config files, env vars, HTTP/RPC payloads, network I/O, database rows, third-party API responses, user input.)
   - **If yes:** keep it, and ensure raw data is parsed into a typed domain shape right at the boundary instead of leaking raw transport/framework types inward.
   - **If no (internal, already-validated codepath):** remove the redundant guard, abnormal `try/catch`, or defensive fallback that masks bugs or contradicts surrounding codebase conventions.
2. **Audit every type escape in the diff.** Scan for `any`, blind casts (`as T`, `as unknown as T`), unsafe non-null assertions, unchecked dict/JSON indexing, and hand-rolled duplicate types where an authoritative schema exists:
   - Replace `any` and blind casts with proper narrowing, generics, discriminated unions, or boundary parsers.
   - Exhaust variants (e.g., exhaustive `switch` / pattern matching) instead of silently swallowing unknown cases with a catch-all default.
   - Where two parameters share a primitive type (`string`, `number`) with distinct meanings and risk mix-ups in new code, use distinct domain types or named parameter shapes where consistent with the codebase.
   - Derive types from authoritative schemas (`.proto`, OpenAPI, DB schema, Zod/JSON Schema) instead of duplicating them by hand.
3. **Keep business logic pure where practical.** If a changed function mixes framework/transport glue with core logic, check whether the core logic can stay a pure function called by a thin boundary shell without widening scope.
4. **Verify types when standalone.** When run standalone, run the project's typechecker / compiler (when available) to confirm zero new type errors or swallowed failures. Inside `/tidy`, skip redundant full-suite runs here and let `/test` verify the full suite once all tidy passes settle.
5. **Report concisely.** Summarize which redundant internal guards were removed, which boundary validations were kept or tightened, and which type escapes were eliminated.

## Common Rationalizations

| Rationalization | Reality |
|---|---|
| "An extra null check or `try/catch` can't hurt." | Silent fallbacks on impossible internal states hide real bugs, inflate branching, and rot tests. |
| "`as any` is just in one small place." | Every type escape punches a hole in compiler guarantees and gets copied by the next change. |
| "I should validate inputs in every helper to be safe." | Re-validating inside trusted layers spreads boundary logic everywhere; parse once at the boundary and trust the type inside. |
| "The surrounding file uses loose types, so I'll leave my `any`." | Match project conventions, not laziness. Tighten types in the lines you introduced without refactoring unrelated code. |

## Red Flags

- Removing error handling or validation at a real external boundary (CLI, network, config, user input, external API).
- Leaving a `try/catch` that swallows errors silently or logs-and-returns a fake default on an internal call.
- Replacing one type escape (`any`) with another (`as unknown as Foo` or a suppression comment).
- Rewriting unrelated files to "fix all types in the repo" instead of staying scoped to the diff.

## Verification

- [ ] Every surviving guard or `try/catch` in the diff sits at a real system boundary or matches an explicit error-recovery requirement.
- [ ] Zero newly introduced `any` casts or blind type assertions remain in the diff (or any unavoidable boundary cast is narrowly isolated and explained).
- [ ] When run standalone, typecheck passes with no new warnings or errors (or not-run reason is stated); inside `/tidy`, full-suite verification defers to `/test`.
