---
task: "Audit shipped assets against installed/candidate tools and apply only approved overlap dispositions"
---

# Plan: Sharpen focus via overlap audit

Source spec: docs/spec-sharpen-focus-overlap-audit.md

## Route
- [ ] Plan (this file) ← current
- [ ] Build
- [ ] Verify package

## Decisions

| # | Decision | Recommended / settled | Alternatives | Why | Settled by |
| --- | --- | --- | --- | --- | --- |
| 1 | Pre-approval writes | Only `docs/overlap-audit.md`; hard stop after Task 2 until explicit approval | Edit assets speculatively | Spec success criterion 5 | Spec |
| 2 | Approval record | `Approved: yes` per row; blank = not approved; per-row field governs over any list | Separate approved-row list | Per-row gate is unambiguous | Spec |
| 3 | Apply order | Approved phase decisions (Task 4) before approved item dispositions (Task 5); if a removal hits a skill invoked by a surviving `KEEP` prompt without an approved `REWRITE`, stop and ask | Apply skills first | Prevents a surviving prompt naming a deleted skill | Default |
| 4 | Uninstalled named tool | Mark status `pending-install`, leave old item in place, request install; never apply it | Install silently | Spec boundary and criterion 6 | Spec |
| 5 | No approved rows | Stop after Task 3; run no apply/verify edits and no version bump | Bump version anyway | Nothing changed | Default |
| 6 | Version bump | Bump `package.json` `0.6.0` -> `0.7.0` once in Task 8, after at least one row is applied | Leave version | Spec criterion 7 default | Spec |
| 7 | Commits | One commit per task (Task 5: one per <=5-file batch); never push | Single final commit | Repo invariant + atomic history | Default |
| 8 | Measured savings | Replace `Est. lines saved` with measured before/after `wc -l` diff after apply; `0` for untouched items | Keep estimates | Spec Code Style | Spec |
| 9 | Candidates | Judge from public source/README only; never install to inspect; uninspectable => `Status: candidate`, evidence `not inspectable — <reason>` | Install to inspect | Spec assumption | Spec |
| 10 | HTML when a phase is removed | Delete its SVG `<g>` and `PHASES` entry, re-space surviving nodes evenly across the same SVG width with matching arrow endpoints, update counts/labels | Leave diagram layout untouched | Keeps lifecycle index accurate and renderable | Default |

## Unknowns
- Exact `pi list` output and installed versions: captured verbatim in Task 1; no assumption carried forward.
- Candidate source availability: resolved in Task 1; default from Decision 9 applies.
- Number of approved dispositions: unknown until approval; Task 5 batches by <=5 files and splits as needed.
- Existing plan check: no `docs/plan-sharpen-focus-overlap-audit.md` existed before this file.

## Dependency Graph & Risks
Task 1 -> Task 2 -> **human approval stop** -> Task 3 -> Task 4 -> Task 5 -> Task 6 -> Task 7 -> Task 8 -> Task 9.
- High risk: applying a skill `DROP`/`REPLACE` while a surviving prompt still invokes it. Mitigation: Decision 3 + Task 3 contradiction check.
- Medium risk: deleting an owning skill while its agent/fallback stays. Mitigation: atomic owning-skill + agent application (Task 5 acceptance).
- Medium risk: stale phase/skill references in HTML and docs. Mitigation: Task 6-9 exact index/count/stale-reference checks.

## Tasks

### Task 1: Record the comparison-set snapshot
- **Scope:** S
- **Depends on:** None
- **Read first:** `docs/spec-sharpen-focus-overlap-audit.md` (Objective, Tech Stack, Success Criteria 1, Unknowns & Decisions); `CONTRIBUTING.md` ("Goals, not tools")
- **Files:** `docs/overlap-audit.md` (new)
- **Steps:**
  1. Run `pi list`; paste its exact output (or exact errors verbatim) into a fenced block in `docs/overlap-audit.md`.
  2. State the inclusion predicate from the spec. List every installed package/tool either in the bounded comparison set or with one-line exclusion reason.
  3. Inspect candidate sources from `nicobailon` and `earendil-works` listed in the spec (including both distinct `pi-review-loop` packages) via public README/skill files; record URL, version/commit or `unknown`, source inspected, and `Status: candidate` or `not inspectable — <reason>`. Do not install anything.
  4. Record the known overlap areas to check (Success Criterion 4) as a checklist in the map.
