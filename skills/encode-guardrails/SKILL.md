---
name: encode-guardrails
description: Turns recurring agent mistakes, workarounds, or manual rules into structural guardrails at the highest level that works (architecture, types, lints, then tests, with docs last) and proves each check fails on a real violation. Use when a workaround or repeated mistake surfaces in a change, or in the Tidy phase (/tidy) when a rule should be encoded in structure.
license: MIT
metadata:
  author: Tyler Reagan (https://github.com/Tyler-Reagan), after Lauren Tan (pstack/correct & principle-encode-lessons-in-structure)
---

# Encode Guardrails

## Overview

When the same mistake happens twice, or a diff introduces a workaround or "don't forget to X" rule, another prose reminder will fail the same way. Design the repository so a change that looks right locally is right for the whole repo: eliminate the failure mode at the highest structural level that works, and prove the new guardrail catches the real mistake.

## When to Use

- In the Tidy phase (`/tidy`) as a single batched pass over all claimed internal constraints handed off by `unslop-comments` and mechanically enforceable rules handed off by `unslop-agent-docs`, plus any recurring mistakes or hand-synced invariants surfaced by recent commits.
- Standalone when you catch yourself writing the same instruction a second time, or fixing a class of bug that has already occurred before.
- Not for one-off typos or speculative lints for mistakes that have never happened.

## Process

1. **Collect and group mistake classes.** Gather evidence from the current diff, recent commits, reverts, review feedback, and any batched handoff items from `unslop-comments` (claimed internal constraints) and `unslop-agent-docs` (mechanically enforceable prose rules). Deduplicate overlapping items and group mistakes into concrete classes. Prioritize any class that has already occurred twice or represents a live invariant claimed in a comment or doc.
2. **Choose the highest level that makes the mistake impossible:**
   1. **Architecture:** Give each piece of state one owner and each task one supported path. Hide internals so the wrong import fails. Replace hand-synced lists with one source of truth or generator. Delete old patterns an agent would copy.
   2. **Types:** Make the bad state unrepresentable so invalid code does not compile.
   3. **Lint or repo check:** If invalid code still compiles, add a lint rule or validation script check whose error message names the exact replacement file, type, or function. If the legacy pattern is widespread, enforce it on new/changed lines first.
   4. **Behavioral test:** Add or tighten a test that fails when the invariant breaks and survives internal refactors.
   5. **Docs or rules (last resort):** Write prose only for irreducible judgment calls no check can catch.
3. **Confirm scope before widening.** If a guardrail touches files outside the current task's scope, propose the concrete check (with its level and why higher levels did not fit) and ask the user before landing out-of-scope changes.
4. **Implement and prove each guardrail.**
   - Land the structural fix or check cleanly (one focused change per mistake class).
   - **Prove it fails on a real violation:** test the new check against an actual past mistake or minimal reproduction, confirm it fails with an actionable message, then confirm it passes on the fixed code.
   - Ensure the same check runs both locally and in CI / repo validation.
   - Only after verification passes, delete any redundant comment or agent-doc prose rule that the new guardrail now enforces (never leave duplicate prose beside a verified check, and never delete operational/security prose before the check is proven).
5. **Report concisely.** For each mistake class: state its evidence (and handoff source, if any), the level chosen, why a higher level did not work, the verification output proving the check fails on a violation and passes cleanly, and any replaced prose deleted or left open.

## Common Rationalizations

| Rationalization | Reality |
|---|---|
| "I'll just add a bold warning in `AGENTS.md` or a code comment." | Prose warnings fail silently when an agent skips them. Encode the invariant in code, types, lints, or tests. |
| "Writing a lint or check is overkill for this." | A 10-line check prevents the same bug forever; fixing the same review comment every week costs far more. |
| "The new check passes on the repo, so it must work." | A check that never failed on a real violation may be a no-op. Prove it catches the mistake before trusting it. |

## Red Flags

- Adding prose rules when a type, generator, lint, or test could enforce the invariant directly.
- Adding a new lint or validation rule without proving it fails on a real violation.
- Deleting operational, runtime, or security prose handed off from `unslop-agent-docs` before the replacement check is implemented and proven to fail on a violation.
- Leaving hand-synced duplicate lists when a single source of truth or sync script would eliminate drift.
- Creating speculative checks for hypothetical mistakes with zero evidence.

## Verification

- [ ] Each guardrail targets a concrete, evidenced mistake class or batched handoff constraint.
- [ ] The highest practical enforcement level was chosen (and any lower choice explains why higher levels did not work).
- [ ] Every new check was proven to fail on a real violation and pass on the fixed code.
- [ ] Any prose or comment replaced by a verified guardrail was deleted, and unencoded guardrails were kept or reported open.
