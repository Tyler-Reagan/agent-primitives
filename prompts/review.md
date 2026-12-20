---
description: "Review: independent review of plan adherence, deviations, and acceptance checks"
argument-hint: "[target]"
---
Input: the diff, plus the plan and `<plan>-notes.md` when they exist.
Output: the findings and deviations. With a plan, add them under "Review" in `<plan>-notes.md`.
Stop: after the findings.

Invoke the `review-against-plan` skill.

1. Confirm the change has been tidied (`/tidy`) and passed checks (`/test`).
2. Offer the user a look at the diff for taste calls.
3. Launch the `plan-reviewer` agent with the subagent tool in a fresh context (never `fork`), passing the plan path, the notes path, and the diff. If the subagent tool is missing, stop and tell the user to run `pi install npm:pi-subagents`; never do the review in this session.
4. Report the findings with the deviations, DECISION-CHANGING ones first. End with one line suggesting `/ponytail-review` for correctness, security, load and tests (skip it if Ponytail is not installed). If review leads to code edits, restart Refine at `/tidy`; otherwise next: `/ship`.

The user's arguments: $@
