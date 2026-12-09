# Lauren Tan — `pstack`

Source: [cursor/plugins/tree/main/pstack](https://github.com/cursor/plugins/tree/main/pstack).

## What we studied

- **Bootstrap / setup skill pattern:** Shipping a dedicated setup skill that inspects the user's environment and writes harness-specific configuration (for example user rules in `~/.cursor/rules/`) so downstream skills can rely on local conventions.
- **Explicit user-triggered diagnostics:** Keeping environment setup and inspection out of automatic model invocation so it runs only when asked.

## How `agent-primitives` applies this

- **What we kept:** A user-only mode skill, `magus` (Meta), as the counterpart of `poteto-mode`: working rules for the session, run only when the user invokes it. The explicit, user-triggered diagnostics idea survives in `check-install`, which is out of band: it inspects harness installation paths, shared directories, and one-time settings.
- **Where we diverged:** `magus` has no playbooks, no principle leaf skills, no `poteto-agent` or `worker.md` subagent briefing, and no per-role models (`build-from-plan` already briefs its builder from the plan). Nothing keeps it in context the way a Cursor custom mode does; its text says the rules hold for the rest of the session. "Never Block on the Human" is dropped: decisions stay the user's in an attended session (`interview-me`). Rather than writing a per-harness capability rule file into each harness's config directory, `agent-primitives` keeps skills harness-agnostic by describing intents in plain language with inline fallbacks ("ask the user, with your question tool if you have one"). `check-install` stays strictly read-only and reports exact fix commands instead of mutating user config.
