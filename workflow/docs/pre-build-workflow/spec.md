Consumer: readers of the worked example. Delete when: the example is retired or no longer matches the pre-build workflow.

# Spec: Pre-build workflow — V1

Seeds: [seed.md](seed.md), [planted.md](planted.md)

## Objective

Refactor `agent-primitives` from an eight-phase lifecycle into a four-command pre-build workflow (`/ideate`, `/breakdown`, `/spec`, `/plan`) ending at plan. It starts at the earliest phase whose output is not settled. Tyler is the sole user. The package captures intent, trims a large idea to one independently implementable, verifiable, mergeable slice, and hands a self-contained plan to any builder without scattered or drifting docs.

- **Use threshold.** Skip small work touching 1 or 2 files with no open decisions; it leaves no docs. Use the workflow when requirements, approach, or acceptance contain an unknown, edits need coordinated planning, or independently testable work exists.
- **Entry rule.** Announce the next command and why. Start at the earliest unsettled phase:
  - Unclear intent: `/ideate`.
  - Not yet one independently shippable slice: `/breakdown`.
  - Slice clear but not specified: `/spec`.
  - Slice and acceptance confirmed: `/plan`.
  - After a slice ships: `/breakdown` or close the idea.

  Phases are conditional gates, not a fixed order. `/spec` and `/plan` route back to `/breakdown` when scope stops being one slice.
- **`/ideate`.** `collect-seed` asks one adaptive question at a time with guesses. `plant-seed` optionally stress-tests into `planted.md`. Seeds are optional at every entry point; clarity is the gate.
- **`/breakdown`.** Trims, never inventories. It picks the smallest slice that ships without deferred work; the user confirms or narrows it. `breakdown.md` is a one-page contract with `Big idea`, `Current slice`, `Why it stands alone`, `Not in this slice`, `Done when`, `Status` (`active <task-slug>` or `shipped <sha>`), and `Shipped log`. It has no future-slice inventory or open-row ledger. `/breakdown` and `/plan` start by cleaning up a landed task folder, and a merged slice adds its merge sha to the shipped log; pick the next slice later with `/breakdown`.
- **`/spec`.** Strictly one slice. Its Phase 0 reframe gate proposes a smaller V1 or routes to `/breakdown` and needs user confirmation. Out-of-slice work goes under Out of Scope. `find-unknowns` stays inside `/spec`. Decisions separate user-settled choices from standing defaults.
- **`/plan`.** Starts with the landed-task cleanup check. The plan is builder-agnostic and self-contained: cited sources, vertical S/M tasks, acceptance criteria, verification commands, and a `Slice boundary` naming files and areas in and out. Anything outside that boundary or in an unnamed file stops planning back to `/spec`, `/breakdown`, or the user. Plans have no builder notes, no per-task `Commit:` field, and no builder agent.
- **Question cadence and handoff.** `/breakdown`, `/spec`, and `/plan` use one batched question gate. Each pre-build phase ends with one line naming the next command and exact artifact path; the next session loads only that artifact and its sources. `/plan` hands to the chosen builder and reminds the user to delete the idea folder when merged.
- **Drift protection.** The confirmed slice contract freezes; changes route through the user. Tasks trace to done-when criteria and out-of-slice discoveries are deferred. `shipped` requires a merge sha and passing done-when checks. Add a checker only after a real violation.
- **`/tidy` is standalone.** Keep `prompts/tidy.md`, the eight tidy skills, and `comment-hater` with its fallback copy outside the pre-build workflow, with references to the deleted lifecycle removed. Keep the optional `pi-subagents` parallel-cleanup pass.
- **Remove the old lifecycle.** Delete `/build`, `/test`, `/review`, `/ship`, their skills and agents, build-side skills, `quiz`, `buy-in-doc`, and `agent-pages`/`visual-explainer` instructions. Update docs, validation, and the package version in the same change.
- **One folder per idea.** Everything for an idea lives under `docs/<idea>/`. Seeds are optional in the idea root. `spec.md` and `plan.md` stay flat unless `/breakdown` creates `breakdown.md`, which puts the active slice under `tasks/<nn-slug>/`. Every idea doc, including migrated docs, starts with `Consumer: ... Delete when: ...` before its title; closing an idea deletes its folder in one commit.

## Capability Map

