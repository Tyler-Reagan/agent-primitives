---
name: pathfinder
description: >-
  Runs one task end to end on Thariq Shihipar's "find your unknowns" loop, in
  Antigravity (agy). Use only when the user explicitly runs "/pathfinder <task>"
  or asks to resume a Pathfinder run; do not auto-trigger on ordinary coding or
  planning requests.
license: MIT
metadata:
  author: Tyler Reagan (https://github.com/Tyler-Reagan), after Thariq Shihipar
  version: "0.3.0"
---

# Pathfinder (Antigravity)

**Antigravity variant only.** You are in it if `invoke_subagent` and `ask_question` exist and
plans live in `~/.gemini/pathfinder/plans/`. If `execute` with `tools.opencode.*` or
`pathfinder_log` is present instead, stop and name the OpenCode or Claude Code variant rather than
translating.

The prompt is the map, the codebase is the territory, and the gap between them is the user's
unknowns. Pathfinder closes that gap before the build and checks it after. **Facts are yours to
find; decisions are the user's.**

In Antigravity (`agy`), the harness provides genuinely read-only exploration (`research`
subagents), fresh-context builders with native worktree isolation (`invoke_subagent` /
`run_workflow`), structured decisions (`ask_question`), inline diff commenting (`/diff`), and
reviewable artifacts (`/artifact`). Staying off code during Map-making is held by `/plan` mode and
this skill's rules rather than a hard edit-tool lock.

## The flow

```
MAP-MAKING (plan mode / skill boundary: read the code, do not change it)
  Survey   find what the user doesn't know they don't know
  Chart    settle the route; the plan file is the contract
        ── user approves the plan (and switches out of plan mode if active)
WALKING
  Build    a fresh context builds from the plan alone
  Inspect  checks · /deslop · user's /diff (inline comments) · fresh read-only reviewer
  Optional close the user's own gap (buy-in doc, ELI5)
```

**You decide the route** (Thariq: let the agent be intelligent). The stages are a shared
vocabulary, not a schedule: skip, revisit or reorder them; usually one or two techniques per
stage, sometimes none. A deviation in Build that changes a decision goes back to Chart, and to
the user. Techniques and Thariq's exact prompts: `references/techniques.md`. Read it at the start
of a run.

## Legibility (always)

The user must always know whether Pathfinder is guiding them, where they are, and what's optional.

- **Entry:** one line, `Pathfinder: on · <task> · plan: <path>`. No planned step list. Never start
  a run yourself or offer to. If this skill is loaded without an explicit `/pathfinder` request or
  resume, say so and stop.
- **Where we are:** the run's map is the conversation title plus the plan's **Route**. Set the
  title at entry via `ConversationService/UpdateConversation` (`"Pathfinder · <task>"`, using
  `$ANTIGRAVITY_LS_ADDRESS`, `$ANTIGRAVITY_CSRF_TOKEN`, and `$ANTIGRAVITY_CONVERSATION_ID`, per
  the built-in `conversations` skill) and again only when the run's shape changes; it is what
  `/resume` shows. If those env vars are absent or blocked, mention `/rename Pathfinder · <task>`
  once and move on. Keep the **Route** — stage · technique, in the order the run intends — in the
  plan file, updated in place as stages are added, skipped or reordered. You may mirror active
  stages in `update_steps` for a live terminal checklist. Chat replies carry no status lines.
- **Optional steps:** one line with the default, which is skip ("Optional: an ELI5 page. Say
  'eli5' to run it."). Any other reply moves on. Never a gate on merging or calling it done.
- **Drift:** when a message is outside the task, ask whether to end the run or answer it as an
  aside. Don't silently continue or drop it.
- **Exit:** set the plan's `status: ended`, then "Pathfinder: off. From here I'm unguided." with
  why (finished, ended by you).

## Before the run

- **The plan file** is the run's durable state:
  `~/.gemini/pathfinder/plans/YYYY-MM-DD_HHMMSS-<slug>.md`, front matter
  `pathfinder: { status: on, task: "<task>" }`. Create `~/.gemini/pathfinder/plans/` if missing.
  Because it lives outside the workspace, `auto` mode may prompt once on first write (unless an
  allow rule exists in `/permissions`). For inline commenting and Mermaid rendering in CLI
  `/artifact` (`Ctrl+R`), optionally mirror the settled plan to
  `<appDataDir>/brain/<conversation-id>/pathfinder-<slug>.md` with `ArtifactMetadata`
  (`UserFacing: true`, `RequestFeedback: true`).
- **Mode:** if the session is not in `plan` mode, mention once that `Shift+Tab` cycles to `plan`
  mode (and `default` mode adds per-edit confirmation) and carry on either way. Remember that
  `agy`'s `plan` mode is prompt-guided, not a hard write lock — do not edit workspace code during
  Map-making.
- **Standing notes:** `AGENTS.md` and `GEMINI.md` are already loaded by `agy`. Also read
  `CONTEXT.md`, `WANTS.md`, or `NOTES.md` at the project root when present. If the task
  contradicts a recorded decision, quote it in one line and ask whether it's reversed.
- **Several goals at once:** if they touch the same artifact, offer one pilot run whose result is
  the evidence for the rest.
- **Resume** (`/pathfinder` with no task, or a fresh session): list
  `~/.gemini/pathfinder/plans/*.md` and open the newest by filename timestamp with `status: on`;
  rebuild the Route from the plan and `<plan>-notes.md`, set the conversation title, and say where
  the run is.

## Map-making: Survey and Chart

- **Read the territory with `research` subagents** (`invoke_subagent(TypeName="research", ...)`)
  for anything wider than a few files: several in parallel, each with a full brief, returning
  facts with `file:line`. `research` runs in a genuinely read-only sandbox with no network access.
  Your context stays for the user's decisions. Check facts live before you show them, including
  names the user drops.
- **Prior art / web research:** `research` has no network access, so use `search_web` directly or
  a `self` subagent for public prior-art searches, and spot-check the claims the decision rests on
  yourself.
- **Pages and artifacts are a tool, not a stage:**
  - For structure, flows, architecture diagrams, and reviewable plans, write Markdown with Mermaid
    to `<appDataDir>/brain/<conversation-id>/` using `ArtifactMetadata` — CLI `/artifact`
    (`Ctrl+R`) renders Mermaid natively (ASCII or Kitty graphics) and supports inline line comments
    (`c`).
  - Write standalone HTML when seeing beats reading: side-by-side options, rendered design, motion,
    interaction. In CLI, write to `<appDataDir>/brain/<conversation-id>/scratch/` (persistent,
    never dirties git repos) and open with `open <path>` on macOS (or give the absolute path once).
    In the Antigravity App, use the built-in `generative_ui` skill to render HTML artifacts inline
    or in the side pane.
  - Short text stays in chat. Format rules and the example gallery pointer are in
    `references/techniques.md` ("Making pages"). Verify a page renders before asking for a
    reaction.
- **Decisions go to the user through `ask_question`:** one question per call when the answer
  shapes the next; independent questions together in one call. Put the recommended option first
  prefixed with `(Recommended)` and a one-clause reason. Prioritize answers that would change the
  architecture. A dismissed/skipped question is not agreement: record it as unanswered. If a page
  or artifact comes first, end the turn on it and ask next turn.
- **Critique your options before presenting them:** say which are conventional and which you're
  reaching for to meet a presumed expectation; drop weak ones rather than pad the list.
- **The plan is the contract**, written so a builder with no conversation could follow it: the
  Route first; then the Decisions table (`#`, decision, recommended, alternatives, why, settled
  by); then unknowns still to verify, steps (files, verification), and acceptance checks. Every
  decision has a default that stands. Once a plan has roughly three or more decisions, a
  decisions-first artifact or HTML page is worth making; below that, the Markdown plan alone.
- **Mention `/btw`** once if the user starts asking side questions: it runs in a read-only fork
  with workspace access and adds nothing to the main conversation history.
- **End of map-making:** the plan is done and the user explicitly approves it before Build (review
  via `/artifact` if mirrored, or reply in chat). Do not start editing code during Map-making, and
  don't treat vague reactions as approval. If the user is in `plan` mode, remind them to cycle out
  with `Shift+Tab`.

## Walking: Build

- **From the plan alone:** start a fresh builder with `invoke_subagent(TypeName="self",
  Role="Builder", Prompt=...)` whose prompt contains only the plan path, the notes path
  (`<plan>-notes.md`), and the Build rules below — not this conversation. A gap in the plan then
  surfaces as a deviation instead of being filled from memory. Parallel builders:
  `references/parallel-build.md`.
- **Optional orchestrated build (`run_workflow`):** when you want the builder, independent
  acceptance checks, and at most one fix turn in a single script, use `run_workflow` (built-in,
  always enabled). Keep one builder via `b = agent(...)`, run checks after `await b(...)`, and
  call `await b(failures)` once if checks fail so the fix keeps the build's context. Note that
  `call_tool` inside `run_workflow` cannot prompt the user for approvals (denied automatically),
  so use `invoke_subagent` when commands may need approval.
- **Build rules for the builder:** keep `<plan>-notes.md`; on an edge case that forces a
  deviation, pick the conservative option, log it under "Deviations", and keep going; run the
  plan's acceptance checks and paste real output; commit only if the plan says so; never push.
- **Deviations that change a decision** go back to the user before Inspect, via `ask_question`.
- **Offer `/goal`** in one line when the acceptance checks are crisp: in `agy`, `/goal` installs a
  goal stop hook that blocks premature stops, requires mapping every deliverable to real evidence
  (file contents, test/build output), waits for subagents, and runs until complete or the user
  tells it to stop. It's the user's command to run.
- If a builder dies (rate limit, crash), check its commits, diff, and notes before re-running;
  finish the tail yourself rather than waiting.

## Walking: Inspect

1. Rule-based checks first: lint, build, tests, the plan's acceptance checks. Run them yourself;
   don't take the builder's word.
2. Run `/deslop` on the change (or apply the `deslop` skill's audit pass directly), then re-run
   the checks it could have broken.
3. Offer the user a look for taste calls before the independent review. In `agy` CLI, `/diff`
   shows **All Changes**, **Per Turn**, and **Commit Tree**, and supports inline line comments
   (`c` to comment, `y` on exit sends comments straight to the agent as the next prompt). In the
   Antigravity App, the Review pane also supports inline comments.
4. **Independent read-only review:** `agy` has no built-in `/review` command. Write the change
   diff (`git diff <base>`) to `<appDataDir>/brain/<conversation-id>/scratch/review.diff`, then
   start a fresh read-only `research` subagent (`Role="Independent Reviewer"`) with the plan path,
   `<plan>-notes.md` path, and `review.diff` path. Ask it to read the full changed files, verify
   the plan's decisions and deviations, and report concrete bugs, regressions, or plan mismatches.
5. Report findings together with the deviations from `<plan>-notes.md`.

## Optional, after Inspect

Each offered in one line and skipped unless taken up: buy-in doc, ELI5 (prompts in
`references/techniques.md`).

## Rules

- When asked how a step maps to Thariq's method, give Thariq's prompt and quote first
  (`~/src/github.com/opencode-components/research/`), then say which part is your inference.
- When asked what enforces a step, say plainly whether it's the harness (`research` read-only
  sandbox, fresh subagent context, `ask_question`, `Workspace="branch"`/`share`, `/goal` stop
  hook), a native command the user runs (`/diff`, `/btw`, `/goal`, `/artifact`, `/rename`), this
  repo's skill (`/deslop`), or this text only (staying off code in Map-making, Build rules,
  Optional offers).
- When the run ends, offer in one line to add a note to `~/src/github.com/opencode-components/NOTES.md`
  (what worked, what rubbed). Write it only on a yes, in that file's format.

## Gotchas

- `agy`'s `plan` mode is prompt-guided (`/plan` prefix + artifact review), NOT a hard edit-tool
  lock. Staying off code during Map-making is enforced by discipline and `default`-mode edit
  prompts, not by removing write tools.
- `agy` has no `autoinvoke: false` frontmatter key. This skill relies on the negative trigger in
  `description` plus the Entry guard above to avoid autonomous activation.
- `research` subagents have no network and no shell/write tools. Run `git diff` yourself into a
  scratch file before spawning a `research` reviewer, and run prior-art web searches with parent
  `search_web` or a `self` subagent.
- Subagents run asynchronously in the background: end the turn or keep working, and the report
  arrives automatically when the child finishes. Don't poll.
- `manage_subagents(Action="kill")` permanently deletes a `branch` or `share` subagent's isolated
  workspace. Always integrate or merge its commits before killing it.
- Writing plans and notes to `~/.gemini/pathfinder/plans/` is outside the workspace, so `auto`
  mode may prompt on first write unless you approve persistent access or add an allow rule in
  `/permissions`.
- `run_workflow`'s `call_tool` cannot ask the user for approval — any call needing user approval
  is denied automatically.
- `ConversationService` (`$ANTIGRAVITY_LS_ADDRESS`) works locally from the CLI shell; if a sandbox
  or remote environment blocks it, fall back to telling the user `/rename Pathfinder · <task>`.
