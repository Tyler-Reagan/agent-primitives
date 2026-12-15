---
task: "Re-architect the Tidy phase (/tidy) into 8 inference-tiered skills and 1 synced subagent (comment-hater) for v0.4.0"
---

# Plan: Tidy Phase Architecture — V1

Source spec: [docs/spec-tidy-phase-architecture.md](spec-tidy-phase-architecture.md)

## Route

- `/ideate` — `collect-seed`, `plant-seed` ✓
- `/spec` — `write-spec`, `find-unknowns` ✓
- `/plan` — `write-plan` ←
- `/build` — `build-from-plan`
- `/tidy` — 8 inference-tiered skills
- `/test` — `run-checks` (`bash scripts/validate.sh`)
- `/review` — `review-against-plan`
- `/ship` — `shipping-and-launch`

## Decisions

| # | Decision | Recommended / settled | Alternatives | Why | Settled by |
|---|---|---|---|---|---|
| 1 | Inference-tiered decomposition | 8 flat skills in ascending inference order (no router): Low (`unslop-comments`, `unslop-human-docs`, `prune-dead-code`), Medium (`unslop-agent-docs`, `harden-boundaries`, `encode-guardrails`), High (`simplify-code`, `simplify-tests`) | Keep old grouping; add `unslop-text` router; merge `harden-boundaries` + `simplify-code` | Eliminates rule overlap, router bloat, and mixed mental models while preserving standalone ergonomics | Spec |
| 2 | Naming & retirements | Rename 6 skills to imperative verb-nouns (`no-comments` → `unslop-comments`, `unslop` → `unslop-human-docs`, `no-prose` → `unslop-agent-docs`, `tighten-boundaries-and-types` → `harden-boundaries`, `code-simplification` → `simplify-code`, `trim-test-bloat` → `simplify-tests`); move all 6 old names to `RETIRED_SKILLS` in `status.py` | Keep old names; drop old names without retiring | Clean family symmetry (`unslop-*`, `simplify-*`), zero `X-and-Y` compounds, and `check-install` flags stale user installs | Spec |
| 3 | Subagent roster | 1 earned dedicated subagent: rename `agents/comment-sicko.md` → `agents/comment-hater.md` synced byte-for-byte to `skills/unslop-comments/references/comment-hater.md`; `simplify-tests` uses an inline fresh-context read-only audit pass (no `agents/` file) | Add `doc-unslop` / `test-hater` subagents; drop `comment-hater` | Only comment deletion earns a hostile persona; inline fresh-context audit avoids unnecessary agent-sync surface | Spec |
| 4 | Generalized agent validation | In `scripts/validate.sh`, verify every `agents/<name>.md` has at least one matching `skills/*/references/<name>.md` copy and every match is byte-for-byte identical; extend `TOOL_PATTERN` grep to cover `agents/` | Keep hardcoded path for `comment-hater.md` | Prevents silent drift for any future subagent and enforces harness-agnostic wording in `agents/` | Spec + Default |
| 5 | Batchable Law-of-Demeter handoffs | Upstream skills (`unslop-comments`, `unslop-agent-docs`) invoke downstream specialists directly when run standalone, and return structured handoff items when run inside `/tidy` so `/tidy` runs `simplify-code` and `encode-guardrails` once each | Inline downstream rules; double-run specialists in `/tidy` | Zero rule duplication and zero double-runs inside `/tidy` | Spec |
| 6 | Manifest version & keywords | Bump all 6 manifests from `0.3.0` to `0.4.0`; in the 4 manifests with skill keywords (`plugin.json`, `.antigravity-plugin/plugin.json`, `.claude-plugin/marketplace.json`, `.cursor-plugin/plugin.json`), replace `"no-comments", "unslop"` with `"unslop-comments", "unslop-human-docs"` | Keep old keywords; omit Tidy keywords | Keeps manifest metadata accurate and passes uniform-version validation | Spec + Default |
| 7 | Commit boundary vs. `validate.sh` | Commit Task 1 (`scripts/validate.sh`) independently (passes `validate.sh`), then hold commits across Tasks 2–9 and make one atomic cutover commit at Task 10 once all 8 skills, `tidy.toml`, `status.py`, docs, and manifests pass `bash scripts/validate.sh` | Commit after every task (intermediate commits would fail `validate.sh`) | Respects `AGENTS.md` invariant that `bash scripts/validate.sh` passes before every commit | Default |

