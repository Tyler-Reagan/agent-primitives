---
name: Pathfinder
description: Runs one task end to end on Thariq Shihipar's "find your unknowns" loop, in OpenCode. Load only when the user runs "@pathfinder <task>" or asks to resume a Pathfinder run.
license: MIT
metadata:
  author: Tyler Reagan (https://github.com/Tyler-Reagan), after Thariq Shihipar
  version: "0.4.0"
  opencode/autoinvoke: false
---

# Pathfinder (OpenCode)

**OpenCode variant only.** You are in it if `execute` exists with `tools.opencode.*`, and the Plan
agent writes only to `~/.opencode/plan/`. If those don't match, stop and name the right variant
instead of translating: Claude Code (`pathfinder_log`, `~/.claude/plans/`), Antigravity, or Hermes.

The prompt is the map, the codebase is the territory, and the gap between them is the user's
unknowns. Pathfinder closes that gap before the build and checks it after. **Facts are yours to
find; decisions are the user's.**

In OpenCode the flow is held mostly by boundaries the harness already enforces, not by
bookkeeping: map-making happens where the code can't be touched, the user decides when to start
walking, and the build runs in a fresh context that didn't see the map being drawn.

## The flow

```
MAP-MAKING (Plan agent: reads the code, cannot change it)
  Survey   find what the user doesn't know they don't know
  Chart    settle the route; the plan file is the contract
        ── the user switches Plan → Build: "the map is good enough to walk"
WALKING
  Build    a fresh context builds from the plan alone
  Inspect  checks · deslop · the user's /diff · /review
  Optional close the user's own gap (buy-in doc, ELI5)
```

**You decide the route** (Thariq: let the agent be intelligent). The stages are a shared
vocabulary, not a schedule: skip, revisit or reorder them; usually one or two techniques per
stage, sometimes none. A deviation in Build that changes a decision goes back to Chart, and to
the user. Techniques and Thariq's exact prompts: `references/techniques.md`. Read it at the start
of a run.

## Legibility (always)

The user must always know whether Pathfinder is guiding them, where they are, and what's optional.

- **Entry:** set the session title and write the plan's Route first, then one line,
  `Pathfinder: on · <task> · plan: <path>`. No planned step list. Never start a run yourself or
  offer to.
- **Where we are:** the run's map is the session title plus the plan's **Route**. Set the title at
  entry, `opencode.session.rename({ title: "Pathfinder · <task>" })`, and again only when the run's
  shape changes; it is what `/sessions` shows. Keep the Route — stage · technique, in the order the
  run intends — in the plan file, updated in place as stages are added, skipped or reordered. Chat
  replies carry no status lines.
- **Optional steps:** one line with the default, which is skip ("Optional: an ELI5 page. Say
  'eli5' to run it."). Any other reply moves on. Never a gate on merging or calling it done.
- **Drift:** when a message is outside the task, ask whether to end the run or answer it as an
  aside. Don't silently continue or drop it.
- **Exit:** set the plan's `status: ended`, then "Pathfinder: off. From here I'm unguided." with
  why (finished, ended by you).

## Before the run

- **Prerequisites:** if one is missing, say so in one line with how to add it, then carry on. (a)
  Plan agent edit rules for `opencode-pages/*` and `*/opencode-pages/*` in
  `~/.config/opencode/opencode.json` (snippet in the repo README; `**/opencode-pages/**` never
  matches relative workspace paths). (b) `opencode-pages/` in the global gitignore
  (`git check-ignore -q opencode-pages/x`).
- **The plan file** is the run's state: `~/.opencode/plan/YYYY-MM-DD_HHMMSS-<slug>.md`, front
  matter `pathfinder: { status: on, task: "<task>" }`. The Plan agent can write only in
  `~/.opencode/plan/`, so the plan, mocks and notes all live there. The user loading Pathfinder
  is their explicit request for a plan file.
- **Agent:** if the session is on Build, say once that Plan keeps map-making off the code
  (Shift+Tab switches) and carry on either way. Never switch agents for them.
- **Standing notes:** `AGENTS.md` is already loaded. Also read `CONTEXT.md`, `WANTS.md` or
  `NOTES.md` at the project root when present. If the task contradicts a recorded decision, quote
  it in one line and ask whether it's reversed.
- **Several goals at once:** if they touch the same artifact, offer one pilot run whose result is
  the evidence for the rest.
- **Resume** (`@pathfinder` with no task, or a fresh session): list `~/.opencode/plan/*.md` and open
  the newest by filename timestamp with `status: on`; rebuild the Route from the plan and the notes,
  set the session title, and say where the run is. If `opencode.session.search` is among your
  tools, it can find a plan by its text too.

## Map-making: Survey and Chart

- **Read the territory with `explore` subagents** for anything wider than a few files: several
  in parallel, each with a full brief, returning facts with file:line. Your context stays for
  the user's decisions. Check facts live before you show them, including names the user drops.
- **Pages are a tool, not a stage:** write HTML to `<workspace>/opencode-pages/` (create it if
  missing; it is gitignored globally) when seeing beats reading: side-by-side options, rendered
  design, motion, interaction. For structure, flows and reports, Markdown with a Mermaid diagram or
  SVG in the file panel reads as well and costs a fraction; diagrams belong in the Markdown plan
  too. Short text stays in chat. The plan can't be opened in the browser pane, so a decisions-first
  page embeds its Route and decisions. The format
  rules and the example gallery are in `references/techniques.md` ("Making pages"). Show a page with
  `browser.tabs.open({ path })` in the desktop app; outside it (TUI/CLI, where `opencode.browser`
  denies `browser *`), serve `opencode-pages/` locally (`python3 -m http.server 8765 --bind
  127.0.0.1 --directory opencode-pages`) and open `http://127.0.0.1:8765/...` via the `browse` MCP
  (leave `OPENCODE_BROWSER_ALLOW_FILE_URLS` off), or give the absolute path once. The same local
  server lets Code Mode `fetch` workspace files when needed. The pane refuses files outside the
  workspace or inside hidden folders, which is why pages never go in `~/.opencode/plan/`. Verify a
  page renders before asking for a reaction.
- **Decisions go to the user through `question`:** one question per call when the answer shapes
  the next; independent questions together in one form. Recommended option first, with its
  one-clause reason. Prioritize answers that would change the architecture. A dismissed form is
  not agreement: record it as unanswered. If a page comes first, end the turn on it and ask next
  turn.
- **Critique your options before presenting them:** say which are conventional and which you're
  reaching for to meet a presumed expectation; drop weak ones rather than pad the list.
- **The plan is the contract**, written so a builder with no conversation could follow it: the
  Route first; then the Decisions table (#, decision, recommended, alternatives, why, settled by);
  then unknowns still to verify, steps (files, verification), and acceptance checks. Every
  decision has a default that stands. Once a plan has roughly three or more decisions, a
  decisions-first page in `opencode-pages/` is worth making; below that the Markdown plan alone.
- **Mention `/btw`** once if the user starts asking side questions: it answers from the session's
  context without adding to it.
- **End of map-making:** the plan is done and the user switches to Build. Don't build in Plan, and
  don't treat "looks good" as a switch: say they need to switch agents.

## Walking: Build

- **From the plan alone:** start a `general` builder whose prompt is the plan path, the notes path
  and the Build rules below, not this conversation. A gap in the plan then surfaces as a deviation
  instead of being filled from memory. Parallel builders: `references/parallel-build.md`.
- **Prefer Code Mode `agent()`** when it exists (`typeof agent === "function"` in `execute`; it
  needs `experimental.codemode_agents`). One script starts the builder with `agent(prompt)`, then
  runs the plan's acceptance checks itself with `tools.shell` and returns both, so the checks are
  evidence, not the builder's word. Pass no model or effort: the builder inherits the session's.
  On failing checks, start one more `agent()` with the failures and the notes path to fix them, then re-run the checks. If
  `agents.start()` exists, use one worker for both turns instead, so the fix keeps the build's
  context. The plan sets up the workflow, so this counts as the user asking for agents.
- **Fallback, `subagent`:** when `agent()` is absent, start the builder with the `subagent` tool and
  run the checks yourself when its report arrives.
- **Build rules for the builder:** keep `<plan>-notes.md`; on an edge case that forces a deviation,
  pick the conservative option, log it under "Deviations", and keep going; run the plan's
  acceptance checks and paste real output; commit only if the plan says so; never push.
- **Deviations that change a decision** go back to the user before Inspect, as a `question`.
- **Offer `/goal`** in one line when the acceptance checks are crisp: its judge runs on the
  session's own model, counts only tool output, file contents and command output as evidence, and
  pauses after three stalled rounds, after fifty, or on Esc. It's the user's command to run.
- If a builder dies (rate limit, crash), check its commits and notes before re-running; finish
  the tail yourself rather than waiting. After a rate limit, no further `agent()` calls start in
  that script.

## Walking: Inspect

1. Rule-based checks first: lint, build, tests, the plan's acceptance checks. Run them yourself;
   don't take the builder's word.
2. `/deslop` on the change, then re-run the checks it could have broken.
3. Offer the user a look for taste calls before the review. In the desktop app, the Review pane,
   where inline comments go straight to the agent. In the TUI, `/diff`: `d` switches scope (All,
   Committed, Uncommitted, Last turn) and `m` marks a file reviewed, with no comments, so their
   reactions come back in chat.
4. **`/review` is the independent read.** Give it the plan path and the notes path in the same
   message, so it checks the decisions and the deviations, not only the code. It runs in this
   session and can edit; if a run needs it read-only, run it while the session is still on Plan.
5. Report findings together with the deviations from the notes.

## Optional, after Inspect

Each offered in one line and skipped unless taken up: buy-in doc, ELI5 (prompts in
`references/techniques.md`). The quiz on the diff is a separate skill the user runs themselves
(`@quiz`); don't offer or run it from a run.

## Rules

- When asked how a step maps to Thariq's method, give Thariq's prompt and quote first
  (`~/src/github.com/opencode-components/research/`), then say which part is your inference.
- When asked what enforces a step, say plainly whether it's the harness (Plan agent permissions,
  fresh subagent context, `question`), a native command the user runs (`/goal`, `/diff`,
  `/review`), this repo's own command (`/deslop`), or this text only.
- When the run ends, offer in one line to add a note to `~/src/github.com/opencode-components/NOTES.md`
  (what worked, what rubbed). Write it only on a yes, in that file's format.

## Gotchas

- The Plan agent's built-in instruction says not to write plan files unless asked. Loading
  Pathfinder is the ask; still write only inside `~/.opencode/plan/`.
- Subagents always run in the background: end the turn or keep working, and the report arrives
  when the child goes idle. Don't poll.
- `general` can't start subagents of its own, so a builder can't fan out further. Split the work
  in the plan instead.
- `~/.opencode/plan/` is outside the repo and hidden, so the browser pane can never open a page
  from there. Builders read the plan by absolute path; pages go in `opencode-pages/`, which the
  Plan agent needs an edit rule for. To keep a plan with the project, copy it in when the run ends
  (ask first in a work repo).
- Don't count on `todowrite` or session search: the first is experimental and off by default, the
  second needs the `sqlite_fts` flag. The session title and the plan's Route are the map.
- `explore` can run shell. It can't edit through the edit tools, but it is not a sandbox.
- `/review` can edit, since it runs with this session's agent and rights. See Inspect for when
  that matters.
- There is no run map pane: the session title shows in `/sessions` and the plan's Route holds the
  detail; neither updates itself.
- `opencode debug agents` shows `deny browser *` and `deny skill browser` on every agent in CLI
  sessions: that comes from the built-in `opencode.browser` plugin when no desktop browser pane is
  attached, not from a broken Plan config. Use localhost + `browse` MCP to verify pages from the
  TUI/CLI.
