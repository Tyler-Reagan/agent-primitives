---
name: write-spec
description: Writes a one-slice spec with a reframe gate, codebase facts, and an approval gate. Use when a slice and acceptance are clear, or in /spec.
---

# Write spec

## Overview

Write a grounded specification for strictly one slice before planning or writing code. The spec is the checkpoint artifact between Spec (`/spec`) and Plan (`/plan`): it captures the slice objective and why now, what is out of scope, what the codebase actually looks like (`file:line`), what the user settled versus what defaults stand, and how we will know the slice is done.

Where to write it:
- If `docs/<idea>/breakdown.md` exists and names an active task, write `docs/<idea>/tasks/<nn-slug>/spec.md`.
- Otherwise write the flat `docs/<idea>/spec.md`.

## When to Use

- A slice and its acceptance are clear and the user invokes `/spec`.
- Requirements for one slice touch multiple files or modules, involve decisions, or carry unknown unknowns in the code.

**When NOT to use:**

- The request spans more than one independently shippable slice: route to `/breakdown` (`write-breakdown`).
- The intent, slice, or acceptance are too unclear to specify: stop and suggest `/ideate` (`collect-seed` / `plant-seed`) or `/breakdown`.
- Small work touching 1 or 2 files with no open decisions: skip the workflow; it leaves no docs.

## Process

Read code only; do not edit source files.

### Phase 0: Reframe gate and territory

Run these checks before writing any spec content:

1. **Locate the idea docs.** Find the idea folder `docs/<idea>/` and read what exists: optional `seed.md` and `planted.md`, `breakdown.md` when present, and any active task docs. Pre-fill Objective, Success Criteria, and Out of Scope from them instead of re-asking what is settled. Seed files are optional at every entry point.
2. **Reframe gate (CRITICAL).** Restate the slice in one sentence and check that it is one independently implementable, verifiable, mergeable slice:
   - If the request spans more than one slice, route to `/breakdown` and stop.
   - If the slice is too large for a first V1, propose a smaller V1 and name what moves to Out of Scope.
   - Get explicit user confirmation of the reframed slice before drafting. If the user rejects the reframe, revise or route back; do not start drafting an unconfirmed slice.
   - Any change to the confirmed slice contract routes through the user.
3. **Ground in territory with `find-unknowns`.** Invoke `find-unknowns` inside Spec: **facts are yours to find; decisions are the user's.** Gather verified codebase and domain facts with `file:line`, read `AGENTS.md`, and surface open choices with recommended defaults. `find-unknowns` feeds only this spec.
4. **Clarity check.** If the slice objective, scope, or acceptance are still too vague to draft a spec after the reframe gate and `find-unknowns`, stop here. Explain what is missing and suggest `/ideate` or `/breakdown`. Do not guess your way into a spec.
5. **Existing spec.** If the target path already holds a spec for this slice, read it and update it in place with user approval rather than inventing a new path. Out-of-slice additions go under Out of Scope (Deferred), not into this slice.

### Phase 1: Specify

1. **Use one batched question gate.** Present genuine decisions only (not facts a file read can answer) in a single batch, each with a recommended default and a one-clause reason. Also list the assumptions/defaults that will stand if the user does not object. Fold the user's answers in once, and only re-run `find-unknowns` if an answer introduces a new factual unknown.
2. **Separate user-settled choices from standing defaults.**
   - **User-settled choices:** decisions the user explicitly settled in the reframe gate or the batched gate.
   - **Standing defaults:** recommended defaults the user did not overturn; note each one so `/plan` knows it is changeable only through the user.
   Any answer that changes the confirmed slice contract routes back through the user for confirmation.
