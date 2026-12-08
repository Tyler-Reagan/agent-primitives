---
name: setup-agent-primitives
description: Writes a small always-applied rule that tells agent-primitives skills what each capability (asking the user, subagents, plan mode, page display, review and so on) means in the current harness. Use when the user asks to set up, reconfigure or check agent-primitives for the current harness. Only when the user explicitly asks.
license: MIT
disable-model-invocation: true
metadata:
  author: Tyler Reagan (https://github.com/Tyler-Reagan), after Lauren Tan's setup-pstack
  opencode/autoinvoke: false
---

# Setup agent-primitives

## Overview

Skills in this repo name capabilities (`ask-user`, `fresh-builder`, `pages-dir`, …), not tools.
This skill writes one short rule per harness that maps each capability to that harness's own
feature. Skills use the rule when it's in context and fall back to their defaults when it isn't,
so the rule is optional, and rerunning this skill replaces it.

## When to Use

- The user asks to set up agent-primitives in this harness, reconfigure it, or check it.
- Not for installing the skills themselves (that's a plugin or `npx skills`; see the README's Quick Start).

## Process

1. **Detect the harness.** Use the Detection table in
   [references/harnesses.md](references/harnesses.md). The first match wins.
2. **Confirm it with the user** (`ask-user`): the detected harness first, the other four as
   options. Several signals at once, or none, means ask without a default.
3. **Read what's there.** Find the target in the Rule location table. If a rule already exists
   (the whole file, or the text between `<!-- agent-primitives:begin -->` and
   `<!-- agent-primitives:end -->`), read it. For a **check**, compare it with what you would
   write now, report the differences and stop; write only if the user then asks.
4. **Fill the template** in [references/rule-template.md](references/rule-template.md): today's
   date, the harness, and one line per capability from that harness's column. A P or D cell goes
   in as is; a U or — cell gets the default with `(default)` after it. The `models` line stays
   reserved and unset.
5. **Show, then ask.** Show the full text, the target path, and whether it creates, replaces or
   appends. For OpenCode, also show the diff that adds the rule file to `instructions` in the
   global config (the existing `opencode.json` or `opencode.jsonc`; keep every other entry). Ask
   whether to write (`ask-user`). Anything but a yes writes nothing.
6. **Write.**
   - Own file (OpenCode, Claude Code, Cursor): write the whole file, creating folders if needed.
   - Shared file (Antigravity `GEMINI.md`, Codex `AGENTS.md`): replace the text between the
     markers. With no markers, append the block at the end, after a blank line. Create the file
     if it doesn't exist. Leave every byte outside the markers as it was.
   - OpenCode: add the `instructions` entry only if it's missing.
7. **Verify and report.** Read the file back and check the block is there once. Tell the user
   the path, that new sessions pick it up (OpenCode reloads it live), and for Cursor, that if
   the rule doesn't show under Settings → Rules, they can paste the same text into Customize →
   Rules.

## Common Rationalizations

| Rationalization | Reality |
|---|---|
| "The harness is obvious, no need to confirm." | Wrapped harnesses carry each other's signals. One question costs less than a wrong rule. |
| "I'll tidy the rest of GEMINI.md while I'm there." | The skill never edits anything outside its own file or its markers. |
| "The cell is unverified but probably right." | Unverified cells get the default. A wrong mapping is worse than none. |

## Red Flags

- Writing before the user said yes, or writing a second copy of the block.
- Touching any config other than the rule target and, for OpenCode, its one `instructions` entry.
- A model name in the rule.

## Verification

- [ ] The user confirmed the harness and said yes to the shown text and path.
- [ ] The target holds exactly one rule, of 25 lines or fewer, between the markers.
- [ ] For OpenCode, `instructions` lists the file once.
- [ ] Nothing else changed.
