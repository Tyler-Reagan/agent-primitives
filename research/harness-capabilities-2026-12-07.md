# Harness capabilities (2026-12-07)

> Moved from `skills/setup-agent-primitives/references/harnesses.md` on 2026-12-08 (#8). Skills are
> harness-agnostic now and no rule is written; this is the evidence the capability map was built on.
> Folders, plugin locations and built-in names live in `skills/check-install/references/harness-paths.json`.

What each capability means in each v1 harness, how to tell which harness you're in, and where
the rule goes. Checked 2026-12-07.

**P** probed (run on Tyler's machine, or by a legacy variant's own probes) · **D** documented,
not probed · **U** unverified · **—** missing. Sources: the planning run's capability map (not
committed), the build notes for U1–U7, `legacy/opencode/pathfinder`,
`legacy/antigravity/pathfinder`, `~/Projects/claude-components/plugins/pathfinder-cc`.

When you fill the rule, write a P or D cell as is. For a U or — cell, write the capability's
default (last column) with `(default)` after it.

## Capabilities

| Capability | OpenCode | Claude Code | Antigravity | Codex | Cursor | Default |
|---|---|---|---|---|---|---|
| `ask-user` | **P** the `question` tool; one form for independent questions | **D** `AskUserQuestion`, up to 4 questions per call | **P** `ask_question`; mark the recommended option `(Recommended)` | **U** | **D** `AskQuestion` | A plain-text question in chat |
| `explore-readonly` | **P** `explore` subagents (they can still run shell) | **D** the `Explore` subagent | **P** `invoke_subagent(TypeName="research")`: read-only, no network, no shell | **U** | **D** a `Task` subagent with `readonly: true` | Read the files yourself |
| `fresh-builder` | **P** Code Mode `agent()` when `experimental.codemode_agents` is on, else the `subagent` tool (`general`) | **D** the `Agent` tool (general-purpose subagent), or a fresh session | **P** `invoke_subagent(TypeName="self")`; `run_workflow` for build + checks | **D** subagents fork the parent's context by default, so say "fresh context" in the prompt | **D** a `Task` subagent | Work in this session from the plan file alone |
| `plan-mode` | **P** the Plan agent: edits only plan files and allowed paths (hard) | **D** plan mode (hard) | **P** `plan` mode via Shift+Tab: prompt-guided only (soft) | **U** | **D** Plan mode: only Markdown edits until approved | Don't edit code until the user says go |
| `plan-dir` | **P** `~/.opencode/plan/` (the Plan agent can write only there) | **D** the `plansDirectory` setting, else `~/.claude/plans/` (pruned after ~30 days) | **P** `~/.gemini/pathfinder/plans/` (outside the workspace: the first write may prompt) | **U** | **U** | `<workspace>/agent-pages/` |
| `pages-dir` | **P** `<workspace>/agent-pages/` (the browser pane refuses files outside the workspace or in hidden folders; the Plan agent needs edit rules for `agent-pages/*` and `*/agent-pages/*`) | **D** `<workspace>/agent-pages/` | **P** `<appDataDir>/brain/<conversation-id>/scratch/` | **U** | **U** | `<workspace>/agent-pages/` |
| `show-page` | **P** desktop: `browser.tabs.open({ path })`; TUI/CLI: serve `agent-pages/` on `127.0.0.1` and open it with the `browse` MCP, or give the absolute path | **D** `open <file>` | **P** CLI: `open <path>`; App: the built-in `generative_ui` skill | **—** | **U** | Give the absolute path once |
| `review` | **P** a fresh read-only `explore` subagent on the diff (agent-primitives' `/review` command replaces the built-in `/review`, so pointing there would loop) | **D** `/review` (fresh context) | **—**: write the diff to a file and give it to a `research` subagent | **D** `/review` | **D** Bugbot (PRs only) | A fresh read-only subagent on the diff, else a self-review against the plan |
| `goal-loop` | **P** `/goal` (the user runs it) | **U** | **U** `/goal` (in the legacy agy variant; the capability map says missing) | **U** | **D** `/goal <objective>` | None; name the acceptance checks |
| `session-title` | **P** `opencode.session.rename({ title })` in Code Mode | **U** | **P** `ConversationService/UpdateConversation` via `$ANTIGRAVITY_LS_ADDRESS`; else ask the user to run `/rename` | **U** | **D** the user runs `/rename <title>` | Skip |

## Other facts (for the link script and the README)

| | OpenCode | Claude Code | Antigravity | Codex | Cursor |
|---|---|---|---|---|---|
| User skill folders (all locations, machine-readable: [`harness-paths.json`](harness-paths.json)) | **P** `~/.agents/skills`, `~/.claude/skills` (deduped by name), plus `skills` paths in `opencode.json` | **D** `~/.claude/skills` | **D** `~/.gemini/config/skills` (CLI and App); plugins from `~/.gemini/config/plugins/<name>/` and, with a repo open, `.agents/plugins/<name>/` (a folder per plugin, no `marketplace.json` format, so the Codex `.agents/plugins/marketplace.json` here is ignored, inferred); the CLI also reads `~/.agents/skills` from 1.5.16, `~/.gemini/antigravity-cli/skills` and `~/.gemini/skills` | **D** `~/.agents/skills` | **D** `~/.agents/skills`, `~/.cursor/skills`, `~/.claude/skills`, `~/.codex/skills` |
| Opt-out read | **P** `metadata.opencode/autoinvoke: false` | **D** `disable-model-invocation: true` | **P** none; the description's last sentence | **D** none in `SKILL.md`; `agents/openai.yaml` `policy.allow_implicit_invocation: false` | **D** `disable-model-invocation` |
| `/name` | **P** `~/.config/opencode/commands/*.md` | **D** `~/.claude/commands/*.md`, and skills | **P** skills act as `/name`; `commands/*.toml` converted wrappers don't show in agy 1.1.x (**U** for 1.5) | **D** `@skill` / `$skill` | **D** user-invocable skills act as `/name`; `~/.cursor/commands` format **U** |
| `/name` collisions | **D** a command file named like a built-in replaces it (agent-primitives' `/review` replaces the built-in `/review`) | **D** a user skill or command named `plan`, `review`, `verify` or `simplify` replaces the built-in; one named `ship` doesn't load (`CLAUDE_CODE_DISABLE_SHIP=1` frees it); a skill wins over a same-name command file; plugin commands are namespaced (`/<plugin>:<name>`) and replace nothing (**P** a plugin's `ship` loads as `/agent-primitives:ship`, Claude Code 2.1.334) | **D** built-in `/plan` (mode; replaced `/planning` in CLI 1.1.0), no built-in `/review` `/test` `/build` `/ship` `/spec`; plugin skills are `/<plugin>:<skill>` (CLI 1.2.7+), so they never meet a built-in; skills of the same name: personal repo folder > workspace > `~/.gemini/config/` > built-in; a bare skill named like a built-in command is **U** | **U** | **U** |

## Detection

Check in this order; the first match wins. Several signals can be present at once (an OpenCode
session started through the Claude Agent SDK has `CLAUDE_AGENT_SDK_VERSION` too), so then confirm
with the user.

| Harness | Signals |
|---|---|
| OpenCode | **P** env `OPENCODE=1` (`AI_AGENT=opencode`); Code Mode `execute` with `tools.opencode.*` |
| Antigravity | **P** env `ANTIGRAVITY_CONVERSATION_ID`; tools `invoke_subagent`, `ask_question` |
| Claude Code | **D** env `CLAUDECODE=1`; tools `AskUserQuestion`, `Agent` |
| Cursor | **U** tools `AskQuestion`, `Task`; the user says so |
| Codex | **U** tool `apply_patch`; `~/.codex/` exists; the user says so |

## Rule location

| Harness | Target | Kind | Notes |
|---|---|---|---|
| OpenCode | `~/.config/opencode/agent-primitives.md`, plus `"~/.config/opencode/agent-primitives.md"` in the `instructions` array of `~/.config/opencode/opencode.json` (or `opencode.jsonc` if that's the one that exists; never create a second) | own file | **D** U1: `~/` paths resolve from home; the file reloads live |
| Claude Code | `~/.claude/rules/agent-primitives.md` | own file | **D** U2: user-level rules load in every project |
| Antigravity | `~/.gemini/GEMINI.md`, between the markers | shared file | **D** U3 (weak); `~/.gemini/config/rules/agent-primitives.md` with `trigger: always_on` is **U** |
| Codex | `~/.codex/AGENTS.md` (`$CODEX_HOME/AGENTS.md` if set), between the markers | shared file | **D** U5. If `AGENTS.override.md` exists there, Codex reads only that file: tell the user |
| Cursor | `~/.cursor/rules/agent-primitives.mdc` with `alwaysApply: true` front matter | own file | **U** U4 (pstack writes `~/.cursor/rules/` too). Also show the text for pasting into Customize → Rules, the documented route |