3. **Reframe vague requirements as testable success criteria.** Turn qualitative goals ("make it faster", "improve UX") into specific, measurable conditions and confirm them with the user.
4. **Write the spec** to the target path above (create the idea folder if needed), starting with the lifecycle line before its title:

   ```markdown
   Consumer: /plan. Delete when: this slice ships and is logged, or the idea closes.

   # Spec: [Slice Name] — V1

   Seeds: [seed.md](seed.md), [planted.md](planted.md) (omit whichever is absent)

   ## Objective
   [What this one slice is, why now, who benefits, and the core behavior]

   ## Tech Stack
   [Language, framework, key dependencies with versions — omit if unchanged]

   ## Commands
   [Full executable build, test, lint, and dev commands with flags]

   ## Project Structure
   [Relevant directories and where new code, tests, and docs belong]

   ## Code Style
   [One short representative snippet or key local conventions from the codebase]

   ## Testing Strategy
   [Framework, test locations, test levels, and verification expectations]

   ## Boundaries
   - **Always:** [non-negotiable practices]
   - **Ask first:** [changes requiring explicit approval]
   - **Never:** [hard prohibitions]

   ## Success Criteria
   [Specific, testable conditions that prove the slice is done]

   ## Out of Scope (Deferred)
   [Out-of-slice work and ideas explicitly excluded from this slice — one line each with why it is deferred]

   ## Unknowns & Decisions
   - **Verified facts (`file:line`):** [key findings from `find-unknowns`]
   - **User-settled choices:** [decisions confirmed by the user]
   - **Standing defaults:** [recommended defaults not overturned, each still standing]

   ## Open Questions
   [Anything unresolved that still needs human input; empty if none]
   ```

   When the spec lives under `tasks/<nn-slug>/`, point the Seeds links at `../../seed.md` and `../../planted.md`.

   Out-of-slice discoveries always land under **Out of Scope (Deferred)**, never in the current slice.

5. **Human approval gate and hard turn-stop (CRITICAL).**
   Once the spec is saved:
   - Summarize the spec path, its top `file:line` unknowns, user-settled choices, standing defaults, out-of-scope items, and any Open Questions.
   - Ask the user for explicit approval (not "sounds good" or silence) or requested changes.
   - **STOP YOUR TURN IMMEDIATELY.** Do not start `/plan` (`write-plan`) or edit source code in this turn. Name the next command and exact artifact path (`/plan` with the matching `docs/<idea>/tasks/<nn-slug>/plan.md` or `docs/<idea>/plan.md`).

## Common Rationalizations

| Rationalization | Reality |
| --- | --- |
| "This is simple; I do not need a spec." | Small work skips the workflow; once a slice is in spec, it still needs clear success criteria and boundaries. |
| "It is close enough to one slice; I will just spec it." | More than one shippable slice belongs in `/breakdown`. The reframe gate needs user confirmation before drafting. |
| "I already know the codebase; skip `find-unknowns`." | Facts with `file:line` catch blindspots before they become bad decisions. Always ground in the territory first. |
| "The ask is vague, so I will guess and fill it in." | Stop and suggest `/ideate` or `/breakdown` instead of inventing requirements. |
| "I will ask one question per turn for a while." | `/spec` uses one batched question gate, not an interview. Facts are yours; decisions get one batch with defaults. |
| "The user did not answer, so I will mark it settled." | Unanswered defaults are standing defaults, not user-settled choices. Keep the distinction explicit. |
| "This new idea is great; I will fold it into the slice." | Out-of-slice work goes under Out of Scope (Deferred). Mid-slice scope growth breaks delivery. |
| "The spec is saved, so I will write the plan now." | Saving the spec is a hard checkpoint. Stop the turn and wait for explicit human approval before `/plan`. |

## Red Flags

- Skipping the reframe gate, `find-unknowns`, or checking `docs/<idea>/` before drafting a spec.
- Guessing through an unclear ask instead of stopping and suggesting `/ideate` or `/breakdown`.
- Asking the user facts that reading the codebase could answer, or asking decisions one at a time instead of one batched gate.
- Conflating user-settled choices with standing defaults.
- Writing vague success criteria ("faster", "cleaner") instead of testable conditions.
- Omitting `Out of Scope (Deferred)` or `Boundaries`, or folding out-of-slice work into the slice.
- Saving a spec without the `Consumer:`/`Delete when:` first line.
- Starting `write-plan`, `/plan`, or code edits in the same turn that saved the spec.

## Verification

- [ ] Idea docs under `docs/<idea>/` were read if present, and the Phase 0 reframe gate confirmed one slice with the user (or routed to `/breakdown`).
- [ ] `find-unknowns` grounded facts with `file:line` and stayed inside Spec.
- [ ] One batched question gate covered genuine decisions with recommended defaults; user-settled choices and standing defaults are listed separately in the spec.
- [ ] Out-of-slice work sits under Out of Scope (Deferred).
- [ ] The spec starts with the `Consumer:`/`Delete when:` line and was saved to `docs/<idea>/tasks/<nn-slug>/spec.md` or the flat `docs/<idea>/spec.md`.
- [ ] The turn stopped immediately after saving, with `/plan` and the exact plan path as the next command, pending explicit human approval.
