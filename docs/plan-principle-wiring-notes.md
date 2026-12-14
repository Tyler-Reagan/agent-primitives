# Notes: Principle wiring and phase contracts — V1

Plan: docs/plan-principle-wiring.md. Each task's hash is recorded in a later commit (a commit
cannot name its own hash).

## Steps

- Task 1: `afd958a` Plan agent gets six `docs/` edit rules; instructions, comment, denial message, `AGENTS.md`, and `docs/opencode-setup.md` name both places.
- Task 2: `de917fb` `CONTRIBUTING`, `getting-started`, `README`, `quiz`, `buy-in-doc` say seeds/specs/plans live in `docs/`, pages in `agent-pages/`.
- Task 3: `4d36746` `magus` routing table loses the Spine skills column, Tidy conditional rows go, new Skill index section.
- Task 4: `40b458d` Input/Output/Stop/`magus` contract block at the top of the spec, plan, build prompts; `magus` added to their `skills`; wrappers synced.
- Task 5: `7df0d10` Contract blocks for tidy, test, review, ship; tidy's `Scope:` line became its `Input:` line; `magus` added to their `skills`; wrappers synced.
- Task 6: `f160102` New `commands-source/ideate.toml` (plan mode); `ideate` added to the phase lists in both scripts; `magus` routes raw ideas to `/ideate` and drops the seed trigger rows; README lists `/ideate`; three wrappers generated.
- Task 7: `f1dce77` `AGENTS.md`, `CONTRIBUTING.md`, `docs/opencode-setup.md`, `docs/getting-started.md` name `/ideate` first and count eight phases.
- Task 8: `845117e` `LICENSE.md` plus four adapted leaves (boundary, type system, subtract, migrate callers) in `skills/magus/references/principles/`, copied from the local pstack checkout.
- Task 9: `fe53431` Five more adapted leaves (test behavior, reader load, encode lessons, laziness, prove it works); ten files in the folder.
- Task 10: `b29c281` `magus` gains the nine-row Principles index, floor markers on rules 5 and 8, rule 9, the no-bypass sentence, the cited one-file routing row, a Red Flag, and a Verification item.
- Task 11: `dc0c53a` `tidy.toml` cites the seven Tidy principles at six steps; the report line asks for the principles that changed a decision, or none; wrappers synced.
- Task 12: `e9d2afb` `validate.sh` resolve check: parses the magus Principles table; fails on a missing file, an unlisted leaf, a leaf without "Lauren Tan", and a cited name not in the index (magus and `commands-source/*.toml`).
- Task 13: `46ac986` Every manifest at 0.3.0; each description names `/ideate`; `"ideate"` precedes `"spec"` in the four keyword lists that name the phases (`package.json` and `.claude-plugin/plugin.json` have none).

## Deviations

- Task 1: `bun build` writes its outfile under the session scratchpad
  (`/tmp/claude-0/s/730573371686/scratchpad/plugin-check.js`) instead of `/tmp/plugin-check.js`,
  as the environment requires. Same command otherwise.
- Task 1: the plugin comment says "the plan-mode phase commands" instead of naming `/spec` and
  `/plan`, so it stays true once `/ideate` (Task 6) also runs on the Plan agent.
- Task 5: `ship.toml` step 4 ("Merging, tagging, and deploying stay the user's call.") now repeats
  the new `Stop:` line. The plan only adds the block, so step 4 stays as it was.
- Task 6: the README's ASCII lifecycle diagram (lines 5-14) still starts at SPEC. The plan's
  README changes do not name it, so it stays as it was.
- Task 7: also fixed the lists of Plan-agent commands, which are stale now that `/ideate` has
  `plan-mode = true`: `AGENTS.md` (plugin invariant), `docs/opencode-setup.md:17` and `:72`, and
  `README.md:71` ("used by `/spec` and `/plan`"). `README.md` is not in Task 7's file list.
  `CONTRIBUTING.md`'s `phase` field table also gains `Ideate`. The ASCII diagram in
  `docs/getting-started.md` stays as it was (as in the README, Task 6); its numbered list is
  unchanged, and the Ideate paragraph below it names `/ideate` instead.
