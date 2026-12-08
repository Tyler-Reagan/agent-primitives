---
name: make-pages
description: Makes a page (HTML, or Markdown with a Mermaid diagram) that shows the user what chat can't, such as side-by-side options, a mock with fake data, a decisions-first plan or an explainer. Use when seeing beats reading, when the user asks for a page, mock, explainer or design directions, or when a plan has three or more decisions.
license: MIT
metadata:
  author: Tyler Reagan (https://github.com/Tyler-Reagan), after Thariq Shihipar
---

# Make pages

## Overview

Pages are a tool, not a phase: make one when the user decides better by seeing than by reading.
Pick the cheapest format that shows it.

Pages go in `<workspace>/agent-pages/`, not in a hidden folder or outside the workspace: some
harnesses' browsers refuse those. If plan mode blocks writing there, write to the plan folder it
names, or put the content in chat.

## When to Use

- Options that need comparing side by side, a design or layout to react to, motion or
  interaction, an explainer for an unfamiliar field, a plan with three or more decisions.
- Not for short answers (chat) or for structure a Markdown table already shows.

## Process

1. **Choose the format** by what the moment needs:
   - **HTML** when seeing beats reading: side-by-side options, rendered design or tokens, motion,
     interaction, an editor the user exports from. HTML loads Mermaid from a CDN.
   - **Markdown with Mermaid or SVG** for structure, flows, reports and plans, at a fraction of
     the tokens; diagrams belong in the Markdown plan too.
   - **Chat** for anything short. Stop here.
2. **Check the prerequisites** once; if one is missing, say so in one line with how to add it and
   carry on: `agent-pages/` is gitignored (`git check-ignore -q agent-pages/x`; the fix is
   `echo 'agent-pages/' >> ~/.config/git/ignore`), and the current mode can write there.
3. **Pick a technique** when one fits (Thariq Shihipar's prompts):
   - *Divergent directions*, no clear picture of the result: "Make me one HTML page with 4 wildly
     different design directions so I can react to them." Vary what each leads with, not only
     how it looks. Ask for the pick next turn (your question tool if you have one, else a plain question).
   - *Mock before you wire*, UI work: "Before wiring anything up, make a single HTML file mocking
     [X] with fake data. I want to react to the layout before you touch the real app." One
     standalone file, no build step.
   - *Decisions first*, a plan: lead with what the user is likely to tweak (see `write-plan`).
4. **Look at an example first** when writing HTML and
   `~/Projects/reference-repos/html-effectiveness` exists: read its `index.html` or
   `unknowns/index.html` and one or two pages of the matching kind. Copy their structure, not
   their look.
5. **Write** to `<workspace>/agent-pages/YYYY-MM-DD_HHMMSS-<slug>.html` (or `.md`; create the
   folder if missing). A page can't link to the plan file (it may sit outside the
   workspace), so embed what it needs, such as the Route and the decisions.
6. **Verify it renders** (open it, or fetch it and check for errors), then show it with your
   harness's tool for showing files. With none, serve the folder locally
   (`python3 -m http.server 8765 --bind 127.0.0.1 --directory agent-pages`) and open it in a
   browser tool if you have one, else give the absolute path once.
7. **End the turn on the page.** Ask for the reaction next turn.

## Common Rationalizations

| Rationalization | Reality |
|---|---|
| "HTML looks more impressive." | It costs more tokens and time. Markdown with Mermaid reads as well for structure. |
| "It'll render, no need to check." | A blank page wastes the user's attention. Verify before showing. |
| "I'll ask while they look." | Questions on top of a page split attention. Page this turn, question next. |

## Red Flags

- A page for something a short chat reply covers.
- A page shown without being opened or fetched first.
- A page that links to the plan file instead of embedding what it needs.
- Pages written into the repo outside `agent-pages/`, or an `agent-pages/` git doesn't ignore.

## Verification

- [ ] The file is in `agent-pages/` and git ignores it.
- [ ] It was rendered or fetched without errors before the user saw it.
- [ ] The turn ended on the page.
