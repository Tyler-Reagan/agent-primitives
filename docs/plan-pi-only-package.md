---
task: "Make main a pi-only package: 8 prompt-template phases, builder and plan-reviewer agents, no other-harness machinery, trimmed skills, v0.6.0"
---

# Plan: pi-only package (V1)

Source spec: [docs/spec-pi-only-package.md](spec-pi-only-package.md)
Seed: [docs/seeds/pi-oriented-package.md](seeds/pi-oriented-package.md)

## Route

- `/ideate` ✓ (`docs/seeds/pi-oriented-package.md`)
- `/spec` ✓ (`docs/spec-pi-only-package.md` approved)
- `/plan` ← (`docs/plan-pi-only-package.md`)
- `/build`
- `/tidy`
- `/test`
- `/review`
- `/ship`

## Decisions

| # | Decision | Recommended / settled | Alternatives | Why | Settled by |
| --- | --- | --- | --- | --- | --- |
| 1 | Prerequisites | `pi-subagents` and `@dietrichgebert/ponytail`, installed by the user. `pi-prompt-template-model` is not used | Keep `pi-prompt-template-model`; fork it | Its loader never reads package prompts (`prompt-loader.ts:1974-2020`); `/model`, agent files and `agentOverrides` cover its value here | User (spec) |
| 2 | Package name and version | `agent-primitives` 0.6.0; `package.json` is the only manifest | New name; 1.0.0 | Pre-1.0 breaking change; one manifest removes the version-parity check | Spec default |
| 3 | Legacy state | Local tag `v0.5.0-multi-harness` on `8caa113` (the last multi-harness commit). The builder never pushes the tag | Maintained `legacy` branch | Keeps history reachable with no upkeep; pushing is the user's call | User (spec) |
| 4 | Phase prompts | `prompts/<phase>.md`, bodies lifted from `commands-source/<phase>.toml`; `{{args}}` becomes `$@`; `description` and `argument-hint` from the TOML. Planning phases say "Read the code; do not change source unless the user asks." in place of "Read the code, change none of it." | Keep TOML plus a generator | Pi loads package `prompts/` natively; `plan-mode` only existed for OpenCode | Spec default |
| 5 | `/build` and `/review` fail closed | The prompt launches the named agent with the subagent tool in a fresh context (never `fork`). If the tool is missing it stops and tells the user to run `pi install npm:pi-subagents`; it never does the work in the current session | In-session fallback | Seed constraint: fresh context is the point | User (seed) |
| 6 | Agent files | `agents/builder.md` (writer) and `agents/plan-reviewer.md` (read-only), frontmatter exactly as in the spec's Open Questions block; no `model` or `thinking` | Reuse builtin `worker` and `reviewer` | Our rules live in the body; builtins would need a pasted brief every run | Spec default |
| 7 | Rules live once, in the agent | The Build rules move from `build-from-plan/SKILL.md` into `agents/builder.md`; the SKILL.md points to `references/builder.md` (byte-identical fallback) and says to paste its body when no builder agent is loaded. Same for `plan-reviewer` and `review-against-plan` | Duplicate the rules in both | One source; the sync check keeps the copies equal; standalone `npx skills` use still works | Spec default |
| 8 | Skills stay usable alone | `build-from-plan` keeps "if no fresh context is available, do the work from the plan file alone" in the skill; only the `/build` prompt fails closed | Remove the skill fallback | Work machines without pi still run skills by name | Spec default |
| 9 | Delete `magus` and `check-install` | Both directories go; README gets a short phase table and the gitignore line | Keep a trimmed `magus` | Pi lists skills; Ponytail covers the baseline behaviors; pi diagnostics cover duplicates | User (spec) |
| 10 | Narrow `review-against-plan` | Plan adherence, deviations, acceptance checks only; the report ends with one line pointing to `/ponytail-review` for correctness, security, load and tests, and carries on without it when Ponytail is absent | Keep the general review | Defer to Ponytail's stronger review | User (spec) |
| 11 | `shortcut:` keep clause | One bullet after the issue/RFC bullet in both `comment-hater` copies, plus `unslop-comments/SKILL.md:31` | Leave as is | Ponytail's debt markers must survive `/tidy` | Spec default |
| 12 | Validator order | Rewrite `validate.sh` first (stops checking harness files; still allows them at top level), delete files second, tighten `TOP_FILES` in the deletion commit | Delete first | Keeps `validate.sh` green at every commit | Spec default |
| 13 | Prompt check in the validator | Each of the 8 `prompts/<phase>.md` exists with a `description`; every backticked name followed by ` skill` (for example `` `write-spec` skill ``) is a real directory in `skills/`; no `model:` or `thinking:` line in `prompts/` or the agents that ship in this package | A 25-line cap; a check of every backticked name | The 25-line cap came from the OpenCode wrappers; checking every backticked name is noisy | Spec default |
| 14 | Description rule | At most 220 characters each and 6,000 in total; third person; what it does, then "Use when ..."; no workflow summary; quote the value if it contains `: ` | Looser cap | Cuts about 9,450 characters to about 5,700 and keeps routing triggers | Spec default |
| 15 | Diagram | Update `docs/framework-architecture.html` (delete panels 2 and 4, fix data arrays and stats) instead of deleting it | Delete it | About 60-70% of it still describes the lifecycle (`README.md:3,190` link to it) | User (spec) |
| 16 | Live checks | Prompt expansion, fresh child launch and fail-closed behavior need a live pi session; the builder reports them as not run and the user runs the manual checks at the end | A scripted `pi -p` run | Not verified that print mode expands package prompts or launches subagents | Spec default |

