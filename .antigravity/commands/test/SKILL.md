---
# Generated from commands-source/test.toml by scripts/sync-commands.sh; edit that file, not this one.
name: test
description: "Verify: run the plan's acceptance checks and the project's checks yourself. Arguments: [plan path]. Only when the user explicitly asks."
disable-model-invocation: true
---

Invoke the `run-checks` skill.

1. Run the plan's acceptance checks and the project's lint, build and tests yourself.
2. Paste the real output into the plan's notes; a check that couldn't run is reported as not run.
3. On a failure, find the cause, fix it within the plan and re-run; a fix that changes a decision goes to the user first.
4. Report each check with its result and evidence. Next: `/review`.

The user's arguments: whatever the user typed after /test
