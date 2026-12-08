# Lauren Tan — `pstack`

Source: [cursor/plugins/tree/main/pstack](https://github.com/cursor/plugins/tree/main/pstack).

## What we studied

- **Bootstrap / setup skill pattern:** Shipping a dedicated setup skill that inspects the user's environment and writes harness-specific configuration (for example user rules in `~/.cursor/rules/`) so downstream skills can rely on local conventions.
- **Explicit user-triggered diagnostics:** Keeping environment setup and inspection out of automatic model invocation so it runs only when asked.

## How `agent-primitives` applies this

- **What we kept:** An explicit, user-only meta skill (`check-install`) that inspects harness installation paths, shared directories, and one-time settings.
- **Where we diverged:** Rather than writing a per-harness capability rule file into each harness's config directory, `agent-primitives` keeps skills harness-agnostic by describing intents in plain language with inline fallbacks ("ask the user, with your question tool if you have one"). `check-install` stays strictly read-only and reports exact fix commands instead of mutating user config.
