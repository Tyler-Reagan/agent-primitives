---
name: unslop-human-docs
description: Cuts AI writing tells from human-facing docs, markdown, copy, and prose in a change, rewriting text cleanly while preserving meaning and intended tone. Use when editing or cleaning up human-facing prose, READMEs, docs, PR text, or markdown in a diff, branch, or path, or in the Tidy phase (/tidy).
license: MIT
metadata:
  author: Tyler Reagan (https://github.com/Tyler-Reagan), after Lauren Tan (pstack)
---

# Unslop Human Docs

## Overview

AI-generated prose carries unmistakable tells: inflated vocabulary, filler clauses, forced triads, em-dash piles, decorative emojis, and vague conclusions. Scan changed human-facing prose against concrete rules and rewrite it into clear, direct writing while preserving meaning and intended tone.

## When to Use

- In the Tidy phase (`/tidy`) whenever the diff touches READMEs, human-facing docs, markdown files, UI copy, commit/PR descriptions, or surviving doc comments.
- Any time you want to strip AI writing patterns from a human-facing document or draft.
- Not for rewriting code logic (use `prune-dead-code`, `harden-boundaries`, and `simplify-code`), and not for context-budget pruning of agent-facing instructions (use `unslop-agent-docs`).

## Scope

Default to human-facing prose and documentation files added or modified in the current diff against the default branch, plus uncommitted changes, or the exact files/text the user named.

## Rules

Scan for every pattern below and rewrite. Rule numbers are stable IDs; a removed rule leaves a gap.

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

1. **Locate changed prose.** Identify every human-facing doc, README, markdown file, user-facing copy string, or text block in scope.
2. **Scan line by line against the rules.** Flag every violation without altering technical meaning, code snippets, or established project terminology.
3. **Rewrite in place.** Replace flagged phrasing with crisp, concrete sentences that match the document's intended register.
4. **Re-read the result.** Verify no meaning was lost, no links or code blocks were broken, and the prose reads naturally rather than robotic.
5. **Report concisely.** Name the touched files and the main categories of tells removed.

## Common Rationalizations

| Rationalization | Reality |
|---|---|
| "The phrasing sounds polished and professional." | AI filler sounds generic, not clear. Concrete mechanisms and plain verbs beat inflated prose. |
| "Em dashes and bold lead-ins make it scannable." | Overused dashes and restating bold labels clutter paragraphs; short sentences and real lists scan faster. |
| "Only a few words are AI vocabulary." | Fixing every tell in the diff takes seconds and prevents slop from setting the tone for future docs. |

## Red Flags

- Rewriting code blocks, identifiers, or proper project names under rule 26 or 33.
- Changing factual meaning or dropping concrete numbers while tightening sentences.
- Leaving decorative emojis, chatbot openers, or generic summary paragraphs in touched docs.

## Verification

- [ ] Every human-facing prose file in scope was scanned against the rules above.
- [ ] Meaning, links, code blocks, and established technical terms are intact.
- [ ] Report lists touched files and the tells removed.
