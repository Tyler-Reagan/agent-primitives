# Seed: sharpen focus via overlap audit

## Outcome

Audit every phase and skill in agent-primitives against installed tools, produce a replacement map (`old → better replacement` or `stays because it's distinctly yours`), and after Tyler approves the map, replace or remove what is done better elsewhere.

## User

Tyler's own pi sessions. Package consumers are an afterthought.

## Why now

Installed extensions (ponytail, pi-subagents, modern-web-guidance, visual-explainer, and others) now overlap with repo content, creating duplication and friction. `build`/`test`/`review`/`ship` were largely copied from Osmani's agent skills repo and received little design time; `ideate`, `spec`, `plan`, and `tidy` reflect significant design time yet may still improve or overlap (notably `tidy` vs ponytail).

## Success

- Every phase and skill has either a concrete better replacement wired in or a stated reason it remains as distinctive.
- No duplicate guidance or friction with installed tools remains.
- Tyler reviewed and approved the replacement map before any removal or trim.

## Constraint

- No removal or trimming until the replacement map is reviewed and approved.
- Phases with design time (`ideate`, `spec`, `plan`, `tidy`) are not assumed to stay untouched; nor are `build`/`test`/`review`/`ship` assumed to be cut before their replacements are understood.
- `bash scripts/validate.sh` and the repo invariants in `AGENTS.md` still hold.

## Out of scope

- Inventing new capabilities.
- Optimizing for outside package consumers.
- Committing to removal or trimming of any phase or skill before its replacement is identified.
