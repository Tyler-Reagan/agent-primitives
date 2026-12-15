---
name: simplify-tests
description: Audits live tests against observable public behavior using a fresh read-only review pass, rewriting brittle implementation-pinned assertions, collapsing redundant equivalence classes, and removing mock-wiring tautologies without editing production code. Use when auditing or simplifying live tests in a diff, branch, or path, or in the Tidy phase (/tidy) after production code settles.
license: MIT
metadata:
  author: Tyler Reagan (https://github.com/Tyler-Reagan), after Lauren Tan (pstack/principle-test-behavior-not-implementation)
---

# Simplify Tests

## Overview

A test is a claim about what users of the code can observe through its public interface: return values, errors, state they can read back, and effects on outside systems. Private helpers, internal call order, and intermediate data are implementation. Audit live test files against the public contract after production code settles so `/test` verifies real behavior rather than rubber-stamping brittle plumbing.

## When to Use

- In the Tidy phase (`/tidy`) last, after production code has settled and `prune-dead-code` has already removed dead fixtures, orphaned tests for deleted internals, skipped tests, and exact duplicates.
- Standalone on any diff, branch, or test suite that has accumulated excessive mocks, implementation-pinned assertions, or redundant equivalence-class cases.
- Not for deleting factual dead fixtures or orphaned-internal tests (use `prune-dead-code`), not for deleting legitimate regression or boundary tests, and never for editing production code.

## Scope

Audit every live test file added or modified in the current diff against the default branch, plus uncommitted changes (or the test paths the user named). Read the corresponding production public interfaces for context, but **never edit production code**.

## Process

1. **Run a fresh read-only audit pass.** In a fresh read-only context (or on your own if unavailable), inspect the production public interfaces alongside the scoped test files. Because the fresh pass did not write the implementation, it sees only the public contract and flags tests that rely on private plumbing, mock wiring, or non-contract details.
2. **Apply the two-edit heuristic to every live test in scope.** Judge each test against two imagined edits:
   - **Edit 1: Break the behavior.** (Return a wrong value, skip or double an external side effect, raise the wrong error type.) If the test still passes, it proves nothing. Common culprits: loose assertions (`toBeDefined`, `toBeTruthy`), expected values computed by the code under test, assertions on mock data the test constructed itself, or over-mocked setups that bypass the code under test.
   - **Edit 2: Change the internals.** Keep every observable result identical (rename a private helper, reorder internal calls, change an internal data structure, reword a non-contract error message). If the test fails, it is pinned to implementation rather than behavior.
3. **Keep, rewrite, or delete each live test:**
   - **Keep** tests that catch Edit 1 and survive Edit 2.
   - **Rewrite** tests that guard real behavior through a brittle lens: drive the code through its public interface with concrete inputs, derive expected values from the requirement, assert what external boundaries receive rather than internal helper calls, and distinguish **contract errors** (types, codes, or messages callers depend on) from **non-contract error prose** (assert the type/code rather than exact wording).
   - **Collapse** redundant equivalence-class cases that exercise the exact same codepath with trivially varied inputs and no distinct boundary condition.
   - **Delete** tests that are pure tautologies or only mirror mock wiring.
4. **Enforce non-vacuity and respect the production-code boundary.**
   - Where a test checks "this never happens", verify it is paired with a case where it does happen so the assertion is non-vacuous.
   - **Never edit production code here.** If rewriting a test reveals an orphaned `@internal` test-only export or a missing production boundary seam needed for clean behavioral testing, leave production code untouched and flag the seam open in your report.
5. **Verify when standalone.** When run standalone, run the affected test files (when fast and local) to confirm the simplified suite runs cleanly and fails no legitimate cases. Inside `/tidy`, skip redundant full-suite runs here and hand straight to `/test`.
6. **Report concisely.** List tests deleted, tests rewritten from implementation-pinned to behavior-based, equivalence classes collapsed, any orphaned `@internal` or missing production boundary seams flagged open, and the surviving test count.

## Common Rationalizations

| Rationalization | Reality |
|---|---|
| "More tests means better coverage." | Tautological and mock-mirroring tests inflate line coverage while catching zero real bugs and slowing down every future refactor. |
| "Asserting internal helper calls verifies the implementation." | It locks refactoring to today's private structure. Assert observable outputs and external side effects instead. |
| "I'll tweak this production function to add a test seam while I'm here." | `simplify-tests` never edits production code. Flag the missing seam or orphaned `@internal` export open so production changes stay explicit. |
| "Asserting the exact error message string is thorough." | Unless callers or users depend on exact wording, assert the error type or code so copy improvements do not break tests. |

## Red Flags

- Editing production files during a `simplify-tests` pass.
- Tests whose assertions only verify mocks returned what the test told them to return.
- Tests importing private helpers or asserting internal call order when a public entrypoint exists.
- Multiple tests exercising the exact same codepath with trivially varied inputs and no distinct boundary condition.
- Deleting a real regression test instead of rewriting it against the public interface.

## Verification

- [ ] A fresh read-only audit pass inspected the production public interfaces alongside the scoped tests (or reason it was unavailable is noted).
- [ ] Every live test in scope was checked against both imagined edits (break behavior vs. change internals) and non-vacuity.
- [ ] Tautological, mock-wiring, and redundant equivalence-class tests were collapsed, rewritten, or deleted; zero production files were edited.
- [ ] Any orphaned `@internal` test seams or missing production boundary seams are reported open.
- [ ] When run standalone, surviving touched tests run and pass; inside `/tidy`, full verification defers to `/test`.
