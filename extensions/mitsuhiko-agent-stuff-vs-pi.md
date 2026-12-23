# `mitsuhiko/agent-stuff` vs. Core Pi (`@earendil-works/pi-coding-agent`)

*Checked: 2026-12-22 against `earendil-works/pi` v1.11+ (Pi 1.0 launched 2026-10-01) and `mitsuhiko/agent-stuff` (`mitsupi`).*

## Summary

**Very little of [`mitsuhiko/agent-stuff`](https://github.com/mitsuhiko/agent-stuff) is built into core Pi — by design.**

Pi migrated from `badlogic/pi-mono` (`@mariozechner/pi-coding-agent`) to [`earendil-works/pi`](https://github.com/earendil-works/pi) (`@earendil-works/pi-coding-agent`). Even in 1.x, Pi keeps its core harness minimal (`read`, `write`, `edit`, `bash`, plus 1.0 additions like Codemode/MCP, deferred tool loading, virtual models, mid-conversation system messages, and project trust) and leaves workflows, subagents, plan modes, and personal integrations to extensions and packages.

## 1. Substantially covered in core Pi

| `agent-stuff` item | Core Pi 1.x status |
| --- | --- |
| `extensions/multi-edit.ts` (and part of `unified-edit.ts`) | Core Pi's built-in `edit` tool (`packages/coding-agent/src/core/tools/edit.ts`) natively supports `edits[]` for batched multi-edits in a single call. Armin's extension still adds Codex-style patch payloads / row-oriented edit scripts and preflight validation on top. |
| `extensions/trust-github-repos.ts` | Core Pi 1.x has built-in project trust (`/trust` and untrusted-directory prompts). This extension builds *on top of* core trust to auto-trust repos owned by `earendil-works` and `mitsuhiko`. |

## 2. Partial / primitive overlap (not drop-in replacements)

| `agent-stuff` item | Core Pi 1.x status |
| --- | --- |
| `extensions/split-fork.ts` | Core Pi has `/fork`, `/clone`, and `/tree` for branching sessions in-place, but does not spawn a new Pi process in a Ghostty terminal split. |
| `extensions/control.ts` | Core Pi has `--mode rpc` (JSON over `stdin`/`stdout`) and the TypeScript SDK, but no Unix-socket inter-session bus (`list_sessions`, `send_to_session`, `/control-sessions`). |
| `extensions/files.ts` | Core Pi has `@` file-path lookup in the editor, not a `/files` browser with git status, session references, and reveal/open/diff actions. |
| `extensions/notify.ts` | Core Pi emits terminal OSC sequences (OSC 8, OSC 133, OSC 7501) and exposes `ctx.ui.notify(...)` for extensions (allowing terminals like Kitty to notify on OSC 133), but does not ship a standalone turn-complete desktop notification feature. |
| `extensions/session-breakdown.ts` | Core Pi's footer and `/session` show token/cost stats for the *current* session only, not a 7/30/90-day multi-session analytics dashboard. |
| `extensions/todos.ts` | Core Pi ships only a session-backed `todo.ts` *example* extension — not a built-in tool, and not Armin's file-backed `.pi/todos` (`PI_TODO_PATH`) workflow. |
| `skills/native-web-search` | Pi 1.x supports MCP/Codemode and tracks provider-hosted `web_search` billing/retries, but does not bundle a default web search tool or skill. |

## 3. Not in core Pi

- **Extensions:** `answer.ts`, `btw.ts`, `continue.ts`, `goal.ts`, `no-sleep.ts` (`caffeinate`), `prompt-editor.ts` (`/mode`), `review.ts` (`/review`, `/end-review`), `subagent.ts` (intentionally omitted from core), `uv.ts` (plus `intercepted-commands` shims), `whimsical.ts`.
- **Prompt commands (`commands/`):** `/discuss` (Pi intentionally omits built-in plan/interview modes).
- **Skills (`skills/`):** None — `/anachb`, `/apple-mail`, `/commit`, `/frontend-design`, `/ghidra`, `/github`, `/google-workspace`, `/librarian`, `/native-web-search`, `/oebb-scotty`, `/openscad`, `/pi-share`, `/sentry`, `/summarize`, `/tmux`, `/uv`, `/web-browser`.
- **Themes (`themes/`):** None — `nightowl.json`, `dayowl.json`, `modern-dark.json` are custom themes (Pi 1.0 updated its own default TUI theme, not these).

## Caveat

Compiled from web search over `earendil-works/pi` 1.x docs/issues and `mitsuhiko/agent-stuff` README/files rather than local clones; very recent commits may not be indexed yet.
