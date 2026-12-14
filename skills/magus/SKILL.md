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
- When a phase command (`/ideate`, `/spec`, `/plan`, `/build`, `/tidy`, `/test`, `/review`, `/ship`) points here, apply the Rules and Principles index and skip the routing table.
- Not when the user named a standalone skill (`no-comments`, `unslop`, `quiz`) or asked a pure question or trivial one-liner.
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
   "looks right". This rule is the floor. Principles: Prove It Works.
6. **Facts are yours, decisions are the user's.** Look up anything a read or a command can
   answer. Bring the user only choices, each with a recommendation and its reason.
7. **Reversible vs irreversible.** Proceed on reversible local work. Pause before anything
   irreversible or outward-facing: push, deploy, delete data, publish, message someone.
8. **Smallest change that meets the goal.** Prefer the boring solution. If 100 lines would do,
   1000 is a failure. This rule is the floor. Principles: Laziness Protocol.
9. **Name your principles.** Give each non-trivial decision a principles line. The line names
   each principle from the index that changed the decision, separated by semicolons, or says
   none.

During a build from a plan, its build rules win over rules 1 and 2.

## Where to start

The lifecycle has three meta-phases: **Create** (optional `/ideate`, then `/spec` → `/plan` → `/build`, one-way), **Refine** (`/tidy` → `/test` → `/review`, a loop that restarts at `/tidy` if code fails or changes), and **Release** (`/ship`, one-way).

| The task | Phase command | Skips |
|---|---|---|
| An underspecified ask or a raw idea | `/ideate` | nothing |
| One file, obvious approach | make it (Principles: Laziness Protocol; Prove It Works.), then `/tidy`, `/test`, `/review` | `/spec`, `/plan`, `/build` |
| Files and approach already named | `/plan` | `/spec` |
| Unfamiliar code, open forks, or several goals | `/spec` | nothing |
| A plan with Steps and Acceptance checks | `/build` | `/spec`, `/plan` |
| A diff or branch with no plan | `/tidy`, `/test`, `/review` (reviews the diff alone) | `/spec`, `/plan`, `/build` |
| About to merge or deploy | `/ship` | nothing |

Phase commands are user-invoked. Recommend the phase command, and do not run a phase's skills in its place. When unsure, recommend `/spec`.

## Skill index

Each phase command owns its skills and when they run. This index only names them.

- `/ideate`: `collect-seed`, `plant-seed`
- `/spec`: `write-spec` (it uses `find-unknowns`)
- `/plan`: `write-plan`
- `/build`: `build-from-plan`
- `/tidy`: `no-comments`, `prune-dead-code`, `tighten-boundaries-and-types`, `code-simplification`, `trim-test-bloat`, `unslop`, `no-prose`, `encode-guardrails`
- `/test`: `run-checks`
- `/review`: `review-against-plan`
- `/ship`: `shipping-and-launch`

## Principles

Read a principle's file before you cite it. Cite principles as rules 5 and 8 do, with names
exactly as below.

| Principle | Apply when | File |
|---|---|---|
| Boundary Discipline | Wiring validation, error handling, or adapters at a system edge | `references/principles/boundary-discipline.md` |
| Type System Discipline | Designing types or a signature in a typed language | `references/principles/type-system-discipline.md` |
| Subtract Before You Add | Sequencing an addition, refactor, or rewrite | `references/principles/subtract-before-you-add.md` |
| Migrate Callers Then Delete Legacy APIs | Introducing a new internal API while old callers exist | `references/principles/migrate-callers-then-delete-legacy-apis.md` |
| Test Behavior, Not Implementation | Writing, changing, or keeping a test | `references/principles/test-behavior-not-implementation.md` |
| Minimize Reader Load | Shaping or reviewing code that is hard to trace | `references/principles/minimize-reader-load.md` |
| Encode Lessons in Structure | Writing the same instruction twice, or seeing a recurring correction | `references/principles/encode-lessons-in-structure.md` |
| Laziness Protocol | Sizing a diff, or tempted to add an abstraction or layer | `references/principles/laziness-protocol.md` |
| Prove It Works | Before you call a task done | `references/principles/prove-it-works.md` |

## Conditional & on-demand skills

No phase command lists these skills. Add them when their trigger applies.

| Trigger | Skill | Group |
|---|---|---|
| Blindspot pass on unfamiliar code or domain outside `/spec` | `find-unknowns` | Spec (conditional) |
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
- A design decision without a principles line.

## Verification

- [ ] Assumptions were stated before non-trivial work.
- [ ] Every decision brought to the user carried a recommendation.
- [ ] Every done claim carries evidence.
- [ ] The starting phase matched the table, or the reason it didn't is stated.
- [ ] Each non-trivial decision has a principles line, or says none.
