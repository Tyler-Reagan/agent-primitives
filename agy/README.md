# Antigravity (`agy`) components

This directory holds components adapted for [Google Antigravity](https://antigravity.google)
(`agy` CLI and the Antigravity App).

They live here inside `opencode-components` rather than in a separate sibling repo (a deliberate
divergence from `claude-components` and `hermes-components`: `claude-components` is a more mature
plugin repo, and `hermes-components` is no longer coding-oriented).

In Antigravity, standalone `commands/*.md` files are not used; every skill under `skills/<name>/`
is automatically exposed as a `/<name>` slash command.

| Path | What |
|---|---|
| `skills/pathfinder/` | Pathfinder for Antigravity: one task end to end on Thariq Shihipar's "find your unknowns" loop (`/pathfinder <task>`) |
| `skills/deslop/` | Slop pass on a diff, packaged as an `agy` skill so it registers as `/deslop [target]` |
| `skills/shrink-diff` | Symlink to `../../skills/shrink-diff`: repo-, harness-, and agent-agnostic diff consolidation skill (`/shrink-diff [target]`) |

## Install

### Option 1: Symlink into `~/.gemini/config/skills/` (recommended)

Use the repo's installer with `--agy` to symlink skill directories into `~/.gemini/config/skills/`
(read by both `agy` CLI and the Antigravity App):

```sh
~/src/github.com/opencode-components/install.sh --agy             # walk through and pick
~/src/github.com/opencode-components/install.sh --agy --all       # link every agy skill
~/src/github.com/opencode-components/install.sh --agy --list      # check what's linked
~/src/github.com/opencode-components/uninstall.sh --agy           # remove links this repo made
```

The links point back at this checkout, so `git pull` updates installed skills automatically. After
installing or updating, run `/skills reload` in an active `agy` session or start a new one.

### Option 2: Declarative manifest (`~/.gemini/config/skills.json`)

If you prefer not to create symlinks, register `agy/skills` directly in
`~/.gemini/config/skills.json` (read by both `agy` CLI and the Antigravity App):

```json
{
  "entries": [
    { "path": "~/src/github.com/opencode-components/agy/skills" }
  ]
}
```

## Optional one-time setup

- **Pathfinder plans directory (`~/.gemini/pathfinder/plans/`):** Pathfinder stores durable plans
  and implementation notes here so runs resume cleanly across sessions without touching project
  repos. Because it is outside the workspace, `agy` in `auto` mode may prompt once on first write
  unless you allow persistent non-workspace access or add a `write_file` allow rule via
  `/permissions`.
- **HTML reference gallery (optional):** `git clone https://github.com/ThariqS/html-effectiveness
  ~/Projects/reference-repos/html-effectiveness`. Pathfinder points at it only when generating an
  HTML page.
