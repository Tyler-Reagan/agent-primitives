# AGENTS.md

For agents working on this repo itself. Do not copy this file into other projects or a global config.

## Invariants

- Keep `package.json` as the only package manifest; update its `pi` paths if you add new top-level resource directories (`commands/`, `extensions/`, `themes/`).
- Keep standalone skills self-contained inside `skills/<name>/` (SKILL.md, references, scripts, and tests together).
- Before committing changes to Python scripts in `skills/`, run their `unittest` suites:
  - `python3 -m unittest discover -s skills/zmk/scripts/tests`
  - `python3 -m unittest discover -s skills/qmk/scripts/tests`
- Update root `README.md` when adding, renaming, or removing a top-level skill.
