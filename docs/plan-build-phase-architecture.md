---
task: "Settle the Build phase into 4 flat skills (build-from-plan + 3 conditional skills) and wire commands, docs, and v0.5.0 manifests"
---

# Plan: Build Phase Architecture (V1)

Source spec: [docs/spec-build-phase-architecture.md](spec-build-phase-architecture.md)

## Route

- `/spec` ✓ (`docs/spec-build-phase-architecture.md` approved)
- `/plan` ← (`docs/plan-build-phase-architecture.md`)
- `/build`
- `/tidy`
- `/test`
- `/review`
- `/ship`

## Decisions

| # | Decision | Recommended / settled | Alternatives | Why | Settled by |
| --- | --- | --- | --- | --- | --- |
| 1 | Build skill lineup | 4 flat skills: `build-from-plan` (Always) + `test-driven-development`, `source-driven-development`, `debugging-and-error-recovery` (Conditional) | Single skill; or adding `incremental-implementation` / `arena` | Covers the 3 real build gaps from `addyosmani/agent-skills` and `pstack` with zero overlap against `/plan`, `/tidy`, `/test` | User |
| 2 | `/build` command wiring | List Always + Conditional skills in `commands-source/build.toml` (like `tidy.toml`); `build-from-plan` passes applicable conditional skill names into the fresh builder prompt | Point `build.toml` only at `build-from-plan`; or keep conditional skills purely on-demand | Makes conditional Build skills explicit in `/build` while keeping fresh-context isolation intact | User |
| 3 | Subagent architecture | No dedicated `agents/builder.md`; keep inline fresh-context delegation in `build-from-plan` | Add `agents/builder.md` + fallback copy | Preserves `laputa-vault/research/inspo/lauren-tan/pstack.md:13` ("`build-from-plan` already briefs its builder from the plan") | User |
| 4 | References in Build | Keep `skills/build-from-plan/references/parallel-build.md` as private ref; do NOT pull `references/definition-of-done.md` into Build | Sync `shared/definition-of-done.md` into `build-from-plan` | `definition-of-done.md` duplicates `/plan`, `/tidy`, `/test`, `/ship`; reference-machinery refactor deferred to GH issue #28 | User |
| 5 | Debugging Guard boundary | `debugging-and-error-recovery`'s Guard step writes a regression test for the fixed bug; no special cross-phase handoff to `encode-guardrails` | Explicit Build -> Tidy handoff arrow | `encode-guardrails` already inspects diffs/commits in `/tidy`; avoids cross-phase coupling | User |
| 6 | Version bump | Bump all 6 manifests from `0.4.0` to `0.5.0` | Keep `0.4.0` or bump to `0.4.1` | Minor version bump for 3 new skills (matches `0.3.0` -> `0.4.0` Tidy refactor) | Spec default (approved) |

## Unknowns

- **Found (`file:line`):**
  - `commands-source/build.toml:1-20` currently lists only `skills = ["build-from-plan"]`; `scripts/validate.sh:184-193` enforces that every skill in `skills = [...]` exists, is model-invocable, and matches backticked skill names in `prompt`; `CONTRIBUTING.md:146` caps phase prompts at 25 lines.
  - `skills/build-from-plan/SKILL.md:1-71` and `skills/build-from-plan/references/parallel-build.md:1-27` already own fresh-context delegation, `<plan>-notes.md`, `DECISION-CHANGING` escalation, crash recovery, and parallel worktrees. `parallel-build.md` is referenced only at `skills/build-from-plan/SKILL.md:31`.
  - `skills/check-install/scripts/status.py:18-44` lists all 25 current skills in `OUR_SKILLS`, verified via AST against `skills/` by `scripts/validate.sh:282-291`.
  - `scripts/validate.sh:296-321` enforces: no reserved/phase skill names (`ship`, `verify`, `simplify`, phase names), every skill listed as `` `<name>` `` in `README.md`, and every skill (except `magus`, `check-install`) routed as `` `<name>` `` in `skills/magus/SKILL.md`.
  - `docs/framework-architecture.html:6,540,890,954` displays version `v0.4.0`, the Build SVG block, `PHASES.build.skills`, and the `SKILLS` array.
  - All 6 manifests (`package.json`, `plugin.json`, `.antigravity-plugin/plugin.json`, `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`, `.cursor-plugin/plugin.json`) are currently at `0.4.0` and checked for uniform version parity by `scripts/validate.sh:323-348`.
- **Still to verify:** None.

## Dependency Graph & Risks

