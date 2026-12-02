# Parallel build from a plan

Use in Build when the plan is built by more than one builder.

1. **Decide the split with the user** (`question`): by part (builder A, builder B), several
   interpretations of one direction, or a single builder after all. Don't invent more variants
   than they asked for.
2. **The plan is every builder's only context.** Builders can't ask questions, so every open
   decision needs a default in the plan. Lead with user-facing and data-model decisions and show
   new types as code.
3. **Split by file ownership.** Give each builder an explicit Owns / Must-not-touch list so the
   branches merge cleanly. Put a shared trigger (a nav button, say) in one builder's files rather
   than in a file both need to touch.
4. **One worktree per builder:** `worktree_create({ name })` returns its directory. Tell each
   builder its absolute worktree path, to use for every file path and as the shell `workdir`.
   Unverified: moving the child session itself into the worktree with `session.move`; probe it
   before relying on it.
5. **Acceptance checks in the plan, per branch and merged:** lint, build, tests, dead code; and
   `git diff --stat <base>...<branch>` stays inside the owned files. Each builder keeps
   `<plan>-notes-<name>.md` and pastes real check output; a check it couldn't run is reported,
   not faked.
6. **Start builders together:** with `agent()`, one `execute` script runs
   `Promise.allSettled(builders.map(b => agent(b.prompt, { model, label: b.name, schema })))`, then
   each branch's checks with `tools.shell`, and returns one result per builder (up to 16 run at
   once). Without `agent()`, several `subagent` calls in one response, each with the `model` field
   when the plan names one; `subagent` is a direct tool, not callable from Code Mode.
7. **Verify each branch yourself** when its report arrives, then let the user look at the result
   (taste calls) before the independent review. Nothing merges without the user.
8. **Own dev-server port and dependency install per worktree.** Before reporting, stop the
   servers builders left running (`lsof -iTCP -sTCP:LISTEN -nP`, then check each process's cwd
   is under a worktree).
