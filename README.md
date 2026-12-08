# agent-primitives

Tyler Reagan's development-workflow skills, written once for every coding harness and every model:
OpenCode, Claude Code, Antigravity, Codex and Cursor. A personal set, built after Addy Osmani's
[agent-skills](https://github.com/addyosmani/agent-skills) (layout, manifests, skill anatomy),
Lauren Tan's [pstack](https://github.com/cursor/plugins/tree/main/pstack) (a setup skill that
writes a per-harness rule) and Matt Pocock's [skills](https://github.com/mattpocock/skills)
(small, sharp, harness-neutral skills).

Only what the harness doesn't already do. Skills name capabilities (`ask-user`, `fresh-builder`,
`pages-dir`, …), and `setup-agent-primitives` writes a short always-applied rule that maps each
one to the current harness's own feature. Without the rule, skills use plain defaults. How to
write a skill: [CONTRIBUTING.md](CONTRIBUTING.md).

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

### Define

| Command | What it does | Skills |
|---|---|---|
| `/spec <task>` | Finds what you don't know about the task, then settles its decisions with you (in plan mode) | [`find-unknowns`](skills/find-unknowns/SKILL.md), [`interview-me`](skills/interview-me/SKILL.md) |

### Plan

| Command | What it does | Skills |
|---|---|---|
| `/plan [plan path]` | Writes the plan a builder can follow alone; a decisions-first page at three or more decisions (in plan mode) | [`write-plan`](skills/write-plan/SKILL.md), [`make-pages`](skills/make-pages/SKILL.md) |

### Build

| Command | What it does | Skills |
|---|---|---|
| `/build [plan path]` | A fresh builder builds the newest plan (or the one given), logging deviations | [`build-from-plan`](skills/build-from-plan/SKILL.md) |

### Verify

| Command | What it does | Skills |
|---|---|---|
| `/test [plan path]` | Runs the plan's acceptance checks and the project's checks, with real output | [`run-checks`](skills/run-checks/SKILL.md) |

### Review

| Command | What it does | Skills |
|---|---|---|
| `/review [target]` | Deslops the change, then an independent review against the plan and notes | [`deslop`](skills/deslop/SKILL.md) (also `/deslop [target]`), [`review-against-plan`](skills/review-against-plan/SKILL.md) |

### Ship

| Command | What it does | Skills |
|---|---|---|
| `/ship [target]` | Quizzes you on the change; offers a buy-in doc and an ELI5 (default skip) | [`quiz`](skills/quiz/SKILL.md) (also `/quiz [target]`), [`buy-in-doc`](skills/buy-in-doc/SKILL.md), [`eli5`](skills/eli5/SKILL.md) |

### Meta

| Command | What it does | Skills |
|---|---|---|
| `/setup-agent-primitives` | Writes or checks the capability rule for the current harness | [`setup-agent-primitives`](skills/setup-agent-primitives/SKILL.md) |

The commands, and `setup-agent-primitives`, run only when you ask; the skills a command invokes
stay model-invocable so it can load them.

- **Claude Code** gets the commands from the plugin, namespaced: `/agent-primitives:spec` …
  `/agent-primitives:ship`, so its built-in `/plan` and `/review` and the reserved `/ship` stay.
  Unverified: whether it also refuses a plugin command named `ship`; if
  `/agent-primitives:ship` doesn't load, set `CLAUDE_CODE_DISABLE_SHIP=1` or ask for `quiz` by
  name. `link.sh --claude` links skills only (see Install).
- **OpenCode:** the linked `/review` replaces OpenCode's built-in `/review`.