| Module id | Responsibility | Depends on |
| --- | --- | --- |
| `docs-lifecycle` | Define `docs/<idea>/` paths and the first-line consumer/death convention; migrate the live idea to `docs/pre-build-workflow/`; delete listed legacy docs | none |
| `pre-build-skills` | Rewrite and create the pre-build prompts and skills; add `write-breakdown`; delete old lifecycle prompts, skills, agents, references, and sync machinery | `docs-lifecycle` |
| `tidy-standalone` | Keep the tidy prompt, eight skills, and `comment-hater`; remove references to the removed lifecycle; keep the optional parallel-cleanup pass | `pre-build-skills` |
| `repo-surfaces` | Update README, AGENTS.md, CONTRIBUTING.md, getting-started, architecture HTML, `validate.sh`, and package version and description | `docs-lifecycle`, `pre-build-skills`, `tidy-standalone` |

Build order: `docs-lifecycle`, then `pre-build-skills`, then `tidy-standalone`, then `repo-surfaces`, landed as one coherent change so `bash scripts/validate.sh` and the docs never describe a half-migrated package.

## Assumptions

1. Only `prebuild-river` is live. Its seed, planted, spec, and eventual plan must survive; all other docs under `docs/seeds/`, root `docs/spec-*` and `docs/plan-*`, `docs/overlap-audit.md`, and `docs/*-notes.md` are legacy and deleted.
2. Move the live docs to `docs/pre-build-workflow/` as `seed.md`, `planted.md`, `spec.md`, and `plan.md`; rewrite relative links and keep historical seed prose. New names use the neutral pre-build workflow name.
3. Once `/breakdown` runs, the active slice's `spec.md` and `plan.md` live under `docs/<idea>/tasks/<nn-slug>/`; otherwise they stay flat.
4. Version bumps from `0.7.0` to `0.8.0` (a breaking change in a pre-1.0 package), and tidy stays in this repo for now.

## Tech Stack

Unchanged: pi prompt templates and standard Agent Skills in Markdown, the pi manifest in `package.json`, and Bash and Python 3.11+ scripts (`scripts/python.sh` locates Python). No extension code, new dependencies, or multi-harness adapters.

## Commands

Run from the repository root; `validate.sh` and `cmp` must exit 0, the grep must print nothing, and the inventory must show five prompts, 14 skills, and one agent.

```sh
bash scripts/validate.sh
ls prompts | sort
find skills -mindepth 1 -maxdepth 1 -type d -exec basename {} \; | sort
find agents -maxdepth 1 -type f -print
cmp agents/comment-hater.md skills/unslop-comments/references/comment-hater.md
test ! -e references && test ! -e scripts/sync-references.sh

grep -rniE '\briver\b|`/(build|test|review|ship)\b|<plan>-notes\.md|docs/seeds/|docs/spec-|docs/plan-|plan-reviewer|build-from-plan|review-against-plan|run-checks|shipping-and-launch|git-workflow-and-versioning|documentation-and-adrs|test-driven-development|source-driven-development|debugging-and-error-recovery|buy-in-doc|`quiz`|references/shared|sync-references|agent-pages|visual-explainer|commits only as the plan says|\*\*Commit:\*\*' \
  prompts skills agents README.md AGENTS.md CONTRIBUTING.md docs/getting-started.md docs/framework-architecture.html
```

## Project Structure

```text
agents/comment-hater.md
prompts/                        ideate, breakdown, spec, plan, tidy
skills/                         pre-build: collect-seed, plant-seed, find-unknowns, write-breakdown, write-spec, write-plan
                                tidy: unslop-comments, unslop-human-docs, prune-dead-code, unslop-agent-docs,
                                harden-boundaries, encode-guardrails, simplify-code, simplify-tests
