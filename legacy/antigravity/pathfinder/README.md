# Pathfinder (Antigravity / `agy`)

Pathfinder runs one task end to end on Thariq Shihipar's "find your unknowns" loop. Your prompt
is the map, the codebase is the territory, and the gap between them is your unknowns: what you
didn't know to ask for. Pathfinder closes that gap before the build and checks it after. Facts
are the agent's to find; decisions are yours.

This Antigravity variant adapts the OpenCode V2 skill to `agy`'s native primitives: genuinely
read-only `research` subagents, `ask_question` forms, `/artifact` Markdown/Mermaid review,
fresh-context `self` builders with native `Workspace="branch"`/`share` isolation (or
`run_workflow`), `/deslop`, inline-commentable CLI `/diff`, and a fresh read-only `research`
reviewer.

## Usage

- `/pathfinder <task>` starts a run. (`agy` automatically registers every skill as `/<name>`.)
- `/pathfinder` with no task resumes the newest run in `~/.gemini/pathfinder/plans/` whose plan
  has `status: on`.
- A run ends when the task is finished or you end it: the plan gets `status: ended` and the agent
  says "Pathfinder: off".

Install: run `./install.sh --agy` from the repo root, or register `agy/skills` in
`~/.gemini/config/skills.json` (see [agy/README.md](../../README.md)).

## The flow

```
  /pathfinder <task>

  THE GAP: your prompt (the map) vs. the codebase (the territory)
  Facts are the agent's to find. Decisions are yours.

 ┌─ MAP-MAKING ── plan mode / skill boundary: read only, no code edits ─┐
 │                                                                       │
 │  1  Survey: find what you don't know you don't know                   │
 │      research subagents ── read-only sandbox, return file:line facts  │
 │      artifacts / HTML ─── /artifact Mermaid; scratch HTML via open    │
 │      /btw ─────────────── side questions in a read-only fork          │
 │                                                                       │
 │  2  Chart: settle the route                                           │
 │      ask_question ─────── structured forms, (Recommended) first       │
 │      plan file ────────── Route + decisions + defaults = contract     │
 │      ~/.gemini/pathfinder/plans/ (+ optional /artifact mirror)        │
 │                                                                       │
 └──── YOU approve the plan (and Shift+Tab out of plan mode if on it) ───┘
                  "the map is good enough to walk"
                           │
 ┌─ WALKING ───────────────▼─────────────────────────────────────────────┐
 │  3  Build: from the map alone                                         │
 │      fresh self subagent (or run_workflow) given only the plan path   │
 │        → a fresh context is the test that the map stands alone        │
 │      Workspace="branch"|"share" for parallel builders                 │
 │      <plan>-notes.md: deviations, conservative choice                 │
 │      /goal (optional): stop hook requires evidence per deliverable    │
 │                                                                       │
 │  4  Inspect: find what went wrong                                     │
 │      checks (shell) → /deslop → /diff (inline comments: c, send: y)   │
 │        → fresh read-only research reviewer (plan + notes + diff)      │
 │      a deviation that changes a decision goes back to step 2,         │
 │        and to you                                                     │
 │                                                                       │
 │  5  Optional: close your own gap                                      │
 │      buy-in doc · ELI5 page                                           │
 └───────────────────────────────────────────────────────────────────────┘
   underneath: conversation title (ConversationService) + plan Route
               plan front matter pathfinder: {status, task} = durable state
               newest plan in ~/.gemini/pathfinder/plans/ with status: on = resume
```

## What holds each part

| Step | Held by |
|---|---|
| 1-2 Survey, Chart | Harness: `research` read-only sandbox (no network), `ask_question`, `/artifact` inline commenting. You: `/btw`, `plan` mode (`Shift+Tab`). Skill text: staying off workspace code during Map-making |
| Approval → Build | You: explicit approval (and switching out of `plan` mode if active). Skill text: refuses to build before approval |
| 3 Build | Harness: fresh `self` subagent context (or `run_workflow`), native `Workspace="branch"`/`share` isolation. Skill text: builder brief (notes, conservative deviations). You: `/goal` (harness stop hook), optional |
| 4 Inspect | Skill text: run checks yourself, don't trust the builder. This repo's skill: `/deslop`. Harness command: `/diff` with inline comments. Harness subagent: fresh read-only `research` reviewer given plan + notes + scratch `review.diff` |
| 5 Optional | Skill text only; skipped unless you ask |
| Session title, Route, resume | `ConversationService/UpdateConversation` (title in `/resume`) + optional `update_steps` + durable plan file in `~/.gemini/pathfinder/plans/` |

## Known gaps

- `agy`'s `plan` mode prepends `/plan` instructions and uses `artifactReviewPolicy`; it does **not**
  physically remove `write_file`/`edit_file` tools like OpenCode's Plan agent. Staying off code
  during Map-making is held by skill discipline (and `default`-mode edit confirmations if used).
- `agy` has no `autoinvoke: false` frontmatter key (`disable-slash-command: true` hides a skill
  from `/`, the opposite). Preventing unprompted activation relies on the negative trigger in
  `SKILL.md`'s `description` plus the Entry guard.
- `agy` has no built-in `/review` slash command, so Inspect uses a fresh read-only `research`
  subagent instead. Because `research` has no shell tool, the parent writes `git diff` to a
  scratch file first.
- Plans and notes live outside the workspace (`~/.gemini/pathfinder/plans/`), so `auto` mode may
  prompt on first write unless you grant persistent non-workspace access or add a `/permissions`
  allow rule.

## Files

| File | What |
|---|---|
| `SKILL.md` | The skill the model reads: flow, legibility rules, Build and Inspect briefs, gotchas |
| `references/techniques.md` | Thariq's prompts per stage, and where each runs in Antigravity (`agy`) |
| `references/parallel-build.md` | Several builders from one plan: file ownership, `branch`/`share` isolation, merge-before-kill |
