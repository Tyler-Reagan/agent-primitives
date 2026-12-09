# agent-primitives

Portable development-workflow skills and lifecycle phase commands, written OpenCode-first (recommended); also for Claude Code, Cursor, and Antigravity (desktop apps and CLI). Skills stay lean and harness-agnostic, stating goals in plain language so any agent maps them to its own tools.

## Phase Commands

One command per lifecycle phase, each invoking that phase's skills. Every skill also works on its own by name.

```text
  DEFINE      PLAN       BUILD       VERIFY     REVIEW       SHIP
  /spec   →   /plan   →  /build   →  /test   →  /review   →  /ship
```

Plans and generated pages live in `<workspace>/agent-pages/` (gitignored globally): `/spec` records unknowns and settled decisions, `/plan` adds the route, steps, and acceptance checks, and `/build` hands the plan to a fresh builder that keeps `<plan>-notes.md`.

| Phase  | Command              | What it does                                                                                                                    | Skills                                                                                                     |
| ------ | -------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Define | `/spec <task>`       | Find the unknowns in a task and settle its decisions with you (in plan mode)                                                    | [`find-unknowns`](skills/find-unknowns/SKILL.md), [`interview-me`](skills/interview-me/SKILL.md)           |
| Plan   | `/plan [plan path]`  | Write the task's plan file (route, steps, acceptance checks) for a fresh builder (in plan mode)                                 | [`write-plan`](skills/write-plan/SKILL.md), [`make-pages`](skills/make-pages/SKILL.md)                     |
| Build  | `/build [plan path]` | A fresh builder builds the plan alone, keeping notes and logging deviations                                                     | [`build-from-plan`](skills/build-from-plan/SKILL.md)                                                       |
| Verify | `/test [plan path]`  | Run the plan's acceptance checks and the project's checks yourself                                                              | [`run-checks`](skills/run-checks/SKILL.md)                                                                 |
| Review | `/review [target]`   | Deslop the change, then an independent review against the plan and notes                                                        | [`deslop`](skills/deslop/SKILL.md), [`review-against-plan`](skills/review-against-plan/SKILL.md)           |
| Ship   | `/ship [target]`     | Quiz you on the change, then offer a buy-in doc and an ELI5                                                                     | [`quiz`](skills/quiz/SKILL.md), [`buy-in-doc`](skills/buy-in-doc/SKILL.md), [`eli5`](skills/eli5/SKILL.md) |
| Meta   | `/magus`             | Working rules for the session and where a task starts (only when you invoke it)                                                 | [`magus`](skills/magus/SKILL.md)                                                                           |

Phase commands, `magus` and `check-install` run only when you invoke them; the skills a phase command calls stay model-invocable so it can load them.

- **OpenCode:** the plugin's `/review` replaces OpenCode's built-in `/review`.
- **Claude Code & Antigravity:** plugin commands load namespaced as `/agent-primitives:<phase>`, leaving built-in `/plan` and `/review` intact.

## Quick Start

**OpenCode (recommended):** one plugin brings every skill and phase command:

```sh
opencode plugin add github:Tyler-Reagan/agent-primitives#main
```

**Any harness, skills only:**

```sh
npx skills add Tyler-Reagan/agent-primitives                 # all skills
npx skills add Tyler-Reagan/agent-primitives --list          # browse first
npx skills add Tyler-Reagan/agent-primitives --skill deslop  # single skill
```

`npx skills` installs skills only. Use a native plugin route below to include phase commands. **Use one route per harness** to avoid duplicate skill loads.

| Harness                    | Route                                                | Guide                                                    |
| -------------------------- | ---------------------------------------------------- | -------------------------------------------------------- |
| **OpenCode** (recommended) | Native plugin (skills + phase commands)              | [`docs/opencode-setup.md`](docs/opencode-setup.md)       |
| **Claude Code**            | Native plugin (skills + `/agent-primitives:<phase>`) | [`docs/claude-code-setup.md`](docs/claude-code-setup.md) |
| **Cursor**                 | `npx skills add`                                     | [`docs/cursor-setup.md`](docs/cursor-setup.md)           |
| **Antigravity**            | Native plugin (skills + `/agent-primitives:<phase>`) | [`docs/antigravity-setup.md`](docs/antigravity-setup.md) |

See [`docs/getting-started.md`](docs/getting-started.md) for the full walkthrough. After installing, add the [one-time settings](#one-time-settings) and run `check-install` to verify your setup (`/check-install` in OpenCode and Cursor, `/agent-primitives:check-install` in Claude Code and Antigravity).

**Out of band:** `check-install` sits outside the lifecycle. It's a read-only check of your install (duplicate copies, broken symlinks, retired names, and a missing `agent-pages/` gitignore).

### One-time settings

```sh
# Ignore generated plans and pages across every repo.
echo 'agent-pages/' >> ~/.config/git/ignore
```

OpenCode users also need the Plan-agent `agent-pages/` edit rules in `~/.config/opencode/opencode.json` (see [`docs/opencode-setup.md`](docs/opencode-setup.md#plan-agent-permissions)).

## Repo

| Path                                                                          | Purpose                                                                                                                                                           |
| ----------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `skills/`                                                                     | Portable `SKILL.md` workflows shared across every harness                                                                                                         |
| `commands-source/`                                                            | Single source of truth (`<phase>.toml`) for the six phase commands                                                                                                |
| `package.json`, `opencode-plugin/`, `.opencode/commands/`, `.opencode/skills` | OpenCode: the plugin's manifest and entry, generated phase commands and the `/magus` and `/check-install` wrappers, project skill discovery                       |
| `.claude-plugin/`, `.claude/commands/`                                        | Claude Code: plugin and marketplace manifests, generated phase commands                                                                                           |
| `.antigravity-plugin/`, `.antigravity/commands/`                              | Antigravity: plugin manifest, generated phase commands (as `/name`-only skills)                                                                                   |
| `.cursor-plugin/`                                                             | Cursor: plugin manifest                                                                                                                                           |
| `plugin.json`                                                                 | Agent Plugins manifest                                                                                                                                            |
| `docs/`                                                                       | Getting-started guide and per-harness setup guides                                                                                                                |
| `research/`                                                                   | Stateful notes on design philosophy and `inspo/` references                                                                                                       |
| `scripts/`                                                                    | `validate.sh` (repo checks before every commit), `sync-commands.sh` (writes the phase-command wrappers from `commands-source/`), `python.sh` (finds Python 3.11+) |
| `AGENTS.md`, `CONTRIBUTING.md`                                                | Contributor invariants, repo map, and skill authoring guide                                                                                                       |
