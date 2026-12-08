# Parallel build from a plan

Use in Build when the plan is built by more than one builder.

1. **Decide the split with the user** (`ask_question`): by part (builder A, builder B), several
   interpretations of one direction, or a single builder after all. Don't invent more variants
   than they asked for.
2. **The plan is every builder's only context.** Builders can't ask questions, so every open
   decision needs a default in the plan. Lead with user-facing and data-model decisions and show
   new types as code.
3. **Split by file ownership.** Give each builder an explicit Owns / Must-not-touch list so the
   branches merge cleanly. Put a shared trigger (a nav button, say) in one builder's files rather
   than in a file both need to touch.
4. **Native workspace isolation per builder:** pass `Workspace="branch"` (an isolated clone) or
   `Workspace="share"` (an isolated working copy sharing the parent's repo storage) to
   `invoke_subagent(TypeName="self", ...)`, or `workspace="branch"` / `workspace="share"` to
   `agent(...)` inside `run_workflow`. No manual `git worktree add` is needed.
5. **Acceptance checks in the plan, per branch and merged:** lint, build, tests, dead code; and
   `git diff --stat <base>...<branch>` stays inside the owned files. Each builder keeps
   `<plan>-notes-<name>.md` and pastes real check output; a check it couldn't run is reported,
   not faked.
6. **Start builders together:**
   - **Independent builders (`invoke_subagent`):** issue multiple `invoke_subagent(TypeName="self",
     Role="Builder - <part>", Workspace="branch", Prompt=...)` calls in one turn. If one fails,
     the others keep running and report back independently.
   - **Scripted fan-out (`run_workflow`):** use `parallel(builders, lambda b: agent(b.prompt,
     schema=..., role=b.name, workspace="branch"))` when you want structured results and scripted
     post-checks. Note that in `run_workflow`, if one agent in `parallel` fails, the remaining
     agents in that `parallel` call are cancelled.
7. **Integrate before killing:** `manage_subagents(Action="kill")` permanently deletes a `branch`
   or `share` subagent's isolated workspace. Always inspect, cherry-pick, or merge a builder's
   commits into your working copy *before* killing it.
8. **Verify each branch yourself** when its report arrives, then let the user look at the result
   (taste calls via `/diff`) before the independent `research` reviewer. Nothing merges without
   the user.
9. **Own dev-server port and dependency install per isolated workspace.** Before reporting, stop
   any servers builders left running (`lsof -iTCP -sTCP:LISTEN -nP`, then check each process's
   cwd).
