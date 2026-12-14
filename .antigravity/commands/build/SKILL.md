---
# Generated from commands-source/build.toml by scripts/sync-commands.sh; edit that file, not this one.
name: build
description: "Build: a fresh builder builds the plan alone, keeping notes and logging deviations. Arguments: [plan path]. Only when the user explicitly asks."
disable-model-invocation: true
---

Input: `docs/plan-<slug>.md`, or the path given.
Output: commits as the plan says, and `<plan>-notes.md` next to the plan.
Stop: after the builder reports and each decision-changing deviation is put to the user.
Follow the `magus` rules.

Invoke the `build-from-plan` skill.

1. Take the plan path given, else the `docs/plan-*.md` whose `task` matches; if several match, ask which; say which.
2. Start a fresh builder (a subagent or fresh session) whose prompt is the plan path, the notes path and the build rules, and nothing from this conversation.
3. When it reports, read the notes; put each DECISION-CHANGING deviation to the user.
4. Next: `/tidy`.

The user's arguments: whatever the user typed after /build
