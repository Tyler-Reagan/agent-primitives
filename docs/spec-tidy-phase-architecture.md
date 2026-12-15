# Spec: Tidy Phase Architecture — V1

Seeds: [docs/seeds/tidy-phase-architecture.planted.md](seeds/tidy-phase-architecture.planted.md) ([raw seed](seeds/tidy-phase-architecture.md))

## Objective

Re-architect the Tidy phase (`/tidy`) along the **axis of inference level** into **8 flat, single-responsibility, non-overlapping skills** and **1 earned fresh-context subagent** (`comment-hater`) with a batchable Law-of-Demeter handoff contract:

- **Low Inference — Factual & Pattern (deterministic / verifiable):**
  - **`unslop-comments`** (replaces `no-comments`): Spawns fresh-context **`comment-hater`** subagent (renamed from `comment-sicko`). Strictly owns comment and lint/type suppression deletion plus keep-list auditing (reject-and-rerun-once gate). No code reshaping or guardrail encoding — hands off `MUST KILL` reshape targets to `simplify-code` and claimed internal constraints to `encode-guardrails`.
  - **`unslop-human-docs`** (replaces `unslop`): Self-contained skill for human-facing docs, READMEs, markdown, and copy. Cuts AI writing tells using stable rule IDs (`3, 5, 7-20, 22-33`) while preserving meaning, tone, and rule 26 domain-term/proper-name carve-outs. No dedicated subagent.
  - **`prune-dead-code`**: Knip-like factual dead-code subtraction across **both production and test files** — unused symbols/imports/exports/parameters, unreachable branches, superseded internal shims (with caller migration), unused test fixtures/helpers, orphaned tests targeting deleted internals, skipped/unreachable tests, and exact duplicate cases. Verified via reference graph + Chesterton's Fence (dynamic imports, reflection, configs, public API protection). Never touches commented-out code (`unslop-comments`). Eliminates the need for any handoff to `simplify-tests`.
- **Medium Inference — Repo-Grounded Triage, Boundaries & Enforcement:**
  - **`unslop-agent-docs`** (replaces `no-prose`): Context-budget triage for agent-facing instructions (`AGENTS.md`, `CLAUDE.md`, rules, `skills/**`). Deletes claims restating code or existing checks, shrinks always-on root files into on-demand skills, protects operational/runtime/security guardrails until verified enforcing code exists, tracks byte savings, and offers optional blinded ablation. Hands off mechanically enforceable claims to `encode-guardrails`.
  - **`harden-boundaries`** (replaces `tighten-boundaries-and-types`): Correctness-by-construction and trust boundaries ("parse once at the boundary, trust the type inside"). Concentrates validation and `try/catch` at real system boundaries, removes redundant internal defensive guards, eliminates type escapes (`any`, blind casts, `!`), enforces exhaustive variants and schema-derived types, and keeps business logic pure where practical. Compiler-assisted; runs before `simplify-code` so removed defensive guards flatten control flow first.
  - **`encode-guardrails`**: Sole owner of turning recurring mistakes, bug classes, workarounds, and handed-off constraints into structural checks (architecture → types → lint/repo check → behavioral test → docs last) and proving each check fails on a real violation.
- **High Inference — Design & Behavioral Contract Judgment:**
  - **`simplify-code`** (replaces `code-simplification`): Optimizes human comprehension speed and eliminates unnecessary incidental complexity within the diff without changing observable behavior — flattens nesting, collapses live pass-through wrappers, shrinks mutable state, kills speculative abstractions, consolidates introduced duplication, improves naming, enforces the 500+ line mechanical-refactor pause threshold, and executes accepted `MUST KILL` reshapes handed off from `unslop-comments`.
  - **`simplify-tests`** (replaces `trim-test-bloat`): Pure behavioral-contract judgment on live test files. Runs after production code settles in `/tidy`, or standalone on any diff or test suite. Uses an inline fresh-context read-only audit pass over the public interface + tests (following `review-against-plan`, no dedicated `agents/` file), applies the two-edit heuristic (break behavior vs. change internals), eliminates mock-wiring tautologies, separates contract vs. non-contract error assertions, collapses equivalence classes, and enforces non-vacuity. Reads production public interfaces; never edits production code (flags orphaned `@internal` test seams or missing prod boundary seams open instead).
