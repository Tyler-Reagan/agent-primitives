---
name: write-spec
description: Creates a structured specification in docs/spec-<slug>.md before planning or coding, combining a Phase 0 scope check, codebase discovery via find-unknowns, optional seed lookup in docs/seeds/, and an explicit human approval gate. Use when starting a new feature or significant change, when requirements need grounding in real code and boundaries before planning, when decomposing a multi-capability request, when evolving a shipped spec with a delta spec, or in the Define phase (/spec).
---

# Write spec

## Overview

Write a grounded specification before planning or writing code. The spec (`docs/spec-<slug>.md`) is the checkpoint artifact between Define (`/spec`) and Plan (`/plan`): it captures what we are building, why, what is out of scope, what the codebase actually looks like (`file:line`), and how we will know it is done.

## When to Use

- Starting a new project, feature, or significant change with no spec yet.
- Requirements touch multiple files or modules, involve architectural decisions, or carry unknown unknowns in the code.
- A request bundles several independently testable capabilities and needs a capability map inside the spec.
- Evolving a shipped spec with a follow-up delta spec.
- Invoked directly or via `/spec <task>`.

**When NOT to use:** Single-file fixes, typos, or self-contained changes with an obvious approach.

## Process

Read code only; do not edit source files.

### Phase 0: Scope & Territory

Run these checks before writing any spec content:

1. **Scope check (single vs. multi-capability).**
   Most tasks describe one capability; if so, proceed directly to step 2. When one request bundles several independently testable capabilities (distinct consumers or data, acceptance criteria that could ship separately, or one capability that could be cut without rewriting the others), plan to include a **Capability Map** section inside `docs/spec-<slug>.md` with stable kebab-case module ids, responsibilities, acyclic dependencies, and build order, and confirm the map with the user before detailing each capability.

2. **Check for an existing spec.**
   Look in `docs/` for a matching `spec-<slug>.md`. If a shipped spec already exists and this request changes it, do not overwrite it: follow **Spec Evolution (Delta Specs)** below and write `docs/spec-<slug>-<change-slug>.md`.

3. **Ground in territory (`find-unknowns`) and check `docs/seeds/`.**
   - Invoke `find-unknowns` first: **facts are yours to find; decisions are the user's.** Gather verified codebase and domain facts with `file:line`, read `AGENTS.md`, and surface open choices with recommended defaults.
   - Check `docs/seeds/` for any matching `[idea-name].md` or `[idea-name].planted.md` files. If found, pre-fill Objective, Success Criteria, Key Assumptions, and Out of Scope from them rather than re-asking what is already settled. Proceed cleanly with or without seed docs.

4. **Clarity check.**
   If the objectives, scope, or requirements are still too unclear, ambiguous, or vague to draft a spec — even after reading the codebase and any available seeds — **stop here**. Explain what is missing and suggest the user run the standalone **Ideate** phase (`collect-seed` to capture intent, `plant-seed` to explore and stress-test options) and then return to `/spec`. Do not guess your way into a spec.

### Phase 1: Specify

1. **Surface assumptions immediately.**
   Before drafting the spec, list the assumptions you are making, grounded in `find-unknowns` `file:line` facts and any `docs/seeds/` files:

   ```text
   ASSUMPTIONS I AM MAKING:
   1. [Fact or assumption with file:line when from code]
   2. [Recommended default for an open choice]
   -> Correct me now or I will proceed with these.
   ```

2. **Resolve open choices and re-check new unknowns.**
   Ask the user only about genuine decisions (not facts a file read can answer), ordered by architectural impact, with a recommended default and a one-clause reason. If an answer introduces a new factual unknown, run `find-unknowns` on it before locking the spec.

3. **Reframe vague requirements as testable success criteria.**
   Turn qualitative goals ("make it faster", "improve UX") into specific, measurable conditions and confirm them with the user.

4. **Write the spec to `docs/spec-<slug>.md`** (create `docs/` if needed), covering all six core areas plus unknowns, decisions, and scope boundaries:

   ```markdown
   # Spec: [Task Name] — V1

   Seeds: [docs/seeds/[idea-name].planted.md] (omit if none)

   ## Objective
   [What we are building, why, who benefits, and user stories / core behavior]

   ## Capability Map (include only for multi-capability requests)
   | Module id | Responsibility | Depends on |
   | --- | --- | --- |
   | [module-a] | [responsibility] | — |
   | [module-b] | [responsibility] | [module-a] |

   Build order: [module-a] -> [module-b]

   ## Tech Stack
   [Language, framework, key dependencies with versions — omit if unchanged]

   ## Commands
   [Full executable build, test, lint, and dev commands with flags]

   ## Project Structure
   [Relevant directories and where new code, tests, and docs belong]

   ## Code Style
   [One short representative snippet or key local conventions from the codebase]

   ## Testing Strategy
   [Framework, test locations, test levels, and coverage or verification expectations]

   ## Boundaries
   - **Always:** [non-negotiable practices]
   - **Ask first:** [changes requiring explicit approval]
   - **Never:** [hard prohibitions]

   ## Success Criteria
   [Specific, testable conditions that prove done]

   ## Out of Scope (Deferred)
   [Ideas explicitly excluded from V1 — one line each with why it is deferred]

   ## Unknowns & Decisions
   - **Verified facts (`file:line`):** [key findings from `find-unknowns`]
   - **Decisions:** [settled choices and any defaults still standing]

   ## Open Questions
   [Anything unresolved that still needs human input]
   ```

   If the project already uses an external spec system, follow its storage format instead of creating a duplicate file.

