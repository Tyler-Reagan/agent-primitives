# Overlap audit: shipped assets vs installed tools and candidate extensions

Decision record. Per `docs/spec-sharpen-focus-overlap-audit.md` and
`docs/plan-sharpen-focus-overlap-audit.md`, rows with `Approved: yes` are applied; blank cells
remain unapproved.

## 1. Comparison snapshot

Snapshot recorded 2026-12-20 with `pi` 1.10.0.

Follow-up comparison: `skill-diet`, `test-purge`, and `grill-for-unknowns` were installed and
compared against the shipped skills. `skill-diet` remains installed as a distinct, out-of-scope
tool; `test-purge` and `grill-for-unknowns` were removed as too heavy. The three shipped skills stay
unchanged.

### Inclusion predicate

An installed tool/extension is relevant when it directly performs a repo skill's or phase's job or
a substantial subset of it; candidate extensions are considered only from `nicobailon` and
`earendil-works` and only under the same predicate.

### `pi list`

Command: `pi list` (exit status 0)

```text
User packages:
  https://github.com/earendil-works/pi-claude-code
    /Users/tylerreagan/.pi/agent/git/github.com/earendil-works/pi-claude-code
  npm:billion-context
    /Users/tylerreagan/.pi/agent/npm/node_modules/billion-context
  npm:pi-mcp-adapter
    /Users/tylerreagan/.pi/agent/npm/node_modules/pi-mcp-adapter
  npm:modern-web-guidance
    /Users/tylerreagan/.pi/agent/npm/node_modules/modern-web-guidance
  npm:pi-subagents
    /Users/tylerreagan/.pi/agent/npm/node_modules/pi-subagents
  npm:pi-web-access
    /Users/tylerreagan/.pi/agent/npm/node_modules/pi-web-access
  npm:openwiki
    /Users/tylerreagan/.pi/agent/npm/node_modules/openwiki
  npm:@dietrichgebert/ponytail
    /Users/tylerreagan/.pi/agent/npm/node_modules/@dietrichgebert/ponytail
  npm:pi-model-switch
    /Users/tylerreagan/.pi/agent/npm/node_modules/pi-model-switch
  npm:pi-agy-tether
    /Users/tylerreagan/.pi/agent/npm/node_modules/pi-agy-tether
  git:github.com/nicobailon/visual-explainer
    /Users/tylerreagan/.pi/agent/git/github.com/nicobailon/visual-explainer
  npm:pi-prompt-template-model
    /Users/tylerreagan/.pi/agent/npm/node_modules/pi-prompt-template-model
  npm:pi-plan-limits
    /Users/tylerreagan/.pi/agent/npm/node_modules/pi-plan-limits
  git:github.com/Tyler-Reagan/agent-primitives
    /Users/tylerreagan/.pi/agent/git/github.com/Tyler-Reagan/agent-primitives
```

### Installed package/tool accounting

Every package installed in `pi list`, plus the installed sub-tools/skills and pi built-ins that
could plausibly collide with a shipped asset, is either in the bounded comparison set or excluded
with a reason.

