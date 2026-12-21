---
description: "Tidy: clean up comments, prose, dead code, boundaries, guardrails, complexity, and tests before testing"
argument-hint: "[target]"
---
Input: the target given, else the branch since its merge-base plus uncommitted changes.
Output: edits in place, and a report. With a plan, add the report under "Tidy" in `<plan>-notes.md`.
Stop: after the report. Skip redundant per-skill full builds/tests; `/test` runs the full suite once.

Start with a fresh-context `pi-subagents` parallel-cleanup review for the overlapping generic deslop and verbosity checks, then run the repo cleanup skills in ascending inference order:

1. **Generic cleanup review:** launch fresh-context reviewers with the `parallel-cleanup` prompt from `pi-subagents` over the scope. Keep their concrete findings as leads, not verdicts, for `unslop-comments` and `simplify-code`. If the subagent tool is missing, skip this review pass and tell the user to install `pi-subagents`; the repo skills still run.
2. **Low inference (factual & pattern):** run `unslop-comments` on code changes (spawn `comment-hater`; keep suppressions, keep-list verification, `MUST KILL` handling, and handoffs), using any relevant generic review leads; then `unslop-human-docs` on changed human docs/READMEs/copy, and `prune-dead-code` on changed code/tests.
3. **Medium inference (repo-grounded triage, boundaries & enforcement):** run `unslop-agent-docs` on changed agent instructions/rules/skills, `harden-boundaries` on changed prod code (boundary parsing and pure-core types), and `encode-guardrails` for recurring mistakes or batched handoffs from `unslop-comments` / `unslop-agent-docs`.
4. **High inference (design & behavioral contract):** run `simplify-code` on changed prod code using any relevant generic review leads or batched `MUST KILL` handoffs (diff-scoped cleanup and execution), then `simplify-tests` last on changed live tests (fresh read-only behavioral audit; never edit prod code).
5. Report a concise summary of what changed. Next: `/test` (if `/test` or `/review` later alters code, restart Refine at `/tidy`).

The user's arguments: $@
