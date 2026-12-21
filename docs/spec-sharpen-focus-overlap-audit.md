# Spec: Sharpen focus via overlap audit — V1

Seeds: [docs/seeds/sharpen-focus-overlap-audit.planted.md](seeds/sharpen-focus-overlap-audit.planted.md) · [docs/seeds/sharpen-focus-overlap-audit.md](seeds/sharpen-focus-overlap-audit.md)

## Objective

Remove what `agent-primitives` duplicates or contradicts relative to the tools Tyler uses and the relevant extensions published by pi power users, while keeping the workflow that is genuinely his: ideation, spec, planning, cleanup sequencing, and release discipline.

The audit covers every shipped skill, phase prompt, and agent. The phase table covers all eight phases and explicitly answers the phase question for `/build`, `/test`, `/review`, `/ship`, and `/tidy`: does a tool own the whole step, can the phase collapse into another, or does it remain? It produces one reviewable disposition map (`docs/overlap-audit.md`) before any asset is edited. After the map is written, work stops for Tyler's explicit approval; only approved dispositions are applied.

Who benefits: Tyler's own pi sessions. Package consumers are an afterthought.

Why now: installed extensions now overlap several capabilities, and the lifecycle prompts are a mix of purpose-built workflow (`/ideate`, `/spec`, `/plan`, `/tidy`) and lightly adapted phases (`/build`, `/test`, `/review`, `/ship`) that may duplicate installed tools.

## Capability Map

| Module id | Responsibility | Depends on |
| --- | --- | --- |
| `audit-map` | Snapshot the comparison set, inventory every shipped skill/prompt/agent, and write the disposition map plus phase decisions to `docs/overlap-audit.md`; then stop for approval | — |
| `apply-dispositions` | Apply only approved dispositions and phase decisions across `skills/`, `prompts/`, `agents/`, synced references, and any phase-list/documentation files affected by a non-`KEEP` phase decision | `audit-map` |
| `verify-package` | Update README, getting-started, lifecycle index, package metadata, and any phase-list invariants; run validation and stale-reference checks | `apply-dispositions` |

Build order: `audit-map` -> `apply-dispositions` -> `verify-package`. `audit-map` ships reviewable value even if application is deferred.

## Tech Stack

No new runtime code or dependencies. Markdown skills, pi prompt templates, agent files, one `package.json` manifest, and the existing validation scripts. The comparison set is inspected from the installed package files and public extension sources listed in the evidence table; installing a candidate extension needs separate approval. The map records the `pi list` snapshot and the public source/URL inspected for each candidate.

## Commands

```sh
pi list                                  # snapshot installed packages and versions for the comparison set
bash scripts/validate.sh                 # repo checks; must pass before every commit
bash scripts/sync-references.sh --check  # shared references are in sync (also run by validate.sh)
# manifest check (both directions): skills/ and the HTML SKILLS index list the same skills
for s in skills/*/; do n=${s%/}; n=${n##*/}; grep -qF "\"$n\"" docs/framework-architecture.html || echo "missing in lifecycle index: $n"; done
grep -o 'name: "[^"]*"' docs/framework-architecture.html | cut -d'"' -f2 | sort -u | while read -r n; do [ -d "skills/$n" ] || echo "stale in lifecycle index: $n"; done
```

## Project Structure

```
docs/overlap-audit.md            reviewable disposition map (new; one-time committed audit record)
docs/framework-architecture.html lifecycle index and diagram (lists every skill/phase; hardcodes counts/version)
skills/<name>/SKILL.md           portable skills (26 at audit time)
prompts/<phase>.md               phase commands (8 at audit time)
agents/<name>.md                 shipped agents with fallback copies under skills/*/references/ (3 at audit time)
references/                      shared checklists synced into skills/*/references/shared/
README.md                        user-facing inventory; must list every surviving skill and phase
docs/getting-started.md          user walkthrough with the phase list
package.json                     manifest, description, version
AGENTS.md, CONTRIBUTING.md       invariants and contributing rules; both enumerate phases
scripts/validate.sh              repo checks; hardcodes PHASE_COMMANDS
```

## Code Style

The map has two tables: the item table has one row per shipped skill or agent; the phase table has one row per phase prompt. Evidence names the specific file or behavior; vague overlap claims are not dispositions. `Approved` is blank in the draft and becomes `yes` only after Tyler approves that row; it is the per-row apply gate (if an approved-row list is also present, the per-row field governs). `Pile` is `workflow` or `capability`. `Status` is `installed`, `candidate`, `pending-install`, or `n/a` (`KEEP`/`DROP` with no tool); `Tool` is `—` when no tool is named. `Est. lines saved` is estimated before apply from the current `wc -l`, then replaced with the measured before/after value after application (`0` for untouched files).

