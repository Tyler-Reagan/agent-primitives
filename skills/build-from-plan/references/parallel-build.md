# Parallel build from a plan

Use when the plan is built by more than one builder.

1. **Decide the split with the user** (ask them): by part (builder A, builder B), several
   interpretations of one direction, or a single builder after all. Don't invent more variants
   than they asked for.
2. **The plan is every builder's only context.** Builders can't ask questions, so every open
   decision needs a default in the plan. Lead with user-facing and data-model decisions and show
   new types as code. Pass each builder only the plan path, its notes path, applicable conditional
   Build skill names, its worktree path, and the build rules.
3. **Split by file ownership.** Give each builder an explicit Owns / Must-not-touch list so the
   branches merge cleanly. Put a shared trigger (a nav button, say) in one builder's files rather
   than in a file both need to touch.
4. **One worktree per builder** (`git worktree add`, or the harness's own worktree feature).
   Tell each builder its absolute worktree path, to use for every file path and as its working
   directory.
5. **Acceptance checks in the plan, per branch and merged:** lint, build, tests, dead code; and
   `git diff --stat <base>...<branch>` stays inside the owned files. Each builder keeps
   `<plan>-notes-<name>.md` and pastes real check output; a check it couldn't run is reported,
   not faked.
6. **Start the builders together** (one subagent or fresh session each, all in one go), then run
   each branch's checks yourself.
7. **Verify each branch yourself** when its report arrives, then let the user look at the result
   (taste calls) before the independent review. Nothing merges without the user.
8. **Own dev-server port and dependency install per worktree.** Before reporting, stop the
   servers builders left running (`lsof -iTCP -sTCP:LISTEN -nP`, then check each process's cwd
   is under a worktree).
