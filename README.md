# opencode-components

Tyler's skills, agents and commands for [OpenCode](https://opencode.ai) (V2).

Only what OpenCode doesn't already do. Before adding anything, check it against OpenCode's
built-ins (`opencode plugin list --builtin`, the built-in commands `/init`, `/review`, `/goal`,
`/automation`, and the docs at `opencode.ai/docs`), and build only the gap.

| Path | What |
|---|---|
| `skills/pathfinder/` | Pathfinder for OpenCode: one task end to end on Thariq Shihipar's "find your unknowns" loop (draft) |
| `NOTES.md` | Rolling feedback from real use |

Sibling repos: `hermes-components` (Hermes) and `claude-components` (Claude Code). Pathfinder
started there; this is the OpenCode variant, rebuilt around OpenCode's own agents rather than
ported step for step.

## Install

Add the skills folder as a skill source in the global config (`~/.config/opencode/opencode.json`, or `opencode.jsonc` if that's the one you have;
don't create a second file):

```jsonc
{
  "skills": ["~/Projects/opencode-components/skills"]
}
```

`pathfinder` hides itself from the model's skill list (`opencode/autoinvoke: false`), so it only
runs when you load it: `@pathfinder <task>`.
