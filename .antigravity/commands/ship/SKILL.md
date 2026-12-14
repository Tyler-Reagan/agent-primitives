---
# Generated from commands-source/ship.toml by scripts/sync-commands.sh; edit that file, not this one.
name: ship
description: "Ship: run pre-launch readiness checks, rollout plan, and rollback strategy. Arguments: [target]. Only when the user explicitly asks."
disable-model-invocation: true
---

Input: the change, after `/tidy`, `/test`, and `/review`.
Output: a GO or NO-GO call with the rollout and rollback plans. With a plan, add it under "Ship" in `<plan>-notes.md`.
Stop: after the readiness call. Merging, tagging, and deploying stay the user's call.
Follow the `magus` rules.

Invoke the `shipping-and-launch` skill on the change.

1. Run the applicable pre-launch checks (quality, security, performance, accessibility, infrastructure, documentation) — skip sections that don't apply to this repo or change and say which.
2. Confirm rollout strategy (feature flags / staged rollout if applicable) and monitoring signals.
3. Write a concrete rollback plan and summarize a GO / NO-GO readiness call with blockers and risks.
4. Merging, tagging, and deploying stay the user's call.

The user's arguments: whatever the user typed after /ship
