---
name: write-breakdown
description: Trims an idea to one independently shippable slice and writes the one-page contract in docs/<idea>/breakdown.md. Use when an idea is not yet one shippable slice, or in /breakdown.
---

# Write breakdown

## Overview

A large idea fails when it is planned whole or chopped into a speculative sequence. This skill trims, never inventories: it finds the smallest slice that ships on its own without deferred work and writes that contract to `docs/<idea>/breakdown.md`. The contract is one page and freezes once the user confirms it.

## When to Use

- An idea is not yet one independently shippable slice and needs trimming.
- The user invokes `/breakdown`, or `/spec` or `/plan` routes back because scope stopped being one slice.
- A previous slice shipped and the idea needs its next smallest slice picked.
- An active task folder landed and needs cleanup before the next slice is chosen.

**When NOT to use:**

- The slice and acceptance are already clear and the user wants a spec: go to `/spec` (`write-spec`).
- The intent itself is unclear: go to `/ideate` (`collect-seed` / `plant-seed`).
- Work touching 1 or 2 files with no open decisions: skip the workflow; it leaves no docs.

## Loading Constraints

This skill requires a live, interactive user for the trimming decision and confirmation.

## Process

Read code only; do not edit source files.

### Phase 0: Landed-task cleanup check

Before trimming, check `docs/<idea>/breakdown.md` and `docs/<idea>/tasks/`:

1. **Find the active task folder.** If `Status:` is `active <task-slug>` and `docs/<idea>/tasks/<task-slug>/` exists, check whether that slice has landed.
2. **Verify before shipping.** A slice is shipped only when it has a merge sha and every `Done when` check passes. If either is missing, do not mark it shipped: tell the user what is missing and stop.
3. **Log and clean up.** When both hold, add the slice name and merge sha to `Shipped log`, change `Status` to `shipped <sha>`, and remove the landed `docs/<idea>/tasks/<task-slug>/` folder before picking the next slice. Git history keeps the landed docs.
4. **No active task folder.** Nothing to clean up; continue.

### Phase 1: Trim, never inventory

1. **Read the idea docs.** Read `docs/<idea>/seed.md`, `docs/<idea>/planted.md`, `docs/<idea>/breakdown.md` (if present), and any active task docs that exist. Seed and planted files are optional; clarity is the gate.
2. **Check the use threshold and entry rule.** Skip the workflow for 1 or 2 files with no open decisions. If the intent is not clear enough to name one outcome, hand back to `/ideate`.
3. **Ground facts with `find-unknowns`.** Invoke `find-unknowns` for code facts (`file:line`) relevant to the slice. Facts are yours to find; decisions are the user's.
4. **Map capabilities when the idea spans several.** If the idea bundles several independently testable capabilities, map them internally — stable kebab-case module ids, responsibility, dependencies, and build order — to find the first one that stands alone. Use the map as reasoning only: do not write a future-slice inventory or an open-row ledger.
5. **Propose the smallest slice that ships without deferred work.** It must be independently implementable, verifiable, and mergeable, with no placeholder or half-finished work outside it. Name what is explicitly not in the slice, and why it is deferred.
6. **Ask one batched question gate.** Present the proposed slice and ask only genuine decisions in a single batch, each with a recommended default and a one-clause reason. Offer narrowing if the user wants a smaller slice and confirm the slice, its `Done when` checks, and `Not in this slice` list.

### Phase 2: Write the one-page contract

Write `docs/<idea>/breakdown.md` (create the idea folder if needed) with the `Consumer:`/`Delete when:` line first, before the title, then the seven fields:

```markdown
Consumer: /spec. Delete when: this idea ships and is logged, or the idea closes.

# Breakdown: [Idea Name]

## Big idea
[The underlying outcome in a few lines]

## Current slice
[The one independently implementable, verifiable, mergeable slice]

## Why it stands alone
[Why this slice ships without deferred work or placeholders]

## Not in this slice
- [Explicitly excluded work and why it is deferred]

## Done when
- [Testable, verifiable condition that proves the slice is done]

## Status
active <task-slug>

## Shipped log
- [Slice name]: <merge sha> ([date]) — or "none yet"
```

