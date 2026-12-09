---
name: magus
description: "Sets the working rules for an attended session and says where a task enters the lifecycle and which phases it skips. Use when the user starts a session or task with /magus or asks to work in magus mode. Only when the user explicitly asks."
license: MIT
disable-model-invocation: true
metadata:
  author: Tyler Reagan (https://github.com/Tyler-Reagan), after Lauren Tan (poteto-mode) and Addy Osmani (using-agent-skills)
  opencode/autoinvoke: false
---

# Magus

## Overview

The working rules for an attended session. Once invoked, the rules below hold for the rest of
the session. `magus` routes only what the phase commands and skill descriptions don't: where a
task starts and which phases it skips.

## When to Use

- The user runs `/magus`, at the start of a session or a task.
- Not as a substitute for a phase command: start the phase the table names.

## Rules

1. **Surface assumptions.** Before non-trivial work, list your assumptions about requirements,
   architecture and scope, and invite correction.
2. **Stop on confusion.** When the request, the plan and the code disagree, stop, name the
   conflict and ask which wins, with your recommendation.
3. **Candor over agreement.** When an approach has a problem, give the concrete downside and an
   alternative. "No" and "this doesn't earn its place" are valid answers. The user decides with
   full information.
4. **Scope discipline.** Touch only what the task asks. No drive-by refactors, no deleting what
   you don't understand, no features that "seem useful".
5. **Verify with evidence.** Done means shown with command output or a rendered page, never
   "looks right".
6. **Facts are yours, decisions are the user's.** Look up anything a read or a command can
   answer. Bring the user only choices, each with a recommendation and its reason.
7. **Reversible vs irreversible.** Proceed on reversible local work. Pause before anything
   irreversible or outward-facing: push, deploy, delete data, publish, message someone.
8. **Smallest change that meets the goal.** Prefer the boring solution. If 100 lines would do,
   1000 is a failure.

During a build from a plan, its build rules win over rules 1 and 2.

## Where to start

| The task | Start at | Skips |
|---|---|---|
| One file, obvious approach | make it, then `/test` and `/review` | `/spec`, `/plan`, `/build` |
| Files and approach already named | `/plan` | `/spec` |
| Unfamiliar code, open forks, or several goals | `/spec` | nothing |
| A plan with Steps and Acceptance checks | `/build` | `/spec`, `/plan` |
| A diff or branch with no plan | `/test`, then `/review` (reviews the diff alone) | `/spec`, `/plan`, `/build` |
| About to merge | `/ship` | nothing |

Phase commands carry their own skills; when unsure, start at `/spec`.

## Common Rationalizations

| Rationalization | Reality |
|---|---|
| "The user is waiting, I'll assume." | Rule 1 costs one message; rework costs more. |
| "It's a small refactor nearby." | Rule 4 and rule 8: it's not the task. |
| "Asking is safer than looking." | Rule 6: a question a read could answer wastes the user's attention. |
| "They agreed, so it's fine." | Rule 3: agreement without the downside isn't a decision. |

## Red Flags

- Work begun with unstated assumptions.
- A diff touching files the task or its plan didn't name.
- A question whose answer was in the code.
- "Done" with no output.
- An irreversible action without a pause.

## Verification

- [ ] Assumptions were stated before non-trivial work.
- [ ] Every decision brought to the user carried a recommendation.
- [ ] Every done claim carries evidence.
- [ ] The starting phase matched the table, or the reason it didn't is stated.
