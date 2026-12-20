# Spec: Build Phase Architecture — V1

## Objective

Settle the Build phase (`/build`) into **4 flat, single-responsibility, non-overlapping skills** grounded in existing `agent-primitives` code and the two standing reference repositories (`addyosmani/agent-skills` and `cursor/plugins/tree/main/pstack`), while preserving inline fresh-context delegation (no dedicated `agents/builder.md`):

- **`build-from-plan` (Always — orchestrator & execution contract):**
  - Remains the sole Always skill of `/build`, owning plan lookup, pre-flight checks (every decision has a default; every step has verification), fresh-context builder delegation, `<plan>-notes.md` tracking, `DECISION-CHANGING` deviation escalation, crashed-builder recovery, parallel worktree and competing-candidate builds (`references/parallel-build.md`), and handoff to `/tidy`.
  - Absorbs `addyosmani/agent-skills`'s `incremental-implementation` execution discipline directly into its build rules: execute one vertical plan slice at a time (implement -> verify -> commit as the plan says), keeping every increment compilable and rollback-friendly with safe defaults rather than dumping monolithic diffs.
  - Passes applicable conditional Build skill names (`test-driven-development`, `source-driven-development`, `debugging-and-error-recovery`) into the fresh builder prompt alongside the plan path, notes path, and build rules — still with zero conversation history.
- **`test-driven-development` (Conditional — Red-Green-Refactor during implementation):**
  - Synthesized from `addyosmani/agent-skills` (`test-driven-development`) and `pstack` (`tdd`).
  - Governs writing behavioral tests *before* implementation code for new logic, behavioral changes, and bug fixes: strict Red (failing test proving the gap or bug) -> Green (minimal code to pass) -> Refactor (clean up while green), test pyramid proportioning, DAMP over DRY in test readability, and the Beyoncé Rule (if behavior matters, put a test on it).
  - Strictly scoped to **creating tests during implementation**: never performs post-build test-suite pruning/auditing (`simplify-tests` in `/tidy`) or full-suite independent acceptance verification (`run-checks` in `/test`).
- **`source-driven-development` (Conditional — official-docs verification for external APIs):**
  - Adapted from `addyosmani/agent-skills` (`source-driven-development`).
  - Grounds framework, library, SDK, and tool usage in official documentation matching the project's actual installed dependency versions (`package.json`, `pyproject.toml`, `go.mod`, `Cargo.toml`, lockfiles, etc.).
  - Requires checking installed versions first, verifying APIs/config against authoritative docs, citing sources in notes or task output, and explicitly flagging any unverified assumption instead of guessing from stale training data.
- **`debugging-and-error-recovery` (Conditional — systematic root-cause debugging & stop-the-line recovery):**
  - Adapted from `addyosmani/agent-skills` (`debugging-and-error-recovery`) and `pstack` (`bug-fix` playbook).
  - Enforces a disciplined 5-step loop — **Reproduce -> Localize -> Reduce -> Fix -> Guard** (where Guard means writing a regression test for the bug just fixed) — with a stop-the-line rule when a build breaks or tests fail unexpectedly, preventing blind trial-and-error patching.
  - Strictly scoped to **diagnosing and fixing failures or bugs**: no cross-phase handoff coupling to `encode-guardrails` (which inspects diffs/commits in `/tidy` on its own) and no overlap with independent acceptance verification (`run-checks` in `/test`).

**Who benefits:** Tyler and agents running `/build` or invoking Build skills standalone across OpenCode, Claude Code, Cursor, and Antigravity — closing the three real implementation gaps (test-first discipline, official-docs API verification, and root-cause debugging) without duplicating `/plan`, `/tidy`, `/test`, or harness-native features.

## Capability Map

| Module id | Responsibility | Depends on |
| --- | --- | --- |
| `build-core-refinement` | Tighten `skills/build-from-plan/SKILL.md` (absorb incremental slice-by-slice execution discipline and pass applicable conditional Build skills into the fresh builder prompt without conversation history) and keep `skills/build-from-plan/references/parallel-build.md` sharp for worktree and competing-candidate builds. | — |
| `build-conditional-skills` | Author the 3 new flat skills: `skills/test-driven-development/SKILL.md`, `skills/source-driven-development/SKILL.md`, and `skills/debugging-and-error-recovery/SKILL.md` with strict zero-overlap boundaries against `build-from-plan`, `simplify-tests`, `encode-guardrails`, and `run-checks`. | — |
| `build-wiring-and-docs` | Update `commands-source/build.toml` (Always + Conditional skills, `<=25` line prompt) and regenerate wrappers (`scripts/sync-commands.sh`), update `skills/check-install/scripts/status.py` (`OUR_SKILLS`), `skills/magus/SKILL.md`, `README.md`, `docs/getting-started.md`, `docs/cursor-setup.md`, `docs/framework-architecture.html`, `laputa-vault/research/inspo/addy-osmani/agent-skills.md`, `laputa-vault/research/inspo/lauren-tan/pstack.md`, and bump all 6 manifests from `0.4.0` to `0.5.0`. | `build-core-refinement`, `build-conditional-skills` |

