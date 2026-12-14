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
- Task 7: (hash in a later commit) `AGENTS.md`, `CONTRIBUTING.md`, `docs/opencode-setup.md`, `docs/getting-started.md` name `/ideate` first and count eight phases.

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
