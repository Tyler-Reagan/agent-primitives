---
# Generated from commands-source/build.toml by scripts/sync-commands.sh; edit that file, not this one.
name: build
description: "Build: a fresh builder builds the plan alone, keeping notes and logging deviations. Arguments: [plan path]. Only when the user explicitly asks."
disable-model-invocation: true
---

Invoke the `build-from-plan` skill.

1. Take the plan path given, else the newest plan in the plan folder; say which.
2. If the session is in plan mode, the user leaves it first.
3. Start a fresh builder (a subagent or fresh session) whose prompt is the plan path, the notes path and the build rules, and nothing from this conversation.
4. When it reports, read the notes; put each DECISION-CHANGING deviation to the user.
5. Next: `/test`.

The user's arguments: whatever the user typed after /build