## Unknowns

- **Found (verified facts):**
  - `scripts/validate.sh:108-116` checks `TOOL_PATTERN` only under `skills/`, not `agents/`.
  - `scripts/validate.sh:260-266` hardcodes sync validation for `agents/comment-sicko.md` ↔ `skills/no-comments/references/comment-sicko.md`.
  - `scripts/validate.sh:268-277` AST-checks `OUR_SKILLS` in `skills/check-install/scripts/status.py:18-45` against `skills/*/SKILL.md` (currently 25 skills).
  - `scripts/validate.sh:291-307` requires every skill in `skills/` to appear as `` `<name>` `` in `README.md` and (except `magus`, `check-install`) in `skills/magus/SKILL.md`.
  - `scripts/validate.sh:310-334` requires uniform `version` across all 6 manifests (`package.json`, `plugin.json`, `.antigravity-plugin/plugin.json`, `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`, `.cursor-plugin/plugin.json`).
  - `references/definition-of-done.md:35` references `code-simplification` and is synced by `scripts/sync-references.sh` into `skills/shipping-and-launch/references/shared/definition-of-done.md`.
  - `docs/framework-architecture.html` references `0.3.0`, `comment-sicko`, and the 6 old Tidy skill names on lines 6, 427, 447, 549, 756, 773–774, 782, 798, 902–908, and 955–961.
  - `bash scripts/validate.sh` currently exits `0` (`ok: 25 skills, ...`) in this environment with Python 3.11+ and Ruby available.
- **Still to verify during build:**
  - Confirm `commands-source/tidy.toml` prompt stays at or under 25 lines (`CONTRIBUTING.md:146`) after adding the inference-tiered ordering and batched handoff instructions. Default: tighten wording until prompt body is `<= 25` lines without dropping any of the 8 skill names or `{{args}}`.

## Dependency Graph & Risks

```text
Task 1 (agent-sync-infra: scripts/validate.sh)
  ├──▶ Task 2 (comment-hater + unslop-comments) ──▶ Task 3 (unslop-human-docs + unslop-agent-docs)  [Prose Tier]
  └──▶ Task 4 (prune-dead-code + encode-guardrails) ──▶ Task 5 (harden-boundaries + simplify-code) ──▶ Task 6 (simplify-tests)  [Code & Test Tier]
          └──▶ Task 7 (tidy.toml + wrappers + status.py)
                  └──▶ Task 8 (magus + README + AGENTS + definition-of-done)
                          └──▶ Task 9 (docs/* + framework-architecture.html)
                                  └──▶ Task 10 (6 manifests v0.4.0 + full validation & negative test)
```

**Risks & mitigations:**
- **Rule overlap or lost domain invariants during rewrites:** Each skill task explicitly lists the source file under `Read first` and names the preserved invariants in its acceptance criteria.
- **Stale references surviving in generated or synced files:** Tasks 7 and 8 run `bash scripts/sync-commands.sh` and `bash scripts/sync-references.sh` rather than hand-editing generated files; Task 10 runs a repo-wide grep for all 6 old skill names, `comment-sicko`, and `0.3.0`.
- **Broken intermediate commits:** Hold commits across Tasks 2–9 so every commit in git history passes `bash scripts/validate.sh`.

## Tasks

