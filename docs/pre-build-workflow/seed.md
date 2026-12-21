Consumer: readers of the worked example. Delete when: the example is retired or no longer matches the pre-build workflow.

# Seed: pre-build river

## Outcome

Refactor `agent-primitives` into a pre-build river that ends at `/plan`: `/ideate → /breakdown → /spec → /plan`. Pick the first size lane that matches: L0 direct (no docs), L1 plan (`plan.md`), L2 spec (`spec.md` + `plan.md`), L3 breakdown (`breakdown.md` + one active task). Everything for one idea lives in `docs/<idea>/`; single-task ideas stay flat, multi-task ideas nest one active `tasks/<nn-slug>/`; the folder is deleted in one commit when the idea closes. `/build`, `/test`, `/review`, `/ship` and their skills/agents are removed; `/tidy` + `comment-hater` spin out to their own package; `quiz` and `buy-in-doc` are dropped.

## User

Tyler, sole user of the package.

## Why now

Only the idea-to-plan work is interesting and actually used. `/test`, `/review`, and `/ship` never run, `/build` has better external options, and sprawling docs risk churn, backtracking, cruft, and orphans.

## Success

- Tiny work (L0) leaves no docs; single-task ideas use flat `spec.md` + `plan.md`; big ideas stay bounded by stubs, ≤12 open rows, one active task folder, and split into sibling idea folders when larger.
- Closing an idea deletes its folder in one commit; plans stand alone with citations, and build commits cite `plan.md@<sha>`, so deletion breaks nothing.
- `/ideate` and `/breakdown` run as phase prompts + plain skills; `find-unknowns` stays as needed inside `/spec`.
- `scripts/validate.sh` passes; README, architecture diagram, invariants, and artifact paths match the four-phase river.
- `tidy` and `comment-hater` live in a separate package.

## Constraint

- No extension code until a real gap; phase prompts + plain skills only.
- One folder per idea; no scattered `docs/spec-*` or `docs/plan-*`; no issue-tracker sync.
- Plans copy needed facts with citations (`file:line` or URL), never pointers to upstream docs.
- Lane stated out loud; one batched question gate per phase; L0/L1 tripwire escalates to the next lane on an unnamed file or unknown.
- Breaking artifact-path changes are fine (sole user).

## Out of scope

- Slurp / reference-material ingestion (gutted completely).
- `/build`, `/test`, `/review`, `/ship`, `builder`/`plan-reviewer` agents, build-side skills.
- `/tidy` + `comment-hater` (spin-out), `quiz`, `buy-in-doc`.
- Issue-tracker sync and multi-harness adapters.

## Notes from Interview

- Slurp was removed as too big a task; the river ended up as `ideate → breakdown → spec → plan`.
- Breakdown extracts the capability map already inside `write-spec`; `write-spec` becomes strictly one task; `write-plan` becomes builder-agnostic (no `<plan>-notes.md` or commit-rule coupling).
- Cleanup lives in the next stop because `/build` is cut: the first step of `/breakdown` and `/plan` deletes task folders whose code landed and marks the row done with the sha; the whole folder dies when no row is open.
- Caps and guardrails: seed ≤ 1 page, breakdown ≤ 12 open rows, one active task folder, every doc's first line names its consumer and death, too-big-to-scan splits into sibling folders.
- L4 split is not a lane; it is the breakdown cap.
- Consultations: Claude Opus 5.5, Gemini 4 Neon, GPT-5.6 Luna (full design pass) and Claude Opus 5.5 (scope extremes). Prototype visual: `~/.agents/diagrams/barge-prototype.html`.
- Open detail for spec: whether `seed.md` is required before breakdown or optional even at L2/L3; exact prompt/skill/agent inventory to delete; where the `tidy` spin-out repo lives and what its name is.
