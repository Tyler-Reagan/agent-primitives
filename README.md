# agent-primitives

Tyler Reagan's personal collection of reusable agent skills, prompts, and workflow primitives, packaged for [pi](https://pi.dev) (and usable directly via `npx skills` or any Agent Skills harness).

Absorbs the skills formerly in `claude-components`. The earlier multi-harness workflow version is preserved at the `v0.5.0-multi-harness` tag.

## Install

As a pi package (loads root `skills/`, `commands/`, and `extensions/`):

```sh
pi-bolt install npm:@tyler-reagan/agent-primitives
# or from git
pi-bolt install git:github.com/Tyler-Reagan/agent-primitives
```

Or install individual skills on any harness:

```sh
npx skills add Tyler-Reagan/agent-primitives --list
npx skills add Tyler-Reagan/agent-primitives --skill zmk
```

OpenCode / Hermes can point directly at the flat `skills/` folder in a local clone.

## Commands

See [`docs/workflow.md`](docs/workflow.md) for how the workflow fits together and a crosswalk from the previous four-phase workflow.

| Command | What it does |
| --- | --- |
| [`/discuss`](commands/discuss.md) | Planning interviewer: inspects first, asks at most three recommended questions per round, writes no files |
| [`/survey`](commands/survey.md) | Pre-step for large multi-repo efforts: builds a living assumption set and slices out the one startable thin vertical slice, then hands it to `/discuss` |

## Extensions

Lightweight Pi extensions live under [`extensions/`](extensions/):

| Extension | What it does |
| --- | --- |
| [`prose.ts`](extensions/prose.ts) | Hooks `tool_result` on human-facing `*.md` writes/edits to flag mechanical AI tells (em-dashes, curly quotes, decorative emojis, banned AI vocabulary/filler) with zero prompt tokens |
| [`test-hygiene.ts`](extensions/test-hygiene.ts) | Injects a 3-line behavioral test rule via `before_agent_start` (public interface, two-edit check, distinct boundaries) |
| [`answer.ts`](extensions/answer.ts) | `/answer` and `ctrl+.` extract the questions from the last assistant message into one fill-in `Q:`/`A:` editor, using the current model, and forward the completed answers as a user message |
| [`loop.ts`](extensions/loop.ts) | `/loop` long-running objective mode: interactive setup dialog with objective, token budget, optional start-in-fork, pause/resume/edit/clear, auto-continuation, and a strict completion/blocked audit |
| [`caffeinate.ts`](extensions/caffeinate.ts) | `/caffeinate` toggles macOS `caffeinate -i` to keep the machine awake for the session; stops on session shutdown |
| [`bff-flow.ts`](extensions/bff-flow.ts) | `bff_flow` tool and `/bff-flow` command: renders an interactive bisecting timeline (Frontend left, gRPC proto seam center, Backend/Temporal/K8s right) to self-contained HTML |

`/answer` and `/loop` setup use inline dialogs (no overlay; they replace the
composer area) rather than popups. The inline-vs-popup convention lives in
pi-magus's `lib/dialog.ts`.

## Skills

Standalone domain and utility skills live flat under [`skills/`](skills/).

### Scoping

| Skill | What it does |
| --- | --- |
| [`survey-slice`](skills/survey-slice/SKILL.md) | Pre-step for large multi-repo efforts: builds a living assumption set, slices out the one startable thin vertical slice (dependency-settled, not file-path), and hands it to `/discuss` |

### Review, audit, and guardrails

Standalone skills designed to complement Ponytail (`/ponytail` + `/ponytail-review`) where it is silent or soft:

| Skill | What it does |
| --- | --- |
| [`prose-review`](skills/prose-review/SKILL.md) | Diff-scoped, report-only editorial review of human-facing docs, READMEs, and PR text (mirrors `ponytail-review`) |
| [`test-review`](skills/test-review/SKILL.md) | Diff-scoped fresh-eyes behavioral review of live tests using the two-edit check without editing production code |
| [`agent-docs-audit`](skills/agent-docs-audit/SKILL.md) | Periodic audit of `AGENTS.md`, `CLAUDE.md`, rules, and skills for context bloat and mechanically enforceable rules |
| [`harden-boundaries`](skills/harden-boundaries/SKILL.md) | Moves validation to real system boundaries, drops redundant internal guards, and parses boundary data into explicit domain types |
| [`encode-guardrails`](skills/encode-guardrails/SKILL.md) | Turns recurring mistakes and manual rules into structural checks (architecture, types, lint, tests) and proves each fails on a violation |

### Interface

| Skill | What it does |
| --- | --- |
| [`pi-tui-design`](skills/pi-tui-design/SKILL.md) | Pi terminal UI design for dialogs, overlays, widgets, footers, and tool renderers: inline-vs-popup taxonomy, width/focus/theme rules, and current `@earendil-works/*` examples |

### Keyboard firmware

ZMK and QMK firmware skills with Python 3 stdlib scripts (`--help`, `unittest` suites under `skills/<skill>/scripts/tests/`). Facts are pinned to ZMK `main` (`9917e2f`), QMK breaking-change cycles through 2026-08-30, and `vial-qmk` (as of 2026-12).

| Skill | What it does |
| --- | --- |
| [`zmk`](skills/zmk/SKILL.md) | ZMK config, keymaps, ASCII layer diagrams, displays, LVGL 8→9 porting, v0.3→main migration, and build/CI/pairing/Studio troubleshooting; includes `zmk_check.py` and Docker-based `zmk_build.py` (caches under `~/.cache/keyboard-doctor/zmk/`) |
| [`qmk`](skills/qmk/SKILL.md) | QMK/Vial config, keymaps, ASCII layer diagrams, home-row mods, VIA vs Vial, removed APIs, and compile/flashing/split/Vial troubleshooting; includes `qmk_check.py` |

## Repo layout

| Path | Purpose |
| --- | --- |
| `extensions/` | Lightweight Pi TypeScript extensions (`prose.ts`, `test-hygiene.ts`, `answer.ts`, `loop.ts`) |
| `skills/` | Standalone portable `SKILL.md` skills (flat; folder name = skill name) |
| `commands/` | Prompt-template commands (`/discuss`, `/survey`) |
| `docs/` | Workflow usage guide and migration crosswalk ([`workflow.md`](docs/workflow.md)) |
| `package.json` | Single pi package manifest and version |
| `AGENTS.md` | Repo map and invariants for agents editing this repo |

## License

MIT
