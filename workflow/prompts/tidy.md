---
description: "Tidy: clean up comments, prose, dead code, boundaries, guardrails, complexity, and tests before verification or handoff"
argument-hint: "[target]"
---
Input: the target given, else the branch since its merge-base plus uncommitted changes.
Output: edits in place, and a report.
Stop: after the report. Skip redundant per-skill full builds/tests; the caller or external builder runs the full suite once.

Start with a fresh-context `pi-subagents` parallel-cleanup review for the overlapping generic deslop and verbosity checks, then run the repo cleanup skills in ascending inference order:

1. **Generic cleanup review:** launch fresh-context reviewers with the `parallel-cleanup` prompt from `pi-subagents` over the scope. Keep their concrete findings as leads, not verdicts, for `unslop-comments` and `simplify-code`. If the subagent tool is missing, skip this review pass and tell the user to install `pi-subagents`; the repo skills still run.
2. **Low inference (factual & pattern):** run the `unslop-comments` skill on code changes (spawn `comment-hater`; keep suppressions, keep-list verification, `MUST KILL` handling, and handoffs), using any relevant generic review leads; then the `unslop-human-docs` skill on changed human docs/READMEs/copy, and the `prune-dead-code` skill on changed code/tests.
3. **Medium inference (repo-grounded triage, boundaries & enforcement):** run the `unslop-agent-docs` skill on changed agent instructions/rules/skills, the `harden-boundaries` skill on changed prod code (boundary parsing and pure-core types), and the `encode-guardrails` skill for recurring mistakes or batched handoffs from `unslop-comments` / `unslop-agent-docs`.
4. **High inference (design & behavioral contract):** run the `simplify-code` skill on changed prod code using any relevant generic review leads or batched `MUST KILL` handoffs (diff-scoped cleanup and execution), then the `simplify-tests` skill last on changed live tests (fresh read-only behavioral audit; never edit prod code).
5. Report a concise summary of what changed. Next: run the affected checks or hand off to the caller/external builder to verify the full suite.

The user's arguments: $@
