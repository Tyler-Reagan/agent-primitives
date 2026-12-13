---
name: build-from-plan
description: Builds a task from its plan file alone, in a fresh context that never saw the planning conversation, with the builder keeping implementation notes and logging every deviation. Use when a plan is ready and the user says to build it, or in the Build phase (/build).
license: MIT
metadata:
  author: Tyler Reagan (https://github.com/Tyler-Reagan), after Thariq Shihipar
---

# Build from plan

## Overview

The builder gets the plan, not the conversation, so a gap in the plan surfaces as a logged
deviation instead of being filled from memory. You run the builder and read what it reports.

Plans live in `docs/plan-<slug>.md`, or at a path the user gives.

## When to Use

- A plan file with Steps and Acceptance checks exists and the user says to build it.
- Not without a plan: write one first (`write-plan`).

## Process

1. **Find the plan:** the path the user gave, else the `docs/plan-*.md` whose `task` matches the
   request. If several match, ask which. Say which in one line. If a decision has no default or a
   step has no verification, stop and ask the user: the builder can't.
2. **Start the builder in a fresh context** (a subagent or fresh session) given only the plan
   path, the notes path (`<plan>-notes.md`, next to the plan), and the build rules below — no
   conversation history. If no fresh context is available, do the work from the plan file alone.
3. **Several builders:** [references/parallel-build.md](references/parallel-build.md).
4. **When the report arrives,** read the notes, not only the report. A deviation that changes a
   decision goes back to the user as a question before Review.
5. **A builder that died** (rate limit, crash): check its commits and notes first, then finish
   the tail yourself rather than starting over.
6. **Hand on to Refine:** tidy the change first (`/tidy`), then run the acceptance checks
   yourself in Test (`/test` / `run-checks`); the builder's word isn't evidence.

### Build rules (paste into the builder's prompt)

- Read the whole plan first, then the files its steps say to read.
- Keep `<plan>-notes.md`: per step, the commit hash (if any) and one line; a "Deviations"
  section; the real output of every acceptance check. Thariq's prompt: "If you hit an edge case
  that forces you to deviate from the plan, pick the conservative option, log it under
  'Deviations', and keep going."
- A deviation that would change a decision in the plan: still take the conservative option, and
  mark it DECISION-CHANGING in the notes.
- Commit only as the plan says. Never push.
- A check you couldn't run is reported as not run, with why; never faked.

## Common Rationalizations

| Rationalization | Reality |
|---|---|
| "I'll build it here, I have all the context." | That context is what hides the plan's gaps. Build from the file. |
| "I'll summarize the discussion for the builder." | Then the plan is incomplete. Fix the plan, not the prompt. |
| "The builder says all checks pass." | Run them yourself in Test (`/test`). |
| "The deviation was small, no need to ask." | If it changes a decision, it's the user's. |

## Red Flags

- A builder prompt with conversation history or your own summary of it.
- No notes file, or a notes file without a Deviations section.
- A DECISION-CHANGING deviation not put to the user.
- A push, or commits the plan didn't ask for.

## Verification

- [ ] The builder's prompt was the plan path, the notes path and the build rules.
- [ ] The notes file has a log per step, Deviations, and pasted check output.
- [ ] Every DECISION-CHANGING deviation went to the user.
