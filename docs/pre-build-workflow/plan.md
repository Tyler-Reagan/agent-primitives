Consumer: the builder. Delete when: this refactor ships and is logged, or the idea closes.

# Plan: Pre-build workflow

Source spec: `docs/spec-pre-build-workflow.md` (moves to `docs/pre-build-workflow/spec.md` in Task 1)

## Route
Phases in order; mark done with ✓ and current with ←.

1. Docs lifecycle (Tasks 1-5) ← current
2. Pre-build commands and skills (Tasks 6-9)
3. Old lifecycle removal (Tasks 10-13)
4. Tidy standalone (Task 14)
5. Repo surfaces and docs (Tasks 15-18)

## Decisions

| # | Decision | Recommended / settled | Alternatives | Why | Settled by |
| --- | --- | --- | --- | --- | --- |
| 1 | Package version | Settled: `0.8.0` | `0.7.1` | Breaking command and path changes in a pre-1.0 package; approved spec assumes `0.8.0` | Approved spec |
| 2 | Live docs destination | Settled: `docs/pre-build-workflow/{seed,planted,spec,plan}.md` | Keep `docs/seeds/` and root `docs/spec-*` and `docs/plan-*` | One folder per idea; approved spec assumption | Approved spec |
| 3 | Commit convention | Settled: no per-task `Commit:` field; no automatic commits | Keep builder commit fields | Approved spec removes the builder-commit rule and plan commit fields | Approved spec |
| 4 | Migration order | Settled: move live docs first, then delete legacy docs | Delete first | Prevents losing the live seed, spec, and plan | Approved spec |
| 5 | Package description | Default: `Tyler Reagan's pre-build workflow skills, prompts (/ideate /breakdown /spec /plan /tidy), and comment-hater agent, packaged for pi.` | Minimal edit removing old names | Manifest must name the five remaining commands and the single remaining agent | Plan default |
| 6 | Deletion batching | Default: group legacy deletions by doc category and skill group, 4 to 6 paths per task | One bulk deletion | Keeps each task reviewable and mechanically verifiable | Plan default |
| 7 | Verification style | Default: targeted shell and grep checks per task; full `scripts/validate.sh` at Task 17 and final acceptance | Run the full validator after every task | Validator stays red until README, package, prompts, and skills are aligned; approved spec requires one coherent final state | Plan default |
| 8 | Plan document convention | Default: first-line `Consumer:`/`Delete when:`, no YAML front matter | Keep YAML `task:` front matter | Approved spec requires every idea doc to start with the lifecycle line before its title | Plan default |
| 9 | Architecture diagram edit | Default: update existing `docs/framework-architecture.html` data, labels, and cards in place | Rebuild from scratch | Preserves the self-contained interactive page and its established layout | Plan default |

## Unknowns

Found:

- Live docs are `docs/seeds/prebuild-river.md`, `docs/seeds/prebuild-river.planted.md`, `docs/spec-pre-build-workflow.md`, and this plan at `docs/plan-pre-build-workflow.md`. Legacy docs are five other files in `docs/seeds/`, `docs/overlap-audit.md`, four root `docs/spec-*` files, four root `docs/plan-*.md` files, and four root `docs/plan-*-notes.md` files.
- The target skill set is 14: the 13 kept skills (six pre-build including new `write-breakdown`, plus eight tidy) plus no others. Target prompts are `ideate`, `breakdown`, `spec`, `plan`, `tidy`. Target agents directory holds only `comment-hater.md`, with fallback `skills/unslop-comments/references/comment-hater.md`.
- `scripts/validate.sh:13` hardcodes eight phases; `scripts/validate.sh:95` runs `sync-references.sh --check`; `scripts/validate.sh:155-162` checks agent fallbacks; `scripts/validate.sh:172-179` checks README coverage; `scripts/validate.sh:192` reports shared references.
- Tidy's stale lifecycle references are `prompts/tidy.md:6-7,15`, `skills/harden-boundaries/SKILL.md:34,55`, `skills/prune-dead-code/SKILL.md:38,62`, `skills/simplify-tests/SKILL.md:13,39,65`, and `skills/simplify-code/SKILL.md:48,55,73`.
- `AGENTS.md:13-24` holds the old invariants including the builder-commit rule at `AGENTS.md:24`; `CONTRIBUTING.md:16-29,66-76,100-122` documents shared references, old phases, old paths, and the sync check.
- `README.md` lists old commands, skills, `agent-pages`, `visual-explainer`, and old agent guidance. `docs/getting-started.md:3-45` describes the eight-phase lifecycle, `agent-pages`, and old paths. `docs/framework-architecture.html` hardcodes eight phases, 24 skills, three agents, and old prompt and skill data at lines 431-451, 532-581, and 622-745.

