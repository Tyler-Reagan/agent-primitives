# Antigravity Setup

Antigravity (CLI, App, and IDE) installs `agent-primitives` as a native plugin. The CLI, App, and IDE share installed plugins.

## Install

### From GitHub (recommended)

```sh
agy plugin install https://github.com/Tyler-Reagan/agent-primitives.git
```

### From a local clone

```sh
agy plugin install /path/to/agent-primitives
```

Antigravity reads `.antigravity-plugin/plugin.json` and installs the plugin into `~/.gemini/config/plugins/`.

Do not also install with `npx skills add` in Antigravity, or skills load twice.

## Usage

Antigravity represents commands as skills. Phase commands arrive as namespaced skills prefixed with `agent-primitives`:

- `/agent-primitives:ideate [idea or ask]`
- `/agent-primitives:spec <task>`
- `/agent-primitives:plan [spec or plan path]`
- `/agent-primitives:build [plan path]`
- `/agent-primitives:tidy [target]`
- `/agent-primitives:test [plan path]`
- `/agent-primitives:review [target]`
- `/agent-primitives:ship [target]`

Out-of-band install check (user-invoked only): `/agent-primitives:check-install`. Other skills (including `magus`) stay model-invocable and can also be invoked directly as `/agent-primitives:<name>`.

Because plugin skills are namespaced, Antigravity's built-in `/plan` command stays intact.

## How it works

- `.antigravity-plugin/plugin.json` adds `.antigravity/commands` to the plugin's skills alongside the default `skills/` directory.
- `.antigravity/commands/<phase>/SKILL.md` defines each phase command as a `/name`-only skill with `disable-model-invocation: true`.
- After updating a local install, run `/skills reload` in an `agy` session or start a new session.

## Verify

Run `/agent-primitives:check-install` to check for duplicate skill installs, broken symlinks, or missing `agent-pages/` gitignore.
