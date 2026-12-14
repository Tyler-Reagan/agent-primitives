# Planted Seed: Tidy Phase Architecture

Seed: [docs/seeds/tidy-phase-architecture.md](docs/seeds/tidy-phase-architecture.md)

## Problem Statement
How might we re-architect the Tidy phase into non-overlapping, single-responsibility skills that delegate specialist work outward and use selective zero-context subagents in parallel, so Tyler and agents running `/tidy` or standalone tidy skills stop duplicating rules, wasting context, or colliding on the same diff?

## Recommended Direction
Adopt **Refined B (Two-Tier Orchestrated Specialists — 7 skills, 3 selective subagents)**:

- **`unslop` (Top-Level Prose/Text Orchestrator):** Owns all non-executable text cleanup and fans out disjoint surfaces in parallel:
  - Human-facing docs/markdown/copy → delegates to a lightweight, fresh-context **doc-unslop subagent** (high standalone frequency, narrow rule set, disjoint files).
  - Comments & lint/type suppressions → delegates to **`no-comments`** (spawns **`comment-sicko` subagent**; strictly deletes comments/suppressions and verifies keep-list exceptions — no code reshaping or guardrail encoding).
  - Agent-facing instructions (`AGENTS.md`, `CLAUDE.md`, rules, `skills/**`) → delegates to **`no-prose`** (context-aware claim pruning; no guardrail encoding).
- **Two-Tier Production Code Split (zero overlap):**
  - **Tier 1 — Subtraction (`prune-dead-code`):** Pure deletion of unreferenced symbols, unreachable branches, and superseded internal shims (with caller migration). Never touches commented-out code (`no-comments`) or test cleanup (defers orphaned tests to `trim-test-bloat`).
  - **Tier 2 — Live Hardening & Clarity (consolidated live-code skill, naming finalized in `/spec`):** Absorbs the non-overlapping live-code concerns of `tighten-boundaries-and-types` and `code-simplification` (redundant internal guards, type escapes, reader load/nesting, and `MUST KILL` reshapes from `no-comments`).
- **`trim-test-bloat` (Test Leaf + `test-sicko` Subagent):** Owns test files only — runs after production code settles in `/tidy`, or standalone on any diff or old test suite. Delegates the adversarial audit/trim pass to a fresh-context **`test-sicko` subagent** (matching the `comment-sicko` pattern).
- **`encode-guardrails` (Cross-Cutting Enforcement Leaf):** Sole owner of encoding recurring mistakes and claimed constraints into architecture/types/lints/tests and proving checks fail on violations.
- **Batchable Law-of-Demeter Handoff:** Standalone runs invoke downstream specialists directly by name (`no-comments` → live-code skill / `encode-guardrails`; `no-prose` → `encode-guardrails`; `prune-dead-code` → `trim-test-bloat`). Inside `/tidy`, upstream skills return structured handoff items so `/tidy` batches them into a single pass per downstream specialist with zero double-runs.

**Why this beat the alternatives:**
- Beats flat microservices and strict file-ownership by avoiding brittle routing and preserving `unslop` as a natural entry point.
- Beats a single consolidated code skill on agent ergonomics: keeping Chesterton's Fence deletion separate from live-code hardening/clarity gives each skill a singular mental model and sharper startup triggers.
- Beats folding tests into `unslop` or Tier 1: tests are executable behavioral contracts that must be audited after production code settles, and they have high standalone/out-of-band use.
- Beats a `tidy` master skill because `commands-source/tidy.toml` already orchestrates the phase.

## Key Assumptions
- **Bet:** Separating pure deletion (`prune-dead-code`) from live-code hardening/clarity produces better agent execution than combining all code cleanup into one skill, without reintroducing overlap.
- **Bet:** Fresh-context subagents (`comment-sicko`, `doc-unslop`, `test-sicko`) deliver higher precision and parallelism where standalone frequency and narrow scope justify them.
- **Nuance to design in `/spec`:** `test-sicko` has zero *conversation* context, but must still read the public interface of the code under test to judge behavior vs. implementation (and decide whether it edits test files directly or emits rewrite flags for the parent).
- **Bet:** The standalone-invoke vs. `/tidy`-batch handoff contract is simple enough that agents follow it reliably without double-running specialists.
- **What could kill this:** Boundary creep between "delete dead wrapper" (`prune-dead-code`) and "collapse live pass-through" (live-code skill), or the consolidated live-code skill becoming too long/diluted.

## MVP Scope
- Re-architect the Tidy skill set (7 skills) and `commands-source/tidy.toml` around the boundaries and Law-of-Demeter handoff contract above.
- Add the `doc-unslop` and `test-sicko` subagents in `agents/` with synced fallback copies in their owning skills' `references/` (matching `comment-sicko`).
- Remove duplicated rules across `no-comments`, `no-prose`, `prune-dead-code`, `trim-test-bloat`, and the consolidated live-code skill.
- Update generated wrappers, README, lifecycle index, and ensure `scripts/validate.sh` passes.

## Not Doing (Deferred)
- Exact final skill/agent names, `test-sicko` edit-vs-flag mechanics, per-file process contracts, and migration details (deferred to `/spec`).
- Changes to non-Tidy phases or their skills (beyond minimal cross-reference updates).
- Adding subagents for lower-frequency or repo-context-heavy skills (`no-prose`, `prune-dead-code`, `encode-guardrails`).
- Harness/plugin architecture changes or repo-wide sweeps outside Tidy's scope.
