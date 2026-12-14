---
# Generated from commands-source/test.toml by scripts/sync-commands.sh; edit that file, not this one.
name: test
description: "Test: run the plan's acceptance checks and the project's test suite yourself. Arguments: [plan path]. Only when the user explicitly asks."
disable-model-invocation: true
---

Input: the plan's acceptance checks when a plan exists, plus the project's lint, build, and tests.
Output: the real output under "Acceptance checks" in `<plan>-notes.md`; without a plan, a report in chat.
Stop: after the report.
Follow the `magus` rules.

Invoke the `run-checks` skill.

1. Run the plan's acceptance checks and the project's lint, build and tests yourself.
2. Paste the real output into the plan's notes; a check that couldn't run is reported as not run.
3. On a failure, find the cause, fix it within the plan and re-run; a fix that changes a decision goes to the user first. If code was altered meaningfully, restart Refine at `/tidy` before continuing.
4. Report each check with its result and evidence. Next: `/review`.

The user's arguments: whatever the user typed after /test
