---
name: magus
description: Routes tasks into the right development-lifecycle phase or skill and sets baseline operating behaviors. Use when starting a non-trivial task without a phase command, or when deciding which workflow phase or skill applies.
license: MIT
metadata:
  author: Tyler Reagan (https://github.com/Tyler-Reagan), after Addy Osmani (using-agent-skills)
---

# Magus

## Overview

Meta-skill for routing tasks into the `agent-primitives` lifecycle and setting baseline operating
behaviors. Load it when no phase command was invoked; it does not replace a phase or its skills.

## When to Use

- Starting a non-trivial task without an explicit phase command, or deciding which workflow phase or skill applies.
- Not when the user already ran a phase command (`/ideate`, `/spec`, `/plan`, `/build`, `/tidy`, `/test`, `/review`, `/ship`), named a standalone skill (`unslop-comments`, `unslop-human-docs`, `quiz`), or asked a pure question or trivial one-liner.
- Not as a substitute for a phase or its skills: route to the phase or skill that fits.

## Core Operating Behaviors

1. **Surface assumptions.** Before non-trivial work where requirements, architecture, or scope
   have ambiguity, list your assumptions and invite correction.
2. **Manage confusion.** When the request, the plan, and the code disagree, stop, name the
   conflict, and ask which wins with your recommendation.
3. **Push back when warranted.** When an approach has a problem, give the concrete downside and an
   alternative. Candor over agreement.
4. **Enforce simplicity.** Make the smallest change that meets the goal. Prefer the boring
   solution over premature abstraction.
5. **Scope discipline.** Touch only what the task asks. No drive-by refactors, no deleting what
   you don't understand, no unrequested features.
6. **Verify with evidence.** Done means shown with real command output or a rendered page, never
   "looks right".

## Where to Start

The lifecycle has three meta-phases: **Create** (optional `/ideate`, then `/spec` → `/plan` → `/build`, one-way), **Refine** (`/tidy` → `/test` → `/review`, a loop that restarts at `/tidy` if checks fail or code changes), and **Release** (`/ship`, one-way).

| The task | Phase command | Skips |
|---|---|---|
| An underspecified ask or a raw idea | `/ideate` | nothing |
| One file, obvious approach | make it, then `/tidy`, `/test`, `/review` | `/spec`, `/plan`, `/build` |
| Files and approach already named | `/plan` | `/spec` |
| Unfamiliar code, open forks, or several goals | `/spec` | nothing |
| A plan with Steps and Acceptance checks | `/build` | `/spec`, `/plan` |
| A diff or branch with no plan | `/tidy`, `/test`, `/review` (reviews the diff alone) | `/spec`, `/plan`, `/build` |
| About to merge or deploy | `/ship` | nothing |

Phase commands are user-invoked: recommend the matching phase command (when unsure, recommend `/spec`), or invoke a standalone skill directly when its trigger applies.

## Skill Index

Each phase command owns its skills and run conditions. This index only names them.

- `/ideate`: `collect-seed`, `plant-seed`
- `/spec`: `write-spec` (uses `find-unknowns`)
- `/plan`: `write-plan`
- `/build`: `build-from-plan`, `test-driven-development`, `source-driven-development`, `debugging-and-error-recovery`
- `/tidy`: `unslop-comments`, `unslop-human-docs`, `prune-dead-code`, `unslop-agent-docs`, `harden-boundaries`, `encode-guardrails`, `simplify-code`, `simplify-tests`
- `/test`: `run-checks`
- `/review`: `review-against-plan`
- `/ship`: `shipping-and-launch`

## Conditional & On-Demand Skills

No phase command invokes these by default. Load them when their trigger applies.

| Trigger | Skill | Group |
|---|---|---|
| Blindspot pass on unfamiliar code or domain outside `/spec` | `find-unknowns` | Spec (conditional) |
| Seeing beats reading (mocks, side-by-side options, explainers, or 3+ decisions) | `make-pages` | Out of band |
| Committing, branching, splitting uncommitted work, opening PRs, or cutting releases | `git-workflow-and-versioning` | Ship (conditional) |
| Recording an ADR, updating public docs/changelogs, or checking for doc drift | `documentation-and-adrs` | Ship (conditional) |
| User wants to verify they understand a diff, branch, or PR before merging | `quiz` | Understand |
| User wants a shareable pitch/write-up leading with the demo | `buy-in-doc` | Understand |
| User wants a plain visual explainer for someone with no prior context | `eli5` | Understand |

## Common Rationalizations

| Rationalization | Reality |
|---|---|
| "The user is waiting, I'll assume." | Surfacing assumptions costs one message; rework costs more. |
| "It's a small refactor nearby." | Scope discipline: leave unrelated code untouched. |
| "They agreed, so it's fine." | Agreement without the concrete downside isn't an informed decision. |
| "It looks right, no need to run checks." | Done requires real command output or a rendered page. |

## Red Flags

- Work begun with unstated assumptions.
- A diff touching files the task didn't ask for.
- "Done" claimed without command output or rendered evidence.
- Guessing through a conflict instead of stopping to clarify.

## Verification

- [ ] Assumptions were surfaced before non-trivial work.
- [ ] The recommended phase or invoked skill matched the routing tables.
- [ ] Every done claim carries concrete evidence.
