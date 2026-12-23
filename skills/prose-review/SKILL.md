---
name: prose-review
description: Reviews human-facing docs and prose in a diff for AI writing tells and suggests crisp rewrites without editing files. Use when reviewing READMEs, docs, PR text, or markdown changes before shipping.
license: MIT
metadata:
  author: Tyler Reagan (https://github.com/Tyler-Reagan), after Lauren Tan (pstack)
---

# Prose Review

## Overview

AI-generated prose carries tells that mechanical checks miss: inflated verbs, filler clauses, forced triads, vague attributions, abstract metaphor nouns, and generic conclusions. Review changed human-facing prose and return numbered rewrite suggestions without modifying files until the user asks.

## When to Use

- Reviewing READMEs, human-facing docs, markdown files, UI copy, or PR descriptions in a diff before shipping.
- Not for code logic (use `ponytail-review`), and not for context-budget audits of agent instructions (use `agent-docs-audit`).

## Scope

Default to human-facing prose and documentation files added or modified in the current diff against the default branch, plus uncommitted changes, or the exact files the user named. Skip agent-facing files (`AGENTS.md`, `CLAUDE.md`, `SKILL.md`).

## Rules

Check every changed passage against these rules (rule numbers are stable IDs; mechanical checks like em-dashes, curly quotes, decorative emojis, and banned AI words are also caught by `extensions/prose.ts`):

3. No trailing "-ing" phrases that add no fact ("highlighting...", "ensuring...").
5. No vague attributions ("experts believe"). Name the source or delete.
7. No AI vocabulary: additionally, crucial, delve, enhance, foster, landscape, pivotal, showcase, testament, underscore, vibrant.
8. Say "is" or "has", not "serves as", "stands as", "boasts", "features".
9. No "not just X, but Y". State the point.
10. Don't force ideas into threes.
11. One name per thing. Repeat it.
12. No "from X to Y" unless X and Y sit on a real scale.
13. No em dashes, en dashes, or hyphens used as dashes, and no parentheses in their place. Use a period or a comma.
14. A colon goes before a list or an example, never mid-sentence as a connector.
15. Don't bold every proper noun or acronym.
16. No bold label and colon that restates its line ("**Performance:** Performance improved..."). A bold lead-in that ends in a period and adds new detail is fine.
17. Sentence case headings.
18. No decorative emojis.
19. Straight quotes.
20. No chatbot phrases ("I hope this helps!", "Let me know if...").
22. No praise or agreement openers. Respond directly.
23. Cut filler. "In order to" becomes "to". Delete "it is important to note that".
24. One hedge at most: "may".
25. No generic conclusions. State specific plans or facts.
26. No abstract metaphor nouns: substrate, wedge, vector, nexus, primitive, harness, surface, scaffolding, paradigm, ratchet, north star, flywheel. Use the concrete word (except when a word is the repo's established domain term or proper name).
27. Say what it does, not how it feels. Name the mechanism or the number. Cut a sentence that could appear unchanged in another project's docs.
28. One idea per sentence. Split a sentence the reader has to reread.
29. Active voice. Name the actor unless it is unknown or doesn't matter.
30. Cut adverbs or use a stronger verb. Give the number.
31. Use the plain word: "use", not "utilize" or "leverage".
32. No metaphor, aphorism, personified code, or figurative verb where a literal phrase exists.
33. Write whole sentences with their articles and verbs. Spell out arrows and abbreviations where prose reads better as sentences.

## Process

1. **Locate changed prose.** Read every human-facing doc, README, markdown file, or copy block in scope.
2. **Scan line by line.** Flag violations without altering technical meaning, code blocks, links, or established project terms.
3. **Output numbered findings (edit nothing).** For each finding, give:
   - File and line (`path:L12`)
   - The current sentence or phrase
   - The proposed plain rewrite (preserving meaning and register)
4. **End cleanly.** Finish with a one-line verdict (`Ship.` or `Fix N items before shipping.`) so the user can reply with `"fix 1 and 3"` or `"fix all"`.

## Common Rationalizations

| Rationalization | Reality |
|---|---|
| "The phrasing sounds polished and professional." | AI filler sounds generic, not clear. Concrete mechanisms and plain verbs beat inflated prose. |
| "I'll just rewrite the file directly to save a turn." | This is a report-only review. Present numbered rewrites so the author keeps control of voice and tone. |

## Red Flags

- Editing files during a review pass without the user asking.
- Flagging code blocks, identifiers, or proper project names under rule 26 or 33.
- Suggesting rewrites that drop concrete numbers, links, or technical accuracy.

## Verification

- [ ] Every human-facing prose file in scope was reviewed against the rules above.
- [ ] Zero files were edited; findings are numbered with concrete rewrites.
