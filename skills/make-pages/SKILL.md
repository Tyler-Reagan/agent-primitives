---
name: make-pages
description: Makes a standalone HTML visual page when seeing beats reading, such as divergent design directions, side-by-side options, fake-data UI mocks, decisions-first plans, architecture diagrams, or explainers. Phase-agnostic and usable from Ideate, Spec, Plan, or on demand. Use when seeing beats reading, when the user asks for a page, mock, explainer, diagram, or visual comparison, or when a spec or plan has three or more decisions to review.
license: MIT
metadata:
  author: Tyler Reagan (https://github.com/Tyler-Reagan), after Thariq Shihipar
---

# Make pages

## Overview

Pages are a phase-agnostic visual tool, not a phase. Make a standalone HTML page whenever the user decides better by seeing than by reading during Ideate (`plant-seed`), Spec (`write-spec`), Plan (`write-plan`), or standalone.

Pages go in `<workspace>/agent-pages/` (gitignored globally), or at a path the user gives.

## When to Use

- Divergent directions or side-by-side options to compare visually.
- A UI layout or interaction mock with fake data before wiring real code.
- A decisions-first visual view of a spec or plan with three or more decisions.
- An explainer or architecture diagram where chat prose falls short.

**When NOT to use:** Short answers that belong in chat, or simple tabular data a Markdown table already shows.

## Process

1. **Choose the format:**
   - **Standalone HTML (default):** Always produce a single self-contained `.html` file (inline CSS/SVG, or Mermaid/scripts as needed) so it opens and renders directly in a browser without a build step.
   - **Markdown with Mermaid:** Only when the user explicitly asks for Markdown instead of HTML.
   - **Chat:** For anything short. Stop here.
2. **Check the gitignore prerequisite** once (`git check-ignore -q agent-pages/x`). If missing, note the one-line fix (`echo 'agent-pages/' >> ~/.config/git/ignore`) and carry on.
3. **Pick a technique** when one fits:
   - *Divergent directions* (Ideate / Spec): one HTML page with 3-4 genuinely different directions so the user can react to what each leads with, not only how it looks.
   - *Mock before you wire* (Spec / Plan): one standalone HTML file mocking the UI with fake data and no build step, so the user reacts to layout before touching the real app.
   - *Decisions first* (Plan): lead with the decisions the user is most likely to tweak (data model, interfaces, user-facing behavior) and push mechanical steps to the bottom.
4. **Write** to `<workspace>/agent-pages/YYYY-MM-DD_HHMMSS-<slug>.html` (or the path the user gave; create `agent-pages/` if missing). Embed the key context (decisions, options, or spec/plan summary) so the page stands on its own.
5. **Verify it renders** without errors, then show the page or share its path.
6. **End the turn on the page.** Ask for the user's reaction next turn.

## Common Rationalizations

| Rationalization | Reality |
| --- | --- |
| "Markdown with Mermaid is enough." | A raw `.md` file does not render diagrams in a browser pane. Produce a standalone `.html` file unless the user asked for Markdown. |
| "It will render; no need to check." | A broken or blank page wastes attention. Verify before showing. |
| "I will ask questions while they look." | Questions on top of a page split attention. End the turn on the page and ask next turn. |

## Red Flags

- Producing only a Markdown file when the user invoked `make-pages`.
- Making a page for something a short chat reply covers.
- Showing a page without verifying it renders.
- A page that links out to another doc instead of embedding the context needed to react.
- Pages written into the repo outside `agent-pages/` (unless the user gave an explicit path), or an `agent-pages/` git doesn't ignore.

## Verification

- [ ] The page is a standalone `.html` file saved to `<workspace>/agent-pages/` (gitignored, or at the user's explicit path) and stands on its own.
- [ ] It was verified to render without errors before being shown.
- [ ] The turn ended on the page.
