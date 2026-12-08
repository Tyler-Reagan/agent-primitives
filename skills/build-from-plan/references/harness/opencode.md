# build-from-plan in OpenCode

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