Still to verify:

- Moved seed and planted links beyond the spec's Seeds line. Default: scan markdown links in the moved files and rewrite any link to an old path so every link resolves inside `docs/pre-build-workflow/`.
- Existing HTML structure while editing counts and cards. Default: edit the existing data arrays, labels, and SVG prompt boxes in place, preserving the self-contained interactive page.
- New prompt and skill descriptions must pass `scripts/validate.sh` (front matter allowed keys, `Use when` on skills, name matches folder, `model` and `thinking` absent). Default: keep descriptions under 220 characters and include `Use when`.
- Live `pi` registration smoke check may not be available to the builder. Default: report it as not run unless the builder can run it.

## Dependency Graph & Risks

Order: docs lifecycle (Tasks 1-5) then pre-build commands and skills (Tasks 6-9) then old lifecycle removal (Tasks 10-13) then tidy standalone (Task 14) then repo surfaces (Tasks 15-18).

Risks:

- Losing live docs during cleanup. Mitigation: Task 1 moves the live files with `mv` (not `git mv`, since they are untracked) before any legacy deletion; all later deletion tasks depend on Task 1.
- `scripts/validate.sh` failing mid-migration. Mitigation: expected until Task 17; use the targeted checks in each task and treat the full validator as the Task 17 checkpoint.
- The plan file itself moves in Task 1. Mitigation: move the plan last in Task 1 and read it from `docs/pre-build-workflow/plan.md` for later tasks.
- Stale references surviving in prose, docs, or HTML. Mitigation: task-level greps plus the final acceptance grep sweep.
- Deleting the `comment-hater` fallback with old skills. Mitigation: keep `skills/unslop-comments/references/comment-hater.md`; final acceptance runs `cmp`.

## Tasks

### Task 1: Move live docs into `docs/pre-build-workflow/`

- **Scope:** M: 4 live docs moved and normalized; old paths removed by the move
- **Depends on:** None
- **Read first:** `docs/spec-pre-build-workflow.md` Objective, Assumptions, and Code Style; the three live seed/spec files; this plan
- **Files:** create `docs/pre-build-workflow/seed.md`, `docs/pre-build-workflow/planted.md`, `docs/pre-build-workflow/spec.md`, `docs/pre-build-workflow/plan.md`; remove old paths `docs/seeds/prebuild-river.md`, `docs/seeds/prebuild-river.planted.md`, `docs/spec-pre-build-workflow.md`, `docs/plan-pre-build-workflow.md`
- **Acceptance criteria:**
  - [ ] `mkdir -p docs/pre-build-workflow` and move the four files with `mv`; move the plan last so later work reads `docs/pre-build-workflow/plan.md`.
  - [ ] Each moved doc starts with `Consumer: ... Delete when: ...` before its `#` title. The spec and plan already have this line; add it to the seed and planted docs if missing.
  - [ ] Rewrite relative links in the moved docs to local idea files: the spec's Seeds line points to `seed.md` and `planted.md`; the planted doc's seed link points to `seed.md`. Keep historical seed prose unchanged.
  - [ ] Old root and seed paths no longer exist.
- **Verify:** `for f in docs/pre-build-workflow/{seed,planted,spec,plan}.md; do test -f "$f" && head -n 1 "$f" | grep -q '^Consumer: .* Delete when: ' && head -n 5 "$f" | grep -q '^# ' || exit 1; done && ! grep -rnE '\]\([^)]*(seeds/|spec-pre-build|plan-pre-build)' docs/pre-build-workflow/seed.md docs/pre-build-workflow/planted.md docs/pre-build-workflow/spec.md && test ! -e docs/spec-pre-build-workflow.md && test ! -e docs/plan-pre-build-workflow.md && test ! -e docs/seeds/prebuild-river.md && test ! -e docs/seeds/prebuild-river.planted.md && echo ok` -> `ok`

### Task 2: Delete legacy seeds

- **Scope:** M: 5 mechanical deletions plus empty directory removal
- **Depends on:** Task 1
- **Read first:** `docs/pre-build-workflow/spec.md` Project Structure delete list
- **Files:** delete `docs/seeds/pi-oriented-package.md`, `docs/seeds/sharpen-focus-overlap-audit.md`, `docs/seeds/sharpen-focus-overlap-audit.planted.md`, `docs/seeds/tidy-phase-architecture.md`, `docs/seeds/tidy-phase-architecture.planted.md`, then remove empty `docs/seeds/`
- **Acceptance criteria:**
  - [ ] All five legacy seed files are deleted.
  - [ ] `docs/seeds/` is removed after confirming it is empty.
