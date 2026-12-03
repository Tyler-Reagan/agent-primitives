# opencode-components

Tyler's skills, agents and commands for [OpenCode](https://opencode.ai) (V2).

Only what OpenCode doesn't already do. Before adding anything, check it against OpenCode's
built-ins (`opencode plugin list --builtin`, the built-in commands `/init`, `/review`, `/goal`,
`/automation`, and the docs at `opencode.ai/docs`), and build only the gap.

| Path | What |
|---|---|
| `skills/pathfinder/` | Pathfinder for OpenCode: one task end to end on Thariq Shihipar's "find your unknowns" loop (0.3.0, V2-native) |
| `skills/quiz/` | Quiz before merge: an HTML report on a diff with a quiz you must pass; run it yourself with `@quiz [target]` |
| `keyboard-doctor` (not here) | ZMK/QMK firmware skills, loaded from `~/Projects/claude-components/plugins/keyboard-doctor/skills` as a second `skills` entry (one source for both harnesses) |
| `commands/deslop.md` | Slop pass on a diff: OpenCode's own `rmslop` command, adapted to any repo; run it as `/deslop [target]` |
| `NOTES.md` | Rolling feedback from real use (includes the Hermes-era entries, inherited 2026-12-01) |
| `WANTS.md` | What Tyler values in the coding workflow, in his words (moved from hermes-components) |
| `RESEARCH.md` | Findings and sources behind the workflow: why MAGI was dropped, the field, Thariq's loop |
| `research/` | Raw extracts, transcripts and posts behind `RESEARCH.md`, incl. Thariq's exact prompts |

Sibling repos: `claude-components` (Claude Code, which has the `pathfinder-cc` variant) and
`hermes-components` (Hermes, now Tyler's always-on personal assistant, not a coding harness).
Pathfinder started in Hermes; that variant was retired on 2026-12-01 (git history in
hermes-components keeps it). This is the OpenCode variant, rebuilt around OpenCode's own agents
rather than ported step for step, and the coding workflow's research and wants live here now.

## Install

Add the skills folder as a skill source in the global config (`~/.config/opencode/opencode.json`, or `opencode.jsonc` if that's the one you have;
don't create a second file):

```jsonc
{
  "skills": ["~/Projects/opencode-components/skills"]
}
```

`pathfinder` and `quiz` hide themselves from the model's skill list (`opencode/autoinvoke: false`),
so they only run when you load them: `@pathfinder <task>`, `@quiz [target]`.

Commands can't be discovered from a config path, so link the command in:

```sh
ln -sf ~/Projects/opencode-components/commands/deslop.md ~/.config/opencode/commands/deslop.md
```

Two one-time settings go with them:

```sh
# Pages the agents write for you are never committed, in any repo.
echo 'opencode-pages/' >> ~/.config/git/ignore
```

```jsonc
// ~/.config/opencode/opencode.json — the Plan agent may write pages, nothing else
{
  "agents": {
    "plan": {
      "permissions": [
        { "action": "edit", "resource": "**/opencode-pages/**", "effect": "allow" }
      ]
    }
  }
}
```

Pathfinder and Quiz write HTML to `<workspace>/opencode-pages/` because the desktop browser pane
refuses files outside the workspace or inside hidden folders, which rules out `~/.opencode/plan/`.
Plans themselves stay in `~/.opencode/plan/`.

No agents are shipped yet, so nothing links into `~/.config/opencode/agents/`.

Optional but recommended: turn on Code Mode agents, so Pathfinder's acceptance checks run in the
same script as its builder (it falls back to the `subagent` tool without it):

```jsonc
{ "experimental": { "codemode_agents": true } }
```

Optional reference for page-making: `git clone https://github.com/ThariqS/html-effectiveness
~/Projects/reference-repos/html-effectiveness`. Both skills point at it, and read it only when they
are about to write a page.