## Unknowns

- **Found (`file:line`):**
  - `scripts/validate.sh` already checks agent/fallback byte-sync for every `agents/*.md` (lines 252-280): a new agent needs `skills/*/references/<name>.md` identical to it, or the check fails.
  - `validate.sh:314-320` (`magus` routing) and `:282-291` (`status.py`) are guarded by `-f` / `isfile`, so deleting `magus` and `check-install` does not break them.
  - `validate.sh:154-164` fails if a `commands-source/<phase>.toml` or its three wrappers are missing, and `:323-348` fails if `plugin.json` or any listed manifest is missing: this is why the validator must be rewritten before the deletions.
  - `scripts/validate.sh:11` `TOP_FILES` allows only `AGENTS.md CLAUDE.md CONTRIBUTING.md LICENSE README.md package.json plugin.json .gitignore .gitattributes` at the top level.
  - `skills/build-from-plan/SKILL.md:36-60` holds the Build rules inline; `skills/review-against-plan/SKILL.md:34-38` holds the review brief inline; `skills/unslop-comments/SKILL.md:31` lists the keep exceptions.
  - Skill descriptions total 9,454 characters (28 skills); the longest are `git-workflow-and-versioning` (616), `write-spec` (485), `documentation-and-adrs` (450), `make-pages` (439).
  - `.opencode/agents` and `.opencode/skills` are symlinks into `agents/` and `skills/` (`ls -la .opencode`); deleting `.opencode/` removes only the links.
  - `agent-pages/` is ignored by the global git ignore (`~/.config/git/ignore:2`), so no repo `.gitignore` change is needed.
- **Still to verify (default if it cannot be):**
  - Live load of `pi.subagents.agents` from a `git:` install: verified by static read only. Default: verify with `pi install ./` (local path) and report the git case as not run.
  - Whether `pi -p` expands package prompts and launches a subagent: default: not tested; the user runs the manual checks.
  - How pi resolves two prompt templates with the same name: nothing collides today; default: ignore.

## Dependency Graph & Risks

```text
T1 commit docs + tag ─▶ T2 planning prompts ─┐
                        T3 builder + /build ─┼─▶ CP-A ─▶ T6 validator ─▶ T7 strip harnesses + manifest ─▶ CP-B
                        T4 reviewer + /review┤                                      │
                        T5 tidy/test/ship ───┘                                      ▼
                                              T8 delete magus/check-install ─▶ T9 keep clause
                                                                    T10-T15 description trims ─▶ T16 cap check ─▶ CP-C
                                                                                         T17 README + getting-started
                                                                                         T18 AGENTS + CONTRIBUTING
                                                                                         T19 diagram ─▶ CP-D (final)
```