- **Acceptance criteria:**
  - [ ] `docs/overlap-audit.md` contains the verbatim `pi list` output or error text.
  - [ ] Inclusion predicate is stated, and every installed package/tool is either in the comparison set or has a one-line exclusion reason.
  - [ ] Every candidate has URL/version/source status; uninspectable ones say `not inspectable — <reason>`.
  - [ ] No other file is modified.
- **Verify:** `bash -c 'grep -q "pi list" docs/overlap-audit.md && grep -q "Inclusion predicate" docs/overlap-audit.md && git diff --name-only HEAD | grep -v "^docs/overlap-audit.md$" | wc -l'` -> `0`
- **Commit:** `docs: record overlap-audit comparison snapshot`

### Task 2: Write the item and phase disposition map, then stop
- **Scope:** M (1 file, full audit content)
- **Depends on:** Task 1
- **Read first:** `docs/spec-sharpen-focus-overlap-audit.md` (Code Style, Boundaries, Success Criteria 2-4); `AGENTS.md`; all `skills/*/SKILL.md`, `prompts/*.md`, `agents/*.md`, `references/*.md`; Task 1 snapshot in `docs/overlap-audit.md`
- **Files:** `docs/overlap-audit.md`
- **Steps:**
  1. Inventory every shipped skill (26 at audit time) and agent (3) in the item table; every phase prompt (8) in the phase table. No double rows.
  2. Fill `Pile` (`workflow`/`capability`), `Disposition` (`KEEP`/`WRAP`/`COMPLEMENT`/`REPLACE`/`DROP`), `Tool` (`—` when none), `Status` (`installed`/`candidate`/`pending-install`/`n/a`), `Evidence` (`<path>:<line>` or exact tool behavior; name the distinct remainder for WRAP/COMPLEMENT; add `requires install` when tool not installed), `Est. lines saved` from current `wc -l`, and leave `Approved` blank.
  3. Phase table: one row per phase with `KEEP`, `COLLAPSE → /<phase>`, `TOOL OWNS STEP → <tool>`, or `REWRITE`; explicitly answer `/build`, `/test`, `/review`, `/ship`, `/tidy`; `COLLAPSE` targets a different surviving phase that is not itself collapsed; fill `Effect on prompt and skills`.
  4. Verify/refute all five known overlap hypotheses in the evidence rows: `/review` vs `ponytail-review`/`pi-review`; `tidy`+`simplify-tests` vs `test-purge`/`ponytail`; `find-unknowns`+`collect-seed` vs `grill-for-unknowns`/`pi-interview-tool`; `make-pages`/`eli5`/`buy-in-doc` vs `visual-explainer`/`explainer`/`pi-design-deck`; `unslop-agent-docs` vs `skill-diet`.
  5. Ensure no row proposes removing a skill invoked by a surviving phase unless that phase row is `REWRITE` or collapsed/removed; if one does, fix the map before stopping.
- **Acceptance criteria:**
  - [ ] Wait: skill row coverage matches current `skills/*/`; agent rows match `agents/*.md`; phase rows match `prompts/*.md`.
  - [ ] No row is `TBD` and no disposition/evidence is blank; all enum values are valid.
  - [ ] Every WRAP/COMPLEMENT/REPLACE names a tool and status; uninstalled ones include `requires install`.
  - [ ] All five hypotheses are addressed with evidence.
  - [ ] `Approved` is blank on every row; no file besides `docs/overlap-audit.md` changed.
- **Verify:** (run in bash)
  ```sh
  for s in skills/*/; do n=${s%/}; n=${n##*/}; grep -q "^| \`$n\` " docs/overlap-audit.md || echo "missing skill row: $n"; done
  for a in agents/*.md; do n=${a##*/}; n=${n%.md}; grep -q "^| \`$n\` " docs/overlap-audit.md || echo "missing agent row: $n"; done
  for p in prompts/*.md; do n=${p##*/}; n=${n%.md}; grep -q "^| \`/$n\` " docs/overlap-audit.md || echo "missing phase row: $n"; done
  grep -n 'TBD' docs/overlap-audit.md
  git diff --name-only HEAD | grep -v '^docs/overlap-audit.md$'
  ```
  -> no output.
- **Commit:** `docs: add overlap-audit disposition map`
- **HARD STOP:** do not start Task 3. Present the map to Tyler and wait for explicit approval (which rows have `Approved` set to `yes`).

