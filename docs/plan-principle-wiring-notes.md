# Notes: Principle wiring and phase contracts — V1

Plan: docs/plan-principle-wiring.md. Each task's hash is recorded in a later commit (a commit
cannot name its own hash).

## Steps

- Task 1: (hash below) Plan agent gets six `docs/` edit rules; instructions, comment, denial message, `AGENTS.md`, and `docs/opencode-setup.md` name both places.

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
