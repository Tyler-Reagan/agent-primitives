---
name: prune-dead-code
description: Removes factual dead code, unused symbols, unreachable branches, superseded internal shims, dead test fixtures, and orphaned or duplicate test cases across production and test files, migrating internal callers in the same wave. Use when subtracting unused code or dead tests from a diff, branch, or path, or in the Tidy phase (/tidy).
license: MIT
metadata:
  author: Tyler Reagan (https://github.com/Tyler-Reagan), after Lauren Tan (pstack/principle-subtract-before-you-add & principle-migrate-callers-then-delete-legacy-apis)
---

# Prune Dead Code

## Overview

Building or refactoring a feature leaves behind unreachable branches, unused imports or helpers, transitional compatibility wrappers, dead test fixtures, and orphaned tests for deleted internals. Default to factual, reference-verified subtraction across both production and test files before higher-inference passes run.

## When to Use

- In the Tidy phase (`/tidy`) right after building, before boundary hardening, code simplification, or behavioral test auditing.
- After a refactor or internal API change that left behind old helpers, re-exports, compatibility shims, unused test fixtures, or orphaned tests.
- When a diff contains unused imports, variables, parameters, exports, unreachable branches, dead feature flags, skipped/unreachable tests, or exact duplicate test cases.
- Not for deleting public/external APIs that external callers depend on without an approved deprecation plan, not for deleting comments or suppressions (use `unslop-comments`), and not for behavioral test-contract judgment (use `simplify-tests`).

## Scope

Default to the current diff against the default branch, plus uncommitted changes, and the production and test modules directly touched by those edits. Do not run repo-wide dead-code sweeps unless the user asks.

## Process

1. **Inventory factual subtraction candidates in scope (production and test files).** Scan every modified and added file in the diff for:
   - **Production dead code:** unused imports, variables, parameters, local helpers, private methods, unreferenced internal exports, unreachable branches, redundant fallback paths, dead feature flags, and empty or passthrough stub files/references with no novel content.
   - **Superseded internal shims:** legacy internal APIs, adapter shims, or transitional aliases preserved alongside a replacement introduced in this change.
   - **Dead test code:** unused test fixtures, dead helper factories, orphaned tests targeting deleted internal APIs, skipped or unreachable tests, and exact duplicate test cases.
2. **Verify before deleting (Chesterton's Fence).** For every candidate symbol or path, search the repository for all references (including dynamic imports, reflection, config files, scripts, and tests). Confirm whether external consumers depend on it. Never delete code you have not verified is unused or superseded.
3. **Migrate internal callers, then delete legacy APIs in the same wave.** When the change introduced a new internal API and no external consumers depend on backward compatibility:
   - Migrate remaining internal callers to the new API (when within scope or clearly part of the change).
   - Delete the old API, compatibility shim, and re-export immediately instead of preserving a fallback layer.
   - Delete orphaned tests that only protected the removed internal API.
4. **Delete factual dead code cleanly.** Remove unused symbols, unreachable branches, dead test fixtures, skipped/unreachable tests, exact duplicate cases, and stub references without altering observable behavior of live paths.
5. **Verify when standalone.** When run standalone, run the project's typecheck or build command (when available) to confirm no broken references remain. Inside `/tidy`, skip redundant build/test runs here and let `/test` run the full suite once all tidy passes settle.
6. **Report concisely.** List deleted production and test items, any internal callers migrated, and any suspected dead code left untouched because its usage was out of scope or ambiguous.

## Common Rationalizations

| Rationalization | Reality |
|---|---|
| "Keep the old helper as a fallback just in case." | Compatibility shims for internal APIs double the surface area, confuse future readers, and never get deleted later. |
| "Leave the unused test fixture; another test might need it." | Dead fixtures and orphaned helper factories rot silently and obscure what live tests actually depend on. Delete them. |
| "This unused export might be useful in a future task." | Speculative surface area is maintenance cost today with zero proven value. Delete it; re-add it when needed. |
| "It's harmless to leave an unused parameter, branch, or skipped test." | Dead paths mislead readers into thinking a state is reachable and bloat test and review effort. |

## Red Flags

- Preserving a compatibility wrapper for an internal API with no external callers.
- Deleting an exported symbol without searching the whole repository for references first (including dynamic imports, reflection, and configs).
- Deleting or rewriting live behavioral tests based on design judgment instead of leaving behavioral contract auditing to `simplify-tests`.
- Expanding a scoped cleanup into an unrelated repo-wide deletion spree.

## Verification

- [ ] Every deleted symbol, fixture, or test was checked for references across the repository first.
- [ ] No unused imports, dead local helpers, unreachable branches, unused test fixtures, skipped/unreachable tests, or exact duplicate test cases remain in the diff.
- [ ] Any internal compatibility shim introduced or orphaned by the change is removed (or explicitly reported if callers are out of scope).
- [ ] When run standalone, typecheck/build passes after deletions (or not-run reason is stated); inside `/tidy`, verification defers to `/test`.
