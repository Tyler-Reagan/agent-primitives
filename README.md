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

| Phase | Skill | What | Wrapper |
|---|---|---|---|
| Define | [`find-unknowns`](skills/find-unknowns/SKILL.md), [`interview-me`](skills/interview-me/SKILL.md) | Finds the task's unknowns; settles its decisions with you | `/spec <task>` |
| Plan | [`write-plan`](skills/write-plan/SKILL.md), [`make-pages`](skills/make-pages/SKILL.md) | Writes the plan file; pages when seeing beats reading | `/plan [plan path]` |
| Build | [`build-from-plan`](skills/build-from-plan/SKILL.md) | A fresh builder builds the plan alone | `/build [plan path]` |
| Verify | [`run-checks`](skills/run-checks/SKILL.md) | Runs the acceptance and project checks yourself | `/test [plan path]` |
| Review | [`review-against-plan`](skills/review-against-plan/SKILL.md) | An independent review against the plan and notes | `/review [target]` |
| Ship | [`buy-in-doc`](skills/buy-in-doc/SKILL.md), [`eli5`](skills/eli5/SKILL.md) | A shareable buy-in doc; a plain explanation page | `/ship [target]` |
| Review | [`deslop`](skills/deslop/SKILL.md) | Removes AI slop from a change (default: the branch since its merge-base, plus uncommitted changes), editing in place | `/deslop [target]` |
| Ship | [`quiz`](skills/quiz/SKILL.md) | An HTML report on a diff with a quiz you must pass before merging | `/quiz [target]` |
| Meta | [`setup-agent-primitives`](skills/setup-agent-primitives/SKILL.md) | Writes or checks the capability rule for the current harness | `/setup-agent-primitives` |

All three run only when you ask (`disable-model-invocation`, plus each harness's equivalent).
Legacy, harness-bound, not in the portable set: `pathfinder` (see [Legacy](#legacy)).

## Harness support

**P** probed · **D** documented · **U** unverified. Each capability's mapping, per harness, is in
[`skills/setup-agent-primitives/references/harnesses.md`](skills/setup-agent-primitives/references/harnesses.md).

| | OpenCode | Claude Code | Antigravity | Codex | Cursor |
|---|---|---|---|---|---|
| Skills from `~/.agents/skills` | P | — (`~/.claude/skills`) | — (`~/.gemini/config/skills`), D | D | D |
| Only when asked | P `opencode/autoinvoke: false` | D `disable-model-invocation` | P description sentence | D description sentence | D `disable-model-invocation` |
| `/name` | P `.opencode/commands` | D skills are `/name` | P skills are `/name` | D `@name` | D skills are `/name` |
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
| `--claude` | `skills/*` → `~/.claude/skills` (each skill is `/name`) |
| `--opencode` | `.opencode/commands/*` → `~/.config/opencode/commands`, `legacy/opencode/*` → `~/.config/opencode/skills` |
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
Antigravity's plugin install converts the `.gemini/commands/*.toml` wrappers to skills, but some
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

`legacy/<harness>/<name>/` holds harness-bound skills, outside the portable set and the plugins.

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

- **Next:** decompose Pathfinder into atomic skills (Define, Plan, Build, Verify, Review), and
  decide whether to route them pstack-style.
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
