---
name: write-plan
description: Writes a self-contained, builder-agnostic plan from an approved one-slice spec, with a Slice boundary and vertical tasks. Use when a spec is approved, a slice feels too large to start, or in /plan.
---

# Write plan

## Overview

The plan is the self-contained contract handed to any external builder. A fresh builder starts from the plan file alone with no access to the planning conversation, so every gap surfaces as a deviation. The plan carries its own cited sources, a `Slice boundary`, vertically sliced S/M tasks with acceptance criteria and exact verification commands, and acceptance checks.

Plans have no builder notes, no builder agent, and no per-task commit field. The plan is builder-agnostic: it names what must be true, not which harness or agent runs it.

## When to Use

- An approved one-slice spec exists under `docs/<idea>/` and needs implementable tasks before building.
- Requirements and decisions are settled, and the work needs ordered steps, a boundary, and verification commands.
- A slice feels too large or touches multiple files and needs vertical slicing and checkpoints.
- Invoked directly or via `/plan [spec or plan path]`.

**When NOT to use:**

- The slice is not yet one independently shippable slice: route to `/breakdown`.
- The slice is not specified or its acceptance is unclear: route to `/spec`.
- Small work touching 1 or 2 files with no open decisions: skip the workflow; it leaves no docs.

## Process

Read code only; do not edit source files.

### 1. Landed-task cleanup check

`/plan` starts with the same cleanup as `/breakdown`:

1. If `docs/<idea>/breakdown.md` has `Status: active <task-slug>` and `docs/<idea>/tasks/<task-slug>/` exists, check whether that slice has landed.
2. A slice is shipped only with a merge sha and every `Done when` check passing. If either is missing, do not mark it shipped: tell the user what is missing and stop.
3. When both hold, add the slice and merge sha to `Shipped log`, set `Status` to `shipped <sha>`, and remove the landed `docs/<idea>/tasks/<task-slug>/` folder before planning the new slice. Git history keeps the landed docs.
4. No active task folder: nothing to clean up; continue.

### 2. Read the spec and territory

- Read the approved spec: `docs/<idea>/tasks/<nn-slug>/spec.md` when `breakdown.md` names an active task, otherwise flat `docs/<idea>/spec.md`. Pull in its Boundaries, Success Criteria, Out of Scope, and Unknowns & Decisions (user-settled choices and standing defaults).
- Read related idea docs under `docs/<idea>/` when present: optional `seed.md` and `planted.md`, `breakdown.md`, and any active task docs.
- Read the relevant codebase sections to confirm real file paths, existing patterns, and build/test commands.
- **Never overwrite an incomplete plan.** If a plan already exists at the target path with unchecked tasks:
  - Same work being replanned -> update it in place.
  - Different work -> **stop and ask** the user before overwriting or renaming.

### 3. Slice boundary check (CRITICAL)

Before writing tasks, define the `Slice boundary`:

- **In the slice:** exact files and areas the plan may touch.
- **Out of the slice:** files and areas that must not be touched by this plan.

Compare the spec against the boundary. If the spec requires anything outside the boundary or names work in an unnamed file, **stop planning** and route back: `/spec` to narrow or re-specify, `/breakdown` when scope is more than one slice, or the user for a decision. Do not add work outside the boundary on your own.

### 4. Decisions, dependencies, and vertical slicing

1. **One batched question gate.** Ask only genuine decisions that the spec left open, in a single batch, each with a recommended default and a one-clause reason. Show which defaults stand if the user does not object. Any answer that changes the confirmed slice contract routes back to `/spec` or the user before it enters a task.
2. **Map the dependency graph.** Identify what depends on what (for example: schema -> types -> API -> UI, or core utility -> callers -> tests). Order implementation bottom-up so foundations land first and high-risk work fails fast.
3. **Slice vertically.** Build one complete, testable path at a time rather than horizontal layers (all schema, then all API, then all UI). Each task should leave the system in a working, verifiable state.
4. **Size tasks and add checkpoints.** Target **S** (1-2 files) or **M** (3-5 files) tasks. Break down any task that touches more than ~5 files, cannot state its acceptance criteria in 3 or fewer bullets, touches two independent subsystems, or has "and" in its title. Add an explicit verification checkpoint after every 2-3 tasks.

### 5. Write the plan

Create the idea folder if needed. Start the file with the `Consumer:`/`Delete when:` line before its title; no YAML front matter. Every decision keeps a default that stands if nobody answers; a missing decision goes to the user before it enters a task. No builder notes, no builder agent, no per-task commit field.