```markdown
| Item | Pile | Disposition | Tool | Status | Evidence | Est. lines saved | Approved |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `example-skill` | capability | COMPLEMENT | `example-tool` | installed | `<path>:<line>` — overlap description; distinct remainder | 0 | |
```

Dispositions:

- `KEEP` — distinct enough; no replacement or complement needed.
- `WRAP` — keep a thin invocation of the named tool; delete duplicated guidance.
- `COMPLEMENT` — keep only the part the tool does not cover; delete the overlap.
- `REPLACE` — delete the repo item; use the named tool directly.
- `DROP` — remove the item with no replacement.

Phase decisions use their own table:

```markdown
| Phase | Decision | Tool / target | Evidence | Effect on prompt and skills | Approved |
| --- | --- | --- | --- | --- | --- |
| `/example` | KEEP | ... | ... | ... | |
```

The phase table has one row for every phase prompt (all 8 at audit time). Phase decision values: `KEEP`, `COLLAPSE → /<phase>`, `TOOL OWNS STEP → <tool>`, or `REWRITE` (state what changes and why). A `COLLAPSE → /<phase>` target must be a different surviving phase and must not itself be collapsed; the collapsed prompt is removed. `TOOL OWNS STEP` also removes the prompt; `REWRITE` keeps it with the stated edits.

## Testing Strategy

No unit test framework. Verification is structural and textual:

- `bash scripts/validate.sh` passes (front matter, strict YAML when Ruby exists, shared-reference sync, README coverage, phase-to-skill references, agent fallback byte-sync, top-level file set).
- Map coverage matches the filesystem at audit time: 26 skills, 8 prompts, 3 agents. Counts are stated at `README.md:102` (three agents), `AGENTS.md:31` ("the 8 phase commands"), `docs/getting-started.md:3` ("eight phase prompts"), and `docs/framework-architecture.html:431,442,446,447,606-610`; all must match the filesystem after application (`README.md` states only the agent count).
- Every skill, agent, or phase removed by an approved disposition has no remaining reference in active files: `README.md`, `docs/getting-started.md`, `docs/framework-architecture.html`, `prompts/`, `skills/`, `agents/`, `references/`, `package.json`, and `scripts/`. Historical `docs/seeds/`, `docs/plan-*`, `docs/spec-*`, notes, and `docs/overlap-audit.md` are exempt and excluded from the grep.
- Every `WRAP`/`COMPLEMENT` names a tool, states installed vs candidate, and records `requires install` in Evidence when the tool is not installed.
- `skills/` and the HTML `SKILLS` index list exactly the surviving skills (the live manifest check above passes in both directions); the phase list and counts in `README.md`, `docs/getting-started.md:15,26,33-40`, `AGENTS.md:31`, `CONTRIBUTING.md:74-77`, `docs/framework-architecture.html` (`PHASES` object at `:622-717`, SVG labels `:509-564`, aria-label `:469`, counts `:431,442,446,447,606-610`), `scripts/validate.sh:12`, and `package.json:4` agree with the surviving phases.

## Boundaries

- **Always:** write `docs/overlap-audit.md` first and stop for Tyler's explicit approval before any other repo edit; cite repo or tool evidence for every disposition; compare only against the bounded set below; keep each phase's `Input`/`Output`/`Stop` contract explicit when a prompt survives; run `bash scripts/validate.sh`; sync agent fallbacks; keep skills invoked by phase prompts model-invocable and keep prompts/agents model/thinking-free (`AGENTS.md:13-24`, `CONTRIBUTING.md:46-47`); apply an owning skill row and its agent row atomically when removing either—a map cannot approve removing an owning skill while keeping its agent (`builder`/`plan-reviewer` fallbacks live under the owning skill, `AGENTS.md:19-22`); the agent row must be `DROP`, or moving its fallback copy and updating `AGENTS.md` is Ask first.
- **Ask first:** installing any candidate extension; changing a phase beyond what an approved phase row authorizes (including removing, collapsing, or renaming it); changing an approval gate, artifact contract, or artifact path; changing a phase-list invariant in `AGENTS.md`, `CONTRIBUTING.md`, `docs/framework-architecture.html`, or `scripts/validate.sh`; applying a disposition whose named tool is not installed; applying a change that contradicts a `KEEP`.
- **Never:** edit or trim any asset before the map is approved (the only pre-approval write is `docs/overlap-audit.md`); sweep unrelated tools or general marketplaces; add a standing overlap check, CI job, or documentation rule; optimize for outside consumers; rewrite workflow primitives beyond what a whole-step replacement requires; overwrite a shipped spec; hard-code a single-harness tool name in portable `SKILL.md` text when a plain goal statement works (`CONTRIBUTING.md` "Goals, not tools").

