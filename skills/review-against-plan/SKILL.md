---
name: review-against-plan
description: Gets an independent review of a change that checks it against its plan's decisions and the builder's deviations, not only the code, and reports the findings together with the deviations. Use when a change built from a plan is ready for review, when the user asks for a review against the plan, or in the Review phase (/review).
license: MIT
metadata:
  author: Tyler Reagan (https://github.com/Tyler-Reagan), after Thariq Shihipar
---

# Review against plan

## Overview

A reviewer that sees only the diff checks the code. Given the plan and the notes, it also checks
that the decisions were built as settled and that each deviation was sound. The user's own look
comes first, for the taste calls no reviewer can make for them.

The plan folder is where your harness's plan mode says plans go, else `<workspace>/agent-pages/`.
The reviewer is a fresh read-only subagent, never a `/review` command: a command of that name
may be this repo's own and would loop back into this skill, and a built-in one may be able to
edit. A subagent can still run shell, so tell it not to edit.

## When to Use

- A change built from a plan has passed its checks (`run-checks`) and been desloped.
- The user asks for a review of a change against its plan.
- Without a plan, review the diff alone and say there was no plan to check against.

## Process

1. **Find the plan and notes:** the paths given, else the newest plan in the plan
   folder whose task matches the change, and `<plan>-notes.md`. Pick the
   diff: the branch against its base, plus uncommitted changes. Say both in one line.
2. **Offer the user a look first,** in one line: the diff in their harness's diff view (or
   `git diff`), for taste calls. Their reactions come back as comments or in chat. Default: go
   on to the review.
3. **Run the review:** a fresh read-only subagent on the diff; with none, review it yourself
   against the plan. Give the plan path and the notes path in the same message as the
   diff, and ask for: decisions built as settled, deviations sound and logged, acceptance checks
   real, plus correctness, readability and security. Findings with file:line and a severity
   (Critical, Required, Optional, Nit).
4. **Check the findings** you'll pass on: open each file:line. Drop what's wrong; say you did.
5. **Report** the findings by severity, then the deviations from the notes, with every
   DECISION-CHANGING one first and as a question. The user decides what gets fixed.

## Common Rationalizations

| Rationalization | Reality |
|---|---|
| "The diff speaks for itself." | Without the plan the reviewer can't see a decision built wrong. |
| "I'll review it myself, I know the plan." | You also know the conversation, so you'll miss the same gaps. A fresh reviewer first. |
| "The user can skip the look." | Default is to move on, but taste calls are theirs. Offer it. |
| "I'll fix the findings now." | Report first. Fixes are the user's call. |

## Red Flags

- A review prompt without the plan and notes paths.
- Findings passed on without opening their file:line.
- Deviations missing from the report, or a DECISION-CHANGING one not put as a question.
- Edits made during the review.

## Verification

- [ ] The reviewer got the plan path, the notes path and the diff.
- [ ] Every reported finding has a file:line you opened.
- [ ] The report lists the notes' deviations, DECISION-CHANGING ones first.
