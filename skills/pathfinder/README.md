# Pathfinder (OpenCode)

Pathfinder runs one task end to end on Thariq Shihipar's "find your unknowns" loop. Your prompt
is the map, the codebase is the territory, and the gap between them is your unknowns: what you
didn't know to ask for. Pathfinder closes that gap before the build and checks it after. Facts
are the agent's to find; decisions are yours. This OpenCode variant leans on boundaries the
harness already enforces rather than on bookkeeping: map-making happens in the Plan agent, which
can't change the code; the build and the review each run in a fresh subagent context that didn't
produce what it works on; and decisions reach you through the `question` tool.

## Usage

- `@pathfinder <task>` starts a run. It never starts on its own (`opencode/autoinvoke: false`).
- `@pathfinder` with no task resumes the newest run whose plan has `status: on`.
- A run ends when the task is finished or you end it: the plan gets `status: ended` and the agent
  says "Pathfinder: off".

Install: add this repo's `skills` folder to the `skills` list in your OpenCode config (see the
[repo README](../../README.md#install)).

## The flow

```
  @pathfinder <task>

  THE GAP: your prompt (the map) vs. the codebase (the territory)
  Facts are the agent's to find. Decisions are yours.

 ┌─ MAP-MAKING ── Plan agent: can read the code, cannot change it ───────┐
 │                                                                       │
 │  1  Survey: find what you don't know you don't know                   │
 │       explore subagents ── read the code in parallel, return facts    │
 │       HTML pages ──────── browser pane (desktop) ── you react         │
 │       /btw ────────────── your side questions, kept out of the run    │
 │                                                                       │
 │  2  Chart: settle the route                                           │
 │       question tool ───── forms, recommended option first             │
 │       plan file ───────── decisions + defaults = the contract         │
 │       ~/.opencode/plan/ ─ plan, mocks and notes all live here         │
 │                                                                       │
 └──────────── YOU switch Plan → Build (Shift+Tab) ──────────────────────┘
                 "the map is good enough to walk"
                          │
 ┌─ WALKING ──────────────▼──────────────────────────────────────────────┐
 │  3  Build: from the map alone                                         │
 │       general subagent given only the plan path                       │
 │         → a fresh context is the test that the map stands alone       │
 │       Code Mode agent() when the plan names another model             │
 │       worktree per builder when parallel                              │
 │       notes file: deviations, conservative choice ──┐                 │
 │       /goal (optional): judge holds it to the       │ a deviation     │
 │         acceptance checks, evidence only            │ that changes a  │
 │                                                     │ decision goes   │
 │  4  Inspect: find what went wrong                   │ back to step 2  │
 │       checks (shell) → /diff (your taste calls)     │ and to you      │
 │         → reviewer in a fresh context ◄── your choice above           │
 │           (interim: read-only explore subagent, diff pasted in,       │
 │            until issue #1; not the built-in /review)                  │
 │                                                                       │
 │  5  Optional: close your own gap                                      │
 │       buy-in doc · ELI5 page                                          │
 └───────────────────────────────────────────────────────────────────────┘
   underneath: todo list = where the run is
               plan front matter pathfinder: {status, task} = the state
               plan file or session search = picking a run back up
```

## What holds each part

| Step | Held by |
|---|---|
| 1-2 Survey, Chart | Harness: the Plan agent can't change code (it writes only in `~/.opencode/plan/`), `explore` subagents, `question`. You: `/btw` |
| Plan → Build | You: Shift+Tab. The skill only refuses to build in Plan |
| 3 Build | Harness: a fresh `general` subagent context. Skill text: its brief (notes, conservative deviations, real check output). You: `/goal`, optional |
| 4 Inspect | Skill text: run the checks, don't trust the builder. You: `/diff`. Harness: the reviewer's fresh context, and `explore` can't edit |
| 5 Optional | Skill text only; skipped unless you ask. The quiz on the diff is its own skill, [`@quiz`](../quiz/SKILL.md), run whenever you want |
| Todo list, plan state, resume | Skill text only |

## Known gaps

- Unverified: whether the desktop browser pane opens HTML from `~/.opencode/plan/`. If it
  doesn't, the agent gives the file path.
- Unverified: moving a builder's child session into its worktree with `session.move`. Builders
  get the worktree path and use it for every file path and as the shell `workdir` instead.
- The reviewer is interim: an `explore` subagent, which can't edit, given the diff in its
  prompt because it may not be able to run shell. The proper reviewer is planned in
  [issue #1](https://github.com/Tyler-Reagan/opencode-components/issues/1). The built-in
  `/review` isn't used because it runs in the current session, with full context and edit rights.
- No pane shows the run map; the todo list is the only view of where a run is.
- The plan lives outside the repo; copy it in at the end to keep it with the project.

## Files

| File | What |
|---|---|
| `SKILL.md` | The skill the model reads: flow, legibility rules, Build and Inspect briefs, gotchas |
| `references/techniques.md` | Thariq's prompts per stage, and where each runs in OpenCode |
| `references/parallel-build.md` | Several builders from one plan: file ownership, worktrees, checks |
