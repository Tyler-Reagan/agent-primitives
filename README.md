# agent-primitives

Tyler Reagan's personal collection of reusable agent skills, prompts, and workflow primitives, packaged for [pi](https://pi.dev) (and usable directly via `npx skills` or any Agent Skills harness). Inspired by [mitsuhiko/agent-stuff](https://github.com/mitsuhiko/agent-stuff).

Absorbs the skills formerly in `claude-components`. The earlier multi-harness workflow version is preserved at the `v0.5.0-multi-harness` tag.

## Install

As a pi package (loads both root `skills/` and `workflow/`):

```sh
pi install git:github.com/Tyler-Reagan/agent-primitives
```

Or install individual skills on any harness:

```sh
npx skills add Tyler-Reagan/agent-primitives --list
npx skills add Tyler-Reagan/agent-primitives --skill zmk
```

OpenCode / Hermes can point directly at the flat `skills/` folder in a local clone.

## Skills

Standalone domain and utility skills live flat under [`skills/`](skills/).

### Keyboard firmware

ZMK and QMK firmware skills with Python 3 stdlib scripts (`--help`, `unittest` suites under `skills/<skill>/scripts/tests/`). Facts are pinned to ZMK `main` (`9917e2f`), QMK breaking-change cycles through 2026-08-30, and `vial-qmk` (as of 2026-12).

| Skill | What it does |
| --- | --- |
| [`zmk`](skills/zmk/SKILL.md) | ZMK config, keymaps, displays, LVGL 8→9 porting, v0.3→main migration; includes `zmk_check.py` and Docker-based `zmk_build.py` (caches under `~/.cache/keyboard-doctor/zmk/`) |
| [`zmk-debug`](skills/zmk-debug/SKILL.md) | ZMK build/CI failures, split/BLE pairing, flashing, and ZMK Studio troubleshooting |
| [`qmk`](skills/qmk/SKILL.md) | QMK/Vial config, keymaps, home-row mods, VIA vs Vial, and removed APIs; includes `qmk_check.py` |
| [`qmk-debug`](skills/qmk-debug/SKILL.md) | `qmk compile`, bootloader/flashing, split communication, and Vial troubleshooting |
| [`keymap-diagram`](skills/keymap-diagram/SKILL.md) | Box-drawing ASCII layer diagrams inside `.keymap` and `keymap.c` files |

### Career

Personal resume pipeline (`disable-model-invocation: true`; invoke by name).

| Skill | What it does |
| --- | --- |
| [`harvest`](skills/harvest/SKILL.md) | Script-first (`digest.py`) digest of merged MRs and optional Jira work into redacted notes in `career-experience-journal/harvests/` |
| [`resume-builder`](skills/resume-builder/SKILL.md) | Turns new harvests, anecdotes, feedback, or a JD into `resume.ts`, one-page PDF data, and optional JD variants in `portfolio` |

## Workflow framework (`workflow/`)

The pre-build workflow (`/ideate`, `/breakdown`, `/spec`, `/plan`) and standalone `/tidy` suite — 14 skills, 5 phase prompts, and the `comment-hater` agent — currently live intact under [`workflow/`](workflow/README.md) while decomposition into smaller standalone primitives is deferred.

## Repo layout

| Path | Purpose |
| --- | --- |
| `skills/` | Standalone portable `SKILL.md` skills (flat; folder name = skill name) |
| `workflow/` | Deferred pre-build + tidy framework (`skills/`, `prompts/`, `agents/`, `docs/`, `scripts/`) |
| `package.json` | Single pi package manifest and version |
| `AGENTS.md` | Repo map and invariants for agents editing this repo |

## License

MIT