- Checkpoint B lists Acceptance checks 3-6, but check 5 (`spine skills directly` gone) can only
  pass after Task 10, which removes that sentence. At Checkpoint B, check 5 printed the line, as
  the plan's task order implies; it was re-run after Task 10.
- Task 9: the Verify command `grep -liE "..." skills/magus/references/principles/` has no `-r`,
  so grep prints "Is a directory" and exits 2 without searching. It was also run with `-r` (as in
  Acceptance check 8): no output, exit 1 (no match). Both outputs are below.
- Task 10: the Principles intro ends "Cite principles in this form, with names exactly as below."
  but shows no form, and writing the literal form would trip the Task 12 resolve check (the
  plan's Medium risk). Added one sentence, "Rules 5 and 8 show the form.", which points at the
  real citations instead of writing the literal.
- Task 12: the `ok:` line now says "magus routing and principles" so it names the new check.
  It still starts `ok: 25 skills, ...`, as Acceptance check 1 expects.
- Acceptance check 14 / Checkpoint C: `git diff --stat origin/main -- skills/` shortens long paths
  to `.../references/principles/...`, so `grep -v "skills/magus/"` lets the nine principle files
  through. Re-run with `--stat=200` and with `--name-only`: only `skills/buy-in-doc/SKILL.md`
  and `skills/quiz/SKILL.md` (plus the summary line). Both outputs are below.
- Version bump: the spec lists "Bumping the version" under "Ask first". The approved plan settles
  it (Decision 8, 0.3.0), so Task 13 bumped it as the plan says.

## Task checks

### Task 1

```
$ grep -cE 'resource: "(\*/)?docs/(seeds/\*|spec-\*\.md|plan-\*\.md)"' opencode-plugin/index.ts
6
$ bun build opencode-plugin/index.ts --target=bun --external '@opencode/plugin' --outfile /tmp/claude-0/s/730573371686/scratchpad/plugin-check.js; echo exit=$?
Bundled 1 module in 15ms

  plugin-check.js  6.10 KB  (entry point)

exit=0
$ LANG=C.UTF-8 LC_ALL=C.UTF-8 bash scripts/validate.sh; echo exit=$?
ok: 25 skills, phase commands (sources and wrappers in sync), shared references, wrappers, README, magus routing, manifests, paths, top level
exit=0
```

### Task 2

```
$ grep -rniE "plans?[a-z ]* live in .*agent-pages|the plan in .*agent-pages" README.md CONTRIBUTING.md docs skills opencode-plugin | grep -v principle-wiring
(no output)
$ LANG=C.UTF-8 LC_ALL=C.UTF-8 bash scripts/validate.sh; echo exit=$?
ok: 25 skills, phase commands (sources and wrappers in sync), shared references, wrappers, README, magus routing, manifests, paths, top level
exit=0
```

### Checkpoint A

```
$ grep -cE 'resource: "(\*/)?docs/(seeds/\*|spec-\*\.md|plan-\*\.md)"' opencode-plugin/index.ts
6
$ bun build ... --outfile /tmp/claude-0/s/730573371686/scratchpad/plugin-check.js >/dev/null; echo build-exit=$?
build-exit=0
$ grep -rniE "plans?[a-z ]* live in .*agent-pages|the plan in .*agent-pages" README.md CONTRIBUTING.md docs skills opencode-plugin | grep -v principle-wiring
(no output)
validate.sh: ok (run before the Task 2 commit, see Task 2)
```

### Task 3

```
$ python3 -c "import tomllib,glob,re;m=open('skills/magus/SKILL.md').read();[print(f,s) for f in glob.glob('commands-source/*.toml') for s in tomllib.load(open(f,'rb'))['skills'] if s!='magus' and not re.search(...)]"
(no output)
$ grep -c "Tidy (conditional)" skills/magus/SKILL.md
0
$ LANG=C.UTF-8 LC_ALL=C.UTF-8 bash scripts/validate.sh; echo exit=$?
ok: 25 skills, phase commands (sources and wrappers in sync), shared references, wrappers, README, magus routing, manifests, paths, top level
exit=0
```

### Task 4

```
$ for f in commands-source/{spec,plan,build}.toml; do for k in Input Output Stop; do grep -q "^$k:" $f || echo "$f $k"; done; grep -qF '`magus`' $f || echo "$f magus"; done
(no output)
$ bash scripts/sync-commands.sh --check; echo check=$?
check=0
$ LANG=C.UTF-8 LC_ALL=C.UTF-8 bash scripts/validate.sh; echo exit=$?
ok: 25 skills, phase commands (sources and wrappers in sync), shared references, wrappers, README, magus routing, manifests, paths, top level
exit=0
```

### Task 5

```
$ for f in commands-source/{tidy,test,review,ship}.toml; do for k in Input Output Stop; do grep -q "^$k:" $f || echo "$f $k"; done; grep -qF '`magus`' $f || echo "$f magus"; done
(no output)
$ grep -c "^Scope:" commands-source/tidy.toml
0
$ bash scripts/sync-commands.sh --check; echo check=$?
check=0
$ LANG=C.UTF-8 LC_ALL=C.UTF-8 bash scripts/validate.sh; echo exit=$?
ok: 25 skills, phase commands (sources and wrappers in sync), shared references, wrappers, README, magus routing, manifests, paths, top level
exit=0
```

### Task 6

```
$ ls .claude/commands/ideate.md .opencode/commands/ideate.md .antigravity/commands/ideate/SKILL.md
.antigravity/commands/ideate/SKILL.md
.claude/commands/ideate.md
.opencode/commands/ideate.md
$ grep -c "^agent: plan" .opencode/commands/ideate.md
1
$ bash scripts/sync-commands.sh --check; echo check=$?
check=0
$ LANG=C.UTF-8 LC_ALL=C.UTF-8 bash scripts/validate.sh; echo exit=$?
ok: 25 skills, phase commands (sources and wrappers in sync), shared references, wrappers, README, magus routing, manifests, paths, top level
exit=0
```

### Task 7

```
$ grep -c "ideate" AGENTS.md CONTRIBUTING.md docs/opencode-setup.md docs/getting-started.md
AGENTS.md:2
CONTRIBUTING.md:1
docs/opencode-setup.md:4
docs/getting-started.md:1
$ grep -rniE "seven|7 slash" README.md AGENTS.md CONTRIBUTING.md docs/*.md | grep -v principle-wiring
(no output)
$ LANG=C.UTF-8 LC_ALL=C.UTF-8 bash scripts/validate.sh; echo exit=$?
ok: 25 skills, phase commands (sources and wrappers in sync), shared references, wrappers, README, magus routing, manifests, paths, top level
exit=0
```

### Checkpoint B

```
$ LANG=C.UTF-8 LC_ALL=C.UTF-8 bash scripts/validate.sh; echo exit=$?
ok: 25 skills, phase commands (sources and wrappers in sync), shared references, wrappers, README, magus routing, manifests, paths, top level
exit=0
$ bash scripts/sync-commands.sh --check; echo check=$?
check=0
AC3: $ ls commands-source | wc -l
8
AC3: $ grep -F '`/ideate' README.md
8 slash commands grouped into three meta-phases: **Create** (`/ideate`, `/spec`, `/plan`, `/build`), ...
| Create     | Capture an idea           | `/ideate` | Capture a seed, then plant it (plan mode)                                      |
... the Plan agent (used by `/ideate`, `/spec`, and `/plan`) write both; ...
### Ideate (`/ideate`) - Capture and plant seeds
AC4: (no output)
AC5: $ grep -n "spine skills directly" skills/magus/SKILL.md
59:Phase commands are user-invoked; recommend the command when the user should steer the phase switch, or invoke the spine skills directly when continuing in-turn. When unsure, start at Spec (`/spec` / `write-spec`).
     (expected until Task 10; see Deviations)
AC6: $ grep -cE "\| (trim-test-bloat|unslop|no-prose|encode-guardrails|collect-seed|plant-seed) \|" skills/magus/SKILL.md
0
AC6: $ grep -c "when tests were added" commands-source/tidy.toml
1
```

### Task 8

```
$ ls skills/magus/references/principles/ | wc -l
5
$ grep -L "Lauren Tan" skills/magus/references/principles/*.md
(no output)
$ grep -rl "typescript-best-practices\|^---" skills/magus/references/principles/
(no output)
$ LANG=C.UTF-8 LC_ALL=C.UTF-8 bash scripts/validate.sh; echo exit=$?
ok: 25 skills, phase commands (sources and wrappers in sync), shared references, wrappers, README, magus routing, manifests, paths, top level
exit=0
```

### Task 9

```
$ ls skills/magus/references/principles/ | wc -l
10
$ grep -L "Lauren Tan" skills/magus/references/principles/*.md
(no output)
$ grep -liE "subagent|swarm|worker|unattended|fan.?out" skills/magus/references/principles/; echo "exit=$?"
grep: skills/magus/references/principles/: Is a directory
exit=2
$ grep -rliE "subagent|swarm|worker|unattended|fan.?out" skills/magus/references/principles/; echo "r-exit=$?"
r-exit=1
$ LANG=C.UTF-8 LC_ALL=C.UTF-8 bash scripts/validate.sh; echo exit=$?
ok: 25 skills, phase commands (sources and wrappers in sync), shared references, wrappers, README, magus routing, manifests, paths, top level
exit=0
```

### Task 10

```
$ grep -c "^| .* | \`references/principles/" skills/magus/SKILL.md
9
$ grep -n "spine skills directly" skills/magus/SKILL.md
(no output)
$ grep -c "disable-model-invocation" skills/magus/SKILL.md
0
$ wc -l < skills/magus/SKILL.md
132
$ for f in $(grep -o '`references/principles/[^`]*`' skills/magus/SKILL.md | tr -d '`'); do test -f skills/magus/$f || echo "missing $f"; done
(no output)
$ LANG=C.UTF-8 LC_ALL=C.UTF-8 bash scripts/validate.sh; echo exit=$?
ok: 25 skills, phase commands (sources and wrappers in sync), shared references, wrappers, README, magus routing, manifests, paths, top level
exit=0
```

### Task 11

```
$ for p in "Subtract Before You Add" "Migrate Callers Then Delete Legacy APIs" "Boundary Discipline" "Type System Discipline" "Minimize Reader Load" "Test Behavior, Not Implementation" "Encode Lessons in Structure"; do grep -qF "$p" commands-source/tidy.toml || echo "missing $p"; done
(no output)
$ grep -lE "Principles:" commands-source/{build,test,review,ship}.toml
(no output)
$ bash scripts/sync-commands.sh --check; echo check=$?
check=0
$ LANG=C.UTF-8 LC_ALL=C.UTF-8 bash scripts/validate.sh; echo exit=$?
ok: 25 skills, phase commands (sources and wrappers in sync), shared references, wrappers, README, magus routing, manifests, paths, top level
exit=0
```

### Task 12

```
$ LANG=C.UTF-8 LC_ALL=C.UTF-8 bash scripts/validate.sh; echo exit=$?
ok: 25 skills, phase commands (sources and wrappers in sync), shared references, wrappers, README, magus routing and principles, manifests, paths, top level
exit=0
$ sed -i 's/Principles: Boundary Discipline;/Principles: Boundary Disciplin;/' commands-source/tidy.toml && LANG=C.UTF-8 LC_ALL=C.UTF-8 bash scripts/validate.sh; echo "exit=$?"; git checkout commands-source/tidy.toml
FAIL phase commands:
.claude/commands/tidy.md is out of date with commands-source/ (run scripts/sync-commands.sh)
.opencode/commands/tidy.md is out of date with commands-source/ (run scripts/sync-commands.sh)
.antigravity/commands/tidy/SKILL.md is out of date with commands-source/ (run scripts/sync-commands.sh)
FAIL commands-source/tidy.toml: cites principle 'Boundary Disciplin', which isn't in the magus Principles index
2 problem(s).
exit=1
Updated 1 path from the index
$ LANG=C.UTF-8 LC_ALL=C.UTF-8 bash scripts/validate.sh; echo "exit=$?"
ok: 25 skills, phase commands (sources and wrappers in sync), shared references, wrappers, README, magus routing and principles, manifests, paths, top level
exit=0
```

Extra probes, beyond the plan; each one was reverted afterwards (validate.sh printed `ok` again):

```
== a listed file removed (laziness-protocol.md moved out)
FAIL skills/magus/SKILL.md: principle 'Laziness Protocol' points to references/principles/laziness-protocol.md, which doesn't exist
== an unlisted leaf without the attribution (extra.md)
FAIL skills/magus/references/principles/extra.md: not listed in the magus Principles index
FAIL skills/magus/references/principles/extra.md: missing the pstack attribution (Lauren Tan)
== a broken citation in magus (Prove It Work)
FAIL skills/magus/SKILL.md: cites principle 'Prove It Work', which isn't in the magus Principles index
```

### Checkpoint C (Acceptance checks 7-14, after Task 12)

```
== 7  $ ls skills/magus/references/principles/ | wc -l ; grep -L "Lauren Tan" .../*.md
10
(no output)
== 8  $ grep -rliE "subagent|swarm|worker|unattended|fan.?out" skills/magus/references/principles/
(no output)
== 9  $ grep -c "^| .* | `references/principles/" skills/magus/SKILL.md
9
== 10 Task 11 loop: (no output); grep -lE "Principles:" commands-source/{build,test,review,ship}.toml: (no output)
== 11
35:   "looks right". This rule is the floor. Principles: Prove It Works.
41:   1000 is a failure. This rule is the floor. Principles: Laziness Protocol.
1     (Name your principles)
1     (without a principles line)
1     (Principles: Laziness Protocol; Prove It Works.)
== 12 see Task 12
== 13
0
132
== 14 $ git diff --stat origin/main -- skills/ | grep -v "skills/magus/"   (as written in the plan)
 skills/buy-in-doc/SKILL.md                         |  5 +-
 .../references/principles/boundary-discipline.md   |  7 +++
 .../principles/encode-lessons-in-structure.md      |  9 +++
 .../references/principles/laziness-protocol.md     |  6 ++
 .../migrate-callers-then-delete-legacy-apis.md     | 12 ++++
 .../references/principles/minimize-reader-load.md  | 11 ++++
 .../magus/references/principles/prove-it-works.md  |  7 +++
 .../principles/subtract-before-you-add.md          | 14 +++++
 .../principles/test-behavior-not-implementation.md | 12 ++++
 .../principles/type-system-discipline.md           |  9 +++
 skills/quiz/SKILL.md                               |  5 +-
 13 files changed, 166 insertions(+), 24 deletions(-)
      $ git diff --stat=200 origin/main -- skills/ | grep -v "skills/magus/"
 skills/buy-in-doc/SKILL.md                                                    |  5 +++--
 skills/quiz/SKILL.md                                                          |  5 +++--
 13 files changed, 166 insertions(+), 24 deletions(-)
      $ git diff --name-only origin/main -- skills/ | grep -v "skills/magus/"
skills/buy-in-doc/SKILL.md
skills/quiz/SKILL.md
      $ grep -rlE "Principles: " skills --include=SKILL.md | grep -v magus
(no output)
```

### Task 13

```
$ grep -rhoE '"version": "[0-9.]+"' package.json plugin.json .antigravity-plugin .claude-plugin .cursor-plugin | sort -u
"version": "0.3.0"
$ grep -L "/ideate" package.json plugin.json .antigravity-plugin/plugin.json .claude-plugin/plugin.json .claude-plugin/marketplace.json .cursor-plugin/plugin.json
(no output)
$ LANG=C.UTF-8 LC_ALL=C.UTF-8 bash scripts/validate.sh; echo exit=$?
ok: 25 skills, phase commands (sources and wrappers in sync), shared references, wrappers, README, magus routing and principles, manifests, paths, top level
exit=0
```

## Acceptance checks

Final run, on the working tree of the last commit (Tasks 1-13).

1. PASS
   ```
   $ LANG=C.UTF-8 LC_ALL=C.UTF-8 bash scripts/validate.sh; echo exit=$?
   ok: 25 skills, phase commands (sources and wrappers in sync), shared references, wrappers, README, magus routing and principles, manifests, paths, top level
   exit=0
   ```
2. PASS: `bash scripts/sync-commands.sh --check; echo exit=$?` → `exit=0`
3. PASS: `ls commands-source | wc -l` → `8`; `grep -F '`/ideate' README.md | wc -l` → `4`
4. PASS: the loop over `commands-source/*.toml` → no output
5. PASS: `grep -n "spine skills directly" skills/magus/SKILL.md` → no output
6. PASS: `grep -cE "\| (trim-test-bloat|unslop|no-prose|encode-guardrails|collect-seed|plant-seed) \|" skills/magus/SKILL.md` → `0`; `grep -c "when tests were added" commands-source/tidy.toml` → `1`
7. PASS: see Checkpoint C (`10`; no output)
8. PASS: see Checkpoint C (no output)
9. PASS: see Checkpoint C (`9`)
10. PASS: see Checkpoint C (no output, no output)
11. PASS: see Checkpoint C (two lines; `1`; `1`; `1`)
12. PASS. Re-run at the end, with the Task 13 changes stashed so `git checkout` only restores tidy.toml:
    ```
    $ sed -i 's/Principles: Boundary Discipline;/Principles: Boundary Disciplin;/' commands-source/tidy.toml && LANG=C.UTF-8 LC_ALL=C.UTF-8 bash scripts/validate.sh 2>&1 | grep -E "Disciplin|problem"
    FAIL commands-source/tidy.toml: cites principle 'Boundary Disciplin', which isn't in the magus Principles index
    2 problem(s).
    $ git checkout -q commands-source/tidy.toml; LANG=C.UTF-8 LC_ALL=C.UTF-8 bash scripts/validate.sh; echo exit=$?
    ok: 25 skills, phase commands (sources and wrappers in sync), shared references, wrappers, README, magus routing and principles, manifests, paths, top level
    exit=0
    ```
    The exit code of the broken run is in Task 12 (`exit=1`).
13. PASS: see Checkpoint C (`0`; `132`)
14. PASS, with the corrected command (see Deviations). As written, the `--stat` path truncation
    lets the nine principle files through the `grep -v`; see Checkpoint C.
15. NOT RUN: manual, in a harness session (`/tidy` on a small diff, asking `magus` about a
    one-file change, `prune-dead-code` alone). The builder runs headless here with no
    interactive harness session to drive.
16. NOT RUN, except the grep: needs OpenCode with this branch's plugin (`/ideate`, `/spec`,
    `/plan` writing to `docs/`; a denied `README.md` edit). OpenCode is not available here. This
    also leaves the two "To verify" unknowns open: whether `*` matches across `/` in edit rules,
    and whether the Plan agent can create a missing `docs/seeds/`. Only the plugin's syntax was
    checked: `bun build opencode-plugin/index.ts --target=bun --external '@opencode/plugin'
    --outfile <scratchpad>/plugin-check.js` → `build-exit=0`.
    The grep part passes:
    `grep -rniE "plans?[a-z ]* live in .*agent-pages" README.md CONTRIBUTING.md docs skills opencode-plugin | grep -v principle-wiring` → no output.

## Tidy

Scope: the branch since its merge-base with `origin/main`. Code: `opencode-plugin/index.ts`,
`scripts/validate.sh`, `scripts/sync-commands.sh`. No tests changed, so `trim-test-bloat` did not
run.

- `no-comments`: Comment Sicko ran in a fresh context. It deleted 2 narration comments and trimmed
  1 (5 lines), in `opencode-plugin/index.ts` and `scripts/validate.sh`. All 3 were accepted. Its
  one flag, to wrap the principles heredoc in a named function, was rejected: that adds a wrapper
  with one caller, and the check's failure messages already name what it checks.
  Principles: Minimize Reader Load.
- `prune-dead-code`: nothing dead in the code diff. `ship.toml` step 4 repeated its `Stop:` line;
  deleted. Principles: Subtract Before You Add.
- `tighten-boundaries-and-types`: no type escapes or redundant guards added. No change.
- `code-simplification`: the principles listing loop in `validate.sh` uses one `glob` in place of
  a conditional `listdir`, an `.md` filter, and a path join. A probe file still fails both checks
  (not listed, no attribution), and the tree passes. Principles: Minimize Reader Load.
- `unslop`: `AGENTS.md` invariant (mid-sentence colon), `CONTRIBUTING.md` (two parentheticals in
  one sentence), `docs/opencode-setup.md` (instructions bullet), `magus` (fragment, "in this
  form" with no form), and the orphan bullet in `migrate-callers-then-delete-legacy-apis.md`.
  Added IDEATE to the lifecycle diagrams in `README.md` and `docs/getting-started.md`. The spec,
  plan, and these notes are records of this task and were left as written.
- `no-prose`: `magus` said "When unsure, start at Spec (`/spec` / `write-spec`)", which offers a
  phase's skill in place of its command; now "When unsure, recommend `/spec`." The `AGENTS.md`
  invariant no longer counts the plugin's edit rules, which the code states.
- `encode-guardrails`: phase-count words went stale twice (when Tidy was added, and now
  `/ideate`). Deleted the counts in `README.md` (3), `AGENTS.md`, `docs/getting-started.md`, and
  `docs/opencode-setup.md` (2) instead of keeping them in sync.
  Principles: Encode Lessons in Structure.

Checks: `LANG=C.UTF-8 bash scripts/validate.sh` → `ok: 25 skills, ...`;
`bash scripts/sync-commands.sh` regenerated the three `ship` wrappers; `bun build` → exit 0.

Open: `validate.sh` without a UTF-8 locale prints a Ruby `invalid byte sequence in US-ASCII`
traceback and still exits 0 (known before this branch; deferred in the spec).

## Review

Reviewed `d184d14..f299037` against `docs/plan-principle-wiring.md` and these notes, and addressed all review findings:

- **Critical (`scripts/validate.sh:309-346`):** Fixed macOS Bash 3.2 `bad substitution` caused by an odd backtick count in `[^`/]` inside `$("..." <<'PY')` nested in `<<EOF`, which silently skipped the principles resolve check and exited `0`. Replaced raw backticks with `\x60`, captured the Python exit code so crashes fail loudly, and widened the citation regex (`Principles:[ \t]*([^.\n]+)`) so citations missing a trailing period are still validated.
- **Critical (`skills/make-pages/SKILL.md`, `README.md:31,157`):** Aligned `make-pages` from `docs/pages/` to `<workspace>/agent-pages/` (gitignored globally) to match D1 and `opencode-plugin/index.ts`, and updated `make-pages` to produce standalone `.html` files by default instead of Markdown-only.
- **Required (`docs/antigravity-setup.md`, `docs/claude-code-setup.md`):** Added `/agent-primitives:ideate [idea or ask]` to both Usage command lists and updated `/plan` hint to `[spec or plan path]`.
- **Required (`skills/magus/SKILL.md:20`):** Clarified `When to Use` so phase commands pointing to `magus` apply the Rules and Principles index while skipping the routing table.
- **Optional / Nit:** Moved `Ideate` under Create lifecycle phases in `CONTRIBUTING.md`, updated `README.md` lifecycle skill counts (`19`/`6`) and Ideate `Run` column, updated `opencode-plugin/index.ts:156` comment to include `/ideate`, folded `/ideate` into the numbered lifecycle list in `docs/getting-started.md`, and backfilled Task 13's commit hash (`46ac986`) above.
- **Still manual (AC 15 & 16):** Interactive harness walkthrough and OpenCode Plan-mode runtime test remain to be run in OpenCode.