### Checkpoint: After Tasks 1-2 (Approval Gate)
- [ ] `docs/overlap-audit.md` snapshot + item/phase tables complete and committed.
- [ ] No asset outside `docs/overlap-audit.md` modified.
- [ ] Tyler has explicitly approved rows or requested changes; work is stopped until then.

### Task 3: Record approval in the map
- **Scope:** S
- **Depends on:** Task 2 + Tyler's explicit approval
- **Read first:** Tyler's approval message; `docs/overlap-audit.md`
- **Files:** `docs/overlap-audit.md`
- **Steps:**
  1. Set `Approved: yes` only on rows Tyler approved; leave rejected/blank rows untouched.
  2. Apply the Decision 3 contradiction check to the approved set; if a contradiction exists, stop and ask Tyler before editing assets.
  3. If no row is approved, record that and stop the build (Decision 5).
- **Acceptance criteria:**
  - [ ] Approved field reflects only Tyler's explicit approval; no other content changed.
  - [ ] No approved set contradiction remains.
- **Verify:** `git diff --stat` -> only `docs/overlap-audit.md`
- **Commit:** `docs: record overlap-audit approval`

### Task 4: Apply approved phase decisions
- **Scope:** M (typically 3-6 files; split into <=5-file commits if many phases change)
- **Depends on:** Task 3
- **Read first:** approved phase rows and their `Effect on prompt and skills`; `AGENTS.md`; `CONTRIBUTING.md`; `prompts/*.md`; `scripts/validate.sh:12`
- **Files:** `prompts/<phase>.md` for each changed phase; `scripts/validate.sh:12` (`PHASE_COMMANDS`); `AGENTS.md:14-15,31`; `CONTRIBUTING.md:74-77` (only if the phase set changes; Task 6/8 cover README/getting-started/HTML)
- **Steps:**
  1. For each approved `COLLAPSE → /<phase>` or `TOOL OWNS STEP → <tool>` row, delete `prompts/<phase>.md`. For each approved `REWRITE`, edit the prompt per the effect column, keeping explicit `Input`/`Output`/`Stop` and 3-6 steps. Leave `KEEP` prompts untouched.
  2. Update `PHASE_COMMANDS`, `AGENTS.md`, and `CONTRIBUTING.md` to the surviving phase list and counts together.
  3. Keep prompts model/thinking-free and skills invoked by prompts model-invocable.
- **Acceptance criteria:**
  - [ ] Removed phases have no `prompts/<phase>.md`; surviving prompts have explicit Input/Output/Stop; KEEP prompts byte-identical.
  - [ ] `scripts/validate.sh:12`, `AGENTS.md`, `CONTRIBUTING.md` list exactly the surviving phases and counts.
  - [ ] No unapproved phase change occurred.
- **Verify:** `bash scripts/validate.sh` -> exits 0 with `ok: ...`
- **Commit:** `refactor(phases): apply approved phase dispositions` (or one commit per <=5-file batch)

### Task 5: Apply approved item dispositions
- **Scope:** M (<=5 files per batch; split by owning skill and commit each batch)
- **Depends on:** Task 4
- **Read first:** approved item rows; `AGENTS.md:19-22`; `CONTRIBUTING.md` ("Goals, not tools", Agents); `skills/<owner>/SKILL.md`; `agents/*.md`; `references/`
- **Files:** `skills/<name>/**` for approved rows; `agents/<name>.md` and `skills/<owner>/references/<name>.md` atomically with owning skill rows; `references/*.md` + synced copies via `scripts/sync-references.sh` if a shared checklist changes; `docs/overlap-audit.md` measured `Est. lines saved` cells
- **Steps:**
  1. For approved `DROP` and installed-tool `REPLACE` rows, remove the skill directory (or agent file). Apply an owning skill and its agent row atomically; if the agent row is not also `DROP`, stop and ask first.
  2. For approved `WRAP`/`COMPLEMENT`, keep only distinct guidance; remove overlap; portable `SKILL.md` states goals not tool names, with tool-specific invocation only where the spec allows (prompts/thin invocation guidance). For uninstalled-tool rows mark `pending-install`, leave the old item in place, and request install.
  3. Leave `KEEP`, rejected, and blank rows untouched.
  4. Run `bash scripts/sync-references.sh` if shared references changed; replace each applied row's `Est. lines saved` with measured before/after (`0` for untouched).
