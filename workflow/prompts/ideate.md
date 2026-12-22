---
description: "Ideate: capture a seed in docs/<idea>/seed.md, then optionally plant it into docs/<idea>/planted.md"
argument-hint: "[idea or ask]"
---
Input: the idea or ask below, and any existing seed in `docs/<idea>/seed.md` or planted proposal in `docs/<idea>/planted.md`.
Output: `docs/<idea>/seed.md`, then `docs/<idea>/planted.md` if the user plants it.
Stop: after each seed file is saved, for the user's confirmation.

Read the code; do not change source unless the user asks.

Use threshold: skip the workflow for small work touching 1 or 2 files with no open decisions; it leaves no docs. Entry rule: start at the earliest unsettled phase — unclear intent starts `/ideate`; a slice that is not yet independently shippable starts `/breakdown`; a clear slice starts `/spec`; a confirmed slice and acceptance start `/plan`.

1. If no seed exists for this idea, confirm the idea clears the use threshold, invoke the `collect-seed` skill, and save the confirmed `docs/<idea>/seed.md`. Stop the turn.
2. When the user wants to explore or stress-test the seed, invoke the optional `plant-seed` skill and save the confirmed `docs/<idea>/planted.md`. Stop the turn.
3. When the idea is concrete enough to move on, end with the next command and its exact artifact path: `/breakdown` to trim to one slice (`docs/<idea>/breakdown.md`), or `/spec` when the slice and acceptance are clear (`docs/<idea>/spec.md`, or `docs/<idea>/tasks/<nn-slug>/spec.md` once `/breakdown` has run).

The idea: $@