5. **Human Approval Gate & Hard Turn-Stop (CRITICAL).**
   Once `docs/spec-<slug>.md` is saved:
   - Summarize the spec path, its top `file:line` unknowns, out-of-scope items, and any Open Questions or defaults still standing.
   - Ask the user for explicit approval (not "sounds good" or silence) or requested changes.
   - **STOP YOUR TURN IMMEDIATELY.** Do not start `/plan` (`write-plan`) or edit source code in this turn. This spec file is the checkpoint artifact passed to `/plan` once approved in a later turn.

## Spec Evolution: V1 Scoping and Delta Specs

A spec describes one version of the work. New ideas discovered mid-build go under **Out of Scope (Deferred)** rather than expanding V1.

When changing a shipped spec in `docs/spec-<slug>.md`, write a **delta spec** alongside it at `docs/spec-<slug>-<change-slug>.md`:

```markdown
# Spec Delta: [Change Name]

Status: proposed
Base spec: docs/spec-<slug>.md

## Objective
[The change, why now, and any deferred item it promotes]

## Current Behavior
[What exists today, citing the base spec and file:line]

## New Behavior
[What will be true after the change]

## Success Criteria
[Testable conditions — including what must NOT change]

## Boundaries
[Only deltas from the base spec's boundaries; everything else inherits]
```

Run the delta spec through the same human approval gate. After the change ships, fold the outcome into the base spec, bump its version, and update the delta's `Status:` to `implemented`.

## Common Rationalizations

| Rationalization | Reality |
| --- | --- |
| "This is simple; I do not need a spec." | Small tasks do not need long specs, but they still need clear success criteria and boundaries. |
| "I already know the codebase; skip `find-unknowns`." | Facts with `file:line` catch blindspots before they become bad decisions. Always ground in the territory first. |
| "The ask is vague, so I will guess and fill it in." | Stop and suggest Ideate (`collect-seed` / `plant-seed`) instead of inventing requirements. |
| "I will ask the user how the existing module works." | Facts are yours to find. Bring the user only decisions with a recommendation. |
| "It is one big feature; a capability map is overhead." | A 10-line map inside the spec prevents a monolithic plan where every task reasons over the whole system. |
| "This new idea is great; I will fold it into V1." | Mid-cycle scope growth breaks delivery. Park it under Out of Scope (Deferred). |
| "The spec is saved, so I will write the plan now." | Saving the spec is a hard checkpoint. Stop the turn and wait for explicit human approval before `/plan`. |
| "The feature already has a spec; I will edit it in place." | A shipped spec describes what exists. Write a delta spec for the transition and fold it in after shipping. |

## Red Flags

- Skipping Phase 0 (`find-unknowns` or checking `docs/seeds/`) and jumping straight into drafting a spec.
- Guessing through an unclear, ambiguous, or vague ask instead of stopping and suggesting Ideate.
- Asking the user questions that reading the codebase could answer.
- Writing vague success criteria ("faster", "cleaner") instead of testable conditions.
- Omitting `Out of Scope (Deferred)` or `Boundaries`.
- Overwriting a shipped spec instead of creating a delta spec.
- Starting `write-plan`, `/plan`, or code edits in the same turn that saved the spec.
- Bundling several independently testable capabilities without a Capability Map section in the spec.

## Verification

- [ ] Phase 0 ran: scope checked, `find-unknowns` grounded facts with `file:line`, and `docs/seeds/` checked if present (or stopped and suggested Ideate if the ask was too unclear).
- [ ] Assumptions were surfaced up front and new factual unknowns from user answers were verified live.
- [ ] Spec saved to `docs/spec-<slug>.md` (or delta spec `docs/spec-<slug>-<change-slug>.md`) covering all six core areas, testable Success Criteria, Out of Scope (Deferred), Unknowns & Decisions, and Capability Map when multi-capability.
- [ ] Stopped the turn immediately after saving and asked for explicit human approval before `/plan`.
