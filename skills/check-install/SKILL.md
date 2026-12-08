---
name: check-install
description: Checks how agent-primitives is installed in the harnesses the user picks, read-only, and reports duplicate skills or commands, broken links, names that collide with a built-in, missing one-time settings and leftovers of the old setup rule, each with its fix. Use when the user asks to check, verify or troubleshoot their agent-primitives install. Only when the user explicitly asks.
license: MIT
disable-model-invocation: true
metadata:
  author: Tyler Reagan (https://github.com/Tyler-Reagan)
  opencode/autoinvoke: false
---

# Check install

## Overview

Installing is the README's Quick Start, one native route per harness. Several harnesses read the
same folders (`~/.agents/skills`, `~/.claude/skills`), so a second route or a stale copy makes a
skill load twice. This skill finds that, and the one-time settings still missing, and says how to
fix each. It writes nothing.

## When to Use

- The user asks to check or troubleshoot their install, after installing, updating a harness,
  or moving their clone.
- Not to install anything: that's the README's Quick Start.

## Process

1. **Pick the harnesses.** Arguments (`all`, or names: `opencode claude antigravity codex
   cursor`) skip the question. Otherwise ask the user (your question tool if you have one, else a
   plain question), several answers allowed: All, OpenCode, Claude Code, Antigravity, Codex,
   Cursor. Tick the harness you're running in.
2. **Run the check** from the user's project folder, so workspace folders count:
   `python3 <this skill's folder>/scripts/status.py --harness <all|a,b>`. It needs Python 3.9+
   and prints JSON. If it fails, show the error and stop.
3. **Report**, per harness, in this order:
   - **Problems** (`severity: problem`): what's wrong, the paths, the `fix` as a command the user
     can run, and the `readme` link. When `also_affects` lists harnesses, say that removing the
     path removes it there too.
   - **Couldn't check** (`warning`) and **info** (`not-installed`, `not-found`, an intended
     built-in replacement) in one line each.
   - A harness with nothing to report: one line saying it's clean.
   - Settings in `global` (the gitignore entry) once, after the harnesses.
4. **Stop.** Don't apply fixes. If the user then asks you to apply one, that's a new request:
   show the exact change first.

## Common Rationalizations

| Rationalization | Reality |
|---|---|
| "I'll just delete the duplicate." | This skill writes nothing. The user picks which route to keep. |
| "Only the harness I'm in matters." | The folders are shared. Name every harness a fix touches. |
| "The script found nothing for Codex plugins, so it's fine." | It said it couldn't check. Report that, not "clean". |

## Red Flags

- A file changed during the check.
- A finding reported without its fix, or a fix that removes a path other harnesses read without
  saying so.
- "Couldn't check" reported as clean.

## Verification

- [ ] The script ran for exactly the harnesses the user picked.
- [ ] Every problem in the JSON is in the report with its fix.
- [ ] Nothing was written.
