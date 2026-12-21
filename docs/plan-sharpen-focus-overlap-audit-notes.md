# Notes: sharpen-focus overlap audit

Plan: `docs/plan-sharpen-focus-overlap-audit.md`
Scope for this run: Tasks 1 and 2 only; stop at the approval gate after Task 2.

## Progress

- Task 1 — commit `7d5c41d` `docs: record overlap-audit comparison snapshot`: recorded `pi list` verbatim, bounded-set accounting, candidate snapshots, and the Success Criterion 4 checklist in `docs/overlap-audit.md`.
  - Task 1 acceptance check output: `0` (grep "pi list" and "Inclusion predicate" passed; no other tracked file changed).
- Task 2 — commit `2ee2f80` `docs: add overlap-audit disposition map`: added the 26-skill + 3-agent item disposition table and 8-phase disposition table to `docs/overlap-audit.md`; all `Approved` cells left blank, and the five Success Criterion 4 hypotheses recorded in evidence rows. Hard stop reached after Task 2; Task 3 not started.
- Task 3 — commit `06d246a` `docs: record overlap-audit approval`: recorded Tyler's approved final dispositions in `docs/overlap-audit.md` (harden-boundaries, simplify-code, unslop-comments COMPLEMENT `pi-subagents`; eli5 and make-pages REPLACE `visual-explainer`; `/tidy` REWRITE via `pi-subagents`), leaving all other rows blank/unapproved. Decision 3 contradiction check: `grep -RIn -E '\b(eli5|make-pages)\b' prompts` returned no matches, so no surviving KEEP prompt invokes a removed skill; no contradiction.
- Task 4 — commit `9c09e61` `refactor(phases): apply approved phase dispositions`: rewrote `prompts/tidy.md` to use `pi-subagents` parallel-cleanup as a fresh-context generic deslop/verbosity pass feeding `unslop-comments` and `simplify-code`, while retaining the eight skills in Low/Medium/High inference order; validation passed with 26 skills.
- Task 5 — commits `5a984bb` `refactor(skills): apply approved overlap dispositions` and `0f88da9` `refactor(skills): apply approved overlap dispositions`: deleted `skills/eli5` and `skills/make-pages`; tightened `harden-boundaries`, `simplify-code`, `unslop-comments` to complement `pi-subagents`; updated live `make-pages` references in `buy-in-doc`, `write-plan`, `find-unknowns/references/techniques.md`; recorded measured line savings in `docs/overlap-audit.md` (`harden-boundaries` 6 (61→55), `simplify-code` 1 (74→73), `unslop-comments` 2 (67→65), `eli5` 43 (43→0), `make-pages` 61 (61→0); untouched pending rows set to 0). Validation passed with 24 skills.
- Task 6 — commit `72faa5a` `docs: update README and getting-started after audit`: removed eli5/make-pages references and counts, documented parallel-cleanup in `/tidy`, noted `pi-subagents` use by `/tidy`, added optional `visual-explainer` install note, updated Tidy skill descriptions, and kept gallery note scoped to `quiz`.
- Task 7 — commit `429a73b` `chore: bump version to 0.7.0`: bumped `package.json` version from 0.6.0 to 0.7.0.
- Task 8 — commit `06811a1` `docs: update framework architecture index after audit`: updated HTML version badge/title to v0.7.0, skill count to 24, non-lifecycle count to 2, filter labels/counts, removed eli5/make-pages SKILL entries, and aligned harden-boundaries/simplify-code descriptions.
- Task 9 — commit `39582eb` `chore: fix post-audit drift`: updated `CONTRIBUTING.md` to drop the removed eli5/make-pages Understand/out-of-band reference; final acceptance checks 1–7 pass.

## Deviations

- Tyler's explicit approval changed `eli5` and `make-pages` to REPLACE `visual-explainer` (from the map's earlier draft COMPLEMENT/WRAP evidence); recorded in Task 3 as approved. No DECISION-CHANGING deviations.
- Task 6 added an optional `visual-explainer` install line and `/tidy` parallel-cleanup notes to README/getting-started, matching the approved REPLACE/REWRITE dispositions and plan Task 6's install/optional-tool note requirement.
- `CONTRIBUTING.md` drift was fixed in Task 9's final drift sweep rather than Task 6, following the plan's Task 9 scope.
- No candidate tools were installed. Notes/plan files remain untracked; no push performed.

## Acceptance checks

### Task 1

Command:
```sh
bash -c 'grep -q "pi list" docs/overlap-audit.md && grep -q "Inclusion predicate" docs/overlap-audit.md && git diff --name-only HEAD | grep -v "^docs/overlap-audit.md$" | wc -l'
```

Output:
```text
0
```

### Task 2

Command (exact Task 2 verification script):
```sh
for s in skills/*/; do n=${s%/}; n=${n##*/}; grep -q "^| \`$n\` " docs/overlap-audit.md || echo "missing skill row: $n"; done
for a in agents/*.md; do n=${a##*/}; n=${n%.md}; grep -q "^| \`$n\` " docs/overlap-audit.md || echo "missing agent row: $n"; done
for p in prompts/*.md; do n=${p##*/}; n=${n%.md}; grep -q "^| \`/$n\` " docs/overlap-audit.md || echo "missing phase row: $n"; done
grep -n 'TBD' docs/overlap-audit.md
git diff --name-only HEAD | grep -v '^docs/overlap-audit.md$'
```

Output: no output (empty) for missing rows, `TBD`, and changed files outside `docs/overlap-audit.md`.

Validation:
```sh
bash scripts/validate.sh
```

Output:
```text
ok: 26 skills, phase prompts, agents, shared references, README, package.json, top level
```

### Final acceptance checks (Task 9)

Command:
```sh
bash scripts/sync-references.sh --check && bash scripts/validate.sh
```

Output:
```text
ok: 24 skills, phase prompts, agents, shared references, README, package.json, top level
```

Additional checks 3–7 and active stale-reference sweep output:
```text
=== check 3 lifecycle skill parity
(no output)
=== check 4 map completeness (missing/TBD)
(no output)
=== check 5 stale refs
(no output)
=== check 6 phase parity and HTML counts
counts: skills=24 agents=3 phases=8
=== check 7 version
version=0.7.0
=== extra active stale refs incl CONTRIBUTING/AGENTS
none
```

All commands exited 0; `scripts/sync-references.sh --check` and `scripts/validate.sh` both succeeded.
