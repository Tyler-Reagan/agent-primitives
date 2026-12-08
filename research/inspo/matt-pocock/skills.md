# Matt Pocock — `skills`

Source: [mattpocock/skills](https://github.com/mattpocock/skills).

## What `agent-primitives` adopts

- **Small, sharp, harness-neutral skills:** Each skill owns one clear job with minimal boilerplate and no lock-in to a single agent harness.
- **Architectural grilling (`grill-me` pattern):** Actively interview the developer on ambiguous design choices before writing code. The value of grilling is not merely collecting requirements; it forces the developer to walk the design branches and understand the tradeoffs before implementation starts.
- **Direct collaboration:** Treat the agent as an honest, strict collaborator that surfaces weak assumptions rather than a rubber stamp.

## Where it shows up in `agent-primitives`

- `interview-me` asks one question at a time, ordered by architectural impact, and records settled decisions in the plan.
- `find-unknowns` surfaces hidden constraints and edge cases before planning begins.
- Every skill works standalone without requiring a framework wrapper.