## Success Criteria

1. `docs/overlap-audit.md` states the bounded comparison set and inclusion predicate: an installed tool/extension is relevant when it directly performs a repo skill's or phase's job or a substantial subset of it; candidate extensions are considered only from `nicobailon` and `earendil-works` and only under the same predicate. The map records the exact `pi list` command output (or errors verbatim), one line per excluded installed package/tool with a reason, and the URL/version/source inspected for each candidate. A candidate whose public source cannot be inspected is recorded as `Status: candidate` with evidence `not inspectable — <reason>` rather than left blank; do not install it to inspect it.
2. The item table has exactly one row for every shipped skill (26 at audit time) and every shipped agent (3). Each row has `Pile` (`workflow`/`capability`), `Disposition`, `Tool`, `Status` (`installed`/`candidate`/`pending-install`/`n/a`), `Evidence`, `Est. lines saved`, and `Approved`; no row is `TBD` or has a blank disposition/evidence. The phase table has exactly one row for every phase prompt (8 at audit time).
3. The phase table has one row for every phase (all 8 at audit time) and explicitly answers `/build`, `/test`, `/review`, `/ship`, and `/tidy`. A phase is not cut merely because a related tool exists; the evidence states what owns the step or why it remains.
4. The map verifies or refutes the known overlap hypotheses: `/review` vs `ponytail-review`/`pi-review`, `tidy`+`simplify-tests` vs `test-purge`/`ponytail`, `find-unknowns`+`collect-seed` vs `grill-for-unknowns`/`pi-interview-tool`, `make-pages`/`eli5`/`buy-in-doc` vs `visual-explainer`/`explainer`/`pi-design-deck`, and `unslop-agent-docs` vs `skill-diet`. Items with no overlap still record what was checked.
5. No repo edits occur before Tyler explicitly approves the map, except writing `docs/overlap-audit.md` itself. Approval is recorded in the map (`Approved: yes` per row or an approved-row list; if both are present, the per-row field governs) and work stops until that approval exists. After approval, only approved rows are applied; any rejected or blank row stays untouched.
6. After application, every approved `DROP` and every approved `REPLACE` whose named tool is installed is gone from the active layout; every `WRAP`/`COMPLEMENT` retains only distinct guidance and names its tool (portable `SKILL.md` still follows "Goals, not tools"); no surviving active file references a deleted skill or phase. A `WRAP`, `COMPLEMENT`, or `REPLACE` whose named tool is not installed is not applied: the row is marked pending-install, the old item stays in place, and the install is requested first.
7. `bash scripts/validate.sh` exits 0; `README.md`, `docs/getting-started.md` (including `:3`), `docs/framework-architecture.html` (`PHASES` object `:622-717`, SVG labels `:509-564`, counts `:431,442,446,447,606-610`), `package.json`, and any phase-list invariants (`AGENTS.md` including `:31`, `CONTRIBUTING.md`, `scripts/validate.sh:12`) reflect the surviving items; the HTML title/badge/subtitle at `docs/framework-architecture.html:6,427,431` match the post-apply version and counts; and the version is bumped once (default: `0.6.0` -> `0.7.0`).
8. Historical audit artifact (`docs/overlap-audit.md`) remains committed as the decision record; existing shipped specs are not overwritten.

## Out of Scope (Deferred)

- Start-from-zero rebuild or Direction B thin-orchestrator rewrite.
- General marketplace sweep or comparison with unrelated tools.
- Adding new capabilities while trimming.
- A persistent overlap check, audit script, or CI rule (YAGNI).
- Optimizing packaging or docs for outside consumers.
- Rewriting workflow primitives beyond whole-step replacement.
- Evaluating candidate extensions by installing them before the map is approved.
- Enforcing a global model/thinking policy; repo invariant only.

## Unknowns & Decisions

