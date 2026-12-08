# review-against-plan in OpenCode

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