| Installed package/tool | In bounded set? | Reason / inspected surface |
| --- | --- | --- |
| `earendil-works/pi-claude-code` | Excluded | Provider package only; no repo skill or phase job. |
| `billion-context` | Excluded | Context compression tooling; no repo skill or phase job. |
| `pi-mcp-adapter` | Excluded | MCP adapter; no repo skill or phase job. |
| `modern-web-guidance` | Excluded | Installed skills `modern-web-guidance` (web-platform guidance) and `chrome-extensions` (Manifest V3 build/publish); no shipped skill or phase performs those jobs. `chrome-extensions` is a skill inside this package, not a separate installed package. |
| `pi-subagents` | Included | Subagent orchestration plus installed skills `pi-subagents` and `council-mode` and prompts `parallel-cleanup`, `review-loop`, `parallel-review`, `gather-context-and-clarify`, `council`, `parallel-research`; directly overlaps `/build` and `/review` delegation, `/tidy` cleanup, and clarification/context gathering. |
| `pi-web-access` | Excluded | Web search/fetch capability; no shipped skill or phase's job is web search/fetch itself. |
| `openwiki` | Excluded | Installed skills `mermaid-diagrams` and `write-connector`; no shipped skill or phase authors Mermaid diagrams or wiki connectors as its job. |
| `@dietrichgebert/ponytail` | Included | Installed skills `ponytail`, `ponytail-review`, `ponytail-audit`, `ponytail-debt`, `ponytail-gain`, `ponytail-help`, `ponytail-task-to-pr`; overlaps simplicity cleanup, review, whole-repo audit, and task-to-PR workflow. |
| `pi-model-switch` | Excluded | Model switching; no repo skill or phase job. |
| `pi-agy-tether` | Excluded | Antigravity ACP provider; no repo skill or phase job. |
| `nicobailon/visual-explainer` | Included | Installed skill `visual-explainer` plus commands `compare`, `diff-review`, `fact-check`, `generate-slides`, `generate-video`, `generate-visual-plan`, `generate-web-diagram`, `plan-review`, `project-recap`, `state-machine`; directly overlaps visual HTML explanations, plans, and reviews. |
| `pi-prompt-template-model` | Excluded | Ships `prompt-template-authoring` with model selection; repo phase prompts and shipped agents never set `model` or `thinking` (`AGENTS.md:14-15`, `CONTRIBUTING.md:98`) and are edited by hand; no shipped skill performs prompt-template authoring. |
| `pi-plan-limits` | Excluded | Plan-usage footer; no repo skill or phase job. |
| `git:github.com/Tyler-Reagan/agent-primitives` | Excluded | This repository itself; not an external overlap. |
| pi built-ins (`pi` 1.10.0) | Excluded | Built-in file/search/shell tools and commands; none directly performs a shipped skill's or phase's job. |

Also checked: `rex` was named in the spec's working snapshot but is **not installed** (no `pi list`
entry); `chrome-extensions` is not a separate installed package (it is the skill inside
`modern-web-guidance`).

### Candidate extensions (public source inspected; follow-up install comparison)

All candidates named in the spec were inspected from their public repositories/README/skill files.
All were inspectable, so none carries `not inspectable — <reason>`. Follow-up: `skill-diet`,
`test-purge`, and `grill-for-unknowns` were later installed for an effective comparison; their
status is recorded below.

| Candidate | URL | Version / commit | Source inspected | Status |
| --- | --- | --- | --- | --- |
| `nicobailon/skill-diet` | https://github.com/nicobailon/skill-diet | 0.2.0 @ `b93e14766ef3` | `README.md`, `package.json`, `skills/skill-diet/SKILL.md`, `skills/skill-model-gap/SKILL.md` | installed — retained, distinct/out of scope |
| `nicobailon/test-purge` | https://github.com/nicobailon/test-purge | unknown (no `package.json` in tree) @ `7eec3861ca09` | `README.md`, `skills/test-purge/SKILL.md`, `skills/test-purge/references/measure.md` | removed — rejected as too heavy |
| `nicobailon/grill-for-unknowns` | https://github.com/nicobailon/grill-for-unknowns | 0.1.3 @ `d8d5f4b422b8` | `README.md`, `package.json`, `plugins/grill-for-unknowns/SKILL.md` | removed — rejected as too heavy |
| `nicobailon/pi-review-loop` | https://github.com/nicobailon/pi-review-loop | 0.4.4 @ `878d1a50ceff` | `README.md`, `package.json`, `index.ts`, `prompts/double-check.md`, `prompts/double-check-plan.md` | candidate |
| `nicobailon/pi-design-deck` | https://github.com/nicobailon/pi-design-deck | 0.6.0 @ `c90479e5bcc7` | `README.md`, `package.json`, `skills/design-deck/SKILL.md`, `prompts/deck.md`, `prompts/deck-plan.md`, `prompts/deck-discover.md` | candidate |
| `nicobailon/pi-interview-tool` | https://github.com/nicobailon/pi-interview-tool | 0.14.1 (npm name `pi-interview`) @ `d1cd9194a892` | `README.md`, `package.json`, `index.ts` | candidate |
| `nicobailon/pi-better` | https://github.com/nicobailon/pi-better | 0.2.0 @ `509967c7dda0` | `README.md`, `package.json` | candidate |
| `nicobailon/pi-annotate` | https://github.com/nicobailon/pi-annotate | 0.5.2 @ `cebb68deb28d` | `README.md`, `package.json`, `chrome-extension/` | candidate |
| `earendil-works/pi-review` | https://github.com/earendil-works/pi-review | `@earendil-works/pi-review` 0.1.0 @ `f1de05050493` | `README.md`, `package.json`, `review.ts` | candidate |
| `earendil-works/pi-review-loop` | https://github.com/earendil-works/pi-review-loop | 0.3.0 @ `3822e126b8b9` | `README.md`, `package.json`, `src/` | candidate |
| `earendil-works/explainer` | https://github.com/earendil-works/explainer | unknown (no version field; package `explainer-skill`) @ `98935b002a16` | `README.md`, `package.json`, `SKILL.md` | candidate |

