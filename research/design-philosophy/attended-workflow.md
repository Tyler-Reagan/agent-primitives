# Attended Workflow Design Philosophy

Guiding principles behind `agent-primitives`, synthesized from AI Engineer talks, Latent Space essays, and practical attended development.

## Guiding rules

1. **Every element must serve human decisions.** Omit content, settings, terminology, or UI that do not directly help the developer make or verify a decision.
2. **Attended work only.** `agent-primitives` targets a developer working interactively in a CLI or desktop app. Unattended background factories and auto-merge loops are out of scope.
3. **Honest collaborator, not a rubber stamp.** Skills should push back on vague specs, surface unknowns, and test understanding rather than silently guessing or agreeing.
4. **Build only the gap.** Never duplicate what coding harnesses already ship natively (plan modes, question forms, built-in subagents, goal loops).

## The life of a decision

Design-time specs alone are not enough: stronger models encounter more unspecified decisions during implementation. Effective attended workflows track a decision across four stages:

1. **Capture** — Surface unknowns and settle architectural decisions before coding (`find-unknowns`, `interview-me`, `write-plan`).
2. **Carry** — Record decisions and deviations made during implementation so nothing is silently lost (`build-from-plan` and `<plan>-notes.md`).
3. **Check** — Verify both the code (`run-checks`, `deslop`, `review-against-plan`) and the developer's own understanding (`quiz`, `buy-in-doc`, `eli5`).
4. **Codify** — Turn recurring decisions into project rules, lints, or automated checks.

## Why we avoid heavy scaffolding (the bitter lesson)

Hand-built interrogation frameworks, question-scoring routers, and rigid state machines are rapidly absorbed by stronger models and native harness features. Keep skills thin, intent-based, and easy to prune when models improve.

## Field perspectives that inform this repo

Across industry talks and essays, three camps shape how developers work with coding agents:

- **Design first** (Dex Horthy, Matt Pocock, Maggie Appleton): Invest human attention up front in context, specs, and architectural grilling.
- **Harness and verification** (Addy Osmani, Sonar, verification-first engineering): Shift human review from line-by-line reading to automated checks, tests, and structured review gates.
- **Understanding is permanent** (Geoffrey Litt, Thariq Shihipar): "Understand to participate" — even when agents write the code, the human must retain a working mental model via quizzes, explainers, and visual artifacts.

`agent-primitives` combines all three: design-first capture (`/spec`, `/plan`), verification-first execution (`/build`, `/test`, `/review`), and explicit comprehension checks before shipping (`/ship`).

## Re-fetchable field indexes

- AI Engineer talks and transcripts: `https://ai.engineer/api/data/talks?format=json`, `https://ai.engineer/api/data/transcripts?format=json`
- Latent Space archive: `https://www.latent.space/sitemap.xml`