```text
Task 1 (build-from-plan + parallel-build)  ──┐
Task 2 (test-driven-development)           ──┼──▶ Task 5 (build.toml + wrappers + status.py)
Task 3 (source-driven-development)         ──┤           │
Task 4 (debugging-and-error-recovery)      ──┘           ├──▶ Task 6 (magus + README + docs + diagram)
                                                         ├──▶ Task 7 (laputa-vault/research/inspo notes)
                                                         └──▶ Task 8 (6 manifests -> 0.5.0)
```

- **Risk 1 — Prompt length or skill mismatch in `commands-source/build.toml`:** `CONTRIBUTING.md:146` caps phase prompts at 25 lines and `validate.sh:184-193` requires exact parity between `skills = [...]` and backticked skill names in `prompt`. Mitigation: verify line count (`<=25`) and run `bash scripts/sync-commands.sh --check` in Task 5.
- **Risk 2 — Harness tool names leaking into new skills:** `validate.sh:108-116` rejects `TOOL_PATTERN` matches in `skills/`. Mitigation: write all steps in plain English and run `bash scripts/validate.sh` at the final checkpoint.
- **Risk 3 — Overlap with adjacent phases (`simplify-tests`, `run-checks`, `encode-guardrails`, `find-unknowns`):** Mitigation: state explicit "When NOT to use" boundaries in each new skill and audit before the final commit.

## Tasks

### Task 1: Refine `build-from-plan` and `parallel-build.md`
- **Scope:** S (2 files)
- **Depends on:** None
- **Read first:** `CONTRIBUTING.md`, `skills/build-from-plan/SKILL.md`, `skills/build-from-plan/references/parallel-build.md`, `docs/spec-build-phase-architecture.md`
- **Files:**
  - `skills/build-from-plan/SKILL.md`
  - `skills/build-from-plan/references/parallel-build.md`
- **Acceptance criteria:**
  - [ ] `skills/build-from-plan/SKILL.md` absorbs slice-by-slice execution discipline (execute one vertical plan slice at a time, keep every increment compilable and rollback-friendly with safe defaults, verify per task, commit only as the plan says).
  - [ ] `skills/build-from-plan/SKILL.md` instructs the orchestrator to pass applicable conditional Build skill names (`test-driven-development`, `source-driven-development`, `debugging-and-error-recovery`) into the fresh builder prompt alongside the plan path, notes path, and build rules — with zero conversation history.
  - [ ] Keeps `references/parallel-build.md` as its sole private reference (no `references/shared/definition-of-done.md`), stays under 500 lines, and uses plain English with no harness tool names.
- **Verify:** `wc -l skills/build-from-plan/SKILL.md && grep -E "test-driven-development|source-driven-development|debugging-and-error-recovery" skills/build-from-plan/SKILL.md` -> `< 500` lines and all 3 conditional skill names matched.
- **Commit:** no commit yet (batched at end of build or after Checkpoint 2)

### Task 2: Author `test-driven-development` skill
- **Scope:** S (1 file)
- **Depends on:** None
- **Read first:** `CONTRIBUTING.md`, `skills/simplify-tests/SKILL.md`, `skills/run-checks/SKILL.md`, `docs/spec-build-phase-architecture.md`
- **Files:**
  - `skills/test-driven-development/SKILL.md` (new)
- **Acceptance criteria:**
  - [ ] Valid Agent Skills front matter (`name: test-driven-development`, third-person `description` with `"Use when …"` triggers and no workflow summary, `license: MIT`, `metadata.author` crediting Tyler Reagan after Addy Osmani and Lauren Tan/pstack), model-invocable (no `disable-model-invocation`).
  - [ ] Covers Overview, When to Use (including explicit non-overlap with `simplify-tests` in `/tidy` and `run-checks` in `/test`), Process (strict Red -> Green -> Refactor, behavioral tests over implementation details, test pyramid proportioning, DAMP over DRY, Beyoncé Rule), Common Rationalizations, Red Flags, and Verification.
  - [ ] Under 500 lines, plain English (no harness tool names).
- **Verify:** `wc -l skills/test-driven-development/SKILL.md && head -n 10 skills/test-driven-development/SKILL.md` -> `< 500` lines, valid front matter.
- **Commit:** no commit yet

### Task 3: Author `source-driven-development` skill
- **Scope:** S (1 file)
- **Depends on:** None
- **Read first:** `CONTRIBUTING.md`, `skills/find-unknowns/SKILL.md`, `docs/spec-build-phase-architecture.md`
- **Files:**
  - `skills/source-driven-development/SKILL.md` (new)
- **Acceptance criteria:**
  - [ ] Valid Agent Skills front matter (`name: source-driven-development`, third-person `description` with `"Use when …"` triggers and no workflow summary, `license: MIT`, `metadata.author` crediting Tyler Reagan after Addy Osmani), model-invocable.
  - [ ] Covers Overview, When to Use (explicit non-overlap with `find-unknowns` for pre-spec discovery), Process (detect installed dependency versions from project manifests/lockfiles first, verify framework/library APIs and config against authoritative official docs, cite sources in notes/output, explicitly flag unverified assumptions instead of guessing from stale training data), Common Rationalizations, Red Flags, and Verification.
  - [ ] Under 500 lines, plain English (no harness tool names).
