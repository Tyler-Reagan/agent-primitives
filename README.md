# agent-primitives

Tyler Reagan's development-workflow skills, written once for every coding harness and every model:
OpenCode, Claude Code, Antigravity, Codex and Cursor. A personal set, built after Addy Osmani's
[agent-skills](https://github.com/addyosmani/agent-skills) (layout, manifests, skill anatomy),
Lauren Tan's [pstack](https://github.com/cursor/plugins/tree/main/pstack) (a per-harness setup
skill, since dropped for harness-agnostic skills) and Matt Pocock's [skills](https://github.com/mattpocock/skills)
(small, sharp, harness-neutral skills).

Only what the harness doesn't already do. Skills say what they need in plain words ("ask the
user, with your question tool if you have one") with a fallback, and the agent maps that to its
own harness's tools. How to write a skill: [CONTRIBUTING.md](CONTRIBUTING.md).

## Skills

The lifecycle after Addy Osmani's [agent-skills](https://skills.addy.ie/lifecycle): one command per
phase, each invoking that phase's skills. Every skill also works on its own, by name.

```
  DEFINE      PLAN       BUILD       VERIFY     REVIEW       SHIP
  /spec   →   /plan   →  /build   →  /test   →  /review   →  /ship
```

The plan lives in one file per task in `plan-dir`: `/spec` writes the task, what it found and the
decisions; `/plan` adds the route, steps and acceptance checks; `/build` hands it to a fresh
builder that keeps `<plan>-notes.md`.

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
| `/check-install [all\|harness …]` | Read-only: reports duplicate skills or commands, broken links, built-in collisions and missing one-time settings in the harnesses you pick, each with its fix | [`check-install`](skills/check-install/SKILL.md) |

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

