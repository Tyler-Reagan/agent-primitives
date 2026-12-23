# Workflow Guide and Crosswalk

This repo's workflow moved from a four-phase, file-driven pre-build pipeline (`/ideate`, `/breakdown`, `/spec`, `/plan`) to two conditional commands (`/survey` and `/discuss`), paired with `/answer` for multi-question replies and `/goal` for long-running implementation.

## How to use the new workflow

Pick the lightest entry point that matches the work:

```text
Small change (1-2 files, no open decisions)
  -> implement directly

Single-repo work with open decisions
  -> /discuss   (use /answer or ctrl+. to reply to question rounds)
  -> implement directly, or /goal <objective> for multi-turn execution

Large, multi-repo, or externally blocked work
  -> /survey    (maintains docs/<effort>.md, picks one startable slice)
  -> /discuss   (plans that slice without writing files)
  -> implement directly, or /goal <objective>
  -> re-run /survey when the slice lands or an assumption breaks
```

### Step-by-step reference

| Step | When to use | Files written | Stops when |
| --- | --- | --- | --- |
| Direct build | 1-2 files, no open decisions | Code only | Change is done |
| `/survey` ([`survey-slice`](../skills/survey-slice/SKILL.md)) | Work spans multiple repos/services, has unknown gaps, or depends on external owners | One living `docs/<effort>.md` in the coordination repo | One dependency-settled thin vertical slice is ready for `/discuss` |
| `/discuss` ([`discuss.md`](../commands/discuss.md)) | Single-repo work with open decisions, or a slice handed off by `/survey` | None | Decisions, out-of-scope items, approach, and next step are summarized |
| `/answer` (`ctrl+.`, [`answer.ts`](../extensions/answer.ts)) | Assistant asks several questions during `/discuss` or `/survey` | None | Completed `Q:`/`A:` replies are sent as one user message |
| `/goal <objective>` ([`goal.ts`](../extensions/goal.ts)) | Implementing an agreed plan across multiple turns | Session log entries only | Objective passes completion audit, hits a 3-turn blocked audit, or is paused/cleared |

### Running a typical session

1. **Skip what you do not need.** If the change is small and clear, build it directly.
2. **Start with `/survey <effort>` only for large surface areas.** It inspects repos first, tags each boundary and dependency as `verified` (with `file:line`), `assumed`, or `blocked`, and writes `docs/<effort>.md` with three sections: **Assumption set**, **Current slice**, and **Settled so far**. It stops as soon as one self-contained, testable slice is clear.
3. **Run `/discuss <idea or slice>`.** The agent reads the code first instead of asking questions it can look up, then interviews you in rounds of at most three questions, each with a recommended default and reason. Press `ctrl+.` or run `/answer` to fill in the round in one editor. `/discuss` never writes files; it ends with an agreed summary (settled choices vs. standing defaults, open questions, out of scope, approach, next step).
4. **Implement, or hand off to `/goal`.** For short work, implement directly in the same thread. For longer multi-turn work, run `/goal <objective>` (or ask the agent to create a goal with a token budget). Manage the run with `/goal` (view status), `/goal pause`, `/goal resume`, `/goal edit`, and `/goal clear`.
5. **Land or re-slice on drift.** For `/survey` efforts, if an assumption breaks during `/discuss` or implementation, stop and re-run `/survey` to revise `docs/<effort>.md` instead of patching around it. Once a slice lands, re-run `/survey` from the same coordination repo to log it under **Settled so far** and pick the next slice.

## Crosswalk: old workflow vs. new workflow

### How usage and flow changed

| Axis | Old workflow (`workflow/`) | New workflow (`commands/` + `extensions/`) |
| --- | --- | --- |
| **Small-work gate** | Skip all 4 phases for 1-2 files with no open decisions. | Same: skip `/survey` and `/discuss` and build directly. |
| **Flow shape** | Linear 4-phase pipeline (`/ideate` -> `/breakdown` -> `/spec` -> `/plan`) with explicit back-edges when inputs were unready. | Two conditional gates: `/survey` only for multi-repo or blocked work, `/discuss` for single-repo alignment, then straight into build or `/goal`. |
| **Fact-finding and Q&A** | Spread across `collect-seed` (1 question at a time), `plant-seed` (divergent expansion), `find-unknowns`, and `write-spec` (batched question gate). | Consolidated into `/discuss`: inspect code first with `file:line` citations, ask up to 3 recommended questions per round, answer in one pass with `/answer`. |
| **Slicing** | `/breakdown` trimmed multi-slice ideas into `docs/<idea>/breakdown.md` and `tasks/<nn-slug>/` folders. | Multi-repo slicing moves to `/survey` (boundary is verified vs. blocked dependencies, not file paths). Single-repo trimming happens inline during `/discuss`. |
| **Persistent artifacts** | Up to 6 markdown files per idea (`seed.md`, `planted.md`, `breakdown.md`, `spec.md`, `plan.md`, `tasks/<nn-slug>/*`) with `Consumer:`/`Delete when:` headers and manual cleanup. | Zero files for single-repo work. Multi-repo efforts keep one living file (`docs/<effort>.md`) revised in place. |
| **Handoff to execution** | Stopped at a self-contained, builder-agnostic `plan.md` meant for an external builder. | Flows directly from `/discuss` summary into implementation in the same session, or into `/goal` for autonomous multi-turn execution. |
| **Handling drift and landed slices** | Follow phase back-edges; log merge SHA in `Shipped log`, delete `tasks/<nn-slug>/`, then delete `docs/<idea>/` at the end. | Re-run `/survey` in place to update **Assumption set** and **Settled so far**. For active runs, adjust via `/goal edit`, `/goal pause`, or `/goal clear`. |

### Command and skill mapping

| Old command / skill | New equivalent | What changed |
| --- | --- | --- |
| `/ideate` (`collect-seed`, `plant-seed`) | `/discuss` | Rough-idea interviewing is folded into `/discuss`; no `seed.md` or `planted.md` is written. |
| `/breakdown` (`write-breakdown`) | `/survey` (`survey-slice`) or `/discuss` | Multi-repo slicing uses `/survey` and `docs/<effort>.md`; single-repo trimming happens in `/discuss` with no `tasks/<nn-slug>/` tree. |
| `/spec` (`write-spec`, `find-unknowns`) | `/discuss` | Code-first fact-finding (`file:line`), reframing, and out-of-scope boundaries happen in-thread without writing `spec.md`. |
| `/plan` (`write-plan`) | `/discuss` summary + direct build or `/goal` | No standalone `plan.md` file; the `/discuss` summary feeds directly into implementation or `/goal`. |
| External builder execution | Direct implementation or `/goal` | Long-running work runs in-thread under `/goal` with auto-continuation, optional token budgets, and completion/blocked audits. |
| Free-text replies to interview rounds | `/answer` (`ctrl+.`) | Extracts the assistant's questions into one structured `Q:`/`A:` editor. |