The two `pi-review-loop` packages are distinct: `nicobailon/pi-review-loop` is an automatic
agent self-review loop (`/review-start`, `/review-plan`, `review_loop` tool); `earendil-works/pi-review-loop`
is an incremental diff review window (`/diff-review`, inline comments in the editor).

### Known overlap areas checklist (Success Criterion 4)

- [x] `/review` vs `ponytail-review` / `pi-review`
- [x] `tidy` + `simplify-tests` vs `test-purge` / `ponytail`
- [x] `find-unknowns` + `collect-seed` vs `grill-for-unknowns` / `pi-interview-tool`
- [x] `make-pages` / `eli5` / `buy-in-doc` vs `visual-explainer` / `explainer` / `pi-design-deck`
- [x] `unslop-agent-docs` vs `skill-diet`

## 2. Item disposition map

Approval recorded: only rows with `Approved: yes` are approved; every blank cell remains unapproved.
Skills are `capability` items; agents are `workflow` items. Measured savings show `saved (before→after)`
from `wc -l` for applied rows; untouched rows are `0`.

| Item | Pile | Disposition | Tool | Status | Evidence | Est. lines saved | Approved |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `build-from-plan` | capability | KEEP | — | n/a | `skills/build-from-plan/SKILL.md:13-48` — owns the fresh-builder plan contract (plan path/notes only, conditional skills, notes/deviations, tidy/test handoff) and carries the `references/builder.md` fallback; checked `agents/builder.md` and installed `pi-subagents` (fresh-subagent spawning only). | 0 | |
| `buy-in-doc` | capability | KEEP | — | n/a | `skills/buy-in-doc/SKILL.md:26-38` — external-reader narrative order (demo → what/why → decisions → deviations/risks → ask) and Markdown fallback; visual format can use installed `visual-explainer`. Checked installed `visual-explainer` (visual HTML only), candidate `explainer` (long-form book/walkthrough, uninstalled), and candidate `pi-design-deck` (slide option picker, uninstalled): distinct remainder is narrative structure, not page rendering. | 0 | |
| `collect-seed` | capability | KEEP | — | n/a | `skills/collect-seed/SKILL.md:35-111` — hypothesis/confidence, one question per turn with a guess, want-vs-should-want test, explicit-yes stop, and seed artifact `docs/seeds/[idea-name].md`; checked candidate `grill-for-unknowns` (plan interrogation/unknown ledger; installed for comparison, then removed as too heavy) and candidate `pi-interview-tool` (form renderer with single/multi/text/image and Generate more/Review, uninstalled): neither owns seed discovery or the seed artifact. | 0 | |
| `debugging-and-error-recovery` | capability | KEEP | — | n/a | `skills/debugging-and-error-recovery/SKILL.md:28-49` — reproduce → localize → reduce → fix → guard regression; checked installed `ponytail`, `pi-subagents`, `ponytail-review`, and candidate `test-purge`/`pi-review`/`pi-review-loop`: none performs this debugging sequence. | 0 | |
| `documentation-and-adrs` | capability | KEEP | — | n/a | `skills/documentation-and-adrs/SKILL.md:26-290` — ADR lifecycle, inline rationale, API/README/changelog/agent docs, and drift detection; checked excluded `openwiki` (mermaid-diagrams/write-connector), installed `visual-explainer` and candidate `explainer` (HTML renderers, not doc-source workflow), and installed `skill-diet` (skill slimming, retained out of scope): no tool authors ADRs or docs. | 0 | |
| `eli5` | capability | REPLACE | `visual-explainer` | installed | `skills/eli5/SKILL.md:22-26` is replaced wholesale by installed `visual-explainer` `plugins/visual-explainer/SKILL.md:40-47,65-73` (Concept explainer shape; one idea; ~80% ASD-STE100 wording); Tyler approved `visual-explainer` fully replaces it. Checked candidate `explainer` (long-form Books/Walkthroughs, uninstalled) and candidate `pi-design-deck` (decision slides, uninstalled): not equivalent. | 43 (43→0) | yes |
| `encode-guardrails` | capability | KEEP | — | n/a | `skills/encode-guardrails/SKILL.md:28-47` — turns recurring rules into failing-first checks, architecture/types/lint, and tests while deleting redundant prose; checked installed `pi-subagents`, `ponytail`, and candidate `test-purge`: none encodes guardrails or proves checks fail on real violations. | 0 | |
| `find-unknowns` | capability | KEEP | — | n/a | `skills/find-unknowns/SKILL.md:31-50` — map-vs-territory facts with `file:line`, material questions, optional blindspot pass, and recording into spec/plan (`write-spec`, `write-plan`); installed `grill-for-unknowns` 0.1.3 was compared (584 lines vs 90 here): its map/territory core, question budget, domain modeling/CONTEXT/ADR, launch packet, and post-implementation explain/quiz overlap the lifecycle but are much heavier, so it was removed as too heavy. Keep `find-unknowns` unchanged. | 0 | yes |
| `git-workflow-and-versioning` | capability | KEEP | — | n/a | `skills/git-workflow-and-versioning/SKILL.md:21-319` — branch/commit/checkpoint/SemVer/tag/changelog discipline; checked installed `ponytail-task-to-pr` (task → PR with worktree and review rounds, requires `gh`; stops at open PR, no release/versioning discipline) and `pi-subagents` (delegation only). | 0 | |
| `harden-boundaries` | capability | COMPLEMENT | `pi-subagents` | installed | `skills/harden-boundaries/SKILL.md:28-38` overlaps installed `pi-subagents` `prompts/parallel-cleanup.md:11-22` Reviewer 1 (defensive checks hiding errors/vague defaults, type escapes/casts, duplicated types/object-bag); distinct remainder: boundary-vs-internal guard classification, typed boundary parsing, pure-core and schema-derived domain types, standalone typecheck deferral. | 6 (61→55) | yes |
| `make-pages` | capability | REPLACE | `visual-explainer` | installed | `skills/make-pages/SKILL.md:28-39` duplicates HTML/visual page generation, page shapes, rendering/verification, and no-build guidance covered by installed `visual-explainer` `plugins/visual-explainer/SKILL.md:13-47` and commands (`compare`, `generate-visual-plan`, `plan-review`); Tyler approved `visual-explainer` fully replaces it. Checked candidate `explainer` (books/walkthroughs) and candidate `pi-design-deck` (slide option picker), both uninstalled: neither replaces these page uses. | 61 (61→0) | yes |
| `plant-seed` | capability | KEEP | — | n/a | `skills/plant-seed/SKILL.md:20-111` — divergent how-might-we prompts, variations, direction stress-test, confirmed planted one-pager `docs/seeds/[idea].planted.md`, hard stop; checked candidates `grill-for-unknowns`/`pi-interview-tool` (interrogation/form, not ideation) and `pi-better` (prompt rewriting, uninstalled): no tool owns divergent ideation. | 0 | |
| `prune-dead-code` | capability | KEEP | — | n/a | `skills/prune-dead-code/SKILL.md:17-39` — reference-verified deletion of dead prod shims/fixtures/skipped/unreachable/duplicate tests with caller migration; checked installed `ponytail-review` Lean section (review-only suggestions, no repo-wide reference verification or removal) and `pi-subagents` parallel-cleanup (`:11-22`, pass-through wrappers/dead helpers review without deletion): distinct. | 0 | |
| `quiz` | capability | KEEP | — | n/a | `skills/quiz/SKILL.md:27-68` — understanding quiz over a change with HTML report, 5-8 questions, strict grading and retest; checked installed `visual-explainer` (rendering only, no quiz/grading) and candidate `explainer` (tutorial walkthrough from bundled sources, uninstalled): no bounded tool performs quiz-before-merge. | 0 | |
| `review-against-plan` | capability | KEEP | — | n/a | `skills/review-against-plan/SKILL.md:13-44` — plan-conformance review of Decisions/Deviations/Acceptance checks with a fresh read-only `plan-reviewer`; hypothesis verified: quality review is explicitly out of scope and routed to `/ponytail-review` (`:44`, `prompts/review.md:14`), while installed `ponytail-review` (`ponytail-review/SKILL.md:16-79`) handles correctness/security/load/tests; candidate earendil `pi-review` adds a colliding `/review` command and general code review, and both candidate `pi-review-loop` packages add auto self-review or diff review UI without plan/notes checking; none installed. | 0 | |
| `run-checks` | capability | KEEP | — | n/a | `skills/run-checks/SKILL.md:18-37` — runs plan acceptance checks plus project lint/build/tests, pastes real output in notes, records not-run with why, and fixes within plan; checked installed `pi-subagents` prompts (review/cleanup loops, no acceptance-check execution or notes contract) and `ponytail-task-to-pr` (PR CI gate only): distinct. | 0 | |
| `shipping-and-launch` | capability | KEEP | — | n/a | `skills/shipping-and-launch/SKILL.md:23-296` — pre-launch checklist, feature flags, staged rollout/thresholds, monitoring, error budget, rollback and GO/NO-GO; checked installed `ponytail-task-to-pr` (`:1-179` stops at an open PR with no rollout/monitoring/rollback) and candidate `pi-review`/`pi-review-loop` (review only): release discipline remains repo-owned. | 0 | |
| `simplify-code` | capability | COMPLEMENT | `pi-subagents` | installed | `skills/simplify-code/SKILL.md:27-50` overlaps installed `pi-subagents` `prompts/parallel-cleanup.md:24-36` Reviewer 2 verbosity pass (single-use helpers, temp variables, nested returns, repeated boilerplate); distinct remainder: diff-scoped cleanup sequencing after comments/prune/boundaries, reader-load reduction, Chesterton's-fence check, speculative-pattern removal, and executing `MUST KILL` handoffs (`:17,35-43`). Checked installed `ponytail` (`SKILL.md:19-45`): no-speculative-abstraction/reuse rules are implementation-mode, not existing-code cleanup; `/tidy` remains the sequencing owner. | 1 (74→73) | yes |
| `simplify-tests` | capability | KEEP | — | n/a | `skills/simplify-tests/SKILL.md:23-40` — diff-scoped fresh read-only audit in `/tidy`: two-edit behavior-vs-internals heuristic, non-vacuity, never edit prod, verify via `/test`; installed `test-purge` was compared (264 lines vs 65 here): its suite timing/flake ledger, mutation checks, and multi-PR purge overlap deleting low-value tests but are much heavier, so it was removed as too heavy. Hypothesis refutes `ponytail` (implementation-mode, not a test audit). Keep `simplify-tests` unchanged. | 0 | yes |
| `source-driven-development` | capability | KEEP | — | n/a | `skills/source-driven-development/SKILL.md:26-46` — manifest/lockfile versions → official versioned docs/installed types → signature verification → notes citation; checked excluded `pi-web-access` (web fetch/search capability only) and `openwiki` (diagram/connector skills): no bounded tool owns versioned source verification. | 0 | |
| `test-driven-development` | capability | KEEP | — | n/a | `skills/test-driven-development/SKILL.md:27-49` — red → green → refactor with a failing test for the expected reason and DAMP tests; checked installed `ponytail` (one small test/assert after a change, not a TDD loop), `pi-subagents` (delegation), and candidate `test-purge` (test deletion): no overlap. | 0 | |
| `unslop-agent-docs` | capability | KEEP | — | n/a | `skills/unslop-agent-docs/SKILL.md:27-44` — claim-by-claim agent-instruction audit, deleting prose that restates code/existing checks, shrinking root `AGENTS.md`/`CLAUDE.md`, keeping irreducible judgement/safety, and handing enforceable rules to `encode-guardrails`; installed `skill-diet` 0.2.0 was compared (797 lines across two skills, references, and eval scripts) and is distinct but out of scope: a skill-maintenance/eval framework, not an agent-doc audit. Keep `unslop-agent-docs` unchanged; `skill-diet` stays installed. | 0 | yes |
| `unslop-comments` | capability | COMPLEMENT | `pi-subagents` | installed | `skills/unslop-comments/SKILL.md:13-42` overlaps installed `pi-subagents` `prompts/parallel-cleanup.md:11-22` Reviewer 1 deslop pass (comments restating code, placeholder/stale/debug leftovers, generated-sounding docs/copy); distinct remainder: fresh skeptical `comment-hater` pass, lint/type suppressions and `MUST KILL` handling, verifying `IMPORTANT`/do-not-remove claims, and structured `MUST KILL`/constraint handoffs to `simplify-code`/`encode-guardrails` (`:27-42`). | 2 (67→65) | yes |
| `unslop-human-docs` | capability | KEEP | — | n/a | `skills/unslop-human-docs/SKILL.md:27-65` — AI-slop prose patterns and rewrite/re-read report for human docs; checked installed `visual-explainer` (ASD-STE100 rules apply to generated HTML pages, not repo prose), installed `skill-diet` (skills only, out of scope), and candidate `pi-better` (prompt rewriting, uninstalled): no tool audits repo prose. | 0 | |
| `write-plan` | capability | KEEP | — | n/a | `skills/write-plan/SKILL.md:21-106` — plan contract: dependency graph, vertical slices, S/M ≤5-file tasks, checkpoints, Decisions/Unknowns/Tasks/Acceptance checks, approval hard stop; checked installed `visual-explainer` `generate-visual-plan` (renders an interactive visual plan but does not author the plan contract) and candidates `pi-design-deck` (slide option picker) and `pi-better` (prompt rewrite), both uninstalled: no replacement. | 0 | |
| `write-spec` | capability | KEEP | — | n/a | `skills/write-spec/SKILL.md:26-177` — spec contract with Phase 0 seeds/`find-unknowns`, six core areas/capability map, testable criteria and approval gate, delta specs; checked candidate `grill-for-unknowns` (interrogation aid; installed for comparison, then removed) and candidate `pi-interview-tool` (form UI, uninstalled): neither authors specs. Keeps `find-unknowns`/`collect-seed`/`plant-seed`/`write-plan` references valid (`:36-57,119,156-177`). | 0 | |
| `builder` | workflow | KEEP | — | n/a | `agents/builder.md:14-33` (synced fallback `skills/build-from-plan/references/builder.md`) — fresh writer executing the approved plan from file alone with per-slice verification, notes/deviations, commit-only-as-plan, never push; installed `pi-subagents` only spawns subagents and owns none of the plan-adherence contract. | 0 | |
| `comment-hater` | workflow | KEEP | — | n/a | `agents/comment-hater.md:10-33` (synced fallback `skills/unslop-comments/references/comment-hater.md`) — fresh skeptical comment/suppression auditor with exact first line, keep-list verification by code/git blame, `MUST KILL` flags, report-only; installed `pi-subagents` parallel-cleanup Reviewer 1 overlaps comment deletion but does not verify keep claims or flag suppressions/constraints. | 0 | |
| `plan-reviewer` | workflow | KEEP | — | n/a | `agents/plan-reviewer.md:14-25` (synced fallback `skills/review-against-plan/references/plan-reviewer.md`) — fresh read-only plan-conformance auditor checking Decisions/Deviations/Acceptance checks; quality review is explicitly out of scope and routed to `/ponytail-review`; candidate `pi-review` and both `pi-review-loop` packages are code-review tools without plan/notes auditing. | 0 | |

