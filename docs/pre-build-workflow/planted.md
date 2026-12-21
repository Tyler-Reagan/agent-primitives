Consumer: readers of the worked example. Delete when: the example is retired or no longer matches the pre-build workflow.

# Planted Seed: Pre-build river

Seed: [seed.md](seed.md)

## Statement of Intent

Turn a raw idea or task into the **first independently implementable, mergeable atomic slice** — capturing Tyler's decisions with minimal questioning, leaving him able to understand the problem and relay it confidently, and producing a self-contained artifact an agent can execute without extra scope.

## Problem Statement

Tyler starts with an idea or task and needs to frame it so his decisions and input are captured efficiently, he understands the problem well enough to relay it confidently, and the agent receives something consumable and actionable. The current package solves the whole lifecycle (build/test/review/ship) while producing scattered, drifting docs; it does not reliably trim a large idea to one shippable slice. The pain belongs to Tyler, the sole user.

## Recommended Direction

A minimum-surface, gated pre-build river with **tidy kept as a standalone in-repo tool** (council hybrid: minimum diff, explicit use threshold, proactive scoping, one-line handoff, no check script):

- **River:** `/ideate → /breakdown → /spec → /plan`, ending at plan. No docs past plan.
- **Use threshold:** skip the river for obvious 1–2-file work with no open decisions. Use it when requirements/approach/acceptance contain an unknown, edits need coordinated planning, or independently testable work exists. Trivial work leaves no docs.
- **Shapes:** `plan` (known files/approach → `/plan`), `single` (default `/spec → /plan`), `split` (`/breakdown → /spec → /plan`). No L0–L3 numbering; state the shape out loud. A tripwire sends an unknown in `plan` back to `/spec`.
- **`/ideate`:** `collect-seed` asks one adaptive question at a time with guesses; `plant-seed` stress-tests and saves `planted.md`; seeds are optional at `single`/`split` (clarity gate, not file gate). One batched question gate applies in `/breakdown`, `/spec`, `/plan`.
- **`/breakdown` trims, it does not inventory:** pick the smallest slice that can be implemented, verified, and merged without deferred work; user confirms or narrows. `breakdown.md` is a one-page slice contract: big idea, current slice, why it stands alone, not in this slice (one-line deferred items, no specs/plans), done when (acceptance + verification), status (`active <task-slug>` or `shipped <sha>`) plus a one-line shipped log. Do not pre-decompose future slices; drop the ≤12 open-row ledger. On ship, delete the task folder, log the sha, and pick the next slice later with `/breakdown` (or close the idea folder).
- **`/spec`:** strictly one slice. Phase 0 reframe gate proposes the smaller V1 or routes to `/breakdown` and requires user confirmation; out-of-slice work goes to Out of Scope. `find-unknowns` stays inside `/spec`. Decisions distinguish user-settled choices from standing defaults.
- **`/plan`:** builder-agnostic and self-contained; standalone with cited sources, vertical S/M tasks, acceptance criteria, verification commands, and a **Slice boundary** (files/areas in and out). Anything outside the boundary or an unnamed file stops planning back to `/spec`/user. No builder notes or commit-rule coupling.
- **Fresh-session handoff:** all four phases end with one line naming the next command and exact artifact path, loading only that artifact and its sources (not upstream docs); `/plan` hands to the chosen builder and adds a close reminder to delete the idea folder when merged.
- **Drift protection (procedural):** slice contract freezes once confirmed (changes route through the user); plan tasks trace to the slice's done-when; out-of-slice discoveries are deferred, not absorbed; `shipped` requires merge sha and passing done-when verification. An external builder can still ignore the boundary — make the boundary visible and add a checker only after a real violation.
- **Skills and names:** new skill is `write-breakdown` (CONTRIBUTING.md:98 forbids phase-named skills). Keep `collect-seed`, `plant-seed`, `find-unknowns`, `write-spec`, `write-plan`, `write-breakdown`, plus the injected four prompt + skill. Delete `/build`, `/test`, `/review`, `/ship` and their skills/agents, `builder`/`plan-reviewer` agents, `references/`, `scripts/sync-references.sh`, and dead `validate.sh` checks; update `validate.sh`/README/AGENTS.md/docs pages in the same commit so `bash scripts/validate.sh` passes, and bump the package version.
- **Tidy:** supersede the seed's spin-out. Keep `prompts/tidy.md`, the eight tidy skills (`unslop-comments`, `unslop-human-docs`, `prune-dead-code`, `unslop-agent-docs`, `harden-boundaries`, `encode-guardrails`, `simplify-code`, `simplify-tests`), and `agents/comment-hater.md` + its reference copy. List tidy under Standalone tools in the README, out of the river lifecycle; strip dead river references (`/build`, `/test`, `/review`, `<plan>-notes.md`); keep the pi-subagents parallel-cleanup pass optional. No new repo now; copying it out later remains cheap.
- **Docs lifecycle:** everything for an idea lives in `docs/<idea>/`: `seed.md`, `planted.md` (kept per decision), flat `spec.md`+`plan.md` for `single`/`plan`, or `breakdown.md` + one active `tasks/<nn-slug>/` for `split`; delete the folder in one commit when closed. Each doc's first line names its consumer and death. Migrate `prebuild-river` to `docs/prebuild-river/seed.md`; delete the other legacy `docs/seeds/*`, `docs/spec-*`, `docs/plan-*`, `docs/*-notes.md`, and `docs/overlap-audit.md` in one commit; update `docs/getting-started.md` and `docs/framework-architecture.html`.
- **No extension code** until a real gap; no `check-docs.sh`; no comprehensive do-not-load lists. Cleanup happens at the start of `/breakdown` and `/plan` (remove landed task folders, log sha); flat ideas close via the `/plan` handoff reminder.