- **Batchable Law-of-Demeter Handoff Contract:**
  - **Standalone invocation:** Upstream skills invoke downstream specialists directly by name (`unslop-comments` → `simplify-code` / `encode-guardrails`; `unslop-agent-docs` → `encode-guardrails`).
  - **Inside `/tidy`:** Upstream skills return structured handoff items so `/tidy` batches them into a single pass per downstream specialist with zero double-runs.

**Who benefits:** Tyler and agents running `/tidy` or standalone tidy skills across OpenCode, Claude Code, Cursor, and Antigravity — eliminating rule duplication, redundant routers, unearned subagents, redundant verification runs, and mixed mental models inside compound skills.

## Capability Map

| Module id | Responsibility | Depends on |
| --- | --- | --- |
| `agent-sync-infra` | Generalize `scripts/validate.sh` so every `agents/*.md` is verified byte-for-byte against its owning skill's `references/<agent>.md` fallback copy and checked for `TOOL_PATTERN`; update `skills/check-install/scripts/status.py` (`OUR_SKILLS` / `RETIRED_SKILLS`). | — |
| `prose-tier` | Replace `no-comments` → `unslop-comments` (rename `agents/comment-sicko.md` → `agents/comment-hater.md` + synced `skills/unslop-comments/references/comment-hater.md`), `unslop` → `unslop-human-docs`, and `no-prose` → `unslop-agent-docs` with zero guardrail-encoding or code-reshaping overlap. | `agent-sync-infra` |
| `code-and-test-tier` | Sharpen `prune-dead-code` (Knip-like factual deletion across prod + tests), rename `tighten-boundaries-and-types` → `harden-boundaries`, rename `code-simplification` → `simplify-code` (adding `MUST KILL` reshape intake and dropping redundant `/tidy` build runs), rename & sharpen `trim-test-bloat` → `simplify-tests` (pure behavioral contract judgment + inline fresh-context audit + prod-seam caveat), and align `encode-guardrails` with batched handoffs. | `agent-sync-infra` |
| `tidy-wiring-and-docs` | Update `commands-source/tidy.toml` and regenerate wrappers (`scripts/sync-commands.sh`), update `README.md`, `skills/magus/SKILL.md`, `AGENTS.md`, `docs/*.md`, `docs/framework-architecture.html`, `references/definition-of-done.md` (and `scripts/sync-references.sh`), and bump all 6 manifests from `0.3.0` to `0.4.0` (including `keywords`). | `prose-tier`, `code-and-test-tier` |

Build order: `agent-sync-infra` -> (`prose-tier` || `code-and-test-tier`) -> `tidy-wiring-and-docs`

## Tech Stack

- **Skills & Agents:** Markdown with YAML front matter (`Agent Skills spec` keys only).
- **Phase Command Sources:** TOML (`commands-source/<phase>.toml`), synced to `.claude/commands/`, `.opencode/commands/`, and `.antigravity/commands/<phase>/`.
- **Validation & Sync Scripts:** Bash + Python 3.11+ (`scripts/validate.sh`, `scripts/sync-commands.sh`, `scripts/sync-references.sh`), optional Ruby YAML strict check.
- **OpenCode Plugin:** TypeScript (`opencode-plugin/index.ts`) — dynamically loads `skills/`, `agents/`, and `.opencode/commands/` (no code changes needed).

## Commands

```sh
# Regenerate phase-command wrappers from commands-source/*.toml
bash scripts/sync-commands.sh

# Regenerate synced shared references (after updating references/definition-of-done.md)
bash scripts/sync-references.sh

# Run full repo validation (front matter, opt-out, command sync, agent sync, status.py, README, magus, manifests, tool names)
bash scripts/validate.sh

# Verify check-install script runs cleanly
python3 skills/check-install/scripts/status.py
```

## Project Structure