- **Risk 1: validator stays green only if the order holds.** Mitigation: T6 before T7; run `bash scripts/validate.sh` after every task, not only at checkpoints.
- **Risk 2: the agents' fallback copies drift.** Mitigation: create each copy with `cp` and rely on the existing byte-sync check.
- **Risk 3: description trimming drops a routing trigger.** Mitigation: every description keeps a "Use when ..." clause; the builder logs any description it could not fit under 220 characters instead of cutting the trigger.
- **Risk 4: T7 is one large mechanical commit (about 45 deleted files).** Mitigation: it touches no skill text and is verified by the `git ls-files` check; the legacy tag makes it recoverable.
- **Risk 5: package agents and prompts are untestable without a live session.** Mitigation: Decision 16 and the manual checks at the end; the builder must not claim them as passed.

## Tasks

### Task 1: Commit the settled docs and tag the legacy state
- **Scope:** S (3 files, no edits)
- **Depends on:** None
- **Read first:** `docs/seeds/pi-oriented-package.md`, `docs/spec-pi-only-package.md`, this plan
- **Files:** `docs/seeds/pi-oriented-package.md`, `docs/spec-pi-only-package.md`, `docs/plan-pi-only-package.md`
- **Acceptance criteria:**
  - [ ] The three files are committed together.
  - [ ] Local tag `v0.5.0-multi-harness` points at `8caa113`, not at the new commit.
  - [ ] Nothing is pushed.
- **Verify:** `git rev-parse v0.5.0-multi-harness | cut -c1-7` -> `8caa113`; `git log --oneline -1` -> the docs commit
- **Commit:** `docs: add pi-only seed, spec, and plan` (tag with `git tag v0.5.0-multi-harness 8caa113`; never push)

### Task 2: Planning-phase prompts (`/ideate`, `/spec`, `/plan`)
- **Scope:** S (3 files)
- **Depends on:** Task 1
- **Read first:** `commands-source/ideate.toml`, `commands-source/spec.toml`, `commands-source/plan.toml`, `docs/spec-pi-only-package.md` (Code Style, Decisions 4)
- **Files:** `prompts/ideate.md`, `prompts/spec.md`, `prompts/plan.md`
- **Acceptance criteria:**
  - [ ] Each file has front matter with `description` and `argument-hint` copied from its TOML, then the TOML `prompt` body with `{{args}}` replaced by `$@`.
  - [ ] "Read the code, change none of it." becomes "Read the code; do not change source unless the user asks." in all three; the Input / Output / Stop lines and numbered steps are otherwise unchanged.
  - [ ] No `model:` or `thinking:` line.
- **Verify:** `grep -c '{{args}}' prompts/ideate.md prompts/spec.md prompts/plan.md` -> `0` for each; `grep -L '^description:' prompts/*.md` -> no output; `bash scripts/validate.sh` -> exit 0
- **Commit:** `feat(pi): add ideate, spec, and plan prompts`

### Task 3: Builder agent and the `/build` prompt
- **Scope:** M (4 files)
- **Depends on:** Task 2
- **Read first:** `skills/build-from-plan/SKILL.md`, `commands-source/build.toml`, `agents/comment-hater.md` (sync convention), `docs/spec-pi-only-package.md` (Open Questions: builder frontmatter; Decisions 5-8)
- **Files:** `agents/builder.md`, `skills/build-from-plan/references/builder.md`, `skills/build-from-plan/SKILL.md`, `prompts/build.md`
- **Acceptance criteria:**
  - [ ] `agents/builder.md` has the spec's `builder` frontmatter (writer, `defaultContext: fresh`, tools `read, grep, find, ls, bash, edit, write, contact_supervisor`, no `model`, no `thinking`) and a body that opens with the Build rules moved out of the SKILL.md (read the whole plan first, one slice at a time, follow named conditional skills, keep `<plan>-notes.md`, conservative deviations marked DECISION-CHANGING, commit only as the plan says and never push, report checks that were not run).
  - [ ] `skills/build-from-plan/references/builder.md` is byte-identical to `agents/builder.md` (`cp agents/builder.md skills/build-from-plan/references/builder.md`).
  - [ ] `build-from-plan/SKILL.md`: the inline "Build rules" section is replaced by a pointer to `references/builder.md` ("paste its body into the builder's prompt when no builder agent is loaded"); step 3 and the "no fresh context" fallback stay; the `description` is shortened per Decision 14.
  - [ ] `prompts/build.md` is lifted from `build.toml` per Decision 4, step 2 launches `builder` through the subagent tool in a fresh context, passes only the plan path, notes path, and applicable conditional skill names, and stops with the install message from Decision 5 when the tool is missing.
