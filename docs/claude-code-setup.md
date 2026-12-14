# Claude Code Setup

Claude Code installs `agent-primitives` as a native plugin with both skills and namespaced lifecycle commands.

## Install

### Marketplace install (recommended)

Run these commands inside Claude Code:

```text
/plugin marketplace add Tyler-Reagan/agent-primitives
/plugin install agent-primitives@agent-primitives
```

### Local clone

Run Claude Code with `--plugin-dir` pointing to your clone:

```sh
claude --plugin-dir /path/to/agent-primitives
```

## Usage

Phase commands load under the `agent-primitives` namespace:

- `/agent-primitives:ideate [idea or ask]`
- `/agent-primitives:spec <task>`
- `/agent-primitives:plan [spec or plan path]`
- `/agent-primitives:build [plan path]`
- `/agent-primitives:tidy [target]`
- `/agent-primitives:test [plan path]`
- `/agent-primitives:review [target]`
- `/agent-primitives:ship [target]`

Out-of-band install check (user-invoked only): `/agent-primitives:check-install`.

Because plugin commands are namespaced, Claude Code's built-in `/plan` and `/review` commands stay intact, and the reserved `/ship` name does not block `/agent-primitives:ship`.

Skills (including `magus`) remain model-invocable so phase commands and agents can load them. Any skill can also be invoked directly by name (for example `/agent-primitives:magus`).

## How it works

- `.claude-plugin/plugin.json` registers `skills/`, `agents/`, and `.claude/commands/`.
- `.claude-plugin/marketplace.json` registers the repository for `/plugin marketplace add`.
- `.claude/commands/*.md` carries `disable-model-invocation: true` so phase commands run only when you invoke them.

Do not install with `npx skills add` alongside the plugin, or Claude Code loads each skill twice.

## Verify

Run `/agent-primitives:check-install` to check for duplicate skill installs, broken symlinks, or missing `agent-pages/` gitignore.
