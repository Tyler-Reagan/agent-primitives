# Lauren Tan — `pstack`

Source: [cursor/plugins/tree/main/pstack](https://github.com/cursor/plugins/tree/main/pstack).

## What we studied

- **Bootstrap / setup skill pattern:** Shipping a dedicated setup skill that inspects the user's environment and writes harness-specific configuration (for example user rules in `~/.cursor/rules/`) so downstream skills can rely on local conventions.
- **Explicit user-triggered diagnostics:** Keeping environment setup and inspection out of automatic model invocation so it runs only when asked.

## How `agent-primitives` applies this

- **What we kept:** The explicit, user-triggered diagnostics idea survives in `check-install`, which is out of band and user-only: it inspects harness installation paths, shared directories, and one-time settings. Several Tidy hygiene skills (`unslop-comments`, `prune-dead-code`, `harden-boundaries`, `simplify-tests`, `unslop-human-docs`, `encode-guardrails`) and Build conditional skills (`test-driven-development` from `tdd`, `debugging-and-error-recovery` from `bug-fix`) also adapt patterns from `pstack`.
- **Where we diverged:** `magus` follows Addy Osmani's `using-agent-skills` (router + baseline operating behaviors) rather than `poteto-mode`: no playbooks, no separate principle files, no `poteto-agent` or `worker.md` subagent briefing, and no per-role models (`build-from-plan` already briefs its builder from the plan). Rather than writing a per-harness capability rule file into each harness's config directory, `agent-primitives` keeps skills harness-agnostic by describing intents in plain language. `check-install` stays strictly read-only and reports exact fix commands instead of mutating user config.
