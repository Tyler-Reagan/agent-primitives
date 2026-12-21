---
description: "Breakdown: trim an idea to one shippable slice and write docs/<idea>/breakdown.md"
argument-hint: "<idea or slice request>"
---
Input: the idea or slice request below, and any `docs/<idea>/seed.md` or `docs/<idea>/planted.md`.
Output: `docs/<idea>/breakdown.md`, with the active slice under `docs/<idea>/tasks/<nn-slug>/` when specified.
Stop: after `breakdown.md` is saved and summarized, for the user's confirmation.

Read the code; do not change source unless the user asks.

Use threshold: skip the workflow for small work touching 1 or 2 files with no open decisions; it leaves no docs. Entry rule: start at the earliest unsettled phase — unclear intent starts `/ideate`; an idea that is not yet one independently shippable slice starts `/breakdown`; a clear slice starts `/spec`; a confirmed slice and acceptance start `/plan`.

1. Invoke the `write-breakdown` skill on the idea and its existing docs under `docs/<idea>/`.
2. Start with the landed-task cleanup check: if an active task folder has merged with passing done-when checks, log its merge sha in `Shipped log`, mark `Status` as `shipped <sha>`, and remove the landed task folder before trimming.
3. Trim the idea to the smallest slice that ships without deferred work. Surface one batched question gate for genuine decisions, with a recommended default for each. Never inventory future slices.
4. Write the confirmed one-page contract to `docs/<idea>/breakdown.md` with the seven fields: Big idea, Current slice, Why it stands alone, Not in this slice, Done when, Status, and Shipped log.
5. Summarize the saved contract and stop the turn for explicit user confirmation. Next: `/spec`, with `docs/<idea>/tasks/<nn-slug>/spec.md` (or `docs/<idea>/spec.md` when kept flat).

The idea: $@