- **Verify:** `for f in docs/seeds/pi-oriented-package.md docs/seeds/sharpen-focus-overlap-audit.md docs/seeds/sharpen-focus-overlap-audit.planted.md docs/seeds/tidy-phase-architecture.md docs/seeds/tidy-phase-architecture.planted.md; do test ! -e "$f" || exit 1; done && test ! -e docs/seeds && echo ok` -> `ok`

### Task 3: Delete legacy root specs and audit

- **Scope:** M: 5 mechanical deletions
- **Depends on:** Task 1
- **Read first:** `docs/pre-build-workflow/spec.md` Project Structure delete list
- **Files:** delete `docs/spec-build-phase-architecture.md`, `docs/spec-pi-only-package.md`, `docs/spec-sharpen-focus-overlap-audit.md`, `docs/spec-tidy-phase-architecture.md`, `docs/overlap-audit.md`
- **Acceptance criteria:**
  - [ ] All five legacy docs are deleted.
  - [ ] The live spec remains at `docs/pre-build-workflow/spec.md`.
- **Verify:** `for f in docs/spec-build-phase-architecture.md docs/spec-pi-only-package.md docs/spec-sharpen-focus-overlap-audit.md docs/spec-tidy-phase-architecture.md docs/overlap-audit.md; do test ! -e "$f" || exit 1; done && test -f docs/pre-build-workflow/spec.md && echo ok` -> `ok`

### Task 4: Delete legacy root plans

- **Scope:** S: 4 mechanical deletions
- **Depends on:** Task 1
- **Read first:** `docs/pre-build-workflow/spec.md` Project Structure delete list
- **Files:** delete `docs/plan-build-phase-architecture.md`, `docs/plan-pi-only-package.md`, `docs/plan-sharpen-focus-overlap-audit.md`, `docs/plan-tidy-phase-architecture.md`
- **Acceptance criteria:**
  - [ ] All four legacy plan files are deleted.
  - [ ] The live plan remains at `docs/pre-build-workflow/plan.md`.
- **Verify:** `for f in docs/plan-build-phase-architecture.md docs/plan-pi-only-package.md docs/plan-sharpen-focus-overlap-audit.md docs/plan-tidy-phase-architecture.md; do test ! -e "$f" || exit 1; done && test -f docs/pre-build-workflow/plan.md && echo ok` -> `ok`

### Task 5: Delete legacy plan notes

- **Scope:** S: 4 mechanical deletions
- **Depends on:** Task 1
- **Read first:** `docs/pre-build-workflow/spec.md` Project Structure delete list
- **Files:** delete `docs/plan-build-phase-architecture-notes.md`, `docs/plan-pi-only-package-notes.md`, `docs/plan-sharpen-focus-overlap-audit-notes.md`, `docs/plan-tidy-phase-architecture-notes.md`
- **Acceptance criteria:**
  - [ ] All four legacy notes files are deleted.
  - [ ] `docs/` contains only `getting-started.md`, `framework-architecture.html`, and `pre-build-workflow/`.
- **Verify:** `for f in docs/plan-build-phase-architecture-notes.md docs/plan-pi-only-package-notes.md docs/plan-sharpen-focus-overlap-audit-notes.md docs/plan-tidy-phase-architecture-notes.md; do test ! -e "$f" || exit 1; done && test $(find docs -maxdepth 1 -type f | wc -l) -eq 2 && test $(find docs/pre-build-workflow -maxdepth 1 -type f | wc -l) -eq 4 && echo ok` -> `ok`

### Checkpoint: After Tasks 1-5

- [ ] Live docs are in `docs/pre-build-workflow/` and all listed legacy docs are gone.
- [ ] `Run: for f in docs/pre-build-workflow/{seed,planted,spec,plan}.md; do test -f "$f" || exit 1; done && test ! -e docs/seeds && test $(find docs -maxdepth 1 -type f | wc -l) -eq 2 && echo ok` -> `ok`
- [ ] `docs/pre-build-workflow/spec.md` and `plan.md` remain readable; no old seed links remain in the spec or planted doc.

### Task 6: Rewrite the `/ideate` slice

