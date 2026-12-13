---
name: magus
description: Sets the working rules for an attended session and routes where a task enters the development lifecycle (and which phases it skips). Use when starting a non-trivial task without a phase command, or when deciding which workflow phase or skill applies.
license: MIT
metadata:
  author: Tyler Reagan (https://github.com/Tyler-Reagan), after Lauren Tan (poteto-mode) and Addy Osmani (using-agent-skills)
---

# Magus

## Overview

The working rules for an attended session. Once loaded, the rules below hold for the rest of
the session. `magus` routes only what the phase commands and skill descriptions don't: where a
task starts and which phases it skips.

## When to Use

- A non-trivial task arrives without an explicit phase command, or the right starting phase is unclear.
- Not when the user already ran a phase command (`/spec`, `/plan`, `/build`, `/tidy`, `/test`, `/review`, `/ship`), named a specific skill (`no-comments`, `unslop`, `quiz`), or asked a pure question or trivial one-liner.
- Not as a substitute for a phase or its skills: route to the phase the table names.

## Rules

1. **Surface assumptions.** Before non-trivial work where requirements, architecture, or scope
   have ambiguity, list your assumptions and invite correction.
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

The lifecycle has three meta-phases: **Create** (`/spec` → `/plan` → `/build`, one-way), **Refine** (`/tidy` → `/test` → `/review`, a loop — if code fails or is altered, restart Refine at `/tidy`), and **Release** (`/ship`, one-way).

| The task | Phase command | Spine skills | Skips |
|---|---|---|---|
| One file, obvious approach | make it, then `/tidy`, `/test`, `/review` | `no-comments`, `prune-dead-code`, `tighten-boundaries-and-types`, `code-simplification`, `run-checks`, `review-against-plan` | `/spec`, `/plan`, `/build` |
| Files and approach already named | `/plan` | `write-plan` | `/spec` |
| Unfamiliar code, open forks, or several goals | `/spec` | `write-spec`, `find-unknowns` | nothing |
| A plan with Steps and Acceptance checks | `/build` | `build-from-plan` | `/spec`, `/plan` |
| A diff or branch with no plan | `/tidy`, `/test`, `/review` (reviews the diff alone) | `no-comments`, `prune-dead-code`, `tighten-boundaries-and-types`, `code-simplification`, `run-checks`, `review-against-plan` | `/spec`, `/plan`, `/build` |
| About to merge or deploy | `/ship` | `shipping-and-launch` | nothing |

Phase commands are user-invoked; recommend the command when the user should steer the phase switch, or invoke the spine skills directly when continuing in-turn. When unsure, start at Spec (`/spec` / `write-spec`).

## Conditional & on-demand skills

Skills not run on every pass — add them when their trigger applies (whether or not a phase command is active):

| Trigger | Skill | Group |
|---|---|---|
| Underspecified ask or raw idea needing intent extraction ("collect seed", "interview me", "grill me") | `collect-seed` | Ideate |
| Rough concept or seed needing divergent exploration and stress-testing | `plant-seed` | Ideate |
| Blindspot pass on unfamiliar code or domain outside `/spec` | `find-unknowns` | Spec (conditional) |
| Tests were added or modified and need behavior-vs-implementation trimming | `trim-test-bloat` | Tidy (conditional) |
| Docs, READMEs, markdown, or user-facing prose changed and carry AI writing tells | `unslop` | Tidy (conditional) |
| Agent-facing instructions (`AGENTS.md`, `CLAUDE.md`, rules, skills) changed | `no-prose` | Tidy (conditional) |
| A recurring mistake or workaround should become a type, lint, or test | `encode-guardrails` | Tidy (conditional) |
| Seeing beats reading (mocks, side-by-side options, explainers, or 3+ decisions in Ideate, Spec, or Plan) | `make-pages` | Out of band (phase-agnostic) |
| Committing, branching, splitting uncommitted work, opening PRs, or cutting releases | `git-workflow-and-versioning` | Ship (conditional) |
| Recording an ADR, updating public docs/changelogs, or checking for doc drift | `documentation-and-adrs` | Ship (conditional) |
| User wants to verify they understand a diff, branch, or PR before merging | `quiz` | Understand |
| User wants a shareable pitch/write-up leading with the demo | `buy-in-doc` | Understand |
| User wants a plain visual explainer for someone with no prior context | `eli5` | Understand |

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