```text
agents/
  comment-hater.md                           # RENAMED from comment-sicko.md; synced to skills/unslop-comments/references/
skills/
  unslop-comments/
    SKILL.md                                 # REPLACES no-comments: strictly comment/suppression deletion + handoffs
    references/comment-hater.md              # NEW: byte-for-byte copy of agents/comment-hater.md
  unslop-human-docs/
    SKILL.md                                 # REPLACES unslop: self-contained human-facing prose cleanup
  unslop-agent-docs/
    SKILL.md                                 # REPLACES no-prose: context-budget triage + handoff to encode-guardrails
  prune-dead-code/
    SKILL.md                                 # UPDATED: Knip-like factual dead-code deletion across prod + tests
  harden-boundaries/
    SKILL.md                                 # REPLACES tighten-boundaries-and-types: boundary validation & type safety
  simplify-code/
    SKILL.md                                 # REPLACES code-simplification: reader-load focus + MUST KILL reshape intake
  simplify-tests/
    SKILL.md                                 # REPLACES trim-test-bloat: behavioral-contract judgment + inline fresh audit
  encode-guardrails/
    SKILL.md                                 # UPDATED: sole structural enforcement owner; accepts batched handoffs
  no-comments/                               # REMOVED (moved to RETIRED_SKILLS in status.py)
  unslop/                                    # REMOVED (moved to RETIRED_SKILLS in status.py)
  no-prose/                                  # REMOVED (moved to RETIRED_SKILLS in status.py)
  tighten-boundaries-and-types/              # REMOVED (moved to RETIRED_SKILLS in status.py)
  code-simplification/                       # REMOVED (moved to RETIRED_SKILLS in status.py)
  trim-test-bloat/                           # REMOVED (moved to RETIRED_SKILLS in status.py)
  magus/SKILL.md                             # UPDATED: /tidy skill index
  check-install/scripts/status.py            # UPDATED: OUR_SKILLS + RETIRED_SKILLS
commands-source/tidy.toml                    # UPDATED: 8 flat skills ordered low -> medium -> high inference, batched handoffs
.claude/commands/tidy.md                     # GENERATED via scripts/sync-commands.sh
.opencode/commands/tidy.md                   # GENERATED via scripts/sync-commands.sh
.antigravity/commands/tidy/SKILL.md          # GENERATED via scripts/sync-commands.sh
references/definition-of-done.md             # UPDATED: replace code-simplification -> simplify-code
scripts/validate.sh                          # UPDATED: generalize agent-to-reference sync check + agents/ TOOL_PATTERN check
README.md, AGENTS.md, docs/*                 # UPDATED: skill tables, invariants, architecture diagram
package.json, plugin.json, .*-plugin/*.json  # UPDATED: version 0.3.0 -> 0.4.0, keywords updated
```

## Code Style

Follow `CONTRIBUTING.md` and `AGENTS.md`:

- **Goals, not tools:** State workflow steps in plain English ("spawn `comment-hater` in a fresh context", "run a fresh read-only audit", "ask the user"). Never name harness-specific tools in `skills/` or `agents/`.
- **Front matter:** Skills use only Agent Skills spec keys (`name`, `description`, `license`, `metadata`); `description` says what the skill does + `"Use when …"` triggers without summarizing workflow steps. Agents use `name` (matching filename stem) and `description`.
- **Size & structure:** Keep every `SKILL.md` under 500 lines (`CONTRIBUTING.md:32`) and `commands-source/tidy.toml` prompt at most 25 lines (`CONTRIBUTING.md:146`). Use the standard sections: `Overview`, `When to Use`, `Scope`, `Process`, `Common Rationalizations`, `Red Flags`, `Verification`.
- **Fallback subagent pattern (from `skills/no-comments/SKILL.md:27`):**
  ```markdown
  Run the `comment-hater` agent on the scoped files or diff (if your harness does not load `agents/`,
  spawn a fresh subagent briefed with [references/comment-hater.md](references/comment-hater.md)).
  Pass only the scope; do not dilute or restate its rules.
  ```
