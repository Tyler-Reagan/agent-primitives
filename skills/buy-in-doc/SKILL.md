---
name: buy-in-doc
description: Packages a change's prototype, plan and implementation notes into one doc the user can share to get buy-in on shipping it, leading with the demo. Use when the user asks for a buy-in doc, pitch or write-up to share before shipping, or takes it up when the Ship phase (/ship) offers it.
license: MIT
metadata:
  author: Tyler Reagan (https://github.com/Tyler-Reagan), after Thariq Shihipar
---

# Buy-in doc

## Overview

Thariq Shihipar's prompt: "Package the prototype, the spec, and the implementation notes into a
single doc I can drop in Slack to get buy-in on shipping [X]. Lead with the demo." The reader
wasn't in the planning, so the doc shows what it does before saying how.

Capability names (`plan-dir`, `pages-dir`, `show-page`) mean what the agent-primitives rule says
for this harness; without the rule, use the defaults in brackets.

## When to Use

- The user asks for a buy-in doc, pitch or shareable write-up of a change.
- `/ship` offers it and the user takes it up. Never run it unasked.

## Process

1. **Gather:** the plan in `plan-dir` [`<workspace>/agent-pages/`] and its `<plan>-notes.md`, the
   diff, and anything demoable: a prototype or mock page, screenshots, a command that shows it
   working.
2. **Pick the format** as `make-pages` says: one HTML page when the demo is visual, else
   Markdown.
3. **Write** `<pages-dir>/YYYY-MM-DD_HHMMSS-buy-in-<slug>.html` (or `.md`)
   [`<workspace>/agent-pages/`], in this order:
   1. **The demo:** the thing working, embedded or linked, with a one-line caption.
   2. **What and why:** the problem and the change, in a few sentences.
   3. **Decisions:** the ones a reader might question, each with its reason.
   4. **Deviations and risks:** from the notes, plainly.
   5. **The ask:** what you want the reader to agree to.
4. **Verify it renders,** then show it (`show-page` [give the absolute path once]).

## Common Rationalizations

| Rationalization | Reality |
|---|---|
| "The plan is the doc." | The plan is for a builder. The reader needs the demo first. |
| "Leave out the deviations, it's a pitch." | Hidden risks cost more trust than they save. |

## Red Flags

- A doc that opens with background instead of the demo.
- Claims the diff or notes don't support.

## Verification

- [ ] The doc leads with the demo and ends with the ask.
- [ ] Every claim traces to the plan, the notes or the diff.
- [ ] It rendered before the user saw it.
