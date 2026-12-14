# OpenCode Setup

OpenCode is the recommended harness. One plugin brings every skill, custom subagent (`comment-sicko`), the eight phase commands (`/ideate`, `/spec`, `/plan`, `/build`, `/tidy`, `/test`, `/review`, `/ship`), and `/check-install`; nothing is copied into your config.

## Install

```sh
opencode plugin add github:Tyler-Reagan/agent-primitives#main
```

This adds the plugin to your global `~/.config/opencode/opencode.json`. Following `#main`, OpenCode checks for updates on startup and every 24 hours.

The plugin reads `skills/`, `agents/`, and `.opencode/commands/` from the repo when it loads:

- Every skill is registered; `check-install` is not auto-invoked and runs only as `/check-install`.
- Every subagent in `agents/` (such as `comment-sicko`) is registered as a subagent.
- Every phase command is registered. `/ideate`, `/spec`, and `/plan` switch the session to the Plan agent first.
- The Plan agent writes seeds, specs, and plans to `<workspace>/docs/` and pages to `<workspace>/agent-pages/`, instead of `~/.opencode/plan` (see [Plan mode](#plan-mode)).

> **Note:** The plugin's `/review` replaces OpenCode's built-in `/review` command. The `review-against-plan` skill accounts for this and uses a fresh read-only subagent instead of calling `/review`.

### Working on a local clone

Point the global config at your checkout instead, so edits load without a release:

```jsonc
{
  "plugins": ["~/Projects/agent-primitives"]
}
```

### One route only

The plugin replaces the routes below. Before adding it, remove any `"skills"` entry that points at `agent-primitives/skills`, skills installed with `npx skills`, and command files copied into `~/.config/opencode/commands/`. Otherwise OpenCode loads each skill or command twice.

## Without the plugin

Install the skills through config or `npx skills`, then copy the command files.

### 1. Register the skills

Choose **one** option:

- **Point OpenCode at a local clone** in `~/.config/opencode/opencode.json`:

  ```jsonc
  {
    "skills": ["/path/to/agent-primitives/skills"]
  }
  ```

- **Or install with `npx skills`:**

  ```sh
  npx skills add Tyler-Reagan/agent-primitives
  ```

Do not use both routes, or OpenCode loads each skill twice.

### 2. Copy the commands

Copy the phase commands and `/name` wrappers into OpenCode's global commands directory:

```sh
cp /path/to/agent-primitives/.opencode/commands/*.md ~/.config/opencode/commands/
```

This adds `/ideate`, `/spec`, `/plan`, `/build`, `/tidy`, `/test`, `/review`, `/ship`, and `/check-install`. The same note about `/review` applies.

## Plan mode

`/ideate`, `/spec`, and `/plan` run on OpenCode's built-in Plan agent, which edits no project files. OpenCode tells it to write plan files only in `~/.opencode/plan`, but the browser pane refuses files outside the workspace or inside hidden folders, so pages written there can't be shown. The plugin changes two things on the Plan agent and keeps the rest:

- Its instructions name two places in place of `~/.opencode/plan`: `docs/seeds/`, `docs/spec-<slug>.md`, and `docs/plan-<slug>.md` for seeds, specs, and plans, and `<workspace>/agent-pages/` for pages.
- Eight edit rules allow `agent-pages/*`, `docs/seeds/*`, `docs/spec-*.md`, and `docs/plan-*.md`, each in a relative form and an absolute form (`*/agent-pages/*`, `*/docs/seeds/*`, and so on). Both forms are needed: edits inside the workspace are checked as relative paths and edits outside it as absolute ones, and `**/agent-pages/*` would miss the relative case. Every other edit is still denied, and the denial message names `docs/` and `agent-pages/` instead of `~/.opencode/plan`.

No config is needed. Remove any `agents.plan.permissions` rules for `agent-pages/` you added for older versions; they are harmless but repeat the plugin's. Do not allow broader patterns such as `docs/*` or `**/*.html`, which would let the Plan agent edit other docs or source files.

Without the plugin, config can add the edit rules but not change the instructions (OpenCode lets only plugins set them), so the Plan agent keeps writing to `~/.opencode/plan`.

Also add `agent-pages/` to `~/.config/git/ignore` (see [Getting Started](getting-started.md#one-time-settings)).

### Optional: Code Mode agents

Enable Code Mode agents so a builder and its checks run in one script:

```jsonc
{
  "experimental": {
    "codemode_agents": true
  }
}
```

## Verify

Run `/check-install` to check shared skill folders for duplicate installs, broken symlinks, and `agent-pages/` gitignore.