- **Verify:** `cmp agents/builder.md skills/build-from-plan/references/builder.md && echo same` -> `same`; `bash scripts/validate.sh` -> exit 0; `grep -n 'pi install npm:pi-subagents' prompts/build.md` -> one line
- **Commit:** `feat(pi): add builder agent and /build prompt`

### Task 4: Plan-reviewer agent, `/review` prompt, narrowed review skill
- **Scope:** M (4 files)
- **Depends on:** Task 3
- **Read first:** `skills/review-against-plan/SKILL.md`, `commands-source/review.toml`, `agents/builder.md` (as the pattern), `docs/spec-pi-only-package.md` (Open Questions: plan-reviewer frontmatter; Decisions 5, 7, 10)
- **Files:** `agents/plan-reviewer.md`, `skills/review-against-plan/references/plan-reviewer.md`, `skills/review-against-plan/SKILL.md`, `prompts/review.md`
- **Acceptance criteria:**
  - [ ] `agents/plan-reviewer.md` has the spec's frontmatter (read-only, no `bash`, `defaultContext: fresh`, no `model`, no `thinking`) and a body that checks decisions built as settled, deviations sound and logged, and acceptance checks real, reports findings with `file:line` and severity (Critical, Required, Optional, Nit), and never edits.
  - [ ] `references/plan-reviewer.md` is byte-identical to the agent.
  - [ ] `review-against-plan/SKILL.md` no longer lists correctness, readability or security as review targets; it points to `references/plan-reviewer.md` for the brief and ends its report step with one line recommending `/ponytail-review` for those checks; the description is shortened per Decision 14.
  - [ ] `prompts/review.md` launches `plan-reviewer` fresh with the plan path, notes path and diff, fails closed per Decision 5, and mentions `/ponytail-review` once without requiring it.
- **Verify:** `cmp agents/plan-reviewer.md skills/review-against-plan/references/plan-reviewer.md && echo same` -> `same`; `bash scripts/validate.sh` -> exit 0; `grep -ci 'correctness, readability' skills/review-against-plan/SKILL.md` -> `0`
- **Commit:** `feat(pi): add plan-reviewer agent and /review prompt`

### Checkpoint A: After Tasks 1-4
- [ ] `bash scripts/validate.sh` exits 0
- [ ] `ls prompts` lists ideate, spec, plan, build, review; `ls agents` lists builder, comment-hater, plan-reviewer
- [ ] No `model:` or `thinking:` line in `prompts/` or `agents/builder.md` / `agents/plan-reviewer.md`

### Task 5: Refine and release prompts (`/tidy`, `/test`, `/ship`)
- **Scope:** S (3 files)
- **Depends on:** Task 2
- **Read first:** `commands-source/tidy.toml`, `commands-source/test.toml`, `commands-source/ship.toml`
- **Files:** `prompts/tidy.md`, `prompts/test.md`, `prompts/ship.md`
- **Acceptance criteria:**
  - [ ] Same conversion rules as Task 2; these three never had `plan-mode`, so the "change none of it" line does not apply.
  - [ ] `tidy.md` keeps the full skill list and ascending-inference ordering unchanged.
- **Verify:** `ls prompts | wc -l` -> `8`; `grep -c '{{args}}' prompts/*.md | grep -v ':0'` -> no output; `bash scripts/validate.sh` -> exit 0
- **Commit:** `feat(pi): add tidy, test, and ship prompts`

