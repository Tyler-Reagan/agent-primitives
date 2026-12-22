---
description: "Plan: write a self-contained, builder-agnostic plan in docs/<idea>/plan.md or docs/<idea>/tasks/<nn-slug>/plan.md"
argument-hint: "[spec or plan path]"
---
Input: the approved `docs/<idea>/tasks/<nn-slug>/spec.md` or flat `docs/<idea>/spec.md`, or the path given.
Output: `docs/<idea>/tasks/<nn-slug>/plan.md` or flat `docs/<idea>/plan.md`, matching the spec path.
Stop: after the plan is saved, for explicit user approval.

Read the code; do not change source unless the user asks.

Use threshold: skip the workflow for small work touching 1 or 2 files with no open decisions; it leaves no docs. Entry rule: start at the earliest unsettled phase — unclear intent starts `/ideate`; an idea that is not one independently shippable slice starts `/breakdown`; a clear slice starts `/spec`; a confirmed slice and acceptance start `/plan`.

1. Invoke the `write-plan` skill and start with the landed-task cleanup check on `docs/<idea>/breakdown.md` and `docs/<idea>/tasks/`.
2. Read the approved spec at `docs/<idea>/tasks/<nn-slug>/spec.md` or flat `docs/<idea>/spec.md` and confirm the Slice boundary naming files and areas in and out. Anything outside the boundary or in an unnamed file stops planning back to `/spec`, `/breakdown`, or the user.
3. Ask one batched question gate for genuine decisions with recommended defaults, map dependencies, and slice work vertically into S/M tasks with acceptance criteria, exact verification commands, and checkpoints.
4. Write the plan to `docs/<idea>/tasks/<nn-slug>/plan.md` or flat `docs/<idea>/plan.md` with cited sources, Slice boundary, Decisions, Unknowns, Tasks, and Acceptance checks.
5. Summarize the plan and stop the turn for explicit user approval. Hand off the approved plan file to the chosen external builder and remind the user to delete the idea folder in one commit once the slice is merged and logged.

The user's arguments: $@