- **Scope:** M: 3 files
- **Depends on:** Task 5
- **Read first:** `docs/pre-build-workflow/spec.md` Objective, Code Style, Boundaries; current `prompts/ideate.md`, `skills/collect-seed/SKILL.md`, `skills/plant-seed/SKILL.md`
- **Files:** `prompts/ideate.md`, `skills/collect-seed/SKILL.md`, `skills/plant-seed/SKILL.md`
- **Acceptance criteria:**
  - [ ] `prompts/ideate.md` keeps front matter, has `Input:`, `Output:`, `Stop:` and 3 to 6 numbered steps; it names `docs/<idea>/seed.md` and `docs/<idea>/planted.md`, applies the use threshold and entry rule, and ends with the next command and exact artifact path.
  - [ ] `collect-seed` asks one adaptive question at a time with guesses, saves only after explicit confirmation to `docs/<idea>/seed.md`, includes the first-line `Consumer:`/`Delete when:` convention, and hands off to `/breakdown` when the idea is not one shippable slice or `/spec` when the slice and acceptance are clear.
  - [ ] `plant-seed` is optional, reads and writes idea-root `seed.md` and `planted.md`, saves only on confirmation, includes the first-line lifecycle, hands back to `collect-seed` if intent is unclear, and hands forward to `/breakdown` or `/spec` with the exact path.
  - [ ] No `docs/seeds/` references remain in these three files.
- **Verify:** `test $(grep -cE '^(Input|Output|Stop):' prompts/ideate.md) -eq 3 && ! grep -rn 'docs/seeds/' prompts/ideate.md skills/collect-seed/SKILL.md skills/plant-seed/SKILL.md && grep -q 'Consumer:' skills/collect-seed/SKILL.md && grep -q 'Consumer:' skills/plant-seed/SKILL.md && echo ok` -> `ok`

### Task 7: Create the `/breakdown` slice

- **Scope:** S: 2 files
- **Depends on:** Task 6
- **Read first:** `docs/pre-build-workflow/spec.md` Objective and Project Structure; current `skills/write-spec/SKILL.md` for repo skill style; `CONTRIBUTING.md` front matter rules
- **Files:** create `prompts/breakdown.md`, create `skills/write-breakdown/SKILL.md`
- **Acceptance criteria:**
  - [ ] `prompts/breakdown.md` has description front matter, `Input:`, `Output:`, `Stop:`, 3 to 6 numbered steps, names the `write-breakdown` skill, applies the use threshold and entry rule, and stops for user confirmation with the next command and exact path.
  - [ ] `write-breakdown` has valid front matter with `name: write-breakdown` and a description ending in a `Use when` trigger; it writes `docs/<idea>/breakdown.md` as a one-page contract with `Big idea`, `Current slice`, `Why it stands alone`, `Not in this slice`, `Done when`, `Status` (`active <task-slug>` or `shipped <sha>`), and `Shipped log`.
  - [ ] The skill says it trims rather than inventories future slices, has no open-row ledger, requires user confirmation, cleans up a landed task folder at the start, records a merge sha only after merge and passing done-when checks, and routes the confirmed slice to `/spec` with `docs/<idea>/tasks/<nn-slug>/spec.md` or the flat idea path.
- **Verify:** `test $(grep -cE '^(Input|Output|Stop):' prompts/breakdown.md) -eq 3 && grep -q '^name: write-breakdown$' skills/write-breakdown/SKILL.md && for f in 'Big idea' 'Current slice' 'Why it stands alone' 'Not in this slice' 'Done when' 'Status' 'Shipped log'; do grep -q "$f" skills/write-breakdown/SKILL.md || exit 1; done && echo ok` -> `ok`

### Task 8: Rewrite the `/spec` slice

- **Scope:** M: 3 files
- **Depends on:** Task 7
- **Read first:** `docs/pre-build-workflow/spec.md` Objective and Code Style; current `prompts/spec.md`, `skills/write-spec/SKILL.md`, `skills/find-unknowns/SKILL.md`
- **Files:** `prompts/spec.md`, `skills/write-spec/SKILL.md`, `skills/find-unknowns/SKILL.md`
- **Acceptance criteria:**
  - [ ] `prompts/spec.md` keeps front matter, has `Input:`, `Output:`, `Stop:`, and 3 to 6 numbered steps; it names `docs/<idea>/tasks/<nn-slug>/spec.md` or flat `docs/<idea>/spec.md`, runs a Phase 0 reframe gate that proposes a smaller V1 or routes to `/breakdown` and needs user confirmation, and stops for approval with next `/plan`.
  - [ ] `write-spec` writes strictly one slice, uses one batched question gate, separates user-settled choices from standing defaults, writes the first-line `Consumer:`/`Delete when:` convention, keeps out-of-slice work under Out of Scope, and keeps `find-unknowns` inside `/spec`.
  - [ ] Capability-map logic and delta-spec instructions are removed from `write-spec` and `prompts/spec.md`; `find-unknowns` uses idea-doc paths and writes spec findings, not plan docs.
  - [ ] No old `docs/spec-` or `docs/plan-` paths remain in these three files.
