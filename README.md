# agent-primitives

Tyler Reagan's development-workflow skills, written once for every coding harness and every model:
Claude Code, OpenCode, Cursor, and Antigravity (desktop app and CLI). Inspired by Addy Osmani's
[agent-skills](https://github.com/addyosmani/agent-skills), Thariq Shihipar's "find your unknowns"
loop, Matt Pocock's [skills](https://github.com/mattpocock/skills) and Lauren Tan's
[pstack](https://github.com/cursor/plugins/tree/main/pstack) (notes in [`research/`](research/README.md)).

Only what the harness doesn't already do. Skills state their goals in plain language, and the
agent uses whatever tools its harness provides. How to write a skill:
[CONTRIBUTING.md](CONTRIBUTING.md).

## Skills

The lifecycle after Addy Osmani's [agent-skills](https://skills.addy.ie/lifecycle): one command per
phase, each invoking that phase's skills. Every skill also works on its own, by name.

```
  DEFINE      PLAN       BUILD       VERIFY     REVIEW       SHIP
  /spec   →   /plan   →  /build   →  /test   →  /review   →  /ship
```

Plans and generated pages live in `<workspace>/agent-pages/` (gitignored globally): `/spec` writes
the task, what it found and the decisions; `/plan` adds the route, steps and acceptance checks;
`/build` hands it to a fresh builder that keeps `<plan>-notes.md`.

<!-- lifecycle-index:begin -->
<!-- Generated from commands-source/ by scripts/sync-commands.sh; edit those files, not this block. -->

### Define

| Command | What it does | Skills |
|---|---|---|
| `/spec <task>` | Find the unknowns in a task and settle its decisions with you (in plan mode) | [`find-unknowns`](skills/find-unknowns/SKILL.md), [`interview-me`](skills/interview-me/SKILL.md) |

### Plan

| Command | What it does | Skills |
|---|---|---|
| `/plan [plan path]` | Write the task's plan file (route, steps, acceptance checks) for a fresh builder (in plan mode) | [`write-plan`](skills/write-plan/SKILL.md), [`make-pages`](skills/make-pages/SKILL.md) |

### Build

| Command | What it does | Skills |
|---|---|---|
| `/build [plan path]` | A fresh builder builds the plan alone, keeping notes and logging deviations | [`build-from-plan`](skills/build-from-plan/SKILL.md) |

### Verify

| Command | What it does | Skills |
|---|---|---|
| `/test [plan path]` | Run the plan's acceptance checks and the project's checks yourself | [`run-checks`](skills/run-checks/SKILL.md) |

### Review

| Command | What it does | Skills |
|---|---|---|
| `/review [target]` | Deslop the change, then an independent review against the plan and notes | [`deslop`](skills/deslop/SKILL.md) (also `/deslop`), [`review-against-plan`](skills/review-against-plan/SKILL.md) |

### Ship

| Command | What it does | Skills |
|---|---|---|
| `/ship [target]` | Quiz you on the change, then offer a buy-in doc and an ELI5 | [`quiz`](skills/quiz/SKILL.md) (also `/quiz`), [`buy-in-doc`](skills/buy-in-doc/SKILL.md), [`eli5`](skills/eli5/SKILL.md) |

<!-- lifecycle-index:end -->

### Meta (Phase 0)

| Command | What it does | Skills |
|---|---|---|
| `/check-install` | Read-only: scans local skill folders for duplicate copies, broken symlinks, retired names, and missing `agent-pages/` gitignore | [`check-install`](skills/check-install/SKILL.md) |

The commands, and `check-install`, run only when you ask; the skills a command invokes
stay model-invocable so it can load them.

- **Claude Code** gets the commands from the plugin, namespaced: `/agent-primitives:spec` …
  `/agent-primitives:ship`, so its built-in `/plan` and `/review` and the reserved `/ship` stay.
  The reserved `/ship` doesn't block the plugin's `/agent-primitives:ship` (probed in Claude Code
  2.1.334).
- **OpenCode:** our `/review` replaces OpenCode's built-in `/review`.

Each command is written once, in `commands-source/<phase>.toml`, and `scripts/sync-commands.sh`
generates each harness's native form from it, and the tables above: a command in
`.claude/commands/` and `.opencode/commands/`, and in Antigravity, where commands are skills, a
`/name`-only skill in `.antigravity/commands/<phase>/`. Gemini CLI isn't supported; Antigravity
replaces it.

## Quick Start

**Any harness, one command.** The open [skills CLI](https://github.com/vercel-labs/skills) installs
the skills into the harnesses you pick (Claude Code, OpenCode, Cursor, Antigravity, …):

```sh
npx skills add Tyler-Reagan/agent-primitives            # all skills
npx skills add Tyler-Reagan/agent-primitives --list     # browse first
npx skills add Tyler-Reagan/agent-primitives --skill deslop
```

That installs skills only. The phase commands (`/spec` … `/ship`) come with a harness's native
plugin, below. **Use one route per harness:** `npx skills` and a plugin in the same harness show
every skill twice.

| Harness | Route | Guide |
|---|---|---|
| **Claude Code** (Desktop, CLI) | Native plugin (skills + `/agent-primitives:<phase>`) | [`docs/claude-code-setup.md`](docs/claude-code-setup.md) |
| **OpenCode** (Desktop, CLI) | Config path or `npx skills`, plus `.opencode/commands/*.md` | [`docs/opencode-setup.md`](docs/opencode-setup.md) |
| **Cursor** (Desktop, CLI) | `npx skills add` | [`docs/cursor-setup.md`](docs/cursor-setup.md) |
| **Antigravity** (App, CLI, IDE) | Native plugin (skills + `/agent-primitives:<phase>`) | [`docs/antigravity-setup.md`](docs/antigravity-setup.md) |

For the full walkthrough, see [`docs/getting-started.md`](docs/getting-started.md). After
installing, add the [one-time settings](#one-time-settings) and run `check-install` in any harness
to confirm (read-only): `/agent-primitives:check-install` in Claude Code and Antigravity,
`/check-install` in OpenCode and Cursor.

### One-time settings

```sh
# Pages the agents write are never committed, in any repo.
echo 'agent-pages/' >> ~/.config/git/ignore
```

OpenCode users also need the Plan-agent `agent-pages/` edit rules in
`~/.config/opencode/opencode.json` (see [`docs/opencode-setup.md`](docs/opencode-setup.md#plan-agent-permissions)).

Optional reference for page-making:
`git clone https://github.com/ThariqS/html-effectiveness ~/Projects/reference-repos/html-effectiveness`.

## Repo

- `AGENTS.md` — repo map and invariants
- `CONTRIBUTING.md` — skill authoring guide
- `docs/` — getting-started and per-harness setup guides
- `research/` — stateful notes on inspirations and design philosophy
- `commands-source/` — phase command sources
- `scripts/sync-commands.sh` — generates harness wrappers and the README lifecycle index
- `scripts/validate.sh` — checks run before committing