### Task 1: Generalize agent sync and tool-name checks in `scripts/validate.sh`
- **Scope:** S (1 file)
- **Depends on:** None
- **Read first:** `scripts/validate.sh`, `CONTRIBUTING.md`
- **Files:** `scripts/validate.sh`
- **Acceptance criteria:**
  - [ ] `TOOL_PATTERN` check scans `agents/` (when present) in addition to `skills/` and fails on any harness tool name in `agents/*.md`.
  - [ ] Hardcoded `comment-sicko.md` check (`scripts/validate.sh:260-266`) is replaced by a generalized loop over every `agents/<fname>`: verifies at least one `skills/*/references/<fname>` fallback exists and every matching copy is byte-for-byte identical to `agents/<fname>`.
  - [ ] Negative test passes: perturbing 1 character in `skills/no-comments/references/comment-sicko.md` makes `bash scripts/validate.sh` exit non-zero with a clear out-of-date message; reverting restores exit `0`.
- **Verify:** `bash scripts/validate.sh` -> `ok: 25 skills, phase commands (sources and wrappers in sync), shared references, wrappers, README, magus routing, manifests, paths, top level`
- **Commit:** `chore(validate): generalize agent sync and tool-name checks` (never push)

### Task 2: Replace `comment-sicko` / `no-comments` with `comment-hater` / `unslop-comments`
- **Scope:** M (3 new files replacing 3 old files)
- **Depends on:** Task 1
- **Read first:** `agents/comment-sicko.md`, `skills/no-comments/SKILL.md`, `docs/spec-tidy-phase-architecture.md`, `CONTRIBUTING.md`
- **Files:**
  - Create `agents/comment-hater.md` and remove `agents/comment-sicko.md`
  - Create `skills/unslop-comments/SKILL.md` and `skills/unslop-comments/references/comment-hater.md`; remove `skills/no-comments/`
- **Acceptance criteria:**
  - [ ] `agents/comment-hater.md` has `name: comment-hater` and `description` front matter, preserves the strict keep-list and `MUST KILL` / no-application-code rules, and is byte-for-byte identical to `skills/unslop-comments/references/comment-hater.md`.
  - [ ] `skills/unslop-comments/SKILL.md` strictly owns comment and lint/type suppression deletion + keep-list audit (reject-and-rerun-once gate), contains zero code-reshaping or guardrail-encoding steps, and documents both standalone direct handoff (`simplify-code`, `encode-guardrails`) and structured handoff items inside `/tidy`.
  - [ ] Valid strict YAML front matter (`name: unslop-comments`, `Use when` trigger, no workflow summary) and zero `TOOL_PATTERN` or `comment-sicko` matches.
- **Verify:** `cmp -s agents/comment-hater.md skills/unslop-comments/references/comment-hater.md && ruby -ryaml -e 'm=File.read("skills/unslop-comments/SKILL.md").match(/\A---\n(.*?)\n---/m); abort unless YAML.safe_load(m[1])["name"]=="unslop-comments"' && echo OK` -> `OK`
- **Commit:** no commit yet (batched into Task 10 cutover so every commit passes `validate.sh`)

### Task 3: Replace `unslop` → `unslop-human-docs` and `no-prose` → `unslop-agent-docs`
- **Scope:** M (2 new files replacing 2 old files)
- **Depends on:** Task 1
- **Read first:** `skills/unslop/SKILL.md`, `skills/no-prose/SKILL.md`, `docs/spec-tidy-phase-architecture.md`, `CONTRIBUTING.md`
- **Files:**
  - Create `skills/unslop-human-docs/SKILL.md`; remove `skills/unslop/`
  - Create `skills/unslop-agent-docs/SKILL.md`; remove `skills/no-prose/`
- **Acceptance criteria:**
  - [ ] `skills/unslop-human-docs/SKILL.md` is self-contained for human-facing docs/READMEs/markdown/copy, preserves stable rule IDs (`3, 5, 7-20, 22-33`) and rule 26's domain-term/proper-name carve-out, and updates cross-references to the new Tidy skill names.
  - [ ] `skills/unslop-agent-docs/SKILL.md` preserves claim classification, byte-size tracking, early-stop rule, optional blinded ablation, and the hard guard against deleting operational/runtime/security guardrails before verified enforcing code exists; removes inline guardrail-encoding steps and hands off mechanically enforceable claims to `encode-guardrails` (directly standalone, structured items in `/tidy`).
  - [ ] Both pass strict YAML front matter parsing and contain zero `TOOL_PATTERN` or old skill-name references.