### Task 6: Rewrite the validator for the pi layout
- **Scope:** S (1 file)
- **Depends on:** Checkpoint A, Task 5
- **Read first:** `scripts/validate.sh` (whole file), `docs/spec-pi-only-package.md` (Decision 10), this plan (Decisions 12-13)
- **Files:** `scripts/validate.sh`
- **Acceptance criteria:**
  - [ ] Removed: the harness tool-name ban and `OLD_PATH_PATTERN`, `commands-source/` and `sync-commands.sh` checks, `.opencode` / `.claude` / `.antigravity` wrapper checks, plugin and manifest path checks, the OpenCode package block, the `status.py` check, the reserved-name check, the `magus` routing check, the `commands/` check, the multi-manifest version loop.
  - [ ] Kept: skill front matter, strict YAML (ruby), `sync-references.sh --check`, README lists every skill and phase command, agent front matter and fallback byte-sync, top-level allowed-file check (still allowing the old files until Task 7).
  - [ ] Added: the Decision 13 prompt checks; `package.json` is valid JSON with a `version`.
  - [ ] The final summary line no longer mentions wrappers or magus routing.
- **Verify:** `bash scripts/validate.sh` -> `ok: ...`, exit 0; `grep -c 'opencode\|claude\|antigravity' scripts/validate.sh` -> `0`
- **Commit:** `refactor(validate): check the pi layout, drop harness checks`

### Task 7: Strip the harnesses and write the pi manifest
- **Scope:** mechanical, about 45 deleted files, 1 rewritten file, 1 edited file (exception to the size rule: deleting half of a layout cannot be split without a red validator)
- **Depends on:** Task 6
- **Read first:** `package.json`, `scripts/validate.sh` (`TOP_FILES`), `docs/spec-pi-only-package.md` (Project Structure, Success Criteria 6-7)
- **Files:** delete `.claude/`, `.claude-plugin/`, `.cursor-plugin/`, `.antigravity/`, `.antigravity-plugin/`, `.opencode/`, `opencode-plugin/`, `commands-source/`, `plugin.json`, `CLAUDE.md`, `scripts/sync-commands.sh`, `docs/claude-code-setup.md`, `docs/cursor-setup.md`, `docs/antigravity-setup.md`, `docs/opencode-setup.md`; rewrite `package.json`; edit `TOP_FILES` in `scripts/validate.sh`
- **Acceptance criteria:**
  - [ ] `package.json` is `{ "name": "agent-primitives", "version": "0.6.0", "description": ..., "keywords": ["pi-package", ...], "files": ["skills", "prompts", "agents"], "pi": { "skills": ["./skills"], "prompts": ["./prompts"], "subagents": { "agents": ["./agents"] } }, "license": "MIT", author, homepage, repository }` with no `exports`, `dependencies`, or `type`.
  - [ ] `TOP_FILES` becomes ` AGENTS.md CONTRIBUTING.md LICENSE README.md package.json .gitignore .gitattributes `.
  - [ ] No file remains under the deleted paths.
- **Verify:** `git ls-files | grep -E '^(\.claude|\.cursor-plugin|\.antigravity|\.opencode|opencode-plugin|commands-source|plugin\.json|CLAUDE\.md|scripts/sync-commands)'` -> no output; `node -e "const j=require('./package.json');console.log(j.version,Object.keys(j.pi).join())"` -> `0.6.0 skills,prompts,subagents`; `bash scripts/validate.sh` -> exit 0
- **Commit:** `feat!: make agent-primitives pi-only (v0.6.0)`

### Checkpoint B: After Tasks 5-7
- [ ] `bash scripts/validate.sh` exits 0
- [ ] `git ls-files | wc -l` is far below the starting count and `git status` is clean
- [ ] `ls` at the top level shows only `AGENTS.md CONTRIBUTING.md LICENSE README.md agent-pages agents docs package.json prompts references scripts skills`

