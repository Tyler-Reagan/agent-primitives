---
# Generated from commands-source/ideate.toml by scripts/sync-commands.sh; edit that file, not this one.
name: ideate
description: "Ideate: capture a seed in docs/seeds/<idea-name>.md, then optionally plant it into a stress-tested proposal. Arguments: [idea or ask]. Only when the user explicitly asks."
disable-model-invocation: true
---

Input: the idea or ask below, and any matching seed in `docs/seeds/`.
Output: `docs/seeds/<idea-name>.md`, then `docs/seeds/<idea-name>.planted.md` if the user plants it.
Stop: after each seed file is saved, for the user's confirmation.
Follow the `magus` rules.

Read the code, change none of it.

1. If no seed exists for this idea, invoke the `collect-seed` skill and save the confirmed seed. Stop the turn.
2. When the user wants to explore or stress-test the seed, invoke the `plant-seed` skill and save the planted proposal. Stop the turn.
3. When the seed is concrete enough to specify, say so. Next: `/spec`.

The idea: whatever the user typed after /ideate
