# OpenCode Setup

OpenCode is the recommended harness. One plugin brings every skill and the phase commands (`/spec`, `/plan`, `/build`, `/test`, `/review`, `/ship`, `/magus`, and `/check-install`); nothing is copied into your config.

## Install

```sh
opencode plugin add github:Tyler-Reagan/agent-primitives#main
```

This adds the plugin to your global `~/.config/opencode/opencode.json`. Following `#main`, OpenCode checks for updates on startup and every 24 hours.

The plugin reads `skills/` and `.opencode/commands/` from the repo when it loads:

- Every skill is registered; `magus` and `check-install` are not auto-invoked and run only as `/magus` and `/check-install`.
- Every phase command is registered. `/spec` and `/plan` switch the session to the Plan agent first.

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

This adds `/spec`, `/plan`, `/build`, `/test`, `/review`, `/ship`, `/magus`, and `/check-install`. The same note about `/review` applies.

## Plan agent permissions

Add edit rules in `~/.config/opencode/opencode.json` so the Plan agent can write HTML pages to `<workspace>/agent-pages/` without editing source code:

```jsonc
{
  "agents": {
    "plan": {
      "permissions": [
        { "action": "edit", "resource": "agent-pages/*", "effect": "allow" },
        { "action": "edit", "resource": "*/agent-pages/*", "effect": "allow" }
      ]
    }
  },
  // Optional: enable Code Mode agents so a builder and its checks run in one script
  "experimental": {
    "codemode_agents": true
  }
}
```

Both `agent-pages/*` and `*/agent-pages/*` are required because `**/agent-pages/**` does not match relative workspace paths. Pages live inside `<workspace>/agent-pages/` because OpenCode's browser pane refuses files outside the workspace or inside hidden folders.

Also add `agent-pages/` to `~/.config/git/ignore` (see [Getting Started](getting-started.md#one-time-settings)).

## Verify

Run `/check-install` to check shared skill folders for duplicate installs, broken symlinks, and `agent-pages/` gitignore.
