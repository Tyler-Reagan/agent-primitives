---
# Generated from commands-source/build.toml by scripts/sync-commands.sh; edit that file, not this one.
name: build
description: "Build: a fresh builder executes the plan slice by slice, using TDD, official docs, and root-cause debugging as needed. Arguments: [plan path]. Only when the user explicitly asks."
disable-model-invocation: true
---

Input: `docs/plan-<slug>.md`, or the path given.
Output: commits as the plan says, and `<plan>-notes.md` next to the plan.
Stop: after the builder reports and each decision-changing deviation is put to the user.

Invoke `build-from-plan` (Always), passing applicable conditional skills into the fresh builder prompt:
- `test-driven-development` (new logic, behavior changes, or bug fixes needing tests)
- `source-driven-development` (external frameworks, libraries, SDKs, or versioned APIs)
- `debugging-and-error-recovery` (bug fixes or unexpected build/test failures)

1. Take the plan path given, else the `docs/plan-*.md` whose `task` matches; if several match, ask which; say which.
2. Start a fresh builder (a subagent or fresh session) with only the plan path, the notes path, applicable conditional skill names, and the build rules — zero conversation history.
3. When it reports, read the notes; put each DECISION-CHANGING deviation to the user.
4. Next: `/tidy`.

The user's arguments: whatever the user typed after /build