Legacy, harness-bound, not in the portable set: `pathfinder` (see [Legacy](#legacy)).

## Quick Start

**Any harness, one command.** The open [skills CLI](https://github.com/vercel-labs/skills) installs
the skills into the harnesses you pick (Claude Code, Antigravity, Codex, Cursor, OpenCode, …):

```sh
npx skills add Tyler-Reagan/agent-primitives            # all skills
npx skills add Tyler-Reagan/agent-primitives --list     # browse first
npx skills add Tyler-Reagan/agent-primitives --skill deslop
```

That installs skills only. The phase commands (`/spec` … `/ship`) come with a harness's native
plugin, below. **Use one route per harness:** `npx skills` and a plugin in the same harness show
every skill twice.

<details>
<summary><b>Claude Code</b>: plugin, with the phase commands</summary>

```
/plugin marketplace add Tyler-Reagan/agent-primitives
/plugin install agent-primitives@agent-primitives
```

The commands are namespaced (`/agent-primitives:spec` …), so the built-in `/plan` and `/review`
stay. Working from a clone: `claude --plugin-dir /path/to/agent-primitives`.

</details>

<details>
<summary><b>Antigravity</b> (CLI, App, IDE): plugin, with the phase commands</summary>

```sh
agy plugin install https://github.com/Tyler-Reagan/agent-primitives.git
agy plugin install ./agent-primitives        # from a clone
```

Antigravity reads `.antigravity-plugin/plugin.json`. Commands are skills there, so the phase
commands arrive as skills, prefixed with the plugin's name: `/agent-primitives:spec` …, so the
built-in `/plan` stays (Antigravity has no built-in `/review`, `/test`, `/build`, `/ship` or
`/spec`). A plugin installed in the App also shows in the CLI, and the CLI, App and IDE share
installed plugins.

</details>

<details>
<summary><b>Codex</b>: plugin, skills only</summary>

```sh
codex plugin marketplace add Tyler-Reagan/agent-primitives
codex plugin add agent-primitives@agent-primitives
```

Codex plugins carry skills, not commands: invoke the phase's skills by name (`$find-unknowns`, …).

</details>

<details>
<summary><b>Cursor</b>: <code>npx skills</code></summary>

Use `npx skills add` above. The plugin manifest in `.cursor-plugin/` is untested.

</details>

<details>
<summary><b>OpenCode</b>: config path, plus the commands by hand</summary>

OpenCode has no plugin route for commands. Point it at the skills, either with `npx skills add`
or in `~/.config/opencode/opencode.json`:

```jsonc
{ "skills": ["/path/to/agent-primitives/skills"] }
```

Then copy (or link) the commands, phase commands and `/name` wrappers alike:

```sh
cp /path/to/agent-primitives/.opencode/commands/*.md ~/.config/opencode/commands/
```

</details>

Then add the [one-time settings](#one-time-settings), and run `check-install` in any harness to
confirm (it checks the harnesses you pick, and writes nothing): `/agent-primitives:check-install`
in Claude Code and Antigravity, `/check-install` in OpenCode and Cursor, `$check-install` in Codex.
Run it again after installing something, updating a harness or moving your clone.

## Harness support

**P** probed · **D** documented · **U** unverified. Skills are harness-agnostic; what each harness
loads and from where is in
[`skills/check-install/references/harness-paths.json`](skills/check-install/references/harness-paths.json),
and the probe evidence in [`research/harness-capabilities-2026-12-07.md`](research/harness-capabilities-2026-12-07.md).

| | OpenCode | Claude Code | Antigravity | Codex | Cursor |
|---|---|---|---|---|---|
| Skills from `~/.agents/skills` | P | — (`~/.claude/skills`) | — (`~/.gemini/config/skills`), D | D | D |
| Only when asked | P `opencode/autoinvoke: false` | D `disable-model-invocation` | P description sentence | D description sentence | D `disable-model-invocation` |
| `/name` | P `.opencode/commands` | D skills are `/name` | P skills are `/name` | D `@name` | D skills are `/name` |
| Phase commands | P `.opencode/commands` | D plugin, `/agent-primitives:<phase>` | D plugin, as skills from `.antigravity/commands` | — (skills only) | — |
| `check-install` plugin scan | — (no plugins) | P `installed_plugins.json` | D `~/.gemini/config/plugins/` | U (reported as not checked) | P newest copy in `~/.cursor/plugins/cache/` |

### One-time settings

```sh
# Pages the agents write are never committed, in any repo.
echo 'agent-pages/' >> ~/.config/git/ignore
```

```jsonc
// ~/.config/opencode/opencode.json: the Plan agent may write pages, nothing else
{
  "agents": {
    "plan": {
      "permissions": [
        { "action": "edit", "resource": "agent-pages/*", "effect": "allow" },
        { "action": "edit", "resource": "*/agent-pages/*", "effect": "allow" }
      ]
    }
  },
  // optional: Code Mode agents, so a builder and its checks run in one script
  "experimental": { "codemode_agents": true }
}
```

Pages go in `<workspace>/agent-pages/` because OpenCode's browser pane refuses files outside the
workspace or in hidden folders. `**/agent-pages/**` doesn't match relative workspace paths, so the
Plan rule needs both entries. Optional reference for page-making:
`git clone https://github.com/ThariqS/html-effectiveness ~/Projects/reference-repos/html-effectiveness`.

## Legacy

`legacy/<harness>/<name>/` holds harness-bound skills, outside the portable set and the plugins. The phase
commands replace Pathfinder; it stays until they've proved themselves (see Roadmap).

| Path | What |
|---|---|
| [`legacy/opencode/pathfinder/`](legacy/opencode/pathfinder/) | Pathfinder for OpenCode: one task end to end on Thariq Shihipar's "find your unknowns" loop; `@pathfinder <task>` |
| [`legacy/antigravity/pathfinder/`](legacy/antigravity/pathfinder/) | The same for Antigravity (`agy` CLI and App); `/pathfinder <task>` |

Install one by copying (or linking) its folder into the harness's skill folder:
`~/.config/opencode/skills/` or `~/.gemini/config/skills/`. Keep only one Pathfinder variant per
harness installed. Antigravity facts that still hold:

- `agy` CLI and the Antigravity App both read global skills from `~/.gemini/config/skills/`; every
  skill there is also a `/<name>` command.
- After installing or updating, run `/skills reload` in an `agy` session, or start a new one.
- Instead of symlinks, a folder can be registered in `~/.gemini/config/skills.json`:
  `{ "entries": [ { "path": "<folder>" } ] }`.
- The Antigravity Pathfinder keeps plans in `~/.gemini/pathfinder/plans/`. That's outside the
  workspace, so `auto` mode may prompt on the first write unless `/permissions` allows it.

## Roadmap

- **Done:** Pathfinder decomposed into the phase skills and commands above.
- **Next:** retire legacy Pathfinder once the phases have proved themselves in real use, and
  probe where Codex plugin installs land, so `check-install` can scan them.
- keyboard-doctor and career-portfolio move to their own repos.
- Ideas: a generated site from the skills; CI running `scripts/validate.sh`; trigger evals;
  cleaning broken links in `~/.cursor/skills` and `~/.codex/skills`; removing the stale
  `jev-manager` plugin from Claude Code; folding in agent-setup-audit and product-discovery.

## Repo

`AGENTS.md` (repo map and invariants), `CONTRIBUTING.md` (authoring guide), `research/` (findings
and sources behind the workflow, and `wants.md`), `docs/plans/` (past plans), `commands-source/`
(phase command sources), `scripts/sync-commands.sh` (writes the wrappers and the lifecycle index),
`scripts/validate.sh` (run before committing).

Sibling repos: `claude-components` (Claude Code plugins, including `pathfinder-cc` and
keyboard-doctor, for now) and `hermes-components` (Hermes, Tyler's always-on personal assistant).
