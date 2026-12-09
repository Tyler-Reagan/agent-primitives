---
name: make-pages
description: Makes a standalone HTML or Markdown+Mermaid visual page when seeing beats reading — such as divergent design directions, side-by-side options, fake-data UI mocks, decisions-first plans, or explainers. Phase-agnostic and usable from Ideate, Define, Plan, or on demand. Use when seeing beats reading, when the user asks for a page, mock, explainer, or visual comparison, or when a spec or plan has three or more decisions to review.
---

# Make pages

## Overview

Pages are a phase-agnostic visual tool, not a phase: make one whenever the user decides better by seeing than by reading — during Ideate (`plant-seed`), Define (`write-spec`), Plan (`write-plan`), or standalone. Pick the cheapest format that shows the point.

Pages go in `docs/pages/<slug>.html` (or `.md`), or at a path the user gives.

## When to Use

- Divergent directions or side-by-side options to compare visually.
- A UI layout or interaction mock with fake data before wiring real code.
- A decisions-first visual view of a spec or plan with three or more decisions.
- An explainer or architecture diagram where chat prose falls short.

**When NOT to use:** Short answers that belong in chat, or simple tabular data a Markdown table already shows.

## Process

1. **Choose the cheapest format** that fits:
   - **HTML** when visual layout, side-by-side comparison, tokens, motion, or interaction matters. HTML may load Mermaid from a CDN.
   - **Markdown with Mermaid or SVG** for flows, diagrams, and structural comparisons at a fraction of the tokens.
   - **Chat** for anything short. Stop here.
2. **Pick a technique** when one fits:
   - *Divergent directions* (Ideate / Define): one HTML page with 3-4 genuinely different directions so the user can react to what each leads with, not only how it looks.
   - *Mock before you wire* (Define / Plan): one standalone HTML file mocking the UI with fake data and no build step, so the user reacts to layout before touching the real app.
   - *Decisions first* (Plan): lead with the decisions the user is most likely to tweak (data model, interfaces, user-facing behavior) and push mechanical steps to the bottom.
3. **Write** to `docs/pages/<slug>.html` (or `.md`, or the path the user gave; create `docs/pages/` if missing). Embed the key context (decisions, options, or spec/plan summary) so the page stands on its own.
4. **Verify it renders** without errors, then show the page or share its path.
5. **End the turn on the page.** Ask for the user's reaction next turn.

## Common Rationalizations

| Rationalization | Reality |
| --- | --- |
| "HTML looks more impressive." | It costs more tokens and time. Use Markdown with Mermaid when structure is all that is needed. |
| "It will render; no need to check." | A broken or blank page wastes attention. Verify before showing. |
| "I will ask questions while they look." | Questions on top of a page split attention. End the turn on the page and ask next turn. |

## Red Flags

- Making a page for something a short chat reply covers.
- Showing a page without verifying it renders.
- A page that links out to another doc instead of embedding the context needed to react.

## Verification

- [ ] The page is saved to `docs/pages/<slug>.html` (or `.md`, or the user's path) and stands on its own.
- [ ] It was verified to render without errors before being shown.
- [ ] The turn ended on the page.
