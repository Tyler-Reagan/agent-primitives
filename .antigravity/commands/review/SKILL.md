---
# Generated from commands-source/review.toml by scripts/sync-commands.sh; edit that file, not this one.
name: review
description: "Review: deslop the change, then an independent review against the plan and notes. Arguments: [target]. Only when the user explicitly asks."
disable-model-invocation: true
---

Invoke the `deslop` skill, then `review-against-plan`.

1. Deslop the change (the target given, else the branch since its merge-base plus uncommitted changes), then re-run the checks it could have broken.
2. Offer the user a look at the diff for taste calls.
3. Get an independent review with the plan path and the notes path.
4. Report the findings with the deviations, DECISION-CHANGING ones first. Next: `/ship`.

The user's arguments: whatever the user typed after /review