- **Verify:** `wc -l skills/source-driven-development/SKILL.md && head -n 10 skills/source-driven-development/SKILL.md` -> `< 500` lines, valid front matter.
- **Commit:** no commit yet

### Task 4: Author `debugging-and-error-recovery` skill
- **Scope:** S (1 file)
- **Depends on:** None
- **Read first:** `CONTRIBUTING.md`, `skills/run-checks/SKILL.md`, `skills/encode-guardrails/SKILL.md`, `docs/spec-build-phase-architecture.md`
- **Files:**
  - `skills/debugging-and-error-recovery/SKILL.md` (new)
- **Acceptance criteria:**
  - [ ] Valid Agent Skills front matter (`name: debugging-and-error-recovery`, third-person `description` with `"Use when …"` triggers and no workflow summary, `license: MIT`, `metadata.author` crediting Tyler Reagan after Addy Osmani and Lauren Tan/pstack), model-invocable.
  - [ ] Covers Overview, When to Use (explicit non-overlap with `run-checks` in `/test` and no cross-phase wiring to `encode-guardrails`), Process (stop-the-line rule when builds break or tests fail unexpectedly; Reproduce -> Localize -> Reduce -> Fix -> Guard, where Guard writes a regression test for the fixed bug), Common Rationalizations, Red Flags, and Verification.
  - [ ] Under 500 lines, plain English (no harness tool names).
- **Verify:** `wc -l skills/debugging-and-error-recovery/SKILL.md && head -n 10 skills/debugging-and-error-recovery/SKILL.md` -> `< 500` lines, valid front matter.
- **Commit:** no commit yet

### Checkpoint: After Tasks 1-4
- [ ] All 4 Build skills exist under `skills/`, are `< 500` lines each, have strict valid YAML front matter, and contain zero `TOOL_PATTERN` matches.
- [ ] `agents/` still contains only `comment-hater.md` and `skills/build-from-plan/references/` contains only `parallel-build.md`.

### Task 5: Wire `commands-source/build.toml`, regenerate wrappers, and update `status.py`
- **Scope:** M (5 files)
- **Depends on:** Tasks 1, 2, 3, 4
- **Read first:** `CONTRIBUTING.md`, `commands-source/build.toml`, `commands-source/tidy.toml`, `skills/check-install/scripts/status.py`
- **Files:**
  - `commands-source/build.toml`
  - `.claude/commands/build.md` (generated via `scripts/sync-commands.sh`)
  - `.opencode/commands/build.md` (generated via `scripts/sync-commands.sh`)
  - `.antigravity/commands/build/SKILL.md` (generated via `scripts/sync-commands.sh`)
  - `skills/check-install/scripts/status.py`
- **Acceptance criteria:**
  - [ ] `commands-source/build.toml` sets `skills = ["build-from-plan", "test-driven-development", "source-driven-development", "debugging-and-error-recovery"]`, keeps `plan-mode = false`, names all 4 skills in `prompt`, and keeps `prompt` `<= 25` lines.
  - [ ] `bash scripts/sync-commands.sh` regenerates all 3 harness wrappers cleanly and `bash scripts/sync-commands.sh --check` exits `0`.
  - [ ] `skills/check-install/scripts/status.py` includes `debugging-and-error-recovery`, `source-driven-development`, and `test-driven-development` in `OUR_SKILLS` (sorted alphabetically, 28 total skills).
- **Verify:** `bash scripts/sync-commands.sh --check && python3 skills/check-install/scripts/status.py >/dev/null && echo OK` -> `OK` (exit `0`).
- **Commit:** no commit yet

### Task 6: Update `magus`, `README.md`, `docs/getting-started.md`, `docs/cursor-setup.md`, and `docs/framework-architecture.html`
- **Scope:** M (5 files)
- **Depends on:** Task 5
- **Read first:** `skills/magus/SKILL.md`, `README.md`, `docs/getting-started.md`, `docs/cursor-setup.md`, `docs/framework-architecture.html` (lines 1-20, 530-560, 880-970)
- **Files:**
  - `skills/magus/SKILL.md`
  - `README.md`
  - `docs/getting-started.md`
  - `docs/cursor-setup.md`
  - `docs/framework-architecture.html`
