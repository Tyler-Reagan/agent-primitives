---
# Generated from commands-source/plan.toml by scripts/sync-commands.sh; edit that file, not this one.
name: plan
description: "Plan: write the task's plan file (route, steps, acceptance checks) for a fresh builder. Arguments: [plan path]. Only when the user explicitly asks."
disable-model-invocation: true
---

Invoke the `write-plan` skill, then `make-pages` if the plan has three or more decisions.

Work in `plan-mode`: read the code, change none of it.

1. Open the plan file: the path given, else the newest in `plan-dir`; with none, start one (and suggest `/spec` if decisions are still open).
2. Add the Route, the Unknowns still to verify, the Steps (files, verification, commits) and the Acceptance checks.
3. Every decision keeps a default. A new open one goes to the user before it goes into a step.
4. With three or more decisions, offer a decisions-first page.
5. End with the plan's path. Building starts when the user runs `/build`.

The user's arguments: whatever the user typed after /plan
