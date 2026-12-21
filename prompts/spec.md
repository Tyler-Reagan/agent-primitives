---
description: "Spec: reframe one slice, find unknowns, and write an approved spec in docs/<idea>/spec.md or docs/<idea>/tasks/<nn-slug>/spec.md"
argument-hint: "<slice or task>"
---
Input: the slice or task below, and any `docs/<idea>/seed.md`, `planted.md`, or `breakdown.md`.
Output: `docs/<idea>/tasks/<nn-slug>/spec.md`, or flat `docs/<idea>/spec.md` when no breakdown task folder exists.
Stop: after the spec is saved, for explicit user approval.

Read the code; do not change source unless the user asks.

Use threshold: skip the workflow for small work touching 1 or 2 files with no open decisions; it leaves no docs. Entry rule: start at the earliest unsettled phase — unclear intent starts `/ideate`; an idea that is not one independently shippable slice starts `/breakdown`; a clear slice starts `/spec`; a confirmed slice and acceptance start `/plan`.

1. Invoke the `write-spec` skill on the slice below; it runs `find-unknowns` inside Spec.
2. Run the Phase 0 reframe gate: confirm the slice is one independently shippable slice, propose a smaller V1 when it is too large, or route to `/breakdown` when scope is more than one slice. Get explicit user confirmation before drafting.
3. Ask one batched question gate with genuine decisions only, separating user-settled choices from standing defaults, and turn vague goals into testable success criteria.
4. Write the approved spec to `docs/<idea>/tasks/<nn-slug>/spec.md` (or flat `docs/<idea>/spec.md`) with out-of-slice work under Out of Scope (Deferred).
5. Summarize the spec and stop the turn for explicit user approval. Next: `/plan` with `docs/<idea>/tasks/<nn-slug>/plan.md` (or flat `docs/<idea>/plan.md`).

The slice: $@
