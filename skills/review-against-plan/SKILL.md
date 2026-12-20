---
name: review-against-plan
description: Reviews a change against its plan's decisions, the builder's deviations, and acceptance checks. Use when a plan-built change is ready for review, or in the Review phase (/review).
license: MIT
metadata:
  author: Tyler Reagan (https://github.com/Tyler-Reagan), after Thariq Shihipar
---

# Review against plan

## Overview

A reviewer that sees only the diff checks the code. Given the plan and the notes, it also checks
that the decisions were built as settled and that each deviation was sound. It does not judge
code quality; that is `/ponytail-review`'s job. The user's own look
comes first, for the taste calls no reviewer can make for them.

Plans live in `docs/plan-<slug>.md`, or at a path the user gives. Run
the review in a fresh read-only context (or review it yourself against the plan if unavailable) so
edits cannot sneak in.

## When to Use

- A change built from a plan has been tidied (`/tidy`) and passed its checks (`run-checks`).
- The user asks for a review of a change against its plan.
- Without a plan, review the diff alone and say there was no plan to check against.

## Process

1. **Find the plan and notes:** the paths given, else the `docs/plan-*.md` whose task matches the
   change, and `<plan>-notes.md`. Pick the diff: the branch against its base, plus uncommitted
   changes. Say both in one line.
2. **Offer the user a look first,** in one line: the diff (or `git diff`), for taste calls.
   Default: go on to the review.
3. **Run the review** in a fresh read-only context on the diff (or review it yourself against the
   plan). Give the plan path and the notes path in the same message as the
   diff. The brief is [references/plan-reviewer.md](references/plan-reviewer.md), the same file as
   the `plan-reviewer` agent; paste its body when no such agent is loaded. It asks for: decisions
   built as settled, deviations sound and logged, acceptance checks real. Findings with file:line
   and a severity (Critical, Required, Optional, Nit).
4. **Check the findings** you'll pass on: open each file:line. Drop what's wrong; say you did.
5. **Report** the findings by severity, then the deviations from the notes, with every
   DECISION-CHANGING one first and as a question. The user decides what gets fixed. End with one
   line: run `/ponytail-review` for correctness, security, load and tests (skip if Ponytail is absent).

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
