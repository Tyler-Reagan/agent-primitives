# Pathfinder (OpenCode)

Pathfinder runs one task end to end on Thariq Shihipar's "find your unknowns" loop. Your prompt
is the map, the codebase is the territory, and the gap between them is your unknowns: what you
didn't know to ask for. Pathfinder closes that gap before the build and checks it after. Facts
are the agent's to find; decisions are yours. This OpenCode variant leans on boundaries the
harness already enforces rather than on bookkeeping: map-making happens in the Plan agent, which
can't change the code; the build runs in a fresh subagent context that didn't produce the map; the
checks and the review are native commands, `/deslop` and `/review`, run on the finished code; and
decisions reach you through the `question` tool.

## Usage

- `@pathfinder <task>` starts a run. It never starts on its own: the skill's description and rules
  say to load it only on `@pathfinder` or a resume. It stops if the harness isn't OpenCode (version
  0.4.0).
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
 │      explore subagents ── read the code in parallel, return facts     │
 │      pages ───────────── HTML to react to; MD/Mermaid otherwise       │
 │      /btw ────────────── your side questions, kept out of the run     │
 │                                                                       │
 │  2  Chart: settle the route                                           │
 │      question tool ───── forms, recommended option first              │
 │      plan file ───────── Route + decisions + defaults = contract      │
 │      ~/.opencode/plan/ ─ plan and notes; pages go elsewhere           │
 │                                                                       │
 └──── YOU switch Plan → Build (Shift+Tab) ──────────────────────────────┘
                  "the map is good enough to walk"
                           │
 ┌─ WALKING ──────────────▼──────────────────────────────────────────────┐
 │  3  Build: from the map alone                                         │
 │      general subagent given only the plan path                        │
 │        → a fresh context is the test that the map stands alone        │
 │      Code Mode agent(), with the checks run by the same script        │
 │      worktree per builder when parallel                               │
 │      notes file: deviations, conservative choice                      │
 │      /goal (optional): judge holds it to the acceptance checks        │
 │                                                                       │
 │  4  Inspect: find what went wrong                                     │
 │      checks (shell) → /deslop → /diff (your taste calls)              │
 │        → /review (built-in, in this session)                          │
 │      a deviation that changes a decision goes back to step 2,         │
 │        and to you                                                     │
 │                                                                       │
 │  5  Optional: close your own gap                                      │
 │      buy-in doc · ELI5 page                                           │
 └───────────────────────────────────────────────────────────────────────┘
   underneath: session title + plan Route = where the run is
               plan front matter pathfinder: {status, task} = the state
               newest plan file with status: on = picking a run back up
```

## What holds each part

| Step | Held by |
|---|---|
| 1-2 Survey, Chart | Harness: the Plan agent can't change code (it writes only in `~/.opencode/plan/`), `explore` subagents, `question`. You: `/btw` |
| Plan → Build | You: Shift+Tab. The skill only refuses to build in Plan |
| 3 Build | Harness: a fresh `general` context, via Code Mode `agent()` when `experimental.codemode_agents` is on (checks run by the same script), else the `subagent` tool. Skill text: its brief (notes, conservative deviations). You: `/goal`, optional |
| 4 Inspect | Skill text: run the checks, don't trust the builder. This repo: `/deslop`. You: `/diff`. Harness command: `/review`, in this session |
| 5 Optional | Skill text only; skipped unless you ask. The quiz on the diff is its own skill, [`@quiz`](../quiz/SKILL.md), run whenever you want |
| Session title, plan Route, resume | Skill text (title via Code Mode `opencode.session.rename`); the plan file is the state |

## Known gaps

- Pages live in `<workspace>/opencode-pages/` because the desktop browser pane refuses files
  outside the workspace or inside hidden folders; `~/.opencode/plan/` is both. The Plan agent
  needs an edit rule for the folder (see the [repo README](../../README.md#install)).
- The Markdown plan can't be previewed in the browser pane (hidden folder outside the workspace).
  A decisions-first page embeds its Route and decisions instead.
- Typed `@pathfinder` text (as opposed to an `@` pick from the popup) loads nothing by itself. The
  skill is hidden from the model's skill list (`autoinvoke: false`) so it never starts on its own,
  and an agent that misses it may grep the disk and find another variant's SKILL.md. Pick
  `@pathfinder` from the popup, and keep other variants (Claude Code) uninstalled; the harness
  guard at the top of every variant is the backstop.
- Taste calls: the desktop Review pane takes inline comments; the TUI `/diff` has none, so they go back in chat. The built-in `/review` runs in
  the current session and can edit, so a run that needs a read-only review takes it while still
  on Plan.
- Unverified: moving a builder's child session into its worktree with `session.move`. Builders
  get the worktree path and use it for every file path and as the shell `workdir` instead.
- Unverified: whether the TUI renders `todowrite`. The skill doesn't rely on it, or on session
  search: both are off by default in some builds.
- No pane shows the run map; the session title and the plan's Route are the only views.
- The plan lives outside the repo; copy it in at the end to keep it with the project.

## Files

| File | What |
|---|---|
| `SKILL.md` | The skill the model reads: flow, legibility rules, Build and Inspect briefs, gotchas |
| `references/techniques.md` | Thariq's prompts per stage, and where each runs in OpenCode |
| `references/parallel-build.md` | Several builders from one plan: file ownership, worktrees, checks |
