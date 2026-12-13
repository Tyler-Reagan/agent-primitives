---
name: trim-test-bloat
description: Audits added or modified tests against observable behavior, removing tautological assertions, brittle implementation-pinned tests, redundant cases, and dead fixtures before testing and review. Use when trimming test bloat in a diff, branch, or path, or in the Tidy phase (/tidy) when tests changed.
license: MIT
metadata:
  author: Tyler Reagan (https://github.com/Tyler-Reagan), after Lauren Tan (pstack/principle-test-behavior-not-implementation & principle-migrate-callers-then-delete-legacy-apis)
---

# Trim Test Bloat

## Overview

A test is a claim about what users of the code can observe through its public interface: return values, errors, state they can read back, and effects on outside systems. Private helpers, internal call order, and intermediate data are implementation. Trim bloated, brittle, and tautological tests in `/tidy` so `/test` verifies real behavior rather than rubber-stamping noise.

## When to Use

- In the Tidy phase (`/tidy`) whenever test files were added or modified in the diff.
- After an agent-driven build or refactor that generated excessive mocks, duplicate test cases, or tests asserting internal plumbing.
- Not for deleting legitimate regression tests, boundary checks, or edge-case tests that catch real behavioral failures.

## Scope

Audit every test file added or modified in the current diff against the default branch, plus uncommitted changes.

## Process

1. **Apply the two-edit test to every new or modified test.** Judge each test against two imagined edits:
   - **Edit 1 — Break the behavior** (return a wrong value, skip or double an external side effect, raise the wrong error type). If the test still passes, it proves nothing. Common culprits: loose assertions (`toBeDefined`, `toBeTruthy`), expected values computed by the code under test, assertions on mock data the test constructed itself, or over-mocked setups that bypass the code under test.
   - **Edit 2 — Change the internals** while keeping every observable result identical (rename a private helper, reorder internal calls, change an internal data structure, reword a non-contract error message). If the test fails, it is pinned to implementation rather than behavior.
2. **Keep, rewrite, or delete each test:**
   - **Keep** tests that catch Edit 1 and survive Edit 2.
   - **Rewrite** tests that guard real behavior through a brittle lens: drive the code through its public interface with concrete inputs, derive expected values from the requirement, assert what external boundaries receive rather than internal helper calls, and assert error types/codes callers branch on rather than exact prose.
   - **Delete** tests that are pure tautologies, redundant duplicates of another case in the same diff, tests that only mirror mock wiring, or tests left behind to protect deleted pre-refactor internals.
3. **Clean up test scaffolding.** Remove unused fixtures, dead helper factories, redundant setup/teardown code, and over-broad mocks left behind after pruning cases. Where a test checks "this never happens", verify it is paired with a case where it does happen so the assertion is non-vacuous.
4. **Verify surviving tests.** Run the affected test files (when fast and local) to confirm the trimmed suite runs cleanly and fails no legitimate cases.
5. **Report concisely.** List tests deleted, tests rewritten from implementation-pinned to behavior-based, redundant fixtures removed, and the surviving test count.

## Common Rationalizations

| Rationalization | Reality |
|---|---|
| "More tests means better coverage." | Tautological and mock-mirroring tests inflate line coverage while catching zero real bugs and slowing down every future refactor. |
| "Asserting internal helper calls verifies the implementation." | It locks refactoring to today's private structure. Assert observable outputs and external side effects instead. |
| "Deleting a generated test might drop an edge case." | Only delete when the case is redundant, vacuous, or pinned solely to dead internals; rewrite real edge cases to test observable behavior. |
| "Asserting the exact error message string is thorough." | Unless callers or users depend on exact wording, assert the error type or code so copy improvements do not break tests. |

## Red Flags

- Tests whose assertions only verify mocks returned what the test told them to return.
- Tests importing private helpers or asserting internal call order when a public entrypoint exists.
- Multiple tests exercising the exact same codepath with trivially varied inputs and no distinct boundary condition.
- Deleting a real regression test instead of rewriting it against the public interface.

## Verification

- [ ] Every added or modified test in the diff was checked against both imagined edits (break behavior vs. change internals).
- [ ] Tautological, duplicate, and purely implementation-pinned tests were rewritten or deleted.
- [ ] Unused test fixtures and dead mocks introduced by the diff were removed.
- [ ] Surviving touched tests run and pass (or are handed directly to `/test`).
