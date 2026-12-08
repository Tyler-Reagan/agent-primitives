---
# Generated from commands-source/build.toml by scripts/sync-commands.sh; edit that file, not this one.
description: "Build: a fresh builder builds the plan alone, keeping notes and logging deviations"
argument-hint: "[plan path]"
disable-model-invocation: true
---

Invoke the `build-from-plan` skill.

1. Take the plan path given, else the newest plan in `<workspace>/agent-pages/`; say which.
2. Start a fresh builder (a subagent or fresh session) whose prompt is the plan path, the notes path and the build rules, and nothing from this conversation.
3. When it reports, read the notes; put each DECISION-CHANGING deviation to the user.
4. Next: `/test`.

The user's arguments: $ARGUMENTS
