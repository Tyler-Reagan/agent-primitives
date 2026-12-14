---
name: prune-dead-code
description: Removes dead code, unused symbols, commented-out blocks, redundant stubs, and throwaway legacy compatibility layers from a change, migrating internal callers so old APIs die in the same wave. Use when subtracting unused code or legacy shims from a diff, branch, or path, or in the Tidy phase (/tidy).
license: MIT
metadata:
  author: Tyler Reagan (https://github.com/Tyler-Reagan), after Lauren Tan (pstack/principle-subtract-before-you-add & principle-migrate-callers-then-delete-legacy-apis)
---

# Prune Dead Code

## Overview

Building a feature often leaves behind unreachable branches, unused imports or helpers, speculative hooks, and transitional compatibility wrappers. Default to subtraction: delete dead surface area and retire superseded internal APIs in the same wave before testing or reviewing.

## When to Use

- In the Tidy phase (`/tidy`) right after building, before simplifying live logic or running tests.
- After a refactor or internal API change that left behind old helpers, re-exports, or compatibility shims.
- When a diff contains unused imports, variables, parameters, types, feature flags, or commented-out code blocks.
- Not for deleting public/external APIs that external callers depend on without an approved deprecation plan.

## Scope

Default to the current diff against the default branch, plus uncommitted changes, and the modules directly touched by those edits. Do not run repo-wide dead-code sweeps unless the user asks.

## Process

1. **Inventory subtraction candidates in scope.** Scan every modified and added file in the diff for:
   - Unused imports, variables, parameters, local helpers, private methods, and unreferenced exports introduced or orphaned by the change.
   - Unreachable branches, redundant fallback paths, and dead feature flags.
   - Commented-out code blocks and empty or passthrough stub files/references with no novel content.
   - Legacy internal APIs, adapter shims, or transitional aliases preserved alongside a replacement introduced in this change.
2. **Verify before deleting (Chesterton's Fence).** For every candidate symbol or path, search the repository for all references (including dynamic imports, reflection, config files, scripts, and tests). Confirm whether external consumers depend on it. Never delete code you have not verified is unused or superseded.
3. **Migrate internal callers, then delete legacy APIs in the same wave.** When the change introduced a new internal API and no external consumers depend on backward compatibility:
   - Migrate remaining internal callers to the new API (when within scope or clearly part of the change).
   - Delete the old API, compatibility shim, and re-export immediately instead of preserving a fallback layer.
   - Delete or update tests that only protected the removed internal API.
4. **Delete dead code cleanly.** Remove unused symbols, unreachable branches, commented-out blocks, and stub references without altering observable behavior of live paths.
5. **Check the build.** Run the project's typecheck or build command (when available) to confirm no broken references remain.
6. **Report concisely.** List what was deleted, any internal callers migrated, and any suspected dead code left untouched because its usage was out of scope or ambiguous.

## Common Rationalizations

| Rationalization | Reality |
|---|---|
| "Keep the old helper as a fallback just in case." | Compatibility shims for internal APIs double the surface area, confuse future readers, and never get deleted later. |
| "Leave it commented out so we remember how it worked." | Git history remembers everything. Commented-out code is dead weight. |
| "This unused export might be useful in a future task." | Speculative surface area is maintenance cost today with zero proven value. Delete it; re-add it when needed. |
| "It's harmless to leave an unused parameter or branch." | Dead paths mislead readers into thinking a state is reachable and bloat test and review effort. |

## Red Flags

- Preserving a compatibility wrapper for an internal API with no external callers.
- Deleting an exported symbol without searching the whole repository for references first.
- Leaving commented-out code blocks behind in changed files.
- Expanding a scoped cleanup into an unrelated repo-wide deletion spree.

## Verification

- [ ] Every deleted symbol/path was checked for references across the repository first.
- [ ] No commented-out code blocks, unused imports, or dead local helpers remain in the diff.
- [ ] Any internal compatibility shim introduced or orphaned by the change is removed (or explicitly reported if callers are out of scope).
- [ ] Typecheck/build passes after deletions (or not-run reason is stated).