- **Preserve domain invariants:**
  - `unslop-human-docs`: keep stable rule IDs with intentional gaps (`3, 5, 7-20, 22-33`) and rule 26's domain-term/proper-name carve-out (`skills/unslop/SKILL.md:27-56`).
  - `unslop-agent-docs`: keep the hard guard against deleting operational/runtime/security guardrails before verified enforcing code exists (`skills/no-prose/SKILL.md:19,34`), byte-size tracking, early-stop rule, and optional blinded ablation.
  - `prune-dead-code`: keep external/public API protection and dynamic-reference Chesterton's Fence check (`skills/prune-dead-code/SKILL.md:20,33`).
  - `harden-boundaries`: keep real-boundary enumeration, exhaustive variant checking, primitive-mixup domain types, and schema-derived typing (`skills/tighten-boundaries-and-types/SKILL.md:29-37`).
  - `simplify-code`: keep performance-critical path carve-out, named-concept helper protection, behavior-preservation test, and the 500+ line mechanical-refactor pause threshold (`skills/code-simplification/SKILL.md:19,31,41,59`).
  - `simplify-tests`: keep the two-edit heuristic (break behavior vs. change internals), contract vs. non-contract error distinction, and non-vacuity check (`skills/trim-test-bloat/SKILL.md:27-34`).

## Testing Strategy

This repo has no unit-test runner; verification is structural and contract-based:

1. **Automated repo validation (`bash scripts/validate.sh`):** Must exit `0` covering skill front matter, strict Ruby YAML parsing, `TOOL_PATTERN` (extended to `agents/`), command/reference sync (`--check`), generalized `agents/*.md` ↔ `skills/*/references/*.md` byte-for-byte sync, `status.py` `OUR_SKILLS` AST parity, reserved names, `README.md` + `magus` coverage, and uniform `0.4.0` manifest versions.
2. **Negative test for generalized agent sync:** Temporarily perturb one character in `skills/unslop-comments/references/comment-hater.md` and confirm `bash scripts/validate.sh` fails with a clear message before reverting the test edit (proves the new guardrail fails on a real violation).
3. **Zero-overlap & contract audit:** Grep the 8 Tidy skills to confirm:
   - Commented-out code deletion lives only in `unslop-comments` / `comment-hater`.
   - Guardrail encoding lives only in `encode-guardrails`.
   - Factual dead-code deletion (prod + tests) lives only in `prune-dead-code`.
   - Behavioral test-contract auditing lives only in `simplify-tests`.
   - No dangling references to removed `no-comments`, `unslop`, `no-prose`, `tighten-boundaries-and-types`, `code-simplification`, `trim-test-bloat`, or `comment-sicko` remain outside `RETIRED_SKILLS` in `status.py` and `docs/seeds/` / `research/`.
4. **Install checker smoke test:** Run `python3 skills/check-install/scripts/status.py` and verify valid JSON output with `code-simplification`, `no-comments`, `no-prose`, `tighten-boundaries-and-types`, `trim-test-bloat`, and `unslop` in `RETIRED_SKILLS` and all 8 Tidy skill names in `OUR_SKILLS`.

## Boundaries

- **Always:**
  - Keep every `agents/<name>.md` byte-for-byte identical to its owning skill's `skills/<owner>/references/<name>.md`.
  - Edit phase commands only in `commands-source/tidy.toml` and regenerate wrappers with `bash scripts/sync-commands.sh`.
  - Keep `skills/` and `agents/` harness-agnostic (plain language, no tool names).
  - Run `bash scripts/validate.sh` before every commit.
  - Keep redundant per-skill build/test runs out of `/tidy` passes (standalone runs verify affected checks; `/test` runs the full suite).
- **Ask first:**
  - Changing any non-Tidy phase command or skill behavior (`/test`, `/review`, etc.).
  - Adding any new subagent beyond `comment-hater`.
  - Modifying `opencode-plugin/index.ts` or any plugin manifest structure beyond the `0.4.0` version bump and `keywords` update.