Build order: (`build-core-refinement` || `build-conditional-skills`) -> `build-wiring-and-docs`

## Tech Stack

- **Skills:** Portable Markdown with YAML front matter (`Agent Skills spec` keys only).
- **Phase Command Sources:** TOML (`commands-source/build.toml`), synced to `.claude/commands/build.md`, `.opencode/commands/build.md`, and `.antigravity/commands/build/SKILL.md`.
- **Validation & Sync Scripts:** Bash + Python 3.11+ (`scripts/validate.sh`, `scripts/sync-commands.sh`), optional Ruby YAML strict check.
- **OpenCode Plugin:** TypeScript (`opencode-plugin/index.ts`) — dynamically loads `skills/` and `.opencode/commands/` (no code changes needed).

## Commands

```sh
# Regenerate phase-command wrappers from commands-source/*.toml
bash scripts/sync-commands.sh

# Run full repo validation (front matter, strict YAML, command sync, reference sync, status.py, README, magus, manifests, tool names)
bash scripts/validate.sh

# Smoke-test install checker JSON output
python3 skills/check-install/scripts/status.py
```

## Project Structure

```text
skills/
  build-from-plan/
    SKILL.md                                    # UPDATED: absorb slice-by-slice discipline + pass conditional skills to builder
    references/parallel-build.md                # KEPT/TIGHTENED: worktrees, ownership, competing-candidate builds
  test-driven-development/
    SKILL.md                                    # NEW: Conditional Build skill (Red-Green-Refactor, behavioral tests)
  source-driven-development/
    SKILL.md                                    # NEW: Conditional Build skill (version-pinned official docs verification)
  debugging-and-error-recovery/
    SKILL.md                                    # NEW: Conditional Build skill (Reproduce -> Localize -> Reduce -> Fix -> Guard)
  magus/SKILL.md                                # UPDATED: /build skill index
  check-install/scripts/status.py               # UPDATED: add 3 new skills to OUR_SKILLS
commands-source/build.toml                      # UPDATED: list Always + Conditional skills (<=25 line prompt)
.claude/commands/build.md                       # GENERATED via scripts/sync-commands.sh
.opencode/commands/build.md                     # GENERATED via scripts/sync-commands.sh
.antigravity/commands/build/SKILL.md            # GENERATED via scripts/sync-commands.sh
README.md, docs/getting-started.md,             # UPDATED: Build skill table, walkthrough, cursor setup, diagram
docs/cursor-setup.md,
docs/framework-architecture.html
laputa-vault/research/inspo/addy-osmani/agent-skills.md,     # UPDATED: reflect adopted Build skills
laputa-vault/research/inspo/lauren-tan/pstack.md
package.json, plugin.json, .*-plugin/*.json     # UPDATED: version 0.4.0 -> 0.5.0
```

## Code Style

Follow `CONTRIBUTING.md` and `AGENTS.md`:

- **Goals, not tools:** State workflow steps in plain English ("start a builder in a fresh context", "fetch or read official docs for the installed version", "run the failing test and record output"). Never name harness-specific tools in `skills/`.
- **Front matter:** Use only Agent Skills spec keys (`name`, `description`, `license`, `metadata`); `description` uses third-person summary + `"Use when …"` triggers and **never summarizes workflow steps** (`CONTRIBUTING.md:42-45`). All 4 Build skills remain model-invocable (no `disable-model-invocation`).
- **Size & structure:** Keep every `SKILL.md` under 500 lines (`CONTRIBUTING.md:32`) and `commands-source/build.toml` prompt at most 25 lines (`CONTRIBUTING.md:146`). Use the standard sections: `Overview`, `When to Use`, `Process`, `Common Rationalizations`, `Red Flags`, `Verification`.
- **Two Addy rules (`CONTRIBUTING.md:81-82`):** If removing a line wouldn't change agent behavior, remove it; describe the capability, not the mechanism.
- **Zero-overlap boundary rules:**
  - `build-from-plan` owns fresh-context execution, slice-by-slice progression, `<plan>-notes.md`, deviation escalation, parallel worktrees (`references/parallel-build.md`), and forwarding applicable conditional Build skill names to the builder.
  - `test-driven-development` owns writing failing behavioral tests before production code; never overlaps with `simplify-tests` (post-build test audit) or `run-checks` (independent full-suite verification).
  - `source-driven-development` owns verifying external framework/library APIs against version-matched official docs; never overlaps with `find-unknowns` (pre-spec codebase/domain discovery).
  - `debugging-and-error-recovery` owns Reproduce -> Localize -> Reduce -> Fix -> Guard (regression test) for bugs and broken builds; no special cross-phase handoff to `encode-guardrails` and no overlap with `run-checks`.

