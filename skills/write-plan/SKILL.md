---
name: write-plan
description: "Writes a task's plan file, the contract a builder with no access to the conversation can follow: route, decisions, unknowns, steps and acceptance checks. Use when a task's decisions are settled and it needs a plan before building, when the user asks for a plan, or in the Plan phase (/plan)."
license: MIT
metadata:
  author: Tyler Reagan (https://github.com/Tyler-Reagan), after Thariq Shihipar
---

# Write plan

## Overview

The plan is the contract. A builder starts from the plan file alone, so a gap in it surfaces as
a deviation instead of being filled from memory. One file per task holds everything the builder
needs: the approved spec (`docs/spec-<slug>.md` when present), what `find-unknowns` found, and the
steps to build it.

Plans live in `<workspace>/agent-pages/` (gitignored globally), or at a path the user gives.

## When to Use

- The decisions are settled (or have defaults) and the work needs steps before building.
- The user asks for a plan, or to resume one.
- Not for a one-file change with an obvious approach: just make it.

## The plan file

`<workspace>/agent-pages/YYYY-MM-DD_HHMMSS-<slug>.md` (or the path the user gave). The user asking
for a plan is the request for a plan file. Its implementation notes go next to it, in
`<plan>-notes.md`, kept by the builder (`build-from-plan`).

```markdown
---
task: "<the task in one line>"
---

# <title>

## Route
Phases in the order this task intends, each with what it ran; ✓ when done, ← here for now.

## Decisions
| # | Decision | Recommended / settled | Alternatives | Why | Settled by |

## Unknowns
Found (fact, file:line) and still to verify (what, and the default if it can't be).

## Steps
Numbered. Each: what, the files it touches, how to verify it, and whether to commit (message).

## Acceptance checks
Numbered commands with the output that passes.
```

## Process

Read code only; do not edit source files.

1. **Find the file.** Read the approved spec in `docs/spec-<slug>.md` when present. Then
   open the plan path the user gave, else the newest file in `<workspace>/agent-pages/` by
   filename timestamp whose `task` matches; create one if there's none. Say which in one line.
2. **Route first**, updated in place as phases are added, skipped or reordered.
3. **Decisions:** every decision has a default that stands if nobody answers. A missing one goes
   to the user (or back to `write-spec`), not into a step.
4. **Steps** so a builder with no conversation could follow them: real paths, the order, what
   each step reads first, and the build rules that matter here (commit or not, never push).
5. **Acceptance checks:** commands anyone can run, with the expected output. Prefer checks that
   fail loudly over ones that need judgment.
6. **Three or more decisions:** offer a decisions-first page (`make-pages`) with Thariq's prompt:
   "Write an implementation plan for [X] as HTML, but lead with the decisions I'm most likely to
   tweak: data model changes, new type interfaces, and anything user-facing. Bury the mechanical
   refactoring at the bottom." The Markdown file stays the contract.
7. **End of planning.** Say the plan's path and that building starts when the user says so (or
   runs `/build`). Do not start building until the user explicitly approves.

## Common Rationalizations

| Rationalization | Reality |
|---|---|
| "The builder can ask if something's unclear." | It can't. Every open point needs a default in the file. |
| "I'll put the plan in chat." | Chat isn't read by the builder or by the next session. The file is. |
| "Acceptance checks are obvious from the steps." | Write them out with expected output; they're what proves the build. |
| "They said it looks good, so I'll start." | Approval of the plan isn't the go to build. Ask, or wait for `/build`. |

## Red Flags

- A step that says "as discussed" or relies on something only the conversation has.
- A Decisions row with no default, or a decision buried in a step.
- No acceptance checks, or checks without expected output.
- Code edits while the plan is being written.

## Verification

- [ ] The file is in `<workspace>/agent-pages/` (or the path given) with `task` front matter and the five sections in order.
- [ ] Every decision has a default; every step names its files and its verification.
- [ ] Every acceptance check is a runnable command with its expected output.