- **Verify:** `ruby -ryaml -e '%w[unslop-human-docs unslop-agent-docs].each{|s| m=File.read("skills/#{s}/SKILL.md").match(/\A---\n(.*?)\n---/m); abort unless YAML.safe_load(m[1])["name"]==s}' && echo OK` -> `OK`
- **Commit:** no commit yet

### Checkpoint: After Tasks 1–3
- [ ] `scripts/validate.sh` generalized agent-sync check is committed and verified.
- [ ] All 3 prose-tier skills (`unslop-comments`, `unslop-human-docs`, `unslop-agent-docs`) and `agents/comment-hater.md` exist with valid YAML, zero `TOOL_PATTERN` hits, and byte-identical `comment-hater.md` sync.
- [ ] Old `agents/comment-sicko.md`, `skills/no-comments/`, `skills/unslop/`, and `skills/no-prose/` are removed.

### Task 4: Sharpen `prune-dead-code` (prod + tests) and align `encode-guardrails`
- **Scope:** S (2 files)
- **Depends on:** Task 1
- **Read first:** `skills/prune-dead-code/SKILL.md`, `skills/encode-guardrails/SKILL.md`, `docs/spec-tidy-phase-architecture.md`
- **Files:** `skills/prune-dead-code/SKILL.md`, `skills/encode-guardrails/SKILL.md`
- **Acceptance criteria:**
  - [ ] `skills/prune-dead-code/SKILL.md` covers Knip-like factual dead-code subtraction across both production and test files (unused symbols/imports/exports/params, unreachable branches, superseded internal shims with caller migration, unused test fixtures/helpers, orphaned tests targeting deleted internals, skipped/unreachable tests, exact duplicate cases), keeps external/public API protection and Chesterton's Fence dynamic-reference checks, removes all commented-out-code rules (owned solely by `unslop-comments`), and skips redundant `/tidy` build runs (standalone checks build/typecheck; `/test` runs full suite).
  - [ ] `skills/encode-guardrails/SKILL.md` remains sole owner of structural enforcement (architecture → types → lint/repo check → behavioral test → docs last) and failure-proof verification, updates triggers from `no-comments`/`no-prose` to `unslop-comments`/`unslop-agent-docs`, and accepts batched handoff items inside `/tidy`.
  - [ ] Both pass strict YAML parsing and contain zero `TOOL_PATTERN` matches.
- **Verify:** `ruby -ryaml -e '%w[prune-dead-code encode-guardrails].each{|s| m=File.read("skills/#{s}/SKILL.md").match(/\A---\n(.*?)\n---/m); abort unless YAML.safe_load(m[1])["name"]==s}' && ! grep -qi "commented-out" skills/prune-dead-code/SKILL.md && echo OK` -> `OK`
- **Commit:** no commit yet

### Task 5: Replace `tighten-boundaries-and-types` → `harden-boundaries` and `code-simplification` → `simplify-code`
- **Scope:** M (2 new files replacing 2 old files)
- **Depends on:** Task 1
- **Read first:** `skills/tighten-boundaries-and-types/SKILL.md`, `skills/code-simplification/SKILL.md`, `docs/spec-tidy-phase-architecture.md`
- **Files:**
  - Create `skills/harden-boundaries/SKILL.md`; remove `skills/tighten-boundaries-and-types/`
  - Create `skills/simplify-code/SKILL.md`; remove `skills/code-simplification/`
