# opencode-components

Tyler's skills, agents and commands for [OpenCode](https://opencode.ai) (V2).

Only what OpenCode doesn't already do. Before adding anything, check it against OpenCode's
built-ins (`opencode plugin list --builtin`, the built-in commands `/init`, `/review`, `/goal`,
`/automation`, and the docs at `opencode.ai/docs`), and build only the gap.

| Path | What |
|---|---|
| `skills/pathfinder/` | Pathfinder for OpenCode: one task end to end on Thariq Shihipar's "find your unknowns" loop (draft) |
| `skills/quiz/` | Quiz before merge: an HTML report on a diff with a quiz you must pass; run it yourself with `@quiz [target]` |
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
