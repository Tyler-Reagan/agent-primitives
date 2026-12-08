---
name: run-checks
description: Runs a change's rule-based checks (lint, build, tests) and its plan's acceptance checks, and reports the real output as evidence. Use when a build has finished and before review, when the user asks to verify or test a change, or in the Verify phase (/test).
license: MIT
metadata:
  author: Tyler Reagan (https://github.com/Tyler-Reagan)
---

# Run checks

## Overview

Rule-based checks come before any judgment: a review of code that doesn't build is wasted. Run
them yourself; a builder's "all checks pass" is a claim, the command output is the evidence.

Capability names (`plan-dir`, `goal-loop`, `ask-user`) mean what the agent-primitives rule says
for this harness; without the rule, use the defaults in brackets.

## When to Use

- A build from a plan just finished, or any change is about to be reviewed.
- The user asks to verify, test or check a change.
- Not to write new tests for a feature: that's the build's job, in the plan's steps.

## Process

1. **Collect the checks.** The plan's Acceptance checks (the path given, else the newest plan in
   `plan-dir` [`<workspace>/agent-pages/`] whose task matches the change), plus the project's own
   lint, build and test commands (`AGENTS.md`, `package.json`, `Makefile`, the CI config).
2. **Run each one yourself,** in the plan's order, from the repo root unless it says otherwise.
3. **Record the real output.** Paste it into `<plan>-notes.md` under "Acceptance checks" when the
   plan has notes; trim long output to the lines that show pass or fail, and say you trimmed.
4. **A check you can't run** (missing tool, needs a service, needs the user) is reported as not
   run, with why. Never mark it passed.
5. **On a failure,** find the cause before fixing. Fix what the plan already covers and re-run
   every check the fix could affect; log the fix in the notes. A fix that would change a decision
   goes to the user (`ask-user` [a plain question]) first.
6. **Loop.** When checks keep failing and they are crisp, offer `goal-loop` in one line with the
   checks as its objective; the user starts it. [None: list the failing checks and stop.]
7. **Report** a table: check, pass/fail/not run, and the line of output that shows it.

## Common Rationalizations

| Rationalization | Reality |
|---|---|
| "The builder already ran them." | Its word isn't evidence. Run them. |
| "This check is flaky, I'll count it as passing." | Report it as flaky with the output. The user decides. |
| "Only the tests matter." | Lint, build and the plan's own checks catch what tests miss. |
| "Close enough to the expected output." | Expected output is the bar. Say how it differs. |

## Red Flags

- "Pass" with no output behind it.
- A check skipped without saying so.
- A fix applied without re-running the checks it touches.
- A failing check edited to pass instead of the code.

## Verification

- [ ] Every acceptance check and project check has its real output in the report or notes.
- [ ] Every not-run check says why.
- [ ] After the last fix, all checks were re-run.