- **Never:**
  - Hand-edit generated wrappers in `.claude/commands/`, `.opencode/commands/`, `.antigravity/commands/`, or `skills/*/references/shared/`.
  - Name any skill `tidy`, `simplify`, `verify`, `ship`, or another reserved/phase name (`scripts/validate.sh:286`).
  - Let `comment-hater` edit application code, or let `simplify-tests` edit production code (it reads public interfaces and flags orphaned test seams or missing prod seams open).
  - Delete operational/security rules in `unslop-agent-docs` before verified enforcing code exists.

## Success Criteria

1. **8 Tidy skills, 25 total skills in `skills/`:** `unslop-comments`, `unslop-human-docs`, `unslop-agent-docs`, `prune-dead-code`, `harden-boundaries`, `simplify-code`, `simplify-tests`, and `encode-guardrails` exist; `code-simplification`, `no-comments`, `no-prose`, `tighten-boundaries-and-types`, `trim-test-bloat`, and `unslop` are removed from `skills/` and listed in `RETIRED_SKILLS` in `skills/check-install/scripts/status.py`.
2. **1 earned synced subagent:** `agents/comment-hater.md` replaces `agents/comment-sicko.md`, has valid front matter (`name: comment-hater`, `description`), and is byte-for-byte identical to `skills/unslop-comments/references/comment-hater.md`.
3. **Generalized validation:** `scripts/validate.sh` enforces byte-for-byte sync for *every* `agents/*.md` against its owning skill's `references/<agent>.md` (not hardcoded to a single agent name) and rejects `TOOL_PATTERN` in `agents/`; proven to fail on an intentional mismatch.
4. **Zero rule overlap across Tidy skills (inference-tiered):**
   - `unslop-comments` has no code-reshaping steps or guardrail-encoding steps (hands off `MUST KILL` flags to `simplify-code` and claimed constraints to `encode-guardrails`).
   - `unslop-human-docs` owns only human-facing prose tells.
   - `prune-dead-code` owns Knip-like factual dead-code deletion across both production and test files, with no rules for commented-out code and no handoff needed to `simplify-tests`.
   - `unslop-agent-docs` has no guardrail-encoding steps (hands off mechanically enforceable claims to `encode-guardrails`).
   - `harden-boundaries` owns boundary validation and type-escape elimination.
   - `simplify-code` owns reader-load clarity, incidental complexity elimination (nesting, live pass-through wrappers, speculative abstractions), and `MUST KILL` reshapes.
   - `simplify-tests` owns pure behavioral-contract test judgment via an inline fresh-context read-only audit pass over public interfaces + tests; never edits production code (flags orphaned test-only exports or missing prod seams open).
   - `encode-guardrails` is the sole owner of structural enforcement and failure-proof verification.
5. **Batchable Law-of-Demeter handoff:** Upstream skills (`unslop-comments`, `unslop-agent-docs`) document both standalone direct delegation by name and structured handoff output when run inside `/tidy`; `commands-source/tidy.toml` (`<= 25` prompt lines) orchestrates the 8 flat skills in ascending inference order (parallel over disjoint prose surfaces) and batches handoffs so no downstream specialist runs twice.
6. **Docs, routing, and version parity:** `README.md`, `skills/magus/SKILL.md`, `AGENTS.md`, `docs/getting-started.md`, `docs/cursor-setup.md`, `docs/opencode-setup.md`, `docs/framework-architecture.html`, and `references/definition-of-done.md` reflect the 8-skill / 1-subagent inference-tiered Tidy architecture; all 6 manifests are at version `0.4.0` with updated `keywords`; `bash scripts/validate.sh` exits `0`.

## Out of Scope (Deferred)

- **Changes to non-Tidy phases or skills** (`/test` stays a deterministic evidence gate; `/review` stays a read-only verdict) — keeps V1 focused on Tidy.
- **Router skill (`unslop-text`), compound live-code skill (`harden-and-simplify`), and extra dedicated subagents (`doc-unslop`, `test-hater`)** — evaluated during `/spec` and dropped because complexity or compound dilution wasn't earned.
- **Harness/plugin loader changes** (`opencode-plugin/index.ts`, Antigravity/Cursor/Claude plugin schemas) — existing plugins already auto-discover `agents/*.md` or use synced skill `references/`.
- **Repo-wide prose/test sweeps** — this spec ships the architecture and docs, not a full tidy pass over unrelated repo files.

