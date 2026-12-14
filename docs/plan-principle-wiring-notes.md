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
- Task 12: (hash in a later commit) `validate.sh` resolve check: parses the magus Principles table; fails on a missing file, an unlisted leaf, a leaf without "Lauren Tan", and a cited name not in the index (magus and `commands-source/*.toml`).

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