## Testing Strategy

This repo has no unit-test runner; verification is structural and contract-based:

1. **Automated repo validation (`bash scripts/validate.sh`):** Must exit `0` confirming skill front matter, strict Ruby YAML parsing, `TOOL_PATTERN` compliance, `sync-commands.sh --check`, `sync-references.sh --check`, `status.py` `OUR_SKILLS` AST parity (28 total skills), reserved names, `README.md` + `magus` coverage, and uniform `0.5.0` manifest versions.
2. **Zero-overlap & contract audit:** Inspect all 4 Build skills and `commands-source/build.toml` to confirm:
   - `commands-source/build.toml` lists all 4 skills in `skills = [...]`, names all 4 in its prompt (`<=25` lines), and `skills` matches the prompt (`scripts/validate.sh:184-193`).
   - `build-from-plan` passes only the plan path, notes path, build rules, and applicable conditional skill names to the fresh builder (never conversation history), and does not sync `references/shared/definition-of-done.md`.
   - No dedicated `agents/builder.md` is added.
3. **Install checker smoke test:** Run `python3 skills/check-install/scripts/status.py` and verify valid JSON output with all 4 Build skills in `OUR_SKILLS`.

## Boundaries

- **Always:**
  - Edit `commands-source/build.toml` only and regenerate wrappers with `bash scripts/sync-commands.sh`.
  - Keep all 4 Build skills model-invocable and harness-agnostic (plain English, no tool names).
  - Keep fresh-context isolation intact: the builder receives the plan path, notes path, build rules, and applicable conditional skill names — never conversation history.
  - Run `bash scripts/validate.sh` before every commit.
- **Ask first:**
  - Changing any non-Build phase command or skill behavior (`/plan`, `/tidy`, `/test`, `/review`, `/ship`), beyond `magus` routing.
  - Adding any dedicated `agents/*.md` subagent file or any new shared `references/` file.
  - Modifying `opencode-plugin/index.ts` or any plugin manifest structure beyond the version bump.
- **Never:**
  - Hand-edit generated wrappers in `.claude/commands/`, `.opencode/commands/`, `.antigravity/commands/`, or `skills/*/references/shared/`.
  - Name any skill `build`, `verify`, `simplify`, `ship`, or another reserved/phase name (`scripts/validate.sh:300`).
  - Let a builder push to a remote or make commits the plan did not ask for.
  - Duplicate `poteto-mode` playbooks, `context-engineering`, `definition-of-done.md`, or `simplify-tests`/`run-checks` internals inside Build skills.

## Success Criteria

1. **4 Build skills, 28 total skills in `skills/`:** `build-from-plan` (Always), `test-driven-development` (Conditional), `source-driven-development` (Conditional), and `debugging-and-error-recovery` (Conditional) exist under `skills/`, are model-invocable, under 500 lines each, and listed in `skills/check-install/scripts/status.py` (`OUR_SKILLS`).
2. **Single-source `/build` command synced across all 3 harnesses:** `commands-source/build.toml` lists all 4 skills, stays `<=25` lines in `prompt`, and `bash scripts/sync-commands.sh --check` exits `0`.
3. **Fresh-context builder + slice-by-slice discipline:** `skills/build-from-plan/SKILL.md` enforces slice-by-slice execution, keeps `references/parallel-build.md` as its sole private reference (no `shared/definition-of-done.md`), and forwards applicable conditional Build skill names into the fresh builder prompt without leaking conversation history.
4. **No dedicated builder subagent:** `agents/` still contains only `comment-hater.md` (preserving `laputa-vault/research/inspo/lauren-tan/pstack.md:13`).
5. **Docs, routing, and version parity:** `README.md`, `skills/magus/SKILL.md`, `docs/getting-started.md`, `docs/cursor-setup.md`, `docs/framework-architecture.html`, and `laputa-vault/research/inspo/` notes reflect the 4-skill Build architecture; all 6 manifests are at version `0.5.0`; `bash scripts/validate.sh` exits `0`.

