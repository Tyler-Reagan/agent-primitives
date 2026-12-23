---
name: survey-slice
description: Use when a task spans multiple repos or services, has gaps, or depends on work you don't control. Builds a living assumption set and slices out the one startable thin vertical slice, then hands it to /discuss.
license: MIT
---

# Survey-Slice

The pre-step before `/discuss` for work whose surface area is too large to
scope up front. It is a *conditionally applied* scoping step, not a replacement
for `/discuss`.

## When to use

Use when a task spans multiple repos/services, has gaps, depends on work you do
not control, or otherwise cannot be scoped in one pass. Skip it; go straight to
`/discuss` when the work fits in one repo and can be discussed and implemented
directly.

## Output

One living document per effort at `docs/<effort>.md`, kept in the repo where
`/survey` is first run (your coordination repo). Re-run `/survey` from that same
repo so the next slice finds it. The document has three sections, revised in
place:

| Section | Holds | Revise when |
| --- | --- | --- |
| **Assumption set** | repos in play, gaps, owners, what must change and how, each with a status | an assumption breaks or a new unknown surfaces |
| **Current slice** | the one thin vertical slice being worked now, plus its done-when | it lands, or drift invalidates it |
| **Settled so far** | landed slices, each with a one-line confidence note | a slice lands |

No forward task list, no future-slice inventory, no lifecycle headers. The
assumption set is the only durable thing; the current slice is the only plan.

## Build the assumption set

Survey; do not implement. For each repo or service in play, record:

- what must change in it, and whether it is in scope
- known gaps: missing code, missing docs, unknown behavior
- owner, and whether you change it directly or must coordinate
- contracts at the boundary (protos, APIs, schemas) and whether they are settled

Tag every entry with one status: **verified** (cite `file:line`), **assumed**
(not yet checked), or **blocked** (waiting on an owner). Facts are yours to find;
decisions are the user's. Cite facts with `file:line`, and verify names and facts
live before presenting them.

## Slice: dependency-settled, not file-path

Pick the one thin vertical slice that is:

- **self-contained**: buildable and testable without waiting on downstream parts
- **testable now**: its done-when checks against the assumptions already marked
  *verified*, not against anything still assumed or blocked
- **vertical**: a complete testable path through one small thing, not a horizontal layer

The boundary is *which dependencies are settled vs blocked*, read from the status
tags, not file paths. The slice is "the smallest thing I can start and test now";
everything downstream is deferred until a settled slice makes it cheaper.

Ask at most three focused questions per round, each with a recommended answer and
reason, until the slice is clear. Treat "whatever you think", "sounds good",
silence, and fatigue as not settled.

## Hand off

Once the slice is clear, it is ready for `/discuss`. Stop here and tell the user to run
`/discuss` on the current slice, and carry the slice text plus the assumptions it
depends on into that handoff. If any of those assumptions proves false during
`/discuss` or build, stop and re-run `/survey` to revise and re-slice. Do not
patch around a broken assumption. Do not implement here.

## Land and drift

- **Land:** when a slice lands, re-run `/survey`. Add the slice to **Settled so
  far** with a one-line note on what it settled, update the **Current slice**,
  and pick the next slice. One current slice at a time.
- **Drift:** an assumption breaks or a new unknown surfaces; revise the
  **Assumption set** and re-slice. That is evolution, not cleanup debt. Do not
  keep a forward plan.
- **Done:** the effort is done when no further startable slice remains, or the
  user says stop.