- **Acceptance criteria:**
  - [ ] `skills/harden-boundaries/SKILL.md` preserves real-boundary enumeration, removing redundant internal guards/try-catch, eliminating type escapes, exhaustive variant checking, primitive-mixup domain types, schema-derived typing, and keeping business logic pure where practical; drops redundant `/tidy` full-suite runs while keeping standalone typecheck verification.
  - [ ] `skills/simplify-code/SKILL.md` preserves reader-load focus, performance-critical path carve-out, named-concept helper protection, behavior-preservation test, and the 500+ line mechanical-refactor pause threshold; adds intake/execution of accepted `MUST KILL` reshape targets handed off from `unslop-comments` (single batched pass in `/tidy`) and drops redundant `/tidy` build runs.
  - [ ] Both pass strict YAML parsing and contain zero `TOOL_PATTERN` or old skill-name references.
- **Verify:** `ruby -ryaml -e '%w[harden-boundaries simplify-code].each{|s| m=File.read("skills/#{s}/SKILL.md").match(/\A---\n(.*?)\n---/m); abort unless YAML.safe_load(m[1])["name"]==s}' && grep -q "MUST KILL" skills/simplify-code/SKILL.md && echo OK` -> `OK`
- **Commit:** no commit yet

### Task 6: Replace `trim-test-bloat` → `simplify-tests`
- **Scope:** S (1 new file replacing 1 old file)
- **Depends on:** Task 1
- **Read first:** `skills/trim-test-bloat/SKILL.md`, `skills/review-against-plan/SKILL.md`, `docs/spec-tidy-phase-architecture.md`
- **Files:**
  - Create `skills/simplify-tests/SKILL.md`; remove `skills/trim-test-bloat/`
- **Acceptance criteria:**
  - [ ] `skills/simplify-tests/SKILL.md` focuses strictly on pure behavioral-contract judgment on live test files (leaving factual dead fixtures/orphaned-internal tests/exact duplicates to `prune-dead-code`), preserves the two-edit heuristic (break behavior vs. change internals), contract vs. non-contract error distinction, equivalence-class collapsing, and non-vacuity check.
  - [ ] Includes an inline fresh-context read-only audit pass over production public interfaces + tests (plain-English instruction like `review-against-plan`, no dedicated `agents/` file) and explicitly forbids editing production code (flags orphaned `@internal` test seams or missing prod boundary seams open instead).
  - [ ] Passes strict YAML parsing and contains zero `TOOL_PATTERN` or old skill-name references.
- **Verify:** `ruby -ryaml -e 'm=File.read("skills/simplify-tests/SKILL.md").match(/\A---\n(.*?)\n---/m); abort unless YAML.safe_load(m[1])["name"]=="simplify-tests"' && echo OK` -> `OK`
- **Commit:** no commit yet

### Checkpoint: After Tasks 4–6
- [ ] `skills/` contains exactly 25 skills including all 8 new/updated Tidy skills and zero of the 6 removed skill folders.
- [ ] Zero rule overlap verified across all 8 Tidy skills (commented-out code only in `unslop-comments`/`comment-hater`, guardrail encoding only in `encode-guardrails`, factual dead code only in `prune-dead-code`, behavioral test-contract auditing only in `simplify-tests`).

### Task 7: Wire `commands-source/tidy.toml`, regenerate wrappers, and update `status.py`
- **Scope:** M (2 edited files + 3 generated wrappers)
- **Depends on:** Tasks 2–6
- **Read first:** `commands-source/tidy.toml`, `skills/check-install/scripts/status.py`, `CONTRIBUTING.md`
- **Files:**
  - Edit `commands-source/tidy.toml`
  - Regenerate `.claude/commands/tidy.md`, `.opencode/commands/tidy.md`, `.antigravity/commands/tidy/SKILL.md` via `bash scripts/sync-commands.sh`
  - Edit `skills/check-install/scripts/status.py`
- **Acceptance criteria:**
  - [ ] `commands-source/tidy.toml` lists all 8 flat skills in ascending inference order (`unslop-comments`, `unslop-human-docs`, `prune-dead-code`, `unslop-agent-docs`, `harden-boundaries`, `encode-guardrails`, `simplify-code`, `simplify-tests`), keeps the prompt `<= 25` lines, notes parallel prose surfaces and batched handoffs (zero double-runs), and passes `bash scripts/sync-commands.sh --check`.
  - [ ] `skills/check-install/scripts/status.py` updates `OUR_SKILLS` to match the 25 current skills in `skills/` and adds `code-simplification`, `no-comments`, `no-prose`, `tighten-boundaries-and-types`, `trim-test-bloat`, and `unslop` to `RETIRED_SKILLS`.
  - [ ] `python3 skills/check-install/scripts/status.py` exits `0` and prints valid JSON.
