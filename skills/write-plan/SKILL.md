---
name: write-plan
description: "Writes an implementation plan in docs/plan-<slug>.md from an approved spec or clear requirements, decomposing work into vertically sliced, dependency-ordered tasks with acceptance checks and verification checkpoints for a fresh builder. Use when a spec is approved and needs implementable tasks before building, when a task feels too large to start, when the user asks for a plan, or in the Plan phase (/plan)."
---

# Write plan

## Overview

The plan (`docs/plan-<slug>.md`) is the contract between Plan (`/plan`) and Build (`/build`). A fresh builder starts from the plan file alone with no access to the planning conversation, so every gap surfaces as a deviation. Decompose work into small, vertically sliced, dependency-ordered tasks that each leave the system in a working, verifiable state.

## When to Use

- An approved spec exists in `docs/spec-<slug>.md` and needs implementable tasks before building.
- Requirements are clear and decisions are settled, and the work needs ordered steps and acceptance checks.
- A task feels too large or touches multiple files and needs vertical slicing and checkpoints.
- Invoked directly or via `/plan [spec or plan path]`.

**When NOT to use:** Single-file changes with an obvious approach.

## Process

Read code only; do not edit source files.

### 1. Read the spec and territory

- Read the approved spec (`docs/spec-<slug>.md`, or the path given). Pull in its Capability Map (if multi-capability), Boundaries, Success Criteria, and Unknowns & Decisions.
- Read the relevant codebase sections to confirm real file paths, existing patterns, and test/build commands.
- **Never overwrite an incomplete plan.** If `docs/plan-<slug>.md` already exists with unchecked tasks:
  - Same work being replanned -> update it in place.
  - Different work -> **stop and ask** the user before overwriting or renaming.

### 2. Map the dependency graph

Identify what depends on what (for example: schema -> types -> API -> UI, or core utility -> callers -> tests). Order implementation bottom-up so foundations land first and high-risk work fails fast.

### 3. Slice vertically

Build one complete, testable feature path at a time rather than horizontal layers (all schema, then all API, then all UI). Each slice should deliver working functionality that can be verified on its own.

### 4. Size tasks and add checkpoints

Target **S** (1-2 files) or **M** (3-5 files) tasks. Break down any task that:

- Touches more than ~5 files (L or XL).
- Cannot state its acceptance criteria in 3 or fewer bullets.
- Touches two independent subsystems or has "and" in its title.

Add an explicit verification checkpoint after every 2-3 tasks (tests pass, build succeeds, core flow verified).

### 5. Write `docs/plan-<slug>.md`

Create `docs/` if needed. Every decision keeps a default that stands if nobody answers; a missing decision goes to the user before it enters a task.

```markdown
---
task: "<the task in one line>"
---

# Plan: [Feature / Task Name]

Source spec: docs/spec-<slug>.md (omit if no spec)

## Route
Phases in order; mark done with ✓ and current with ←.

## Decisions
| # | Decision | Recommended / settled | Alternatives | Why | Settled by |

## Unknowns
Found (fact, file:line) and still to verify (what, and the default if it cannot be).

## Dependency Graph & Risks
[Short dependency order + any high/medium risks and mitigations]

## Tasks

### Task 1: [Short descriptive title]
- **Scope:** [S: 1-2 files | M: 3-5 files]
- **Depends on:** [Task numbers or None]
- **Read first:** [files the fresh builder must read before editing]
- **Files:** [exact paths to touch]
- **Acceptance criteria:**
  - [ ] [Specific, testable condition]
- **Verify:** `[exact command]` -> [expected output]
- **Commit:** [commit message, or "no commit yet"; never push]

### Checkpoint: After Tasks 1-2
- [ ] All tests pass and build succeeds
- [ ] Core flow works end-to-end

## Acceptance checks
Numbered commands anyone can run, with the expected output that passes.
```

If the plan has three or more decisions that benefit from visual review, offer to generate a decisions-first page using `make-pages`. The Markdown file stays the contract.

### 6. Human Approval Gate & Hard Turn-Stop (CRITICAL)

Once `docs/plan-<slug>.md` is saved:

1. Summarize the plan path, task count, checkpoints, and any decisions still on defaults.
2. Ask the user for explicit approval or requested changes.
3. **STOP YOUR TURN IMMEDIATELY.** Do not start `/build` (`build-from-plan`) or edit source code in this turn. Building begins only after the user approves the plan in a later turn.

## Common Rationalizations

| Rationalization | Reality |
| --- | --- |
| "The builder can ask if something is unclear." | A fresh builder has no access to this conversation. Every open point needs a default in the plan. |
| "Horizontal layers are cleaner to list." | Horizontal slices leave nothing verifiable until the end. Vertical slices prove each path early. |
| "One large task is simpler than three small ones." | Tasks over ~5 files drift and fail verification. Break L/XL tasks into S/M slices. |
| "Acceptance checks are obvious from the tasks." | Write the exact commands and expected outputs; they are what prove the build. |
| "The old plan looks stale; I will overwrite it." | Unchecked tasks may be mid-build in another session. Stop and ask first. |
| "The plan is saved, so I will start building." | Saving the plan is a hard checkpoint. Stop the turn and wait for explicit user approval. |

## Red Flags

- A task that says "as discussed" or relies on context only in chat.
- A Decisions row with no default, or a decision buried inside a task.
- Tasks without acceptance criteria, exact files, or verification commands.
- Horizontal slicing or XL tasks touching 5+ files with no checkpoints.
- Overwriting an existing `docs/plan-<slug>.md` with unchecked tasks for different work without asking.
- Editing source code or starting `/build` in the same turn that saved the plan.

## Verification

- [ ] Read `docs/spec-<slug>.md` (when present) and checked for existing incomplete plans before writing.
- [ ] Saved `docs/plan-<slug>.md` with `task` front matter, Decisions (each with a default), Unknowns, Dependency Graph, vertically sliced S/M Tasks with checkpoints, and Acceptance checks.
- [ ] Every task names exact files, acceptance criteria, and a verification command with expected output.
- [ ] Stopped the turn immediately after saving and asked for explicit human approval before `/build`.