### Task 8: Delete `magus` and `check-install`
- **Scope:** S (2 directories)
- **Depends on:** Checkpoint B
- **Read first:** `skills/magus/SKILL.md` (the routing table moves to the README in Task 17), `skills/check-install/SKILL.md`
- **Files:** `skills/magus/`, `skills/check-install/`
- **Acceptance criteria:**
  - [ ] Both directories are gone, including `skills/check-install/scripts/status.py`.
  - [ ] The routing table from `magus` is copied into the notes file for Task 17 (under "Task 17 inputs").
- **Verify:** `ls skills | wc -l` -> `26`; `bash scripts/validate.sh` -> exit 0
- **Commit:** `refactor(skills): remove magus and check-install`

### Task 9: `shortcut:` keep clause in `comment-hater`
- **Scope:** S (3 files)
- **Depends on:** Checkpoint B
- **Read first:** `agents/comment-hater.md`, `skills/unslop-comments/SKILL.md`, `docs/spec-pi-only-package.md` (Open Questions: keep clause)
- **Files:** `agents/comment-hater.md`, `skills/unslop-comments/references/comment-hater.md`, `skills/unslop-comments/SKILL.md`
- **Acceptance criteria:**
  - [ ] After the "Issue or RFC links" bullet, both agent files gain exactly: ``- `shortcut: <limit>, <when to upgrade>` markers that name both a concrete limit and an upgrade trigger. A marker with no trigger (Ponytail tags these `no-trigger`) is meat.``
  - [ ] The two files stay byte-identical.
  - [ ] `SKILL.md` line 31's exception list gains "or `shortcut:` marker with a limit and an upgrade trigger"; its description is shortened per Decision 14.
- **Verify:** `cmp agents/comment-hater.md skills/unslop-comments/references/comment-hater.md && echo same` -> `same`; `grep -c 'shortcut:' agents/comment-hater.md skills/unslop-comments/SKILL.md` -> `2` and `1` or more; `bash scripts/validate.sh` -> exit 0
- **Commit:** `feat(unslop-comments): keep shortcut markers that name a trigger`

### Tasks 10-15: Trim skill descriptions (Decision 14)

For each task: change only the `description:` field in front matter. Do not touch the body. Keep the existing "Use when ..." trigger idea, third person, at most 220 characters, quoted if it contains `: `. If a description cannot fit under 220 characters without losing its trigger, log it under Deviations and keep the trigger. Verify with: `ruby -ryaml -e 'ARGV.each{|f| d=YAML.safe_load(File.read(f)[/\A---\n(.*?)\n---/m,1])["description"]; puts "#{d.length} #{f}"}' <files>` -> every length at most 220, and `git diff -U0 -- <files> | grep '^@@' | grep -vE '^@@ -([1-9]|1[0-2])[ ,]'` -> no output (only the first 12 lines changed). Run `bash scripts/validate.sh` after each.

- **Task 10:** `skills/collect-seed`, `skills/plant-seed`, `skills/write-spec`, `skills/find-unknowns`, `skills/write-plan` (5 files). Commit: `chore(skills): trim ideate, spec, and plan descriptions`
- **Task 11:** `skills/test-driven-development`, `skills/source-driven-development`, `skills/debugging-and-error-recovery` (3 files). Commit: `chore(skills): trim build descriptions`
- **Task 12:** `skills/unslop-human-docs`, `skills/prune-dead-code`, `skills/unslop-agent-docs`, `skills/harden-boundaries`, `skills/encode-guardrails` (5 files). Commit: `chore(skills): trim tidy descriptions (1/2)`
- **Task 13:** `skills/simplify-code`, `skills/simplify-tests`, `skills/run-checks`, `skills/shipping-and-launch` (4 files). Commit: `chore(skills): trim tidy, test, and ship descriptions (2/2)`
- **Task 14:** `skills/git-workflow-and-versioning`, `skills/documentation-and-adrs`, `skills/make-pages` (3 files). Commit: `chore(skills): trim git, docs, and pages descriptions`
- **Task 15:** `skills/quiz`, `skills/buy-in-doc`, `skills/eli5` (3 files). Commit: `chore(skills): trim understand-group descriptions`