```markdown
Consumer: the builder. Delete when: this slice ships and is logged, or the idea closes.

# Plan: [Slice Name]

Source spec: `docs/<idea>/tasks/<nn-slug>/spec.md` (or `docs/<idea>/spec.md`)

## Slice boundary
- **In the slice (files and areas):** [exact paths and areas the plan may touch]
- **Out of the slice (files and areas):** [exact paths and areas that must not be touched]

## Route
Tasks in order; mark done with ✓ and current with ←.

## Decisions
| # | Decision | Recommended / settled | Alternatives | Why | Settled by |
| --- | --- | --- | --- | --- | --- |

## Unknowns
Found (fact, file:line) and still to verify (what, and the default if it cannot be).

## Dependency Graph & Risks
[Short dependency order + any high/medium risks and mitigations]

## Tasks

### Task 1: [Short descriptive title]
- **Scope:** [S: 1-2 files | M: 3-5 files]
- **Depends on:** [Task numbers or None]
- **Read first:** [files the fresh builder must read before editing — cited sources]
- **Files:** [exact paths to touch]
- **Acceptance criteria:**
  - [ ] [Specific, testable condition]
- **Verify:** `[exact command]` -> [expected output]

### Checkpoint: After Tasks 1-2
- [ ] All checks pass and the core flow works end-to-end

## Acceptance checks
Numbered commands anyone can run, with the expected output that passes.
```

Keep each task self-contained: cited sources in **Read first**, exact paths in **Files**, testable acceptance criteria, and an exact **Verify** command with expected output. Tasks trace to the spec's done-when criteria; out-of-slice discoveries stay out.

### 6. Human approval gate, turn-stop, and handoff (CRITICAL)

Once the plan is saved:

1. Summarize the plan path, task count, checkpoints, the Slice boundary, and any decisions still standing on defaults.
2. Ask the user for explicit approval (not "sounds good" or silence) or requested changes.
3. **STOP YOUR TURN IMMEDIATELY.** Do not implement the plan, start any builder, or edit source code in this turn.
4. End with the handoff: give the approved plan file to the chosen external builder, and remind the user to delete the idea folder in one commit once the slice is merged and logged in `Shipped log`.

## Common Rationalizations

| Rationalization | Reality |
| --- | --- |
| "The builder can ask if something is unclear." | A fresh builder starts from the plan file alone. Every open point needs a default and cited sources. |
| "Horizontal layers are cleaner to list." | Horizontal slices leave nothing verifiable until the end. Vertical slices prove each path early. |
| "One large task is simpler than three small ones." | Tasks over ~5 files drift and fail verification. Break L/XL work into S/M tasks. |
| "Acceptance checks are obvious from the tasks." | Write the exact commands and expected outputs; they are what prove the slice. |
| "This extra file is close enough to the boundary." | Outside the Slice boundary or an unnamed file stops planning back to `/spec`, `/breakdown`, or the user. |
| "The old plan looks stale; I will overwrite it." | Unchecked tasks may be in progress elsewhere. Stop and ask first. |
| "The plan is saved, so I will start building." | Saving the plan is a hard checkpoint. Stop the turn and wait for explicit user approval. |

## Red Flags

- No `Slice boundary`, or a task touching a file outside it without routing back.
- A task that says "as discussed" or relies on context only in chat.
- A Decisions row with no default, or a decision buried inside a task.
- Tasks without cited sources, acceptance criteria, exact files, or verification commands.
- A builder note, a named builder agent, or a per-task commit field in the plan.
- Horizontal slicing or XL tasks touching more than ~5 files with no checkpoints.
- Overwriting an existing plan with unchecked tasks for different work without asking.
- Editing source code or starting a builder in the same turn that saved the plan.

## Verification

- [ ] Landed-task cleanup check ran first (or no active task folder existed).
- [ ] Read the approved spec under `docs/<idea>/` and checked for an existing incomplete plan before writing.
- [ ] `Slice boundary` names exact files and areas in and out; anything outside it stopped planning back to `/spec`, `/breakdown`, or the user.
- [ ] One batched question gate covered genuine decisions; each decision has a default.
- [ ] The plan starts with the `Consumer:`/`Delete when:` line, has cited sources, vertically sliced S/M tasks with checkpoints, acceptance criteria, exact verification commands, and acceptance checks — with no builder notes, builder agent, or per-task commit field.
- [ ] Stopped the turn immediately after saving, asked for explicit human approval, named the handoff to the chosen external builder, and reminded the user to close the idea folder after the slice is merged and logged.
