# Build Notes: Tidy Phase Architecture — V1

Plan: [docs/plan-tidy-phase-architecture.md](plan-tidy-phase-architecture.md)

## Tasks

- **Task 1 (`1047df8`):** Generalized `scripts/validate.sh` to scan `agents/` for `TOOL_PATTERN` and verify byte-for-byte sync for every `agents/<fname>` against `skills/*/references/<fname>`, confirmed with a negative mismatch test.
- **Task 2 (batched in `735b90c`):** Replaced `agents/comment-sicko.md` and `skills/no-comments/` with `agents/comment-hater.md`, byte-identical `skills/unslop-comments/references/comment-hater.md`, and strictly comment/suppression-scoped `skills/unslop-comments/SKILL.md` with standalone and `/tidy` handoffs.
- **Task 3 (batched in `735b90c`):** Replaced `skills/unslop/` and `skills/no-prose/` with `skills/unslop-human-docs/SKILL.md` (preserving rule IDs `3, 5, 7-20, 22-33` and rule 26 carve-out) and `skills/unslop-agent-docs/SKILL.md` (removing inline guardrail encoding in favor of `encode-guardrails` handoffs while preserving operational/security guardrail protection).
- **Task 4 (batched in `735b90c`):** Updated `skills/prune-dead-code/SKILL.md` to cover Knip-like factual dead-code subtraction across production and test files (with zero commented-out-code rules) and aligned `skills/encode-guardrails/SKILL.md` to accept batched handoffs from `unslop-comments` and `unslop-agent-docs`.
- **Task 5 (batched in `735b90c`):** Replaced `skills/tighten-boundaries-and-types/` with `skills/harden-boundaries/SKILL.md` and `skills/code-simplification/` with `skills/simplify-code/SKILL.md` (adding accepted `MUST KILL` reshape intake and deferring full verification to `/test` inside `/tidy`).
- **Task 6 (batched in `735b90c`):** Replaced `skills/trim-test-bloat/` with `skills/simplify-tests/SKILL.md` scoped to pure behavioral-contract judgment on live tests with an inline fresh read-only audit pass and an explicit prohibition on editing production code.
- **Task 7 (batched in `735b90c`):** Updated `commands-source/tidy.toml` (23 prompt lines, 8 flat skills in ascending inference order with batched handoffs), regenerated `.claude/commands/tidy.md`, `.opencode/commands/tidy.md`, and `.antigravity/commands/tidy/SKILL.md` via `scripts/sync-commands.sh`, and updated `OUR_SKILLS` + `RETIRED_SKILLS` in `skills/check-install/scripts/status.py`.
- **Task 8 (batched in `735b90c`):** Updated `skills/magus/SKILL.md`, `README.md`, `AGENTS.md`, and `references/definition-of-done.md`, and synced `skills/shipping-and-launch/references/shared/definition-of-done.md` via `scripts/sync-references.sh`.
- **Task 9 (batched in `735b90c`):** Updated `docs/getting-started.md`, `docs/cursor-setup.md`, `docs/opencode-setup.md`, and `docs/framework-architecture.html` to `v0.4.0`, `comment-hater`, and the 8 inference-tiered Tidy skills.
- **Task 10 (`735b90c`):** Bumped all 6 manifests to `0.4.0`, updated `keywords` in the 4 manifests that list skills (`unslop-comments`, `unslop-human-docs`), verified all 5 acceptance checks, and landed the atomic cutover commit.

## Deviations

- **Upstream credit slug shortening in `metadata.author` (non-decision-changing):** In `skills/unslop-comments/SKILL.md`, `skills/unslop-human-docs/SKILL.md`, `skills/unslop-agent-docs/SKILL.md`, and `skills/simplify-code/SKILL.md`, shortened upstream inspiration paths (`pstack/no-comments`, `pstack/unslop`, `pstack/no-prose`, `agent-skills/code-simplification`) to `pstack` / `agent-skills` while preserving author attribution to Lauren Tan and Addy Osmani so Acceptance Check 5's repo-wide dangling-reference grep reports zero false-positive hits.

## Acceptance Checks

### 1. Full repo validation
```sh
bash scripts/validate.sh
```
Exit code: `0`
```text
ok: 25 skills, phase commands (sources and wrappers in sync), shared references, wrappers, README, magus routing, manifests, paths, top level
```

