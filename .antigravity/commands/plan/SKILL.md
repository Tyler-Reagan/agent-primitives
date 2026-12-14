---
# Generated from commands-source/plan.toml by scripts/sync-commands.sh; edit that file, not this one.
name: plan
description: "Plan: write a vertically sliced implementation plan in docs/plan-<slug>.md for a fresh builder. Arguments: [spec or plan path]. Only when the user explicitly asks."
disable-model-invocation: true
---

Input: the approved `docs/spec-<slug>.md`, or the path given.
Output: `docs/plan-<slug>.md`.
Stop: after the plan is saved, for explicit user approval.
Follow the `magus` rules.

Invoke the `write-plan` skill.

Read the code, change none of it.

1. Read the approved spec (`docs/spec-<slug>.md`, or the path given) and check whether `docs/plan-<slug>.md` already exists with unchecked tasks before writing.
2. Map the dependency graph, slice work vertically into S/M tasks (<=5 files each), and add verification checkpoints every 2-3 tasks.
3. Write `docs/plan-<slug>.md` with Route, Decisions (each with a default), Unknowns, Tasks (files, read-first, acceptance criteria, verification command, commit rule), and Acceptance checks.
4. Summarize the plan path and stop the turn for explicit user approval. Building starts when the user runs `/build`.

The user's arguments: whatever the user typed after /plan