1. Keep it to one page. No future-slice inventory, no open-row ledger, no speculative sequence.
2. Name the active task-slug as `nn-slug` (for example `01-first-slice`) when `/breakdown` selects a task folder. Keep `Status` as `active <task-slug>` until the slice merges; only then set it to `shipped <sha>`.
3. Present the draft and require explicit user confirmation or edits. Fold in corrections and re-present until the user confirms.

### Phase 3: Confirm, stop, and hand off

1. Save the confirmed contract to `docs/<idea>/breakdown.md`.
2. Name the next command and exact artifact path: `/spec` with `docs/<idea>/tasks/<nn-slug>/spec.md` (or `docs/<idea>/spec.md` when the user keeps the slice flat without a task folder).
3. **STOP YOUR TURN IMMEDIATELY.** Do not invoke `write-spec`, write a spec, or edit source code in this turn.

## Handoffs

- **`/ideate`** (`collect-seed` / `plant-seed`): back-edge when intent is too unclear to trim.
- **`/spec`** (`write-spec`): forward handoff with `docs/<idea>/tasks/<nn-slug>/spec.md`, or the flat `docs/<idea>/spec.md` when no task folder is used.
- **`/plan`** (`write-plan`): back-edge from `/spec` or `/plan` when scope stops being one slice.

## Common Rationalizations

| Rationalization | Reality |
| --- | --- |
| "I should list all future slices so nothing is lost." | Trimming beats inventory. Name only the current slice and what is not in it; pick the next slice later with `/breakdown`. |
| "An open-row ledger will track progress." | The contract is one page: `Status` and `Shipped log` are enough. No ledger. |
| "The slice merged, so I will mark it shipped." | `shipped` requires a merge sha and passing `Done when` checks. Without both, it is still `active`. |
| "The landed task folder is useful history." | Git keeps it. Clean up the landed task folder at the start of `/breakdown` and `/plan`. |
| "Add a placeholder so this slice can include the rest." | A slice that ships without deferred work and placeholders is the point. Trim narrower instead. |
| "I will write the spec now that the slice is clear." | Saving the breakdown is a checkpoint. Stop the turn and hand off to `/spec`. |
| "I will skip cleanup and just pick the next slice." | Unlogged landed work corrupts `Status` and `Shipped log`. Run the cleanup check first. |

## Red Flags

- Writing a future-slice inventory, speculative sequence, or open-row ledger.
- Marking `Status` as `shipped <sha>` without a merge sha or passing done-when checks.
- Skipping the landed-task cleanup check at the start.
- Saving `docs/<idea>/breakdown.md` without explicit user confirmation or without the `Consumer:`/`Delete when:` first line.
- Starting `write-spec`, `/spec`, or code edits in the same turn as saving the breakdown.
- Proposing a slice that needs placeholders or half-finished work outside it.

## Verification

- [ ] Landed-task cleanup ran first (or no active task folder existed).
- [ ] The slice was trimmed, not inventoried: no future-slice list and no open-row ledger.
- [ ] `docs/<idea>/breakdown.md` starts with `Consumer:`/`Delete when:` and has all seven fields: Big idea, Current slice, Why it stands alone, Not in this slice, Done when, Status, and Shipped log.
- [ ] The user explicitly confirmed the contract before saving.
- [ ] `Status` is `active <task-slug>` or `shipped <sha>`, with a merge sha only after merge and passing done-when checks.
- [ ] The handoff names `/spec` and `docs/<idea>/tasks/<nn-slug>/spec.md` (or the flat `docs/<idea>/spec.md`), and the turn stopped immediately.
