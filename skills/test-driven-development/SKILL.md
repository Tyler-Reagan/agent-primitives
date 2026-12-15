---
name: test-driven-development
description: Drives implementation through failing behavioral tests written before production code, proportioning unit, integration, and end-to-end coverage around public interfaces. Use when implementing new logic, changing observable behavior, fixing bugs that need regression coverage, or in the Build phase (/build) when tasks require new tests.
license: MIT
metadata:
  author: Tyler Reagan (https://github.com/Tyler-Reagan), after Addy Osmani and Lauren Tan (pstack/tdd)
---

# Test-Driven Development

## Overview

Write the behavioral test before the production code so every requirement is proven by a real
failure first and every behavior that matters stays protected. This skill governs creating tests
during implementation, keeping test suites fast, readable, and coupled to public interfaces rather
than private plumbing.

## When to Use

- Implementing new business logic, domain rules, state transitions, or public APIs.
- Changing existing observable behavior or fixing a bug where a failing test can prove the defect first.
- In `/build` when `build-from-plan` names `test-driven-development` for the plan's tasks.
- **Not for:** post-build test-suite auditing or pruning (`simplify-tests` in `/tidy`), independent
  full-suite acceptance verification (`run-checks` in `/test`), or trivial static edits (docs,
  formatting, pure config without behavioral logic).

## Process

1. **Choose the right test level (test pyramid).** Prefer fast, isolated unit tests for pure logic
   and edge cases; use focused integration tests for component boundaries, persistence, or I/O
   contracts; reserve end-to-end tests for critical user journeys. Apply the **Beyoncé Rule**: if
   you care whether a behavior keeps working, put a test on it.
2. **Red — write one failing behavioral test first.**
   - Drive the code through its public interface (functions, HTTP endpoints, CLI commands, UI
     events) with concrete inputs and requirements-derived expectations.
   - Do not assert private helpers, internal call order, or mock-wiring details.
   - Run the test and confirm it fails **for the expected reason** (missing behavior or reproduced
     bug — not a syntax error, broken import, or misconfigured fixture).
3. **Green — write the minimal production code to pass.**
   - Implement only what is needed to make the failing test pass. Resist adding speculative
     branches, flags, or abstractions not yet demanded by a test.
   - Re-run the new test and any affected nearby tests; confirm they pass with real command output.
4. **Refactor — clean up while green.**
   - Improve naming, clarity, and structure in both production code and tests without changing
     observable behavior.
   - Prefer **DAMP over DRY** in test files: Descriptive And Meaningful Phrases beat clever shared
     helpers that obscure setup, inputs, and assertions. A reader should understand each test case
     in isolation.
   - Re-run the affected tests after refactoring to confirm everything stays green.
5. **Repeat per behavioral increment.** Add the next boundary condition, error case, or requirement
   as its own Red -> Green -> Refactor cycle until the current plan slice is complete.

## Common Rationalizations

| Rationalization | Reality |
|---|---|
| "I'll write the implementation first and add tests right after." | Tests written after the fact mirror what the code does rather than what it should do, and often never prove they can fail. |
| "I don't need to run the failing test — I can tell it fails." | Running the Red step proves the test actually exercises the code path and fails for the right reason. |
| "I'll extract a shared test builder/loop to keep the test file DRY." | Over-abstracted tests hide what is being tested and break silently. Favor DAMP, self-contained cases. |
| "Mocking internal helpers makes unit tests faster." | Mocking internals pins tests to today's private structure. Test observable outputs and real boundaries instead. |
| "This edge case is obvious, no test needed." | Beyoncé Rule: if a regression there would matter, put a test on it now while context is fresh. |

## Red Flags

- Production logic written before a failing test exists for that behavior.
- Skipping the Red test run or accepting a failure caused by a setup/compile error as a valid Red step.
- Tests importing private helpers or asserting internal call counts instead of public outputs and external effects.
- Heavy test abstractions that force the reader to jump across helpers to see inputs and expected results.
- Using this skill to prune existing test suites (use `simplify-tests` in `/tidy`) or skipping `/test` (`run-checks`) afterward.

## Verification

- [ ] Every new or changed behavior in scope had a failing behavioral test observed before the production change.
- [ ] Tests exercise public interfaces, follow test-pyramid proportioning, and remain readable in isolation (DAMP over DRY).
- [ ] Every Green and Refactor step ended with real passing test output for the affected suite.