skills/unslop-comments/references/comment-hater.md
scripts/                        python.sh, validate.sh
docs/                           getting-started.md, framework-architecture.html, pre-build-workflow/
docs/pre-build-workflow/        seed.md, planted.md, spec.md, plan.md (once /plan writes it)
```

Idea folders use `docs/<idea>/`: optional `seed.md` and `planted.md` in the root. `spec.md` and `plan.md` stay flat until `/breakdown` creates `breakdown.md`; then the active slice lives under `tasks/<nn-slug>/` with its own `spec.md` and `plan.md`.

Delete prompts `build.md`, `test.md`, `review.md`, `ship.md`; skills `build-from-plan`, `test-driven-development`, `source-driven-development`, `debugging-and-error-recovery`, `run-checks`, `review-against-plan`, `shipping-and-launch`, `git-workflow-and-versioning`, `documentation-and-adrs`, `quiz`, `buy-in-doc`; agents `builder.md` and `plan-reviewer.md` with fallbacks; `references/`, `scripts/sync-references.sh`, and `skills/*/references/shared/`; legacy docs `docs/overlap-audit.md`, `docs/*-notes.md`, root `docs/spec-*` (4), root `docs/plan-*` (8), and `docs/seeds/*` except the live seed and planted files. Move the live seed, planted, spec, and eventual plan into `docs/pre-build-workflow/` and rewrite links before deleting anything under `docs/seeds/`.

## Code Style

Prompts are short pi templates with `Input:`, `Output:`, `Stop:`, and 3 to 6 numbered steps; skills hold the behavior. Front matter uses standard Agent Skills keys. No prompt or agent sets `model` or `thinking`. Plans have no per-task `Commit:` field.

Every idea doc, including migrated docs, starts with `Consumer: <next reader>. Delete when: <slice/idea end>.` before its title. For example: `Consumer: /plan. Delete when: this slice ships and is logged, or the idea closes.`

## Testing Strategy

- `bash scripts/validate.sh`, the inventory commands, and `cmp` prove the layout, front matter, prompt references, fallback copy, README coverage, and package metadata.
- The static grep returns no old commands, paths, skill or agent names, river terminology, `agent-pages`/`visual-explainer`, or builder-commit residue in shipped files and rewritten docs.
- No TDD loop. Walk the five prompt and skill contracts against the Objective: threshold, entry/back-edges, question cadence, breakdown contract, reframe gate, plan boundary, cleanup/shipped status, consumer/death line, handoff, and close reminder. Then confirm live pi registration manually; the builder reports a smoke check as not run unless performed.

## Boundaries

- **Always:** pass `bash scripts/validate.sh`; keep prompt `Input`/`Output`/`Stop` contracts and 3 to 6 numbered steps; keep invoked skills model-invocable; update the README with skill or command changes; keep `comment-hater.md` and its fallback byte-identical; move live docs and rewrite links before deleting seeds.
- **Ask first:** change the deletion inventory; add a command, skill, or checker; spin out tidy.
- **Never:** add extension code, dependencies, `check-docs.sh`, or a slice-boundary checker; keep removed lifecycle content, shared references, builder-commit rules, or `Commit:` fields; set `model` or `thinking`; push.

## Success Criteria

1. `prompts/` has the five commands, `skills/` has the 14 named skills, and `agents/` has only `comment-hater.md`; all listed removed files are gone and the fallback `cmp` exits 0. `bash scripts/validate.sh` exits 0 with phase checks for `ideate breakdown spec plan tidy`, no shared-reference check, README coverage, and package version `0.8.0`.
2. `/breakdown` invokes `write-breakdown`, writes the seven-field one-page `breakdown.md` with no future inventory, and gets user confirmation. `/breakdown` and `/plan` clean up landed task folders and log merge shas; `shipped` requires a merge sha and passing done-when checks.
3. Pre-build prompts and skills implement the threshold, entry rule and back-edges, adaptive questions, one batched gate, spec reframe gate with settled choices and standing defaults, builder-agnostic plan with Slice boundary and out-of-boundary stop, and fresh-session handoff. No pre-build skill uses delta specs; capability-map logic is in `write-breakdown` only; `AGENTS.md` has no builder-commit rule and plans have no `Commit:` field.
4. Idea docs follow `docs/<idea>/`: optional seeds; flat spec and plan unless `breakdown.md` exists, then one active `tasks/<nn-slug>/{spec.md,plan.md}`. Every idea doc has the literal first line `Consumer:` and `Delete when:`; closing an idea deletes its folder.
5. `docs/` contains only `getting-started.md`, `framework-architecture.html`, and `pre-build-workflow/` with `seed.md`, `planted.md`, current `spec.md`, and `plan.md` once written. Legacy docs are gone, links are rewritten, and live docs were moved before seed deletion.
6. Standalone `/tidy` keeps its prompt, eight skills, `comment-hater`, and optional parallel pass; tidy files no longer name old phases or `<plan>-notes.md`. README, AGENTS.md, CONTRIBUTING.md, getting-started, and architecture HTML describe the four-command workflow, entry rule and back-edges, idea lifecycle, tidy, and only `comment-hater`; they have no river or `agent-pages`/`visual-explainer` residue. The grep sweep prints nothing, prompt contracts are present, and the live pi check shows the five commands only.

## Out of Scope (Deferred)

- Slurp/reference-material ingestion: removed as too large, not replaced.
- `/build`, `/test`, `/review`, `/ship`, `builder`, `plan-reviewer`, and build-side skills: deleted; external builders cover building.
- Tidy spin-out package, issue-tracker sync, multi-harness adapters, extension code, and `check-docs.sh`: deferred; tidy stays in this repo.
- `quiz` and `buy-in-doc`: dropped.
- Full-idea task inventory, open-row ledger, pre-decomposed future slices, and sibling idea folders: replaced by trimming to the first slice.
- Explicit comprehension gate, slice-boundary checker, and preserved legacy doc content: not in V1; add a checker only after an observed violation and rely on git history for legacy docs.

## Unknowns & Decisions

### Verified facts (`file:line`)

- `package.json:3` is version `0.7.0`; the pi manifest lists `skills`, `prompts`, and `subagents.agents` at `package.json:7-11`. The package ships 24 skills and 8 prompts.
- `scripts/validate.sh:13` hardcodes `ideate spec plan build tidy test review ship`; `scripts/validate.sh:95` checks shared references through the sync script; `scripts/validate.sh:155-162` checks agent fallback copies; `scripts/validate.sh:172-179` checks README coverage; `scripts/validate.sh:192` reports shared references.
- Old path and lifecycle assumptions appear in `skills/collect-seed/SKILL.md:3,12,107`, `skills/plant-seed/SKILL.md:3,10,99`, `skills/find-unknowns/SKILL.md:18-19,46-47`, `skills/write-spec/SKILL.md:3,10,31-38,61-66`, and `skills/write-plan/SKILL.md:3,10,27-29,51-62,100-104`. Prompt contracts use old paths at `prompts/ideate.md:5-6`, `prompts/spec.md:5-6`, and `prompts/plan.md:5-6`; `/plan` hands to `/build` at `prompts/plan.md:16`.
- Tidy references removed phases and notes at `prompts/tidy.md:6-7,15`, `skills/harden-boundaries/SKILL.md:34,55`, `skills/prune-dead-code/SKILL.md:38,62`, `skills/simplify-tests/SKILL.md:13,39,65`, and `skills/simplify-code/SKILL.md:48,55,73`. Its optional `pi-subagents` review is at `prompts/tidy.md:9-11`.
- Shared references are used only by `skills/shipping-and-launch/SKILL.md:292-295` and `skills/git-workflow-and-versioning/SKILL.md:219`; both skills are deleted, and a repo grep found no other `references/shared` consumers.
- `AGENTS.md:13-24` holds old lifecycle invariants, including the builder-commit rule at `AGENTS.md:24`, and `AGENTS.md:28-39` holds the old map. `skills/write-plan/SKILL.md:86` has the per-task `Commit:` field. `CONTRIBUTING.md:16-29,66-76,100-122` documents shared references, old phases, old paths, and the sync check.
- `README.md:10-35`, `README.md:38-47`, `README.md:49-54`, `README.md:57-76`, and `README.md:100-176` hold the old lifecycle, paths, quick start, and skill index. `README.md:54,63,67,83-86` and `docs/getting-started.md:10,45,49-52` contain `agent-pages` and `visual-explainer` instructions. `docs/getting-started.md:3-14,20-45` describes the old lifecycle, and `docs/framework-architecture.html:431,446-451,464-591,622-745` hardcodes old counts, prompts, agents, and data.
- Legacy docs: `docs/overlap-audit.md`, five other `docs/seeds/*` files, four root `docs/spec-*` files, eight root `docs/plan-*` files, and `docs/*-notes.md`. Live files are `docs/seeds/prebuild-river.md`, `docs/seeds/prebuild-river.planted.md`, and `docs/spec-pre-build-workflow.md`; no plan exists yet.

### Decisions

- Version bump: `0.7.0` to `0.8.0`, because paths and commands break in a pre-1.0 package.
- Live docs: move the live seed, planted, spec, and eventual plan into `docs/pre-build-workflow/` before deleting other legacy docs. Rewrite links, keep historical seed prose, and drop the river metaphor from new names.
- Routing: no named lanes. Use the state-based entry rule and back-edges; layout follows whether `/breakdown` has run.
- Skills: capability-map logic moves to `write-breakdown`; pre-build skills drop delta specs; `AGENTS.md` drops the builder-commit rule and plans drop `Commit:` fields.
- Shipped slices: require a merge sha and passing done-when checks in the shipped log; `/breakdown` and `/plan` clean landed task folders; no `/ship` command.
- Tidy: standalone in this repo for now; verification names the caller or external builder; keep the optional parallel-cleanup pass.
- Validation: keep structural checks, drop shared-reference checks, set `PHASE_COMMANDS` to `ideate breakdown spec plan tidy`.

## Open Questions

None blocking. The assumptions and decisions above stand unless changed.