- **Verify:** `test $(grep -cE '^(Input|Output|Stop):' prompts/spec.md) -eq 3 && ! grep -rniE '^## Capability Map|delta spec|docs/spec-|docs/plan-' prompts/spec.md skills/write-spec/SKILL.md skills/find-unknowns/SKILL.md && grep -qi 'reframe gate' skills/write-spec/SKILL.md && echo ok` -> `ok`

### Task 9: Rewrite the `/plan` slice

- **Scope:** S: 2 files
- **Depends on:** Task 8
- **Read first:** `docs/pre-build-workflow/spec.md` Objective and Code Style; current `prompts/plan.md`, `skills/write-plan/SKILL.md`
- **Files:** `prompts/plan.md`, `skills/write-plan/SKILL.md`
- **Acceptance criteria:**
  - [ ] `prompts/plan.md` keeps front matter, has `Input:`, `Output:`, `Stop:`, and 3 to 6 numbered steps; it names the spec paths under `docs/<idea>/`, invokes `write-plan`, starts with landed-task cleanup, and stops for approval with handoff to the chosen external builder and the close-folder reminder.
  - [ ] `write-plan` is builder-agnostic and self-contained: cited sources, vertical S/M tasks, acceptance criteria, verification commands, and a `Slice boundary` naming files and areas in and out.
  - [ ] Anything outside the slice boundary or in an unnamed file stops planning back to `/spec`, `/breakdown`, or the user; plans have no builder notes, no builder agent, and no per-task `**Commit:**` field.
  - [ ] No `/build`, `build-from-plan`, `<plan>-notes.md`, or old root spec/plan paths remain in these two files.
- **Verify:** `test $(grep -cE '^(Input|Output|Stop):' prompts/plan.md) -eq 3 && ! grep -rniE '`/(build|test|review|ship)\b|build-from-plan|plan-notes|docs/spec-|docs/plan-|\*\*Commit:\*\*' prompts/plan.md skills/write-plan/SKILL.md && grep -qi 'Slice boundary' skills/write-plan/SKILL.md && echo ok` -> `ok`

### Checkpoint: After Tasks 6-9

- [ ] Each pre-build prompt has `Input:`, `Output:`, `Stop:`, and 3 to 6 numbered steps; manual read confirms the threshold, entry rule, back-edges, batched gate, and exact next handoff.
- [ ] `Run: for f in prompts/{ideate,breakdown,spec,plan}.md; do test $(grep -cE '^(Input|Output|Stop):' "$f") -eq 3 || exit 1; done && test -f skills/write-breakdown/SKILL.md && echo ok` -> `ok`
- [ ] All pre-build skills use `docs/<idea>/...` paths and no old lifecycle command routes.

### Task 10: Delete old phase prompts

- **Scope:** S: 4 mechanical deletions
- **Depends on:** Task 9
- **Read first:** `docs/pre-build-workflow/spec.md` Project Structure delete list
- **Files:** delete `prompts/build.md`, `prompts/test.md`, `prompts/review.md`, `prompts/ship.md`
- **Acceptance criteria:**
  - [ ] The four old phase prompts are deleted.
  - [ ] `prompts/` contains exactly `ideate.md`, `breakdown.md`, `spec.md`, `plan.md`, and `tidy.md`.
- **Verify:** `for f in prompts/build.md prompts/test.md prompts/review.md prompts/ship.md; do test ! -e "$f" || exit 1; done && test $(ls prompts | wc -l) -eq 5 && echo ok` -> `ok`

### Task 11: Delete build and delivery skills

- **Scope:** M: 6 mechanical directory deletions
- **Depends on:** Task 9
- **Read first:** `docs/pre-build-workflow/spec.md` Project Structure delete list
- **Files:** delete `skills/build-from-plan/`, `skills/test-driven-development/`, `skills/source-driven-development/`, `skills/debugging-and-error-recovery/`, `skills/run-checks/`, `skills/shipping-and-launch/`
- **Acceptance criteria:**
  - [ ] All six skill directories are deleted, including their fallback references.
  - [ ] `skills/collect-seed/`, `skills/plant-seed/`, `skills/find-unknowns/`, `skills/write-breakdown/`, `skills/write-spec/`, `skills/write-plan/`, and the eight tidy skills remain.
