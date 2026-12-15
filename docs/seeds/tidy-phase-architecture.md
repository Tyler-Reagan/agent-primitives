# Seed: Tidy Phase Architecture

- **Outcome:** Re-architect the Tidy phase into single-responsibility, Law-of-Demeter skills where top-level domain skills (such as `unslop` calling `no-comments` and `no-prose`) delegate specialist work outward and use selective lightweight subagents in parallel instead of duplicating rules.
- **User:** Tyler and agents running `/tidy` or invoking individual tidy skills standalone across OpenCode, Claude Code, Cursor, and Antigravity.
- **Why now:** Current tidy skills overlap heavily (duplicating guardrail encoding, dead/commented-code cleanup, and mixing concerns), wasting context and causing redundant or conflicting passes.
- **Success:** Every tidy skill owns one distinct domain with little to no overlap in intent or rules, delegates cross-cutting work by name without repeating internals, uses dedicated zero-context subagents selectively where standalone frequency and narrow scope pay off, and passes `scripts/validate.sh`.
- **Constraint:** Portable plain-language skills (no harness-specific tool names), `agents/` definitions kept in sync with skill `references/` for skills-only installs, and existing tidy skills may be freely rewritten, split, merged, renamed, or dropped.
- **Out of scope:** Non-Tidy phases and their skills (except minimal cross-reference updates), harness/plugin architecture changes, and repo-wide sweeps outside Tidy's scope.

## Notes from Interview

- Follow the `write-spec` -> `find-unknowns` pattern: top-level skills invoked by a phase command call out to specialized skills without duplicating or referencing their internals.
- `unslop` can serve as a top-level skill that calls out to `no-comments` and `no-prose` (and uses dedicated subagents like `comment-sicko` in parallel).
- Dedicated subagents should be added selectively based on three criteria:
  1. Frequency of standalone use outside `/tidy` (e.g., comments and docs cleanup).
  2. Complexity/scope of work: delegable to a lightweight, zero-context subagent with no loss in performance.
  3. Conventions and guidance that benefit from a narrow scope.
