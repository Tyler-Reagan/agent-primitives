---
description: "Ideate: capture a seed in docs/seeds/<idea-name>.md, then optionally plant it into a stress-tested proposal"
argument-hint: "[idea or ask]"
---
Input: the idea or ask below, and any matching seed in `docs/seeds/`.
Output: `docs/seeds/<idea-name>.md`, then `docs/seeds/<idea-name>.planted.md` if the user plants it.
Stop: after each seed file is saved, for the user's confirmation.

Read the code; do not change source unless the user asks.

1. If no seed exists for this idea, invoke the `collect-seed` skill and save the confirmed seed. Stop the turn.
2. When the user wants to explore or stress-test the seed, invoke the `plant-seed` skill and save the planted proposal. Stop the turn.
3. When the seed is concrete enough to specify, say so. Next: `/spec`.

The idea: $@