## 3. Phase disposition map

Approval recorded: only rows with `Approved: yes` are approved; every blank cell remains unapproved.

| Phase | Decision | Tool / target | Evidence | Effect on prompt and skills | Approved |
| --- | --- | --- | --- | --- | --- |
| `/ideate` | KEEP | — | `prompts/ideate.md:11-13` invokes `collect-seed` → `plant-seed` → Next `/spec`; candidates `grill-for-unknowns`/`pi-interview-tool` are plan interrogation/form UI and `pi-better` rewrites prompts, none installed: no tool owns divergent ideation or the planted seed. | No prompt or skill change; `collect-seed` and `plant-seed` stay KEEP. | |
| `/spec` | KEEP | — | `prompts/spec.md:9-16` invokes `write-spec` for Phase 0 scope/seeds/`find-unknowns`, delta specs, six core areas/capability map, and approval stop; `write-spec` owns the spec contract (`skills/write-spec/SKILL.md:26-177`); candidates `grill-for-unknowns`/`pi-interview-tool` are aids, not whole-step owners. | Prompt unchanged; `write-spec` and `find-unknowns` stay KEEP. | |
| `/plan` | KEEP | — | `prompts/plan.md:9-16` invokes `write-plan` for dependency graph, vertical slices, ≤5-file S/M tasks, checkpoints, plan sections, and approval stop; `write-plan` owns that contract (`skills/write-plan/SKILL.md:21-106`); visual/explainer/deck tools only render or present, never own plan decisions or approval. | Prompt unchanged; `write-plan` stays KEEP; its optional decisions page (`:96`) now uses installed `visual-explainer` after the `make-pages` REPLACE. | |
| `/build` | KEEP | — | `prompts/build.md:9-17` routes approved-plan execution to a fresh `builder` via `pi-subagents` and hard-stops if delegation is missing; `build-from-plan` plus `builder` own plan-only context, per-slice verification, notes/deviations, and commit policy (`skills/build-from-plan/SKILL.md:13-48`, `agents/builder.md:14-33`). `pi-subagents` supplies subagent spawning only; no bounded tool owns plan adherence. | Prompt unchanged; `build-from-plan` and `builder` stay KEEP; conditional `test-driven-development`, `source-driven-development`, and `debugging-and-error-recovery` stay unchanged. | |
| `/tidy` | REWRITE | `pi-subagents` | `prompts/tidy.md:9-25` sequences eight cleanup skills; installed `pi-subagents` `prompts/parallel-cleanup.md:11-47` overlaps generic deslop/verbosity passes (`unslop-comments`, `harden-boundaries`, `simplify-code`) but has no repo handoff contract or ordering; installed `ponytail` is implementation-mode, and `test-purge` (compared and removed) is tests-only. | Rewrite `/tidy` orchestration to route overlapping deslop/verbosity review through `pi-subagents` parallel-cleanup while retaining the repo sequence: `unslop-comments` keeps suppressions, keep-list verification, `MUST KILL`, and constraint handoffs; `harden-boundaries` keeps boundary parsing and pure-core types; `simplify-code` keeps diff-scoped cleanup and `MUST KILL` execution; `unslop-human-docs`, `prune-dead-code`, `unslop-agent-docs`, `encode-guardrails`, and `simplify-tests` stay in order. No skill is removed. | yes |
| `/test` | KEEP | — | `prompts/test.md:9-14` invokes `run-checks` to run acceptance checks plus project lint/build/tests, paste real output in notes and report not-run, and fix within plan; installed `ponytail-task-to-pr` only gates PR CI, and `pi-subagents` runs review loops, not acceptance checks; `run-checks` owns the execution/notes contract (`skills/run-checks/SKILL.md:18-37`). | Prompt unchanged; `run-checks` stays KEEP. | |
| `/review` | KEEP | — | `prompts/review.md:9-14` invokes `review-against-plan` and a fresh read-only `plan-reviewer` for Decisions/Deviations/Acceptance checks, and suggests `/ponytail-review` for code quality if installed; installed `ponytail-review` covers quality review (`ponytail-review/SKILL.md:16-79`) but not plan conformance; candidate `pi-review` collides with `/review` as a general code-review command, and both `pi-review-loop` packages are auto self-review or diff review UI, not plan/notes audit; none installed. | Prompt unchanged; `review-against-plan` and `plan-reviewer` stay KEEP; the `/ponytail-review` pointer remains the only quality-review link. | |
| `/ship` | KEEP | — | `prompts/ship.md:9-13` invokes `shipping-and-launch` for the pre-launch checklist, rollout/monitoring, rollback plan, and GO/NO-GO; installed `ponytail-task-to-pr` stops at the open PR/review rounds and has no rollout, monitoring, error-budget, or rollback contract (`ponytail-task-to-pr/SKILL.md:1-179`): no bounded tool owns release discipline. | Prompt unchanged; `shipping-and-launch` stays KEEP. | |