- **Acceptance criteria:**
  - [ ] Every approved DROP / installed-tool REPLACE item is gone; no unapproved item changed.
  - [ ] Uninstalled-tool rows are `pending-install` with old item intact.
  - [ ] Agent fallback copies match `agents/*.md` byte-for-byte; shared references synced.
  - [ ] Map has measured line savings and no `TBD`.
- **Verify:** `bash scripts/sync-references.sh --check && bash scripts/validate.sh` -> exits 0
- **Commit:** `refactor(skills): apply approved overlap dispositions` (one per <=5-file batch)

### Checkpoint: After Tasks 3-5
- [ ] Only approved rows applied; uninstalled tools pending-install.
- [ ] `bash scripts/sync-references.sh --check` and `bash scripts/validate.sh` pass.
- [ ] No surviving prompt names a deleted skill.

### Task 6: Update README and getting-started
- **Scope:** S
- **Depends on:** Task 5
- **Read first:** `README.md`; `docs/getting-started.md`; surviving assets and approved phase rows
- **Files:** `README.md`, `docs/getting-started.md`
- **Steps:**
  1. Update skill/phase/agent inventories, counts (`docs/getting-started.md:3`, lifecycle list `:15,26,33-40`), install/optional-tool notes, and any examples referencing removed items. Keep README listing every surviving skill and phase.
  2. Do not alter historical `docs/spec-*`, `docs/plan-*`, `docs/seeds/`, or `docs/overlap-audit.md`.
- **Acceptance criteria:**
  - [ ] README lists every surviving skill and phase command; no stale deleted item mentioned in active prose.
  - [ ] Getting-started phase list and counts match surviving phases.
- **Verify:** `bash scripts/validate.sh` -> exits 0; stale-reference check from Acceptance checks #5 -> no output for applied removals
- **Commit:** `docs: update README and getting-started after audit`

### Task 7: Bump package metadata
- **Scope:** S
- **Depends on:** Task 6
- **Read first:** `package.json`; surviving phase list
- **Files:** `package.json`
- **Steps:**
  1. Bump `version` from `0.6.0` to `0.7.0`.
  2. Update `description` phase list only if the surviving phases changed; keep it accurate.
- **Acceptance criteria:**
  - [ ] `package.json` is valid JSON, version `0.7.0`, description matches surviving phases.
- **Verify:** `grep -q '"version": "0.7.0"' package.json` -> exit 0
- **Commit:** `chore: bump version to 0.7.0`

### Task 8: Update the lifecycle index HTML
- **Scope:** M (1 file, many regions)
- **Depends on:** Task 7
- **Read first:** `docs/framework-architecture.html` (`:6`, `:427-447`, `:469`, `:509-568`, `:606-610`, `PHASES` `:622-717`, `SKILLS` `:719+`); Task 6 docs; `package.json` version
- **Files:** `docs/framework-architecture.html`
- **Steps:**
  1. Update title/badge/subtitle version and counts (`:6,427,431`), stats (`:442-447`), SVG phase nodes and labels (`:509-564`), aria-label (`:469`), `PHASES` object (`:622-717`), `SKILLS` array, filter counts (`:606-610`).
  2. Remove entries for deleted skills/phases and update surviving prompt Input/Output/Stop texts from Task 4; if a phase was removed apply Decision 10 layout default.
  3. Use the `package.json` version (`0.7.0`) in the title and badge.
- **Acceptance criteria:**
  - [ ] HTML `SKILLS` index matches `skills/*/` exactly; `PHASES` and SVG labels match `prompts/*.md` exactly.
  - [ ] Counts/title/badge/version match surviving assets and `package.json`.
