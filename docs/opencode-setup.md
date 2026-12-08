# OpenCode Setup

OpenCode has no native plugin route for commands. Install the skills through config or `npx skills`, then copy the command files into `~/.config/opencode/commands/`.

## Install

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

This adds `/spec`, `/plan`, `/build`, `/test`, `/review`, `/ship`, `/deslop`, `/quiz`, and `/check-install`.

> **Note:** Installing `agent-primitives`'s `/review` command replaces OpenCode's built-in `/review` command. The `review-against-plan` skill accounts for this and uses a fresh read-only subagent instead of calling `/review`.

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