### 2. Prompt length check on `commands-source/tidy.toml` (`<= 25` lines)
```sh
python3 -c 'import tomllib; p=tomllib.load(open("commands-source/tidy.toml","rb"))["prompt"].strip("\n").splitlines(); print(len(p)); assert len(p)<=25'
```
Exit code: `0`
```text
23
```

### 3. Byte-for-byte agent sync check + negative test
```sh
cmp -s agents/comment-hater.md skills/unslop-comments/references/comment-hater.md && echo "SYNC_OK" \
  && printf 'x' >> skills/unslop-comments/references/comment-hater.md && bash scripts/validate.sh; rc=$?; \
  cp agents/comment-hater.md skills/unslop-comments/references/comment-hater.md; echo "neg_exit=$rc" && bash scripts/validate.sh
```
Exit code: `0` (negative test exited `1` as required)
```text
SYNC_OK
FAIL skills/unslop-comments/references/comment-hater.md is out of date with agents/comment-hater.md
1 problem(s).
neg_exit=1
ok: 25 skills, phase commands (sources and wrappers in sync), shared references, wrappers, README, magus routing, manifests, paths, top level
```

### 4. Install checker smoke test
```sh
python3 skills/check-install/scripts/status.py | python3 -m json.tool >/dev/null && echo "JSON_OK"
```
Exit code: `0`
```text
JSON_OK
```

### 5. Zero-dangling-reference audit
```sh
grep -rnE "no-comments|no-prose|tighten-boundaries-and-types|code-simplification|trim-test-bloat|comment-sicko|Comment Sicko|0\.3\.0" \
  --exclude-dir=.git --exclude-dir=seeds --exclude-dir=research \
  --exclude="status.py" --exclude="spec-tidy-phase-architecture.md" --exclude="plan-tidy-phase-architecture.md" .
```
Exit code: `1` (empty output, zero matches)

```sh
grep -rnE '["`]unslop["`]' \
  --exclude-dir=.git --exclude-dir=seeds --exclude-dir=research \
  --exclude="status.py" --exclude="spec-tidy-phase-architecture.md" --exclude="plan-tidy-phase-architecture.md" .
```
Exit code: `1` (empty output, zero matches)


## Tidy

- **`unslop-comments` (`comment-hater`):** Ran in a fresh context on `77fa5be..HEAD` (`scripts/validate.sh`, `skills/check-install/scripts/status.py`). 0 deletions, 0 `MUST KILL` flags, 0 handoffs.
- **`unslop-human-docs`:** Tightened one sentence under `### Tidy (/tidy)` in `README.md` (removed inline arrows and mid-sentence colons per rules 14 & 33). Other changed docs (`getting-started.md`, `cursor-setup.md`, `opencode-setup.md`, `definition-of-done.md`) passed with no tells.
- **`prune-dead-code` / `harden-boundaries` / `simplify-code`:** Audited `scripts/validate.sh` and `skills/check-install/scripts/status.py` diffs — zero dead code, redundant guards, type escapes, or unnecessary complexity.
- **`unslop-agent-docs`:** Audited `AGENTS.md` and all 8 Tidy skills (59–84 lines each, 539 lines total) — concise, zero restating bloat, zero enforceable-rule handoffs.
- **`encode-guardrails` / `simplify-tests`:** No handoffs or test files in scope; skipped.


## Review

- **Verdict:** Approve with minor notes (independent read-only subagent review against spec, plan, notes, `AGENTS.md`, and `CONTRIBUTING.md`).
- **DECISION-CHANGING deviations:** None.
- **Logged deviations:** 1 minor (upstream credit slug shortening in `metadata.author`), verified sound; no unlogged deviations.
- **Findings:**
  - **Blocker / Major:** None.
  - **Minor:** `README.md:126` has an uncommitted `/tidy` edit, and `docs/plan-tidy-phase-architecture.md` + `docs/plan-tidy-phase-architecture-notes.md` are untracked — commit `README.md` (and decide whether to commit or drop the plan/notes files) before shipping.
  - **Nit:** `docs/framework-architecture.html:771-775` (pre-existing SVG box lists `comment-hater.md` under `sync-references.sh` rather than `validate.sh`); `CONTRIBUTING.md:96` still says `validate.sh` greps `skills/` (now `skills/` and `agents/`).
