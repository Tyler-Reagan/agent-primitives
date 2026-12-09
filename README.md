# agent-primitives

Portable development-workflow skills and lifecycle phase commands for Claude Code, OpenCode, Cursor, and Antigravity (desktop app and CLI). Skills stay lean and harness-agnostic, stating goals in plain language so any agent maps them to its own tools.

## Phase Commands

One command per lifecycle phase, each invoking that phase's skills. Every skill also works on its own by name.

```text
  DEFINE      PLAN       BUILD       VERIFY     REVIEW       SHIP
  /spec   →   /plan   →  /build   →  /test   →  /review   →  /ship
```

Plans and generated pages live in `<workspace>/agent-pages/` (gitignored globally): `/spec` records unknowns and settled decisions, `/plan` adds the route, steps, and acceptance checks, and `/build` hands the plan to a fresh builder that keeps `<plan>-notes.md`.

| Phase  | Command              | What it does                                                                                                                    | Skills                                                                                                                    |
| ------ | -------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Define | `/spec <task>`       | Find the unknowns in a task and settle its decisions with you (in plan mode)                                                    | [`find-unknowns`](skills/find-unknowns/SKILL.md), [`interview-me`](skills/interview-me/SKILL.md)                          |
| Plan   | `/plan [plan path]`  | Write the task's plan file (route, steps, acceptance checks) for a fresh builder (in plan mode)                                 | [`write-plan`](skills/write-plan/SKILL.md), [`make-pages`](skills/make-pages/SKILL.md)                                    |
| Build  | `/build [plan path]` | A fresh builder builds the plan alone, keeping notes and logging deviations                                                     | [`build-from-plan`](skills/build-from-plan/SKILL.md)                                                                      |
| Verify | `/test [plan path]`  | Run the plan's acceptance checks and the project's checks yourself                                                              | [`run-checks`](skills/run-checks/SKILL.md)                                                                                |
| Review | `/review [target]`   | Deslop the change, then an independent review against the plan and notes                                                        | [`deslop`](skills/deslop/SKILL.md), [`review-against-plan`](skills/review-against-plan/SKILL.md)                          |
| Ship   | `/ship [target]`     | Quiz you on the change, then offer a buy-in doc and an ELI5                                                                     | [`quiz`](skills/quiz/SKILL.md), [`buy-in-doc`](skills/buy-in-doc/SKILL.md), [`eli5`](skills/eli5/SKILL.md)                |
| Meta   | `/check-install`     | Read-only: scans local skill folders for duplicate copies, broken symlinks, retired names, and missing `agent-pages/` gitignore | [`check-install`](skills/check-install/SKILL.md)                                                                          |

Phase commands and `check-install` run only when you invoke them; the skills a phase command calls stay model-invocable so it can load them.

- **Claude Code & Antigravity:** plugin commands load namespaced as `/agent-primitives:<phase>`, leaving built-in `/plan` and `/review` intact.
- **OpenCode:** `/review` replaces OpenCode's built-in `/review`.

## Quick Start

Install all skills into any supported harness with one command:

```sh
npx skills add Tyler-Reagan/agent-primitives                 # all skills
npx skills add Tyler-Reagan/agent-primitives --list          # browse first
npx skills add Tyler-Reagan/agent-primitives --skill deslop  # single skill
```

`npx skills` installs skills only. Use a native plugin route below to include phase commands. **Use one route per harness** to avoid duplicate skill loads.

| Harness                         | Route                                                       | Guide                                                    |
| ------------------------------- | ----------------------------------------------------------- | -------------------------------------------------------- |
| **Claude Code** (Desktop, CLI)  | Native plugin (skills + `/agent-primitives:<phase>`)        | [`docs/claude-code-setup.md`](docs/claude-code-setup.md) |
| **OpenCode** (Desktop, CLI)     | Config path or `npx skills`, plus `.opencode/commands/*.md` | [`docs/opencode-setup.md`](docs/opencode-setup.md)       |
| **Cursor** (Desktop, CLI)       | `npx skills add`                                            | [`docs/cursor-setup.md`](docs/cursor-setup.md)           |
| **Antigravity** (App, CLI, IDE) | Native plugin (skills + `/agent-primitives:<phase>`)        | [`docs/antigravity-setup.md`](docs/antigravity-setup.md) |

See [`docs/getting-started.md`](docs/getting-started.md) for the full walkthrough. After installing, add the [one-time settings](#one-time-settings) and run `check-install` to verify your setup (`/agent-primitives:check-install` in Claude Code and Antigravity, `/check-install` in OpenCode and Cursor).

### One-time settings

```sh
# Ignore generated plans and pages across every repo.
echo 'agent-pages/' >> ~/.config/git/ignore
```

OpenCode users also need the Plan-agent `agent-pages/` edit rules in `~/.config/opencode/opencode.json` (see [`docs/opencode-setup.md`](docs/opencode-setup.md#plan-agent-permissions)).

## Repo

| Path                                                                        | Purpose                                                                                           |
| --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `skills/`                                                                   | Portable `SKILL.md` workflows shared across every harness                                         |
| `commands-source/`                                                          | Single source of truth (`<phase>.toml`) for the six phase commands                                |
| `.claude/commands/`, `.opencode/commands/`, `.antigravity/commands/`        | Generated harness-native phase commands (plus OpenCode `/name` wrappers)                          |
| `.claude-plugin/`, `.antigravity-plugin/`, `.cursor-plugin/`, `plugin.json` | Native plugin and marketplace manifests                                                           |
| `.opencode/skills`                                                          | Symlink to `skills/` for OpenCode workspace discovery                                             |
| `docs/`                                                                     | Getting-started guide and per-harness setup guides                                                |
| `research/`                                                                 | Stateful notes on design philosophy and `inspo/` references                                       |
| `scripts/`                                                                  | `sync-commands.sh` (generates harness wrappers) and `validate.sh` (pre-commit checks)             |
| `AGENTS.md`, `CONTRIBUTING.md`                                              | Contributor invariants, repo map, and skill authoring guide                                       |
