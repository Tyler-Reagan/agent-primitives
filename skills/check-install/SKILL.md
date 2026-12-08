---
name: check-install
description: Checks local agent-primitives skill folders for duplicate copies, broken symlinks, retired skills, and missing agent-pages/ gitignore, read-only. Use when the user asks to check, verify or troubleshoot their agent-primitives install. Only when the user explicitly asks.
license: MIT
disable-model-invocation: true
metadata:
  author: Tyler Reagan (https://github.com/Tyler-Reagan)
  opencode/autoinvoke: false
---

# Check install

## Overview

Multiple coding harnesses scan overlapping skill directories (`~/.agents/skills`, `~/.claude/skills`, `~/.cursor/skills`, `~/.gemini/config/skills`, `~/.config/opencode/skills`), so installing through more than one route can load skills twice. This skill runs a read-only scan for duplicate installs, broken symlinks, retired skill names, and missing `agent-pages/` gitignore. It writes nothing.

## When to Use

- The user asks to check or troubleshoot their `agent-primitives` install after installing, updating, or moving a clone.
- Not to install anything: point to `docs/getting-started.md`.

## Process

1. **Run the check** from the user's project directory:
   `python3 <this skill's folder>/scripts/status.py`
   If it fails, show the error and stop.
2. **Report findings** clearly:
   - List each problem (`broken-link`, `retired`, `duplicate`, `missing-gitignore`) with its paths and exact fix command.
   - If `findings` is empty, report that the scanned skill folders and `agent-pages/` gitignore are clean.
3. **Stop.** Do not apply fixes. If the user asks to apply a fix, treat that as a new request and show the exact command first.

## Common Rationalizations

| Rationalization | Reality |
|---|---|
| "I'll just delete the duplicate." | This skill writes nothing. The user decides which install route to keep. |
| "Only one folder matters." | Shared folders affect every harness that reads them. Show every path. |

## Red Flags

- A file changed during the check.
- A finding reported without its paths or fix.

## Verification

- [ ] `status.py` ran from the user's workspace.
- [ ] Every finding in the JSON output was reported with its fix.
- [ ] Nothing was written.
