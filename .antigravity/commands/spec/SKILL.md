---
# Generated from commands-source/spec.toml by scripts/sync-commands.sh; edit that file, not this one.
name: spec
description: "Define: find the unknowns in a task and settle its decisions with you. Arguments: <task>. Only when the user explicitly asks."
disable-model-invocation: true
---

Invoke the `find-unknowns` skill, then `interview-me`.

Work in `plan-mode`: read the code, change none of it.

1. Open the task's plan file in `plan-dir` (the newest whose task matches), or start one.
2. Find the unknowns: standing notes, the code, the domain. Facts with file:line go under Unknowns; open choices become Decisions rows with a default.
3. Put the open decisions to the user, the ones that change the architecture first, and record each answer in the Decisions table.
4. End with the plan file's path, the unknowns that matter most, and which decisions are still on defaults. Next: `/plan`.

The task: whatever the user typed after /spec