## Key Assumptions

- Tyler is the sole user; breaking artifact paths and deleting legacy docs is acceptable because git keeps history.
- A clear use threshold safely keeps trivial tasks out of the river without needing L0/L1 machinery.
- Adaptive one-at-a-time questions in `/ideate` plus batched gates elsewhere are efficient enough.
- Tidy's ordered pipeline plus `comment-hater` remains valuable despite ponytail/pi-subagents overlap; keeping it in-repo avoids a second package and is reversible.
- Procedural slice/drift guards are sufficient until observed violations justify a checker.
- `write-breakdown` can be extracted from the capability-map logic already inside `write-spec`; plans stand alone for any builder.

## MVP Scope

- Complete the refactor as one coherent change: delete cut surfaces and dead scaffolding, add `write-breakdown`, rewrite the four river prompts + `write-spec`/`write-plan` surface, update surviving skills' paths and question cadence, keep tidy standalone, migrate/delete legacy docs, update README/AGENTS/validate/docs, bump version.
- Result: four river prompts (`ideate`, `breakdown`, `spec`, `plan`) + plain skills (`collect-seed`, `plant-seed`, `find-unknowns`, `write-spec`, `write-plan`, `write-breakdown`) + tidy's standalone prompt/8 skills/`comment-hater`; `bash scripts/validate.sh` passes.

## Not Doing (Deferred)

- Slurp / reference ingestion; `/build`, `/test`, `/review`, `/ship`, builder/plan-reviewer agents, build-side skills; quiz; buy-in-doc.
- Tidy spin-out package (revisit by copying out if tidy is needed without the river).
- Issue-tracker sync, multi-harness adapters, extension code, `check-docs.sh`.
- Full-idea task inventory, ≤12 open-row ledger, pre-decomposed future slices, sibling split for oversized breakdowns (trim to the first slice instead).
- Explicit comprehension/relay gate (keep approval gates implicit; easy to add later).
- Hard enforcement of slice boundaries beyond plan/prompt rules.

## Open Details for Spec

- Exact skill/agent deletion inventory and closed-doc migration list (confirm only `prebuild-river` is live).
- Tidy prompt cleanup: exact removal of `/test`/`/review`/`/build`/`<plan>-notes.md` lines and how validate.sh checks standalone `tidy`.
- Version bump value and README/lifecycle rewrite details.
