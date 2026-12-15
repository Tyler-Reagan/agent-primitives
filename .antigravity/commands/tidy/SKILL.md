---
# Generated from commands-source/tidy.toml by scripts/sync-commands.sh; edit that file, not this one.
name: tidy
description: "Tidy: clean up comments, prose, dead code, boundaries, guardrails, complexity, and tests before testing. Arguments: [target]. Only when the user explicitly asks."
disable-model-invocation: true
---

Input: the target given, else the branch since its merge-base plus uncommitted changes.
Output: edits in place, and a report. With a plan, add the report under "Tidy" in `<plan>-notes.md`.
Stop: after the report. Skip redundant per-skill full builds/tests; `/test` runs the full suite once.

Run applicable skills in ascending inference order (parallelize disjoint prose surfaces where safe, and batch handoffs so no specialist runs twice):

Low inference (factual & pattern):
- `unslop-comments` (code changes): spawn `comment-hater`, audit deletions, and return `MUST KILL` and constraint handoffs.
- `unslop-human-docs` (human docs/READMEs/copy changed): strip AI writing tells without altering meaning.
- `prune-dead-code` (code/tests changed): delete unused symbols, unreachable branches, superseded shims, dead fixtures, orphaned/skipped/duplicate tests.

Medium inference (repo-grounded triage, boundaries & enforcement):
- `unslop-agent-docs` (agent instructions/rules/skills changed): trim context bloat and return enforceable-rule handoffs.
- `harden-boundaries` (prod code changed): move validation to real boundaries, drop redundant internal guards, eliminate type escapes.
- `encode-guardrails` (recurring mistakes or batched handoffs from `unslop-comments` / `unslop-agent-docs`): encode structural checks once and prove each fails on a violation.

High inference (design & behavioral contract):
- `simplify-code` (prod code changed or batched `MUST KILL` handoffs): lower reader load and execute accepted reshapes once without changing behavior.
- `simplify-tests` (live tests changed, last after prod settles): fresh read-only behavioral audit of live tests; never edit prod code.

Report a concise summary of what changed. Next: `/test` (if `/test` or `/review` later alters code, restart Refine at `/tidy`).

The user's arguments: whatever the user typed after /tidy