- **Acceptance criteria:**
  - [ ] `skills/magus/SKILL.md` lists all 4 Build skills under `- /build:` in Skill Index.
  - [ ] `README.md` lists all 4 Build skills in the `### Build (/build)` table (`build-from-plan` Always; `test-driven-development`, `source-driven-development`, `debugging-and-error-recovery` Conditional).
  - [ ] `docs/getting-started.md` (item 4) and `docs/cursor-setup.md` (Build bullet) list all 4 Build skills.
  - [ ] `docs/framework-architecture.html` updates title/version badge to `v0.5.0`, `PHASES.build.skills` to all 4 skills, adds the 3 new skills to `SKILLS` (28 total), and updates the Build SVG block cleanly.
- **Verify:** `grep -E "test-driven-development|source-driven-development|debugging-and-error-recovery" skills/magus/SKILL.md README.md docs/getting-started.md docs/cursor-setup.md docs/framework-architecture.html | wc -l` -> `>= 15` matches across all 5 files.
- **Commit:** no commit yet

### Task 7: Update `laputa-vault/research/inspo/` notes
- **Scope:** S (2 files)
- **Depends on:** Task 5
- **Read first:** `laputa-vault/research/inspo/addy-osmani/agent-skills.md`, `laputa-vault/research/inspo/lauren-tan/pstack.md`
- **Files:**
  - `laputa-vault/research/inspo/addy-osmani/agent-skills.md`
  - `laputa-vault/research/inspo/lauren-tan/pstack.md`
- **Acceptance criteria:**
  - [ ] `laputa-vault/research/inspo/addy-osmani/agent-skills.md` notes adoption of `test-driven-development`, `source-driven-development`, `debugging-and-error-recovery`, and slice-by-slice discipline absorbed into `build-from-plan`.
  - [ ] `laputa-vault/research/inspo/lauren-tan/pstack.md` notes adoption of TDD and bug-fix debugging patterns alongside the existing divergence from `poteto-mode` / `worker.md`.
- **Verify:** `grep -E "test-driven-development|source-driven-development|debugging-and-error-recovery" laputa-vault/research/inspo/addy-osmani/agent-skills.md laputa-vault/research/inspo/lauren-tan/pstack.md` -> matches present.
- **Commit:** no commit yet

### Task 8: Bump all 6 plugin manifests from `0.4.0` to `0.5.0`
- **Scope:** M (6 manifest files — must be bumped atomically so `validate.sh` version parity passes)
- **Depends on:** Tasks 5, 6, 7
- **Read first:** `package.json`, `plugin.json`, `.antigravity-plugin/plugin.json`, `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`, `.cursor-plugin/plugin.json`
- **Files:**
  - `package.json`
  - `plugin.json`
  - `.antigravity-plugin/plugin.json`
  - `.claude-plugin/plugin.json`
  - `.claude-plugin/marketplace.json`
  - `.cursor-plugin/plugin.json`
- **Acceptance criteria:**
  - [ ] Every manifest's `version` field is `"0.5.0"` and every file is valid JSON.
  - [ ] No manifest structure or paths are altered beyond the version bump.
- **Verify:** `bash scripts/validate.sh` -> exits `0` with `ok: 28 skills, phase commands (sources and wrappers in sync), shared references, wrappers, README, magus routing, manifests, paths, top level`.
- **Commit:** `feat(build): settle /build into 4 skills (build-from-plan + TDD, SDD, debugging) (v0.5.0)` (do not push)

### Checkpoint: After Tasks 5-8
- [ ] `bash scripts/validate.sh` exits `0` reporting `28 skills`.
- [ ] `bash scripts/sync-commands.sh --check` and `bash scripts/sync-references.sh --check` both exit `0`.
- [ ] `python3 skills/check-install/scripts/status.py` outputs valid JSON listing all 28 skills.
- [ ] `ls agents/` shows only `comment-hater.md`.

## Acceptance checks

1. `bash scripts/validate.sh`
   - Expected: exits `0` and prints `ok: 28 skills, phase commands (sources and wrappers in sync), shared references, wrappers, README, magus routing, manifests, paths, top level`.
2. `bash scripts/sync-commands.sh --check && bash scripts/sync-references.sh --check`
   - Expected: exits `0` with empty stderr.
3. `python3 skills/check-install/scripts/status.py | python3 -m json.tool >/dev/null`
   - Expected: exits `0` (valid JSON output).
4. `ls agents/`
   - Expected: `comment-hater.md` only.
5. `wc -l skills/build-from-plan/SKILL.md skills/test-driven-development/SKILL.md skills/source-driven-development/SKILL.md skills/debugging-and-error-recovery/SKILL.md`
   - Expected: every file is under 500 lines.
6. `python3 -c 'import tomllib; p=tomllib.load(open("commands-source/build.toml","rb"))["prompt"].strip().splitlines(); assert len(p)<=25, len(p); print("build.toml prompt lines:", len(p))'`
   - Expected: exits `0` with `<= 25` lines.