(`build-from-plan`, `review-against-plan` and `unslop-comments` were trimmed in Tasks 3, 4 and 9.)

### Task 16: Enforce the description cap in the validator
- **Scope:** S (1 file)
- **Depends on:** Tasks 10-15
- **Files:** `scripts/validate.sh`
- **Acceptance criteria:**
  - [ ] Fails any skill whose `description` is over 220 characters, and fails if the total passes 6,000.
- **Verify:** `bash scripts/validate.sh` -> exit 0; temporarily lengthening one description makes it exit 1 with a `FAIL` naming that skill (revert before committing)
- **Commit:** `chore(validate): cap skill descriptions at 220 characters`

### Checkpoint C: After Tasks 8-16
- [ ] `bash scripts/validate.sh` exits 0
- [ ] `ruby -ryaml -e 'puts ARGV.sum{|f| YAML.safe_load(File.read(f)[/\A---\n(.*?)\n---/m,1])["description"].length}' skills/*/SKILL.md` -> at most `6000`
- [ ] `git grep -ln 'magus\|check-install' -- . ':!docs/plan-*' ':!docs/spec-*' ':!docs/seeds'` lists only files Tasks 17-19 still have to fix (README, docs, AGENTS, CONTRIBUTING)

### Task 17: README and getting-started for pi
- **Scope:** M (2 files)
- **Depends on:** Checkpoint C
- **Read first:** `README.md`, `docs/getting-started.md`, the Task 17 inputs in the notes file (the `magus` routing table), `docs/spec-pi-only-package.md` (Success Criteria 5, 9)
- **Files:** `README.md`, `docs/getting-started.md`
- **Acceptance criteria:**
  - [ ] README describes a pi-only package: install (`pi install git:github.com/Tyler-Reagan/agent-primitives` plus the two prerequisites), the 8 commands, a short phase-routing table, the artifact paths, the one-line `agent-pages/` global ignore, and `npx skills` for machines without pi.
  - [ ] README shows one example of overriding a model through `agentOverrides` and one through shadowing a prompt in `~/.pi/agent/prompts`; it ships no default.
  - [ ] No mention of OpenCode, Claude Code, Cursor, Antigravity, `magus` or `check-install` except one sentence pointing to the `v0.5.0-multi-harness` tag.
  - [ ] The Meta section and the harness rows of the repo-layout table are gone; the skill tables still list every remaining skill; the links to `docs/framework-architecture.html` stay valid.
  - [ ] `getting-started.md` is rewritten for the pi flow.
- **Verify:** `grep -ciE 'opencode|claude code|cursor|antigravity|magus|check-install' README.md docs/getting-started.md` -> at most `1` for each (the tag sentence); `bash scripts/validate.sh` -> exit 0
- **Commit:** `docs: rewrite README and getting-started for pi`

### Task 18: AGENTS.md and CONTRIBUTING.md invariants
- **Scope:** S (2 files)
- **Depends on:** Task 17
- **Read first:** `AGENTS.md`, `CONTRIBUTING.md`, `docs/spec-pi-only-package.md` ("Invariants the plan must rewrite")
- **Files:** `AGENTS.md`, `CONTRIBUTING.md`
- **Acceptance criteria:**
  - [ ] `AGENTS.md` invariants now state: `validate.sh` passes before every commit; phase commands live in `prompts/<phase>.md` and are edited by hand; `package.json` is the only manifest and carries the version; every `agents/<name>.md` has a byte-identical fallback copy under its owning skill's `references/`; skills are standard Agent Skills and may name pi features where they help; a builder commits only as the plan says and never pushes. The repo map matches the new layout.
  - [ ] `CONTRIBUTING.md` drops the opt-out, wrapper, `commands-source` and reserved-name sections; keeps the front-matter, description-cap, anatomy and Addy rules; describes writing a prompt file and a package agent.
- **Verify:** `grep -ciE 'opencode|claude code|cursor|antigravity|sync-commands|commands-source|magus|check-install' AGENTS.md CONTRIBUTING.md` -> `0` for each; `bash scripts/validate.sh` -> exit 0
- **Commit:** `docs: rewrite contributor invariants for the pi layout`