## Unknowns & Decisions

- **Verified facts (`file:line`):**
  - `scripts/validate.sh:260-266` hardcodes sync validation only for `agents/comment-sicko.md` → `skills/no-comments/references/comment-sicko.md`; `:108-116` checks `TOOL_PATTERN` only under `skills/`, not `agents/`.
  - `opencode-plugin/index.ts:71-83,124-130`, `.claude-plugin/plugin.json:11-13`, and `.cursor-plugin/plugin.json:14-15` auto-discover all `agents/*.md` with zero hardcoded agent names; `.antigravity-plugin/plugin.json:12` has no `agents` field and relies on `skills/<name>/references/`.
  - `skills/check-install/scripts/status.py:18-45` tracks `OUR_SKILLS` (AST-verified by `scripts/validate.sh:268-277`) and `RETIRED_SKILLS` for flagging stale user installs.
  - `skills/review-against-plan/SKILL.md:18` demonstrates obtaining a fresh read-only context via plain-English instruction without needing a dedicated `agents/*.md` persona file.
  - `commands-source/test.toml:14-16` and `commands-source/review.toml:16-17` confirm `/test` is a deterministic evidence gate and `/review` is strictly read-only, so behavior-preserving mutations (`tighten-boundaries-and-types`, `code-simplification`, `trim-test-bloat`) belong in `/tidy`.
  - `skills/tighten-boundaries-and-types/SKILL.md` (61 lines) and `skills/code-simplification/SKILL.md` (69 lines) have zero rule overlap and distinct mental models (trust boundaries/types vs. human comprehension speed).
  - `scripts/validate.sh:286` forbids skill names `ship`, `verify`, `simplify`, and all phase names (`ideate spec plan build tidy test review ship`).
- **Decisions:**
  - **Inference-tiered decomposition (8 flat skills, no router):** Low (`unslop-comments`, `unslop-human-docs`, `prune-dead-code`), Medium (`unslop-agent-docs`, `harden-boundaries`, `encode-guardrails`), High (`simplify-code`, `simplify-tests`).
  - **Imperative verb-noun naming:** Renamed `code-simplification` → **`simplify-code`**, `trim-test-bloat` → **`simplify-tests`**, and `tighten-boundaries-and-types` → **`harden-boundaries`** (kept `encode-guardrails`) so all 8 Tidy skills are concise imperative verb-nouns with zero `X-and-Y` compounds and clean family symmetry (`unslop-*`, `simplify-*`).
  - **Knip-like `prune-dead-code` across prod + tests:** Moves factual dead-test deletion (dead fixtures, orphaned tests for deleted internals, exact duplicates) into `prune-dead-code`, eliminating the `prune-dead-code` → `simplify-tests` handoff and leaving `simplify-tests` purely for behavioral-contract judgment.
  - **Keep `harden-boundaries` and `simplify-code` separate:** Avoids a compound ~115-line mega-skill, preserves natural sequencing (removing internal guards flattens control flow before simplification), and keeps standalone ergonomics sharp.
  - **1 earned subagent:** Kept and renamed `comment-sicko` → **`comment-hater`**. Dropped `doc-unslop` and `test-hater`.
  - **Retain `encode-guardrails` as a distinct leaf:** Prevents ~25–35 lines of duplication across `unslop-comments` and `unslop-agent-docs` and preserves its standalone recurring-mistake trigger.
  - **Version bump:** Bump all 6 manifests from `0.3.0` to `0.4.0` and move the 6 renamed skills (`code-simplification`, `no-comments`, `no-prose`, `tighten-boundaries-and-types`, `trim-test-bloat`, `unslop`) to `RETIRED_SKILLS` in `status.py`.

## Open Questions

None — all architectural, naming, inference-tier, subagent, wiring, and versioning decisions are settled.