- **Verify:** `bash scripts/sync-commands.sh && bash scripts/sync-commands.sh --check && python3 skills/check-install/scripts/status.py | python3 -m json.tool >/dev/null && echo OK` -> `OK`
- **Commit:** no commit yet

### Task 8: Update `magus`, `README.md`, `AGENTS.md`, and `references/definition-of-done.md`
- **Scope:** M (4 edited files + 1 synced reference)
- **Depends on:** Task 7
- **Read first:** `skills/magus/SKILL.md`, `README.md`, `AGENTS.md`, `references/definition-of-done.md`
- **Files:**
  - Edit `skills/magus/SKILL.md`
  - Edit `README.md`
  - Edit `AGENTS.md`
  - Edit `references/definition-of-done.md`
  - Regenerate `skills/shipping-and-launch/references/shared/definition-of-done.md` via `bash scripts/sync-references.sh`
- **Acceptance criteria:**
  - [ ] `skills/magus/SKILL.md` routes all 8 new Tidy skills under `/tidy` and updates standalone examples (`unslop-comments`, `unslop-human-docs`, `quiz`).
  - [ ] `README.md` and `AGENTS.md` reflect the 8 inference-tiered Tidy skills, `agents/comment-hater.md` ↔ `skills/unslop-comments/references/comment-hater.md`, and updated quick-start `--skill` example.
  - [ ] `references/definition-of-done.md` replaces `code-simplification` with `simplify-code` and `bash scripts/sync-references.sh --check` exits `0`.
- **Verify:** `bash scripts/sync-references.sh && bash scripts/sync-references.sh --check && echo OK` -> `OK`
- **Commit:** no commit yet

### Task 9: Update `docs/` guides and `docs/framework-architecture.html`
- **Scope:** M (4 files)
- **Depends on:** Task 8
- **Read first:** `docs/getting-started.md`, `docs/cursor-setup.md`, `docs/opencode-setup.md`, `docs/framework-architecture.html`
- **Files:** `docs/getting-started.md`, `docs/cursor-setup.md`, `docs/opencode-setup.md`, `docs/framework-architecture.html`
- **Acceptance criteria:**
  - [ ] `docs/getting-started.md`, `docs/cursor-setup.md`, and `docs/opencode-setup.md` list the 8 new Tidy skills and `comment-hater` subagent with updated `--skill` / `/name` examples.
  - [ ] `docs/framework-architecture.html` updates version badges/labels to `v0.4.0`, replaces `comment-sicko` with `comment-hater`, updates `skills/unslop-comments/references/comment-hater.md`, and updates the `/tidy` skill list and descriptions to the 8 inference-tiered skills.
  - [ ] Zero references to the 6 removed skill names, `comment-sicko`, or `0.3.0` remain in `docs/` outside `docs/seeds/`, `docs/spec-tidy-phase-architecture.md`, and `docs/plan-tidy-phase-architecture.md`.
- **Verify:** `! grep -rnE "no-comments|no-prose|tighten-boundaries-and-types|code-simplification|trim-test-bloat|comment-sicko|Comment Sicko|0\.3\.0|\`unslop\`|\"unslop\"" docs/getting-started.md docs/cursor-setup.md docs/opencode-setup.md docs/framework-architecture.html && echo OK` -> `OK`
- **Commit:** no commit yet