- **Verify:** bidirectional manifest check (Acceptance checks #3), phase-parity check (#6), and version check (#7) -> no output
- **Commit:** `docs: update framework architecture index after audit`

### Checkpoint: After Tasks 6-8
- [ ] README, getting-started, package.json, and HTML index all agree on surviving skills/phases/agents and version `0.7.0`.
- [ ] Manifest parity and count checks pass.

### Task 9: Final verification and drift sweep
- **Scope:** S (fix-only; touch no historical docs)
- **Depends on:** Task 8
- **Read first:** all Acceptance checks below; `docs/overlap-audit.md`
- **Files:** any active file that still drifts (only active fixtures/docs), no historical docs
- **Steps:**
  1. Run every acceptance check below.
  2. Fix any drift in active files; if none, make no changes and record that in the final report.
- **Acceptance criteria:**
  - [ ] All Acceptance checks pass with expected output.
  - [ ] `docs/overlap-audit.md` remains committed with measured savings and approval record.
- **Verify:** run Acceptance checks 1-7 -> expected outputs
- **Commit:** `chore: fix post-audit drift` only if changes were needed

## Acceptance checks

1. **Repo validation**
   `bash scripts/validate.sh` -> exits 0 and prints `ok: <N> skills, phase prompts, agents, shared references, README, package.json, top level`.
2. **Shared references in sync**
   `bash scripts/sync-references.sh --check` -> exits 0.
3. **Lifecycle index skill parity (both directions)**
   ```sh
   for s in skills/*/; do n=${s%/}; n=${n##*/}; grep -qF "\"$n\"" docs/framework-architecture.html || echo "missing in lifecycle index: $n"; done
   grep -o 'name: "[^"]*"' docs/framework-architecture.html | cut -d'"' -f2 | sort -u | while read -r n; do [ -d "skills/$n" ] || echo "stale in lifecycle index: $n"; done
   ```
   -> no output.
4. **Map completeness (run at Task 2 checkpoint)**
   ```sh
   for s in skills/*/; do n=${s%/}; n=${n##*/}; grep -q "^| \`$n\` " docs/overlap-audit.md || echo "missing skill row: $n"; done
   for a in agents/*.md; do n=${a##*/}; n=${n%.md}; grep -q "^| \`$n\` " docs/overlap-audit.md || echo "missing agent row: $n"; done
   for p in prompts/*.md; do n=${p##*/}; n=${n%.md}; grep -q "^| \`/$n\` " docs/overlap-audit.md || echo "missing phase row: $n"; done
   grep -n 'TBD' docs/overlap-audit.md; grep -nE '\| *\| *$' docs/overlap-audit.md
   ```
   -> no output for missing rows or `TBD` (blank trailing cells are only unfinished approval/estimate; approval may be blank pre-approval).
5. **No stale references in active files after application**
   ```sh
   grep -E '^\| `[a-z-]+` \| *(workflow|capability) \| *(DROP|REPLACE) \|' docs/overlap-audit.md \
     | awk -F'|' '$9 ~ /yes/ && $6 !~ /pending-install/ {gsub(/[` ]/,"",$2); print $2}' \
     | while read -r n; do
         grep -RIn --exclude-dir=.git "$n" README.md docs/getting-started.md docs/framework-architecture.html prompts skills agents references package.json scripts \
           && echo "STALE: $n"
       done
   awk -F'|' '/^\| `\/[a-z]+` \| *(COLLAPSE|TOOL OWNS STEP)/ && $7 ~ /yes/ {gsub(/[`\/ ]/,"",$2); print $2}' docs/overlap-audit.md \
     | while read -r p; do [ -f "prompts/$p.md" ] && echo "STALE prompt: $p"; done
   ```
   -> no output. (Historical `docs/seeds/`, `docs/spec-*`, `docs/plan-*`, notes, and `docs/overlap-audit.md` are excluded.)
6. **Phase parity and HTML counts**
   ```sh
   comm -3 <(ls prompts/*.md | xargs -n1 basename | sed 's/\.md$//' | sort) <(grep -o 'data-phase="[^"]*"' docs/framework-architecture.html | cut -d'"' -f2 | sort -u)
   skills=$(ls -d skills/*/ | wc -l | tr -d ' '); agents=$(ls agents/*.md | wc -l | tr -d ' '); phases=$(ls prompts/*.md | wc -l | tr -d ' ')
   grep -q "$skills Skills + $agents Agents" docs/framework-architecture.html || echo "stale HTML counts"
   grep -q "All Skills ($skills)" docs/framework-architecture.html || echo "stale HTML filter count"
   grep -q ">$phases Phases<" docs/framework-architecture.html || echo "stale HTML phase count"
   ```
   -> no output.
7. **Version agreement**
   ```sh
   v=$(sed -n 's/.*"version": "\(.*\)".*/\1/p' package.json)
   grep -q "v$v" docs/framework-architecture.html || echo "stale HTML version"
   ```
   -> no output, and `v` is `0.7.0`.
