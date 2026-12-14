---
# Generated from commands-source/review.toml by scripts/sync-commands.sh; edit that file, not this one.
name: review
description: "Review: independent review of correctness, plan adherence, deviations, and conventions. Arguments: [target]. Only when the user explicitly asks."
disable-model-invocation: true
---

Input: the diff, plus the plan and `<plan>-notes.md` when they exist.
Output: the findings and deviations. With a plan, add them under "Review" in `<plan>-notes.md`.
Stop: after the findings.
Follow the `magus` rules.

Invoke the `review-against-plan` skill.

1. Confirm the change has been tidied (`/tidy`) and passed checks (`/test`).
2. Offer the user a look at the diff for taste calls.
3. Get an independent read-only review with the plan path and the notes path, checking correctness, adherence to settled decisions, soundness of deviations, and project conventions.
4. Report the findings with the deviations, DECISION-CHANGING ones first. If review leads to code edits, restart Refine at `/tidy`; otherwise next: `/ship`.

The user's arguments: whatever the user typed after /review