### Task 10: Bump all 6 manifests to `0.4.0`, update `keywords`, and run full validation
- **Scope:** M (6 tiny JSON manifests — kept atomic so uniform-version check passes)
- **Depends on:** Tasks 1–9
- **Read first:** `package.json`, `plugin.json`, `.antigravity-plugin/plugin.json`, `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`, `.cursor-plugin/plugin.json`
- **Files:** `package.json`, `plugin.json`, `.antigravity-plugin/plugin.json`, `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`, `.cursor-plugin/plugin.json`
- **Acceptance criteria:**
  - [ ] All 6 manifests are at `"version": "0.4.0"` and valid JSON; the 4 manifests with skill keywords replace `"no-comments", "unslop"` with `"unslop-comments", "unslop-human-docs"`.
  - [ ] `bash scripts/validate.sh` exits `0` (`ok: 25 skills, ...`) AND negative test on `skills/unslop-comments/references/comment-hater.md` (1-char edit) causes `bash scripts/validate.sh` to exit non-zero before reverting.
  - [ ] Repo-wide dangling-reference grep finds zero hits outside `skills/check-install/scripts/status.py` (`RETIRED_SKILLS`), `docs/seeds/`, `docs/spec-tidy-phase-architecture.md`, `docs/plan-tidy-phase-architecture.md`, and `research/`.
- **Verify:** `bash scripts/validate.sh` -> `ok: 25 skills, phase commands (sources and wrappers in sync), shared references, wrappers, README, magus routing, manifests, paths, top level`
- **Commit:** `feat(tidy): re-architect /tidy into 8 inference-tiered skills and comment-hater (v0.4.0)` (never push)

### Checkpoint: Final Verification (After Tasks 7–10)
- [ ] `bash scripts/validate.sh` passes cleanly with 25 skills and version `0.4.0`.
- [ ] Negative agent-sync test proven to fail on mismatch and reverted cleanly.
- [ ] `python3 skills/check-install/scripts/status.py` outputs valid JSON with all 8 Tidy skills in `OUR_SKILLS` and all 6 retired skills in `RETIRED_SKILLS`.
- [ ] Zero-overlap and zero-dangling-reference audits pass across the repo.

## Acceptance checks

1. **Full repo validation:**
   ```sh
   bash scripts/validate.sh
   ```
   Expected output: `ok: 25 skills, phase commands (sources and wrappers in sync), shared references, wrappers, README, magus routing, manifests, paths, top level` (exit `0`).

2. **Prompt length check on `commands-source/tidy.toml` (`<= 25` lines):**
   ```sh
   python3 -c 'import tomllib; p=tomllib.load(open("commands-source/tidy.toml","rb"))["prompt"].strip("\n").splitlines(); print(len(p)); assert len(p)<=25'
   ```
   Expected output: integer `<= 25` (exit `0`).

3. **Byte-for-byte agent sync check + negative test:**
   ```sh
   cmp -s agents/comment-hater.md skills/unslop-comments/references/comment-hater.md && echo "SYNC_OK"
   ```
   Expected output: `SYNC_OK` (exit `0`). Temporarily append a character to `skills/unslop-comments/references/comment-hater.md`, run `bash scripts/validate.sh` (must exit `1` citing out-of-date `comment-hater.md`), then restore the file and confirm `bash scripts/validate.sh` exits `0`.

4. **Install checker smoke test:**
   ```sh
   python3 skills/check-install/scripts/status.py | python3 -m json.tool >/dev/null && echo "JSON_OK"
   ```
   Expected output: `JSON_OK` (exit `0`), with all 8 Tidy skills in `OUR_SKILLS` and all 6 renamed skills in `RETIRED_SKILLS`.

5. **Zero-dangling-reference audit:**
   ```sh
   grep -rnE "no-comments|no-prose|tighten-boundaries-and-types|code-simplification|trim-test-bloat|comment-sicko|Comment Sicko|0\.3\.0" \
     --exclude-dir=.git --exclude-dir=seeds --exclude-dir=research \
     --exclude="status.py" --exclude="spec-tidy-phase-architecture.md" --exclude="plan-tidy-phase-architecture.md" .
   ```
   Expected output: empty (exit `1` from grep, zero matches). Also check `grep -rnE '["\`]unslop["\`]'` on the same set for zero standalone `unslop` references.
