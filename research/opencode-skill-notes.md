# OpenCode mechanics behind the skills

Moved from `skills/*/references/harness/opencode.md` on 2026-12-08 (#8): skills are harness-agnostic now. These are probed OpenCode details that a skill no longer points to; an agent can find the tools in its own catalog.

## build-from-plan

- **Prefer Code Mode `agent()`** when it exists (`typeof agent === "function"` in `execute`; it
  needs `experimental.codemode_agents`). One script starts the builder with `agent(prompt)`, then
  runs the plan's acceptance checks with `tools.shell` and returns both, so the checks are
  evidence, not the builder's word. Pass no model or effort. The user running `/build` or
  asking to build from the plan counts as asking for agents.
- **On failing checks,** start one more `agent()` with the failures and the notes path, then
  re-run the checks. If `agent.start()` exists, use one worker for both turns instead, so the fix
  keeps the build's context. After a rate limit, no further `agent()` calls start in that script.
- **Fallback, the `subagent` tool** (`general`) when `agent()` is absent; it's a direct tool, not
  callable from Code Mode. Subagents run in the background: end the turn or keep working, and
  the report arrives when the child goes idle. Don't poll.
- `general` can't start subagents of its own, so a builder can't fan out. Split the work in the
  plan instead.
- **Parallel builders:** `worktree_create({ name })` returns each worktree's directory. With
  `agent()`, one script runs
  `Promise.allSettled(builders.map(b => agent(b.prompt, { label: b.name })))` and then each
  branch's checks (up to 16 at once). Without it, several `subagent` calls in one response.
  Moving the child session into the worktree with `session.move` is unverified; probe it first.
- **`/goal`** (`goal-loop`) is the user's command. Its judge runs on the session's own model,
  counts only tool output, file contents and command output as evidence, and pauses after three
  stalled rounds, after fifty, or on Esc.
- The plan lives in `~/.opencode/plan/` (hidden, outside the repo): builders read it by absolute
  path.

## make-pages

- **Desktop app:** show a page with `browser.tabs.open({ path })`. The browser pane refuses files
  outside the workspace or inside hidden folders, which is why pages go in
  `<workspace>/agent-pages/` and never in `~/.opencode/plan/`.
- **TUI/CLI:** `opencode debug agents` shows `deny browser *` and `deny skill browser` on every
  agent; that's the built-in `opencode.browser` plugin when no desktop pane is attached, not a
  broken config. Serve the folder locally and open it with the `browse` MCP:
  `python3 -m http.server 8765 --bind 127.0.0.1 --directory agent-pages`, then
  `http://127.0.0.1:8765/<file>`. Leave `OPENCODE_BROWSER_ALLOW_FILE_URLS` off. Or give the
  absolute path once.
- The same local server lets Code Mode `fetch` a page to check it renders.
- **The Plan agent** can write pages only with edit rules for both `agent-pages/*` and
  `*/agent-pages/*` in `~/.config/opencode/opencode.json` (snippet in the agent-primitives
  README); `**/agent-pages/**` never matches relative workspace paths.

## review-against-plan

- **`review` with agent-primitives' `/review` installed:** the repo's `/review` command replaces
  OpenCode's built-in one, so asking the user to run `/review` from here would loop back into
  this skill. Use a fresh read-only subagent instead: an `explore` subagent (or a `general` one
  told not to edit) with the plan path, the notes path and the diff. `explore` can still run
  shell; it isn't a sandbox.
- **The built-in `/review`** (where the repo's command isn't installed) runs in this session with
  its agent and rights, so it can edit. If a review must be read-only, run it while the session
  is on the Plan agent.
- **The user's look:** in the desktop app, the Review pane, where inline comments go straight to
  the agent. In the TUI, `/diff`: `d` switches scope (All, Committed, Uncommitted, Last turn) and
  `m` marks a file reviewed; it takes no comments, so reactions come back in chat.
