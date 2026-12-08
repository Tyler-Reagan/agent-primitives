---
name: eli5
description: Explains a change or topic to someone who knows nothing about it, as one HTML page with big pictures and few words. Use when the user asks for an ELI5 or a plain explanation page, or takes it up when the Ship phase (/ship) offers it.
license: MIT
metadata:
  author: Tyler Reagan (https://github.com/Tyler-Reagan)
---

# ELI5

## Overview

The prompt (not from Thariq's `unknowns/` set): "Explain like I'm someone who knows nothing
about this topic, using a HTML artifact with big pictures and few words."

Capability names (`pages-dir`, `show-page`) mean what the agent-primitives rule says for this
harness; without the rule, use the defaults in brackets.

## When to Use

- The user asks for an ELI5, or for a page to explain a change or topic to a newcomer.
- `/ship` offers it and the user takes it up. Never run it unasked.

## Process

1. **Find the one idea** the reader must leave with, and the two or three that support it. Read
   the diff or the plan if it's about a change.
2. **Write one HTML page,** `<pages-dir>/YYYY-MM-DD_HHMMSS-eli5-<slug>.html`
   [`<workspace>/agent-pages/`]: a big picture (diagram, SVG, analogy drawing) per idea, a
   sentence or two under each, no jargon; a term that can't be avoided gets one plain line.
3. **Verify it renders,** then show it (`show-page` [give the absolute path once]).

## Common Rationalizations

| Rationalization | Reality |
|---|---|
| "A bit more detail won't hurt." | Few words is the brief. Cut until each picture has a sentence or two. |
| "The reader will know this term." | They know nothing about the topic. Explain it or drop it. |

## Red Flags

- Paragraphs, bullet lists of jargon, or code.
- A page with no pictures.

## Verification

- [ ] One page, a picture per idea, a sentence or two each.
- [ ] It rendered before the user saw it.