### Task 19: Update the architecture diagram
- **Scope:** S (1 file, large)
- **Depends on:** Task 18
- **Read first:** `docs/framework-architecture.html` (panels at lines 468-603, 606-710, 713-728, 731-840; data at 848-983), `docs/spec-pi-only-package.md` (Open Questions: diagram)
- **Files:** `docs/framework-architecture.html`
- **Acceptance criteria:**
  - [ ] Panel 4 (multi-harness pipeline and OpenCode Plan mode, about lines 731-840) and its tab button are removed; panel 2 (entry points and `magus` routing, about 606-710) is removed or reduced to the phase entry points.
  - [ ] The `SKILLS` array lists 26 skills; the harness badge and "4 Harnesses" stat are gone; `plan-mode` badges and `PHASES.*.planMode` fields are removed; the version reads `v0.6.0`.
  - [ ] The page still opens with no JavaScript error (the remaining tabs switch).
- **Verify:** `grep -ciE 'opencode|antigravity|claude code|cursor|magus|check-install|plan-mode' docs/framework-architecture.html` -> `0`; `node -e "new Function(require('fs').readFileSync('docs/framework-architecture.html','utf8').split(/<script[^>]*>/)[1].split('</script>')[0])"` -> exit 0 (syntax only); `bash scripts/validate.sh` -> exit 0
- **Commit:** `docs: update the architecture diagram for the pi-only layout`

### Checkpoint D: After Tasks 17-19
- [ ] `bash scripts/validate.sh` exits 0
- [ ] All Acceptance checks below pass or are reported as not run with the reason

## Acceptance checks

Run from the repo root. Checks 1-9 are scriptable; checks 10-13 need a live pi session and are run by the user (the builder reports them as not run).

1. `bash scripts/validate.sh` -> `ok: ...`, exit 0.
2. `git rev-parse v0.5.0-multi-harness | cut -c1-7` -> `8caa113`.
3. `ls prompts` -> `build.md ideate.md plan.md review.md ship.md spec.md test.md tidy.md`; `ls agents` -> `builder.md comment-hater.md plan-reviewer.md`.
4. `git ls-files | grep -E '^(\.claude|\.cursor-plugin|\.antigravity|\.opencode|opencode-plugin|commands-source|plugin\.json|CLAUDE\.md|scripts/sync-commands)'` -> no output.
5. `grep -rnE '^(model|thinking):' prompts agents/builder.md agents/plan-reviewer.md` -> no output.
6. `node -e "const j=require('./package.json');console.log(j.version,j['pi-package']===undefined,j.keywords.includes('pi-package'),JSON.stringify(j.pi))"` -> `0.6.0 true true {"skills":["./skills"],"prompts":["./prompts"],"subagents":{"agents":["./agents"]}}`.
7. `ruby -ryaml -e 'puts ARGV.sum{|f| YAML.safe_load(File.read(f)[/\A---\n(.*?)\n---/m,1])["description"].length}' skills/*/SKILL.md` -> at most `6000`; `ls skills | wc -l` -> `26`.
8. `git grep -ln 'magus\|check-install' -- . ':!docs/plan-*' ':!docs/spec-*' ':!docs/seeds'` -> no output.
9. `git status --short` -> no output (clean) and `git log --oneline v0.5.0-multi-harness..HEAD | wc -l` -> the number of commits above.
10. *(Live pi, user.)* In a scratch repo run `pi install /Users/tylerreagan/Projects/agent-primitives`, then `/reload`: the 8 phase commands appear with no collision warnings.
11. *(Live pi, user.)* `/build docs/plan-<scratch>.md` launches a child from `builder`; its task contains only the plan path, notes path, skill names, and no conversation history.
12. *(Live pi, user.)* `/review` launches `plan-reviewer`, read-only, and ends with the `/ponytail-review` pointer.
13. *(Live pi, user.)* With pi-subagents disabled, `/build` and `/review` stop and print `pi install npm:pi-subagents` without doing the work in-session.