- **Verified facts (`file:line`):**
  - Repo invariants: validation before commit; prompts/agents set no `model`/`thinking`; README lists every skill and phase; agents stay byte-synced with fallback copies; builder commits only as the plan says and never pushes (`AGENTS.md:13-24`).
  - Shipped surface: 8 phase prompts in `prompts/<phase>.md`, 26 skills in `skills/<name>/SKILL.md`, 3 agents in `agents/<name>.md` (`AGENTS.md:14-22`, `AGENTS.md:28-38`, `README.md:102`).
  - `/build` and `/review` already delegate to fresh agents through `pi-subagents` and hard-stop when it is missing (`prompts/build.md:15`, `prompts/review.md:13`); `/review` already points at `/ponytail-review` for correctness/security/load/tests (`prompts/review.md:14`, `skills/review-against-plan/SKILL.md:44`).
  - `scripts/validate.sh` enforces front matter, description length and triggers, shared-reference sync, phase-to-skill names, agent fallback byte-sync, no model/thinking, README coverage, and allowed top-level files (`scripts/validate.sh:37-72`, `:94`, `:107-119`, `:150-166`, `:171-185`). It hardcodes `PHASE_COMMANDS` at `scripts/validate.sh:12`.
  - Phase lists are also hardcoded in `AGENTS.md:14-15`, `CONTRIBUTING.md:74-77`, `docs/getting-started.md:15,26,33-40`, `docs/framework-architecture.html` (`PHASES` at `:622-717`, SVG labels `:509-564`, aria-label `:469`, counts `:431,442,446,447,606-610`), and `package.json:4`; `AGENTS.md:31` states "the 8 phase commands" and `docs/getting-started.md:3` states "eight phase prompts".
  - `package.json` is the only manifest; current version is `0.6.0` (`package.json:3`).
  - Historical artifacts exempt from stale-reference checks: existing `docs/seeds/`, `docs/plan-*`, `docs/spec-*`, notes, and the new `docs/overlap-audit.md` record.
  - Working comparison snapshot (session evidence; **must be re-verified with `pi list` and recorded in the map**, not a repo fact): installed ponytail (including `ponytail-review`, `ponytail-audit`, `ponytail-task-to-pr`), pi-subagents skills/prompts, pi-prompt-template-model, modern-web-guidance, chrome-extensions, visual-explainer, openwiki, rex, pi built-ins.
  - Candidate extensions that touch repo surfaces (verify URL/version in map): nicobailon `skill-diet`, `test-purge`, `grill-for-unknowns`, `pi-review-loop`, `pi-design-deck`, `pi-interview-tool`, `pi-better`, `pi-annotate`; earendil-works `pi-review`, `pi-review-loop`, `explainer`.
  - The two `pi-review-loop` packages are distinct (nicobailon auto-loop vs earendil incremental diff window).
- **Decisions:**
  - Direction A (two-pile disposition audit) over Direction B; workflow/capability split, with `tidy` skills as capability and the `tidy` prompt as workflow. The item table covers skills and agents; the phase table covers phase prompts (no double rows).
  - Compare installed relevant tools plus power-user extensions from nicobailon and earendil-works; not a general marketplace sweep.
  - Map lives in `docs/overlap-audit.md` (stays committed as the one-time decision record); the lifecycle index is `docs/framework-architecture.html`.
  - No repo edits until the map is approved, except writing `docs/overlap-audit.md`.
  - Phase decisions are allowed to change the 8-phase set only with explicit approval; if so, `PHASE_COMMANDS`, `AGENTS.md`, `CONTRIBUTING.md`, `docs/getting-started.md`, the README, the HTML lifecycle index, and `package.json` are updated together.
  - Default: bump `package.json` minor version once after applying approved dispositions.
  - Tool names in portable skills follow `CONTRIBUTING.md` "Goals, not tools"; integration names belong in prompts or thin invocation guidance where needed. Package-consumer optimization stays out of scope, but repo portability invariants (agent fallback sync, skills-only install) still hold.
  - Agent rows and their owning-skill rows are applied atomically because fallback copies live under the owning skill's `references/` (`AGENTS.md:19-22`).
- **Assumptions to correct now if wrong:**
  - Candidate extensions can be judged from their public README/skill files without installing them; an install happens only if the map selects one and Tyler approves.
  - "Every phase and skill" includes the three shipped agents because phase prompts invoke them.
  - If a candidate's public source cannot be inspected, its row records `not inspectable — <reason>`; it is never installed to inspect it or left blank.

## Open Questions

- None blocking. Defaults above (map path, minor version bump, candidate evaluation without install) will stand unless corrected at review.