## Out of Scope (Deferred)

- **Refining and refactoring root `references/` & `scripts/sync-references.sh` (including stale Addy names in `references/definition-of-done.md`):** Tracked in [issue #28](https://github.com/Tyler-Reagan/agent-primitives/issues/28); none of the 5 root `references/` files are currently shared across more than one skill, and `definition-of-done.md` duplicates adjacent phases if pulled into Build.
- **Dedicated `agents/builder.md` subagent or per-role model configs:** Explicitly excluded per `laputa-vault/research/inspo/lauren-tan/pstack.md:13`; `build-from-plan` already briefs its fresh builder from the plan.
- **Standalone `incremental-implementation` skill:** Redundant with `write-plan` (vertical S/M slicing) + `build-from-plan` (slice-by-slice execution).
- **Standalone `arena` skill:** Competing-candidate parallel builds stay lightweight inside `skills/build-from-plan/references/parallel-build.md`.
- **`context-engineering` skill and `poteto-mode` playbooks:** Already covered by fresh-context phase boundaries (`build-from-plan`) and `unslop-agent-docs`, or explicitly excluded by attended-workflow philosophy (`laputa-vault/research/inspo/lauren-tan/pstack.md:13`).
- **`architect` skill (`pstack`):** Overlaps with `/spec` (`write-spec`) and `/plan` (`write-plan`).
- **Changes to non-Build phases (`/plan`, `/tidy`, `/test`, `/review`, `/ship`):** Deferred to their own phase-architecture specs.

## Unknowns & Decisions

- **Verified facts (`file:line`):**
  - `commands-source/build.toml:1-20` currently lists only `skills = ["build-from-plan"]` with `plan-mode = false`.
  - `skills/build-from-plan/SKILL.md:1-71` and `skills/build-from-plan/references/parallel-build.md:1-27` already own fresh-context delegation, `<plan>-notes.md`, `DECISION-CHANGING` deviations, crashed-builder recovery, and parallel worktree / multi-interpretation builds. `parallel-build.md` is referenced only by `skills/build-from-plan/SKILL.md:31`.
  - `skills/write-plan/SKILL.md:37-94` already produces vertically sliced S/M tasks (`<=5` files) with per-task `Read first`, `Files`, `Acceptance criteria`, `Verify`, `Commit`, and checkpoints every 2-3 tasks.
  - All 5 root `references/*.md` files are single-consumer today (4 only in `shipping-and-launch`, 1 only in `git-workflow-and-versioning`); `references/definition-of-done.md:21-51` overlaps `/plan`, `/tidy`, `/test`, and `/ship`.
  - `scripts/validate.sh:296-303` reserves `ship`, `verify`, `simplify`, and all phase command names; none of `test-driven-development`, `source-driven-development`, or `debugging-and-error-recovery` collide.
  - `laputa-vault/research/inspo/lauren-tan/pstack.md:13` records the standing decision against `poteto-mode` playbooks, `poteto-agent`/`worker.md`, and per-role models.
  - `package.json:3` (and all 6 manifests) are currently at version `0.4.0`.
- **Decisions:**
  - **Build skill lineup (settled by user):** 4 flat skills — `build-from-plan` (Always) + `test-driven-development`, `source-driven-development`, `debugging-and-error-recovery` (Conditional).
  - **`/build` wiring (settled by user):** List Always + Conditional skills in `commands-source/build.toml` (like `tidy.toml`) and have `build-from-plan` pass applicable conditional skill names into the fresh builder prompt.
  - **Subagents (settled by user):** No dedicated `agents/builder.md`; keep inline fresh-context delegation in `build-from-plan`.
  - **References (settled by user):** Keep `parallel-build.md` as `build-from-plan`'s private reference; do not pull `references/definition-of-done.md` into Build (defer reference-machinery refactoring to its own GH issue).
  - **Debugging boundary (settled by user):** No cross-phase handoff arrow to `encode-guardrails`; Guard step writes a regression test for the fixed bug.
  - **Version bump (standing default):** Bump all 6 manifests from `0.4.0` to `0.5.0`.

## Open Questions

None — ready for explicit approval before `/plan`.
