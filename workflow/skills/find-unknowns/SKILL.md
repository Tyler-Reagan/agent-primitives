---
name: find-unknowns
description: Finds what the user doesn't know they don't know about a slice, as facts with file:line, inside /spec. Use when a slice starts in unfamiliar code or domain, the user asks for a blindspot pass, or in /spec.
license: MIT
metadata:
  author: Tyler Reagan (https://github.com/Tyler-Reagan), after Thariq Shihipar
---

# Find unknowns

## Overview

The prompt is the map, the codebase is the territory, and the gap between them is the user's
unknowns. This skill closes that gap before a slice is specified. **Facts are yours to
find; decisions are the user's** (surface open choices with recommended defaults for `write-spec`
to settle with the user).

This skill stays inside `/spec`. Its findings feed the active spec:
`docs/<idea>/tasks/<nn-slug>/spec.md` when `breakdown.md` names an active task, otherwise
`docs/<idea>/spec.md`.

## When to Use

- A slice touches code or a domain the user hasn't worked in.
- The user asks for a blindspot pass, to learn a domain, for options, or to port something before `/spec`.
- Invoked by `write-spec` during `/spec`.

**When NOT to use:**

- A slice whose files and approach the user already named and which is ready to plan: go to `/spec` then `/plan`.
- A change touching 1 or 2 files with no open decisions: skip the workflow.

## Process

Read code only; do not edit source files.

1. **Standing context.** Read `AGENTS.md` if it is not loaded, and check the idea folder
   `docs/<idea>/` for `seed.md`, `planted.md`, `breakdown.md`, and any active spec when present.
   If the slice contradicts a recorded decision, quote it in one line and ask the user whether it
   is reversed.
2. **Several goals at once:** if they touch the same artifact, offer one pilot whose result is
   the evidence for the rest.
3. **Pick a technique**, usually one, sometimes none:
   [references/techniques.md](references/techniques.md) (blindspot pass, teach me the domain,
   brainstorm options, point at a reference, prior art, porting between harnesses).
4. **Read the territory.** For anything wider than a few files, delegate parallel read-only
   searches (or read the files directly). Give each a full brief: the slice,
   the area, the question, and "return facts with file:line". Keep your own context for the
   user's decisions.
5. **Check facts live** before you show them, including names the user drops: open the file,
   run the command.
6. **Record.** Hand back verified facts (`file:line`), open unknowns ("to verify"), and open
   choices with recommended defaults for the active spec under `docs/<idea>/`:
   `docs/<idea>/tasks/<nn-slug>/spec.md` or the flat `docs/<idea>/spec.md`. Do not write plan docs.
7. **Tell the user** the unknowns that matter most, each in a line or two with what it changes,
   and how to prompt better for the spec.

## Common Rationalizations

| Rationalization | Reality |
|---|---|
| "I know this codebase well enough." | The user's unknowns are the point, not yours. Facts with file:line or it didn't happen. |
| "The subagent said so." | Check it live before showing it. Subagents report names and lines that don't exist. |
| "I'll ask the user how the auth module works." | Facts are yours to find. Ask only for decisions. |
| "One explorer can read it all." | Several briefs in parallel keep each report sharp and your context free. |
| "I'll write these findings straight into the plan." | This skill stays inside `/spec`; findings go to the active spec, not plan docs. |

## Red Flags

- A finding with no file:line, or one nobody opened.
- A question to the user that a read could have answered.
- Code edited before the spec exists.
- A contradiction with `AGENTS.md` or the idea docs under `docs/<idea>/` passed over silently.
- Writing findings into a plan doc instead of the active spec.

## Verification

- [ ] Every finding under Verified facts has file:line (or a URL) and was checked live.
- [ ] Every open choice has a recommended default ready for `write-spec` to settle with the user.
- [ ] Findings were recorded for the active spec under `docs/<idea>/` (`spec.md` or `tasks/<nn-slug>/spec.md`), not a plan doc.
