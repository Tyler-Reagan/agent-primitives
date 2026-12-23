---
name: test-review
description: Reviews live tests in a diff against public behavior with a fresh read-only pass and rewrites or flags brittle ones. Use when spotting bloated, mock-heavy, or implementation-pinned tests in a diff.
license: MIT
metadata:
  author: Tyler Reagan (https://github.com/Tyler-Reagan), after Lauren Tan (pstack/principle-test-behavior-not-implementation)
---

# Test Review

## Overview

A test is a claim about what users of the code can observe through its public interface: return values, errors, state they can read back, and effects on outside systems. Private helpers, internal call order, and intermediate data are implementation. Review live tests in the diff against the public contract so the suite verifies real behavior rather than rubber-stamping brittle plumbing.

## When to Use

- When you spot bloated, mock-heavy, redundant, or implementation-pinned tests in a diff or branch before shipping.
- On a specific test file or directory that has accumulated brittle assertions or tautologies.
- Not for deleting legitimate regression or boundary tests, and never for editing production code.

## Scope

Default to every live test file added or modified in the current diff against the default branch, plus uncommitted changes, or the test paths the user named. Read the corresponding production public interfaces for context, but **never edit production code**.

## Process

1. **Inspect from the public contract.** In a fresh read-only pass (or reading only the production public interfaces alongside the scoped test files), flag tests that rely on private plumbing, mock wiring, or non-contract details.
2. **Apply the two-edit check to every live test in scope.** Judge each test against two imagined edits:
   - **Edit 1: Break the behavior.** (Return a wrong value, skip or double an external side effect, raise the wrong error type.) If the test still passes, it proves nothing. Common culprits: loose assertions (`toBeDefined`, `toBeTruthy`), expected values computed by the code under test, assertions on mock data the test constructed itself, or over-mocked setups that bypass the code under test.
   - **Edit 2: Change the internals.** Keep every observable result identical (rename a private helper, reorder internal calls, change an internal data structure, reword a non-contract error message). If the test fails, it is pinned to implementation rather than behavior.
3. **Keep, rewrite, collapse, or delete each live test:**
   - **Keep** tests that catch Edit 1 and survive Edit 2.
   - **Rewrite** tests that guard real behavior through a brittle lens: drive the code through its public interface with concrete inputs, derive expected values from the requirement, assert what external boundaries receive rather than internal helper calls, and distinguish **contract errors** (types, codes, or messages callers depend on) from **non-contract error prose** (assert the type/code rather than exact wording).
   - **Collapse** redundant equivalence-class cases that exercise the exact same codepath with trivially varied inputs and no distinct boundary condition.
   - **Delete** tests that are pure tautologies or only mirror mock wiring.
4. **Enforce non-vacuity and respect the production-code boundary.**
   - Where a test checks "this never happens", verify it is paired with a case where it does happen so the assertion is non-vacuous.
   - **Never edit production code here.** If rewriting a test reveals an orphaned `@internal` test-only export or a missing production boundary seam needed for clean behavioral testing, leave production code untouched and flag the seam open in your report.
5. **Verify.** Run the affected test files (when fast and local) to confirm the simplified suite runs cleanly and fails no legitimate cases.
6. **Report concisely.** List tests deleted, tests rewritten from implementation-pinned to behavior-based, equivalence classes collapsed, any orphaned `@internal` or missing production boundary seams flagged open, and the surviving test count.

## Common Rationalizations

| Rationalization | Reality |
|---|---|
| "More tests means better coverage." | Tautological and mock-mirroring tests inflate line coverage while catching zero real bugs and slowing down every future refactor. |
| "Asserting internal helper calls verifies the implementation." | It locks refactoring to today's private structure. Assert observable outputs and external side effects instead. |
| "I'll tweak this production function to add a test seam while I'm here." | `test-review` never edits production code. Flag the missing seam or orphaned `@internal` export open so production changes stay explicit. |
| "Asserting the exact error message string is thorough." | Unless callers or users depend on exact wording, assert the error type or code so copy improvements do not break tests. |

## Red Flags

- Editing production files during a `test-review` pass.
- Tests whose assertions only verify mocks returned what the test told them to return.
- Tests importing private helpers or asserting internal call order when a public entrypoint exists.
- Multiple tests exercising the exact same codepath with trivially varied inputs and no distinct boundary condition.
- Deleting a real regression test instead of rewriting it against the public interface.

## Verification

- [ ] Every live test in scope was checked against both imagined edits (break behavior vs. change internals) and non-vacuity.
- [ ] Tautological, mock-wiring, and redundant equivalence-class tests were collapsed, rewritten, or deleted; zero production files were edited.
- [ ] Any orphaned `@internal` test seams or missing production boundary seams are reported open.
- [ ] Surviving touched tests run and pass (or not-run reason is stated).
