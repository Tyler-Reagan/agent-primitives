# AGENTS.md

For agents working on this repo itself. Do not copy this file into other projects or a global config.

`agent-primitives` is Tyler's personal collection of reusable agent skills, prompts, and workflow primitives, packaged for pi (modeled on `mitsuhiko/agent-stuff`). Standalone skills sit flat in `skills/`. The older self-contained pre-build + tidy workflow framework lives intact under `workflow/` until it is decomposed into standalone primitives.

## Repo map

```text
package.json         pi manifest (exposes ./extensions/*.ts, ./skills, and ./workflow/*) and repo version
README.md            root index of extensions, standalone skills, and pointer to workflow/
extensions/          lightweight Pi extensions (*.ts) and tests under extensions/tests/
skills/<name>/       standalone skills (flat; folder name = skill name; scripts/tests live inside each skill)
workflow/            deferred pre-build workflow (own README.md, CONTRIBUTING.md, scripts/validate.sh)
```

## Invariants

- Keep `package.json` as the only package manifest; update its `pi` paths if you add new top-level resource directories (`commands/`, `extensions/`, `themes/`).
- Keep standalone skills self-contained inside `skills/<name>/` (SKILL.md, references, scripts, and tests together).
- Before committing changes under `workflow/`, read [`workflow/CONTRIBUTING.md`](workflow/CONTRIBUTING.md) and run `bash workflow/scripts/validate.sh`.
- Before committing changes to Python scripts in `skills/`, run their `unittest` suites:
  - `python3 -m unittest discover -s skills/zmk/scripts/tests`
  - `python3 -m unittest discover -s skills/qmk/scripts/tests`
- Update root `README.md` when adding, renaming, or removing a top-level skill.
