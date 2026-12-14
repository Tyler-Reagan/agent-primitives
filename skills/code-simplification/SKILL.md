---
name: code-simplification
description: Simplifies recently changed code for clarity and low reader load without changing observable behavior, flattening nesting, collapsing pass-through wrappers, and removing introduced duplication. Use when simplifying or cleaning up working code in a diff, branch, or path, or in the Tidy phase (/tidy).
license: MIT
metadata:
  author: Tyler Reagan (https://github.com/Tyler-Reagan), after Addy Osmani (agent-skills/code-simplification) and Lauren Tan (pstack/principle-minimize-reader-load & principle-laziness-protocol)
---

# Code Simplification

## Overview

Simplify recently changed code so a new reader understands it faster while preserving exact observable behavior. Simplicity is comprehension speed, not line count. Measure reader load along two axes: layers to trace between question and answer, and hidden or mutable state held in the reader's head.

## When to Use

- In the Tidy phase (`/tidy`) after comments, dead code, and boundary/type slop are cleaned up.
- When working code feels heavier than necessary: deep nesting, long functions, unclear names, pass-through wrappers, wide mutable state, or duplicated logic introduced by the change.
- Not when code is already clean and readable, not before you understand what it does, and not when a "simpler" version would regress a performance-critical path.

## Scope

Default to recently modified code (the diff against the default branch, plus uncommitted changes). Do not run drive-by refactors on unrelated files unless explicitly asked.

## Principles

1. **Preserve behavior exactly.** Same outputs, side effects, ordering, and error behavior for every input. If you are not sure a simplification preserves behavior, do not make it.
2. **Follow project conventions.** Read neighboring code and project conventions (import order, declaration style, naming, error patterns). Simplification that breaks consistency is churn.
3. **Prefer clarity over cleverness.** A clear `if`/early-return chain beats a dense nested ternary or chained `reduce`.
4. **Minimize reader load.** Can a reader answer "where does X come from?" and "what can change X?" in under 30 seconds? Cut indirection layers and shrink state scope until the answer is yes.
5. **Maintain balance.** Do not inline a helper that gave an important concept a name, do not merge unrelated logic, and do not optimize for line count at the expense of readability.

## Process

1. **Understand before touching (Chesterton's Fence).** Before restructuring or removing anything non-obvious, confirm its responsibility, callers, edge cases, and (via git blame if existing code) why it was written that way.
2. **Scan the diff for concrete simplification signals:**
   - **Control flow & structure:** Deep nesting (3+ levels → guard clauses / early returns), long multi-responsibility functions (split into focused helpers), nested ternaries (replace with `if`/`switch`/lookup map), boolean parameter flags (options object or separate functions), repeated conditionals (extract a named predicate).
   - **Reader load & indirection:** Wrappers with one caller, adapters with no second implementation, pass-through methods (collapse/inline them); mutable state held wider than needed (prefer return values over mutation, locals over fields, derived values over synchronized state).
   - **Consolidation & laziness:** Same decision repeated in several places (compute once behind one source of truth and pass the result); duplicated logic introduced in the diff (extract a shared helper); over-engineered speculative patterns (factory-for-a-factory, strategy-with-one-strategy → direct code).
   - **Naming & conventions:** Generic names (`data`, `result`, `temp`, `item`) → domain names; misleading names (`get*` that mutates) → accurate names; style inconsistent with the surrounding file → align with the file.
3. **Apply changes incrementally.** Make one focused simplification at a time. Keep diffs reviewable. If a refactoring would touch 500+ lines mechanically, pause and prefer a scripted transform or ask the user rather than hand-editing.
4. **Compare before and after.** Step back and check the whole diff:
   - Is every changed block genuinely easier to read than before?
   - Did any change introduce a pattern inconsistent with the codebase?
   - If a simplification made the code harder to follow or review, revert it.
5. **Report concisely.** List the concrete simplifications made and any intentional non-changes (e.g., kept abstraction for a real reason).

## Common Rationalizations

| Rationalization | Reality |
|---|---|
| "It works, no need to touch it." | Working code that is hard to read wastes time in `/test`, `/review`, and every future edit. |
| "Fewer lines is always simpler." | A one-line nested ternary is harder to parse than five clear lines with guard clauses. |
| "I'll simplify this nearby untouched function too." | Drive-by refactors bloat the diff and risk unrelated regressions. Stay in scope. |
| "This single-caller wrapper might be useful later." | Speculative layers increase reader load today for an imaginary tomorrow. Collapse it; extract when a second caller arrives. |

## Red Flags

- A simplification that requires rewriting behavior tests to pass (you changed behavior).
- "Simplified" code that is denser or harder to trace than the original.
- Renaming symbols to personal preference rather than matching codebase conventions.
- Refactoring untouched files outside the current diff without being asked.

## Verification

- [ ] Every edit preserves observable behavior, side effects, and error handling.
- [ ] All changes stay strictly within the diff's scope and match surrounding project conventions.
- [ ] Nesting, reader-load layers, and introduced duplication are reduced without over-inlining meaningful helpers.
- [ ] Build/lint/tests still pass after the pass (or are handed directly to `/test`).
