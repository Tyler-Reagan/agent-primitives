---
name: debugging-and-error-recovery
description: Diagnoses broken builds, failing tests, and runtime bugs through a systematic stop-the-line root-cause loop ending in a regression test. Use when a build breaks, tests fail unexpectedly, a runtime defect needs fixing, or in the Build phase (/build) when investigating bugs or unexpected failures.
license: MIT
metadata:
  author: Tyler Reagan (https://github.com/Tyler-Reagan), after Addy Osmani and Lauren Tan (pstack/bug-fix)
---

# Debugging and Error Recovery

## Overview

When a build breaks, a test fails unexpectedly, or a bug surfaces, stop adding features and find
the real root cause before patching. This skill enforces a disciplined five-step loop —
**Reproduce -> Localize -> Reduce -> Fix -> Guard** — so fixes address the underlying defect rather
than masking symptoms.

## When to Use

- A build, typecheck, or test fails unexpectedly during implementation.
- Investigating and fixing a reported bug, regression, or runtime error.
- In `/build` when `build-from-plan` names `debugging-and-error-recovery` or when an unexpected
  failure hits during execution.
- **Not for:** independent post-tidy acceptance verification (`run-checks` in `/test`) or
  repo-wide structural guardrails across recurring mistake classes (`encode-guardrails` in `/tidy`,
  which inspects diffs and commits on its own with no cross-phase wiring required here).

## Process

**Stop-the-line rule:** The moment a build breaks or a test fails unexpectedly, halt new feature
work. Do not stack speculative edits on top of a broken state.

1. **Reproduce.** Run the exact failing command, test, or scenario and capture the real error
   message, stack trace, exit code, and environment/inputs. If it is intermittent, record the
   conditions and frequency before changing code.
2. **Localize.** Narrow the failure to the exact file, symbol, boundary, or recent change that
   produces the wrong state. Read the actual code and data flow (inputs, state transitions,
   external calls, recent diff); form an explicit hypothesis and test it rather than guessing.
3. **Reduce.** Strip away unrelated moving parts to isolate the smallest failing case — a minimal
   test, input, or command that fails deterministically and proves your root-cause hypothesis.
4. **Fix.** Change the root cause with the smallest clean edit that resolves the defect without
   weakening assertions, swallowing errors, or introducing workarounds. Re-run the reproduction
   case and confirm it now passes.
5. **Guard.** Write a focused regression test for the bug you just fixed (driving the public
   interface so it would have failed before your fix and passes after it). Run the regression test
   and affected suite to confirm everything passes with real output.

If a fix would contradict a settled decision in an active plan, stop, take the conservative option,
and record it as `DECISION-CHANGING` in `<plan>-notes.md` (or ask the user if working standalone).

## Common Rationalizations

| Rationalization | Reality |
|---|---|
| "Let me try one quick tweak and see if it passes." | Trial-and-error patching wastes time and often hides the real bug behind a second bug. Reproduce and localize first. |
| "The stack trace points here, so this line must be the bug." | Stack traces show where the failure surfaced, not always where the invalid state originated. Trace the data flow. |
| "I'll loosen the test assertion or catch the error to unblock the build." | Masking a failure breaks the safety net. Fix the root cause or verify whether the contract genuinely changed. |
| "It's a one-line fix; no regression test needed." | One-line bugs regress just as easily as large ones. Always close the loop with a Guard regression test. |

## Red Flags

- Editing production code before reproducing the failure and reading the real error output.
- Applying multiple speculative changes at once without isolating which one affected the failure.
- Silencing errors, skipping tests, or weakening assertions to make a red build appear green.
- Fixing a bug without adding a regression test (unless the failure was purely environmental or has no testable code path, which must be stated explicitly).

## Verification

- [ ] The failure was reproduced with real command output before editing code.
- [ ] Root cause was localized and verified on a minimal reproduction rather than patched by trial and error.
- [ ] The fix resolves the root cause and the reproduction now passes.
- [ ] A regression test (Guard) covers the fixed bug and passes alongside the affected test suite (or the reason none applies is stated explicitly).
