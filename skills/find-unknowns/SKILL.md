---
name: find-unknowns
description: Finds what the user doesn't know they don't know about a task (the code, the domain, prior decisions, existing solutions) before it is planned, as facts with file:line. Use when a task starts in unfamiliar code or an unfamiliar field, when the user asks for a blindspot pass or to find their unknowns, or in the Define phase (/spec).
license: MIT
metadata:
  author: Tyler Reagan (https://github.com/Tyler-Reagan), after Thariq Shihipar
---

# Find unknowns

## Overview

The prompt is the map, the codebase is the territory, and the gap between them is the user's
unknowns. This skill closes that gap before anything is specified or planned. **Facts are yours to
find; decisions are the user's** (surface open choices with recommended defaults for `write-spec`
or `write-plan` to settle with the user).

When working on a plan, plans live in `<workspace>/agent-pages/` (gitignored globally), or at a path
the user gives. When invoked by `write-spec`, findings feed into `docs/spec-<slug>.md`.

## When to Use

- A new task in code or a field the user hasn't worked in.
- The user asks for a blindspot pass, to learn a domain, for options, or to port something.
- Not for a change whose files and approach the user already named: go to `write-plan`.

## Process

Read code only; do not edit source files.

1. **Standing context.** Read `AGENTS.md` if it is not loaded, and check `docs/seeds/` and
   `docs/spec-*.md` for related seeds or specs when present. If the task contradicts a recorded
   decision, quote it in one line and ask the user whether it is reversed.
2. **Several goals at once:** if they touch the same artifact, offer one pilot whose result is
   the evidence for the rest.
3. **Pick a technique**, usually one, sometimes none:
   [references/techniques.md](references/techniques.md) (blindspot pass, teach me the domain,
   brainstorm options, point at a reference, prior art, porting between harnesses).
4. **Read the territory.** For anything wider than a few files, delegate parallel read-only
   searches (or read the files directly). Give each a full brief: the task,
   the area, the question, and "return facts with file:line". Keep your own context for the
   user's decisions.
5. **Check facts live** before you show them, including names the user drops: open the file,
   run the command.
6. **Record.** When called from `write-spec`, hand back verified facts (`file:line`), open
   unknowns ("to verify"), and open choices with recommended defaults for `docs/spec-<slug>.md`.
   When run standalone before planning, record them in the task's plan file in
   `<workspace>/agent-pages/` (create it as `write-plan` defines if there is none) under
   **Unknowns** and **Decisions**.
7. **Tell the user** the unknowns that matter most, each in a line or two with what it changes,
   and how to prompt better for the build (the blindspot pass's last ask).

## Common Rationalizations

| Rationalization | Reality |
|---|---|
| "I know this codebase well enough." | The user's unknowns are the point, not yours. Facts with file:line or it didn't happen. |
| "The subagent said so." | Check it live before showing it. Subagents report names and lines that don't exist. |
| "I'll ask the user how the auth module works." | Facts are yours to find. Ask only for decisions. |
| "One explorer can read it all." | Several briefs in parallel keep each report sharp and your context free. |

## Red Flags

- A finding with no file:line, or one nobody opened.
- A question to the user that a read could have answered.
- Code edited before the spec or plan exists.
- A contradiction with `AGENTS.md`, `docs/seeds/`, or `docs/spec-*.md` passed over silently.

## Verification

- [ ] Every finding under Unknowns has file:line (or a URL) and was checked live.
- [ ] Every open choice has a recommended default ready for `write-spec` or `write-plan`.
- [ ] Findings are recorded in the active spec (`docs/spec-<slug>.md`) or plan file (`<workspace>/agent-pages/`).