- **Verify:** `for d in build-from-plan test-driven-development source-driven-development debugging-and-error-recovery run-checks shipping-and-launch; do test ! -e "skills/$d" || exit 1; done && echo ok` -> `ok`

### Task 12: Delete review, docs, and extra skills

- **Scope:** M: 5 mechanical directory deletions
- **Depends on:** Task 11
- **Read first:** `docs/pre-build-workflow/spec.md` Project Structure delete list
- **Files:** delete `skills/review-against-plan/`, `skills/git-workflow-and-versioning/`, `skills/documentation-and-adrs/`, `skills/quiz/`, `skills/buy-in-doc/`
- **Acceptance criteria:**
  - [ ] All five skill directories are deleted, including the `plan-reviewer` fallback in `review-against-plan`.
  - [ ] `skills/` contains exactly the 14 target skills.
- **Verify:** `for d in review-against-plan git-workflow-and-versioning documentation-and-adrs quiz buy-in-doc; do test ! -e "skills/$d" || exit 1; done && test $(find skills -mindepth 1 -maxdepth 1 -type d | wc -l) -eq 14 && echo ok` -> `ok`

### Task 13: Delete obsolete agents and shared-reference machinery

- **Scope:** S: 4 mechanical deletions
- **Depends on:** Task 12
- **Read first:** `docs/pre-build-workflow/spec.md` Project Structure delete list and Boundaries
- **Files:** delete `agents/builder.md`, `agents/plan-reviewer.md`, `references/`, `scripts/sync-references.sh`
- **Acceptance criteria:**
  - [ ] Both obsolete agents, the root `references/` directory, and `scripts/sync-references.sh` are gone.
  - [ ] `agents/` contains only `comment-hater.md`.
  - [ ] `agents/comment-hater.md` remains byte-identical to `skills/unslop-comments/references/comment-hater.md`; no `skills/*/references/shared/` copies remain.
- **Verify:** `test ! -e agents/builder.md && test ! -e agents/plan-reviewer.md && test ! -e references && test ! -e scripts/sync-references.sh && test $(find agents -maxdepth 1 -type f | wc -l) -eq 1 && cmp agents/comment-hater.md skills/unslop-comments/references/comment-hater.md && test -z "$(find skills -path '*/references/shared' -print)" && echo ok` -> `ok`

### Checkpoint: After Tasks 10-13

- [ ] Five prompts, 14 skills, one agent, and no shared-reference machinery remain.
- [ ] `Run: test $(ls prompts | wc -l) -eq 5 && test $(find skills -mindepth 1 -maxdepth 1 -type d | wc -l) -eq 14 && test $(find agents -maxdepth 1 -type f | wc -l) -eq 1 && test ! -e references && test ! -e scripts/sync-references.sh && echo ok` -> `ok`
- [ ] `cmp agents/comment-hater.md skills/unslop-comments/references/comment-hater.md` exits 0.

### Task 14: Make `/tidy` standalone

- **Scope:** M: 5 files
- **Depends on:** Task 13
- **Read first:** `docs/pre-build-workflow/spec.md` Objective `/tidy` bullet and Boundaries; current `prompts/tidy.md` and the four stale skills
- **Files:** `prompts/tidy.md`, `skills/harden-boundaries/SKILL.md`, `skills/prune-dead-code/SKILL.md`, `skills/simplify-tests/SKILL.md`, `skills/simplify-code/SKILL.md`
- **Acceptance criteria:**
  - [ ] `prompts/tidy.md` keeps front matter, `Input:`, `Output:`, `Stop:`, the eight-skill order, and the optional `pi-subagents` `parallel-cleanup` review; its output is edits in place plus a report, with no `<plan>-notes.md` section, and its next-step line names no deleted phase.
  - [ ] Standalone verification wording in the four skills points to affected checks or the caller/external builder, not `/test` or `/review`.
  - [ ] No `/build`, `/test`, `/review`, `/ship`, or `<plan>-notes.md` references remain in these five files; `comment-hater` and the optional review pass remain.
- **Verify:** `test $(grep -cE '^(Input|Output|Stop):' prompts/tidy.md) -eq 3 && ! grep -rniE '`/(build|test|review|ship)\b|<plan>-notes\.md' prompts/tidy.md skills/harden-boundaries/SKILL.md skills/prune-dead-code/SKILL.md skills/simplify-tests/SKILL.md skills/simplify-code/SKILL.md && grep -q 'parallel-cleanup' prompts/tidy.md && echo ok` -> `ok`

