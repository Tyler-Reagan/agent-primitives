# Notes: Principle wiring and phase contracts — V1

Plan: docs/plan-principle-wiring.md. Each task's hash is recorded in a later commit (a commit
cannot name its own hash).

## Steps

- Task 1: `afd958a` Plan agent gets six `docs/` edit rules; instructions, comment, denial message, `AGENTS.md`, and `docs/opencode-setup.md` name both places.
- Task 2: (hash in a later commit) `CONTRIBUTING`, `getting-started`, `README`, `quiz`, `buy-in-doc` say seeds/specs/plans live in `docs/`, pages in `agent-pages/`.

## Deviations

- Task 1: `bun build` writes its outfile under the session scratchpad
  (`/tmp/claude-0/s/730573371686/scratchpad/plugin-check.js`) instead of `/tmp/plugin-check.js`,
  as the environment requires. Same command otherwise.
- Task 1: the plugin comment says "the plan-mode phase commands" instead of naming `/spec` and
  `/plan`, so it stays true once `/ideate` (Task 6) also runs on the Plan agent.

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