Legacy, harness-bound, not in the portable set: `pathfinder` (see [Legacy](#legacy)).

## Harness support

**P** probed · **D** documented · **U** unverified. Each capability's mapping, per harness, is in
[`skills/setup-agent-primitives/references/harnesses.md`](skills/setup-agent-primitives/references/harnesses.md).

| | OpenCode | Claude Code | Antigravity | Codex | Cursor |
|---|---|---|---|---|---|
| Skills from `~/.agents/skills` | P | — (`~/.claude/skills`) | — (`~/.gemini/config/skills`), D | D | D |
| Only when asked | P `opencode/autoinvoke: false` | D `disable-model-invocation` | P description sentence | D description sentence | D `disable-model-invocation` |
| `/name` | P `.opencode/commands` | D skills are `/name` | P skills are `/name` | D `@name` | D skills are `/name` |
| Phase commands | P `.opencode/commands` | D plugin, `/agent-primitives:<phase>` | U converted `.gemini/commands` | — | — |
| Setup rule | D own file + `instructions` | D `~/.claude/rules/` | D block in `~/.gemini/GEMINI.md` | D block in `~/.codex/AGENTS.md` | U `~/.cursor/rules/*.mdc`, or paste into Settings |
| Link target | `--agents`, `--opencode` | `--claude` | `--agy` | `--agents` | `--agents` |

## Install

Use one path per machine, never both: linked skills and a plugin copy of the same skill show up twice,
and a plugin cache goes stale without telling you.

### Owner: link the checkout

```sh
~/Projects/agent-primitives/scripts/link.sh --dry-run --agents --claude --opencode --agy --all
~/Projects/agent-primitives/scripts/link.sh --agents --claude --opencode --agy --all
~/Projects/agent-primitives/scripts/link.sh --list --agents --claude --opencode --agy --cursor
~/Projects/agent-primitives/scripts/unlink.sh --agy pathfinder      # remove one link
```

| Target | Links |
|---|---|
| `--agents` (default) | `skills/*` → `~/.agents/skills` (Codex, Cursor, OpenCode) |
| `--claude` | `skills/*` → `~/.claude/skills` (each skill is `/name`); not the phase commands: a linked `plan.md` or `review.md` would replace the built-ins and `ship` wouldn't load, so they come from the plugin |
| `--opencode` | `.opencode/commands/*` (phase commands and wrappers) → `~/.config/opencode/commands`, `legacy/opencode/*` → `~/.config/opencode/skills` |
| `--agy` | `skills/*`, `legacy/antigravity/*` → `~/.gemini/config/skills` |
| `--cursor` | nothing yet: Cursor reads `~/.agents/skills`, and the `~/.cursor/commands` format is unverified |

The links point back at the checkout, so edits and `git pull` are live. Neither script touches a
path it didn't link: a name that's already taken is skipped unless you pass `--force`, which backs
it up first. Run with no names on a terminal for a menu; `--dry-run` prints each link and changes
nothing. Every folder has an env override (`link.sh --help`). Cursor also reads
`~/.claude/skills`, so `--agents` with `--claude` lists each skill twice there.

Then run `setup-agent-primitives` once in each harness (`/setup-agent-primitives`).

### Everyone else: a plugin, or `npx skills`

```sh
/plugin marketplace add Tyler-Reagan/agent-primitives        # Claude Code
/plugin install agent-primitives@agent-primitives

codex plugin marketplace add Tyler-Reagan/agent-primitives   # Codex
codex plugin add agent-primitives@agent-primitives

agy plugin install https://github.com/Tyler-Reagan/agent-primitives.git   # Antigravity

npx skills add Tyler-Reagan/agent-primitives                 # any harness that reads ~/.agents/skills (Cursor, Codex, OpenCode)
```

Cursor's plugin manifest is in `.cursor-plugin/`; installing it from a GitHub repo is untested.
Antigravity's plugin install converts the `.gemini/commands/*.toml` commands to skills, but some
`agy` releases don't list them; the skills themselves are `/name` either way.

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

Keep only one Pathfinder variant per harness installed. Antigravity facts that still hold:

- `agy` CLI and the Antigravity App both read global skills from `~/.gemini/config/skills/`; every
  skill there is also a `/<name>` command.
- After linking or updating, run `/skills reload` in an `agy` session, or start a new one.
- Instead of symlinks, a folder can be registered in `~/.gemini/config/skills.json`:
  `{ "entries": [ { "path": "<folder>" } ] }`.
- The Antigravity Pathfinder keeps plans in `~/.gemini/pathfinder/plans/`. That's outside the
  workspace, so `auto` mode may prompt on the first write unless `/permissions` allows it.

## Roadmap

- **Done:** Pathfinder decomposed into the phase skills and commands above.
- **Next:** retire legacy Pathfinder once the phases have proved themselves in real use, and
  decide whether to route the skills pstack-style.
- keyboard-doctor and career-portfolio move to their own repos.
- Ideas: a generated site from the skills; CI running `scripts/validate.sh`; trigger evals;
  cleaning broken links in `~/.cursor/skills` and `~/.codex/skills`; removing the stale
  `jev-manager` plugin from Claude Code; folding in agent-setup-audit and product-discovery.

## Repo

`AGENTS.md` (repo map and invariants), `CONTRIBUTING.md` (authoring guide), `research/` (findings
and sources behind the workflow, and `wants.md`), `docs/plans/` (past plans),
`scripts/validate.sh` (run before committing).

Sibling repos: `claude-components` (Claude Code plugins, including `pathfinder-cc` and
keyboard-doctor, for now) and `hermes-components` (Hermes, Tyler's always-on personal assistant).