### Task 15: Update validator and package metadata

- **Scope:** S: 2 files
- **Depends on:** Tasks 13 and 14
- **Read first:** `docs/pre-build-workflow/spec.md` Tech Stack, Boundaries, and Success Criteria; `scripts/validate.sh`; `package.json`
- **Files:** `scripts/validate.sh`, `package.json`
- **Acceptance criteria:**
  - [ ] `PHASE_COMMANDS` is `ideate breakdown spec plan tidy`; the `sync-references.sh --check` call and the shared-reference report are removed; the success line reads `ok: %d skills, phase prompts, agents, README, package.json, top level`.
  - [ ] `package.json` version is `0.8.0`; description names the five commands (`/ideate /breakdown /spec /plan /tidy`) and the `comment-hater` agent.
  - [ ] Existing structural checks for front matter, prompt-invoked skills, fallback copies, README coverage, agent files, and top-level files remain.
- **Verify:** `bash -n scripts/validate.sh && grep -q 'PHASE_COMMANDS="ideate breakdown spec plan tidy"' scripts/validate.sh && ! grep -q 'sync-references' scripts/validate.sh && grep -q '"version": "0.8.0"' package.json && grep -q '/breakdown' package.json && grep -q 'comment-hater' package.json && echo ok` -> `ok`

### Task 16: Update `AGENTS.md` and `CONTRIBUTING.md`

- **Scope:** S: 2 files
- **Depends on:** Task 15
- **Read first:** `docs/pre-build-workflow/spec.md` Objective, Boundaries, and Success Criteria; current `AGENTS.md` and `CONTRIBUTING.md`
- **Files:** `AGENTS.md`, `CONTRIBUTING.md`
- **Acceptance criteria:**
  - [ ] `AGENTS.md` invariants and repo map describe five phase commands, 14 skills, one `comment-hater` agent and fallback, the new `docs/<idea>/` and `docs/pre-build-workflow/` layout, the first-line `Consumer:`/`Delete when:` convention, and no builder-commit rule, shared references, or sync script.
  - [ ] `CONTRIBUTING.md` describes the five phase commands, 14 skills, one agent, idea-doc convention, and updated before-committing checks with no shared-reference or sync instructions.
  - [ ] Neither file names removed commands, old root paths, `plan-reviewer`, `build-from-plan`, `agent-pages`, `visual-explainer`, or builder-commit rules.
- **Verify:** `! grep -rniE '/build|/test|/review|/ship|plan-reviewer|build-from-plan|docs/seeds/|docs/spec-|docs/plan-|<plan>-notes\.md|agent-pages|visual-explainer|commits only as the plan says|sync-references|references/shared' AGENTS.md CONTRIBUTING.md && echo ok` -> `ok`

### Task 17: Update `README.md`

- **Scope:** S: 1 file
- **Depends on:** Task 16
- **Read first:** `docs/pre-build-workflow/spec.md` Objective and Success Criteria; current `README.md`; updated `AGENTS.md`
- **Files:** `README.md`
- **Acceptance criteria:**
  - [ ] Overview, commands table, quick start, and repo layout describe the four-command pre-build workflow plus standalone `/tidy`, entry rule and back-edges, idea-doc lifecycle and first-line convention, and only `comment-hater` as an agent.
  - [ ] The skills index lists all 14 target skills under `/ideate`, `/breakdown`, `/spec`, `/plan`, and `/tidy`, with no removed sections or skills.
  - [ ] Remove `agent-pages`, `visual-explainer`, old agent setup, old paths, and builder-commit guidance; optional `pi-subagents` mention is limited to tidy's parallel-cleanup pass.
- **Verify:** `! grep -rniE '/build|/test|/review|/ship|plan-reviewer|build-from-plan|review-against-plan|docs/seeds/|docs/spec-|docs/plan-|<plan>-notes\.md|agent-pages|visual-explainer|commits only as the plan says|references/shared|sync-references' README.md && bash scripts/validate.sh` -> `ok: 14 skills, phase prompts, agents, README, package.json, top level`

### Checkpoint: After Tasks 14-17

- [ ] `bash scripts/validate.sh` exits 0 with the 14-skill success line.
- [ ] No removed command, skill, agent, path, or shared-reference instruction remains in prompts, skills, agents, README, AGENTS.md, or CONTRIBUTING.md.
- [ ] The optional `pi-subagents` parallel-cleanup pass remains only in `prompts/tidy.md` and `README.md`.

### Task 18: Update getting-started and architecture HTML

- **Scope:** M: 2 files
- **Depends on:** Task 17
- **Read first:** `docs/pre-build-workflow/spec.md` Objective and Success Criteria; current `docs/getting-started.md` and `docs/framework-architecture.html`; updated `README.md`
- **Files:** `docs/getting-started.md`, `docs/framework-architecture.html`
- **Acceptance criteria:**
  - [ ] `docs/getting-started.md` walks through install, registration of `/ideate /breakdown /spec /plan /tidy`, the entry rule and back-edges, idea-doc layout and lifecycle, standalone `/tidy`, and optional `pi-subagents`; it removes old lifecycle, old paths, `agent-pages`, `visual-explainer`, and single-agent install caveats.
  - [ ] `docs/framework-architecture.html` keeps its self-contained interactive format and is updated to the pre-build workflow plus tidy: data arrays, SVG prompt boxes, legend, and cards contain 5 prompts, 14 skills, one `comment-hater` agent, no old commands or agents, and no `agent-pages`.
  - [ ] The header or summary states `5 prompts, 14 portable skills, and one agent` and the legend lists only `comment-hater`; remove river terminology.
- **Verify:** `! grep -rniE '\briver\b|agent-pages|visual-explainer|`/(build|test|review|ship)\b|plan-reviewer|build-from-plan|review-against-plan|docs/seeds/|docs/spec-|docs/plan-|<plan>-notes\.md|references/shared|sync-references' docs/getting-started.md docs/framework-architecture.html && grep -q '14 portable skills' docs/framework-architecture.html && grep -q 'one agent' docs/framework-architecture.html && echo ok` -> `ok`

### Checkpoint: Final

- [ ] All task checks pass; `bash scripts/validate.sh` exits 0.
- [ ] Static acceptance sweep prints no output and prompt contracts are present.
- [ ] Manual live pi smoke check is recorded as passed, or reported as not run with the reason.

## Acceptance checks

1. `bash scripts/validate.sh` -> exit 0 and final line `ok: 14 skills, phase prompts, agents, README, package.json, top level`.
2. `ls prompts | sort` -> `breakdown.md`, `ideate.md`, `plan.md`, `spec.md`, `tidy.md`.
3. `find skills -mindepth 1 -maxdepth 1 -type d -exec basename {} \; | sort` -> exactly these 14: `collect-seed`, `encode-guardrails`, `find-unknowns`, `harden-boundaries`, `plant-seed`, `prune-dead-code`, `simplify-code`, `simplify-tests`, `unslop-agent-docs`, `unslop-comments`, `unslop-human-docs`, `write-breakdown`, `write-plan`, `write-spec`.
4. `find agents -maxdepth 1 -type f -print` -> only `agents/comment-hater.md`; `cmp agents/comment-hater.md skills/unslop-comments/references/comment-hater.md` exits 0; `test ! -e references && test ! -e scripts/sync-references.sh` exits 0.
5. `for f in prompts/{ideate,breakdown,spec,plan,tidy}.md; do test $(grep -cE '^(Input|Output|Stop):' "$f") -eq 3 || exit 1; done` -> exit 0.
6. `! grep -rniE '\briver\b|`/(build|test|review|ship)\b|<plan>-notes\.md|docs/seeds/|docs/spec-|docs/plan-|plan-reviewer|build-from-plan|review-against-plan|run-checks|shipping-and-launch|git-workflow-and-versioning|documentation-and-adrs|test-driven-development|source-driven-development|debugging-and-error-recovery|buy-in-doc|`quiz`|references/shared|sync-references|agent-pages|visual-explainer|commits only as the plan says|\*\*Commit:\*\*' prompts skills agents README.md AGENTS.md CONTRIBUTING.md docs/getting-started.md docs/framework-architecture.html` -> no output.
7. `test -f docs/pre-build-workflow/seed.md && test -f docs/pre-build-workflow/planted.md && test -f docs/pre-build-workflow/spec.md && test -f docs/pre-build-workflow/plan.md && test $(find docs -maxdepth 1 -type f | wc -l) -eq 2 && test $(find docs/pre-build-workflow -maxdepth 1 -type f | wc -l) -eq 4` -> exit 0.
8. Manual live pi check: `/ideate`, `/breakdown`, `/spec`, `/plan`, `/tidy` are registered; `/build`, `/test`, `/review`, `/ship` are absent. Record as not run if unavailable.
