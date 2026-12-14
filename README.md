# agent-primitives

Portable development-workflow skills and lifecycle phase commands, written OpenCode-first (recommended); also for Claude Code, Cursor, and Antigravity (desktop apps and CLI). Skills stay lean and harness-agnostic, stating goals in plain language so any agent maps them to its own tools.

```text
  CREATE (one-way, IDEATE optional)                     REFINE (loop on failure/edit)           RELEASE
┌────────┐    ┌──────┐    ┌──────┐    ┌───────┐      ┌──────┐    ┌──────┐    ┌────────┐      ┌──────┐
│ IDEATE │ ─▶ │ SPEC │ ─▶ │ PLAN │ ─▶ │ BUILD │ ───▶ │ TIDY │ ─▶ │ TEST │ ─▶ │ REVIEW │ ───▶ │ SHIP │
└────────┘    └──────┘    └──────┘    └───────┘      └──────┘    └──────┘    └────────┘      └──────┘
 /ideate       /spec       /plan       /build         /tidy       /test       /review         /ship
                                                         ▲           │           │
                                                         └───────────┴───────────┘
                                                           if checks fail or code changes
```

## Commands

The slash commands fall into three meta-phases: **Create** (`/ideate`, `/spec`, `/plan`, `/build`), **Refine** (`/tidy`, `/test`, `/review`, looping whenever checks fail or code changes), and **Release** (`/ship`). Each command invokes its phase's skills automatically; every skill also works on its own by name.

| Meta-phase | What you're doing         | Command   | Key principle                                                                  |
| ---------- | ------------------------- | --------- | ------------------------------------------------------------------------------ |
| Create     | Capture an idea           | `/ideate` | Capture a seed, then plant it (plan mode)                                      |
| Create     | Define what to build      | `/spec`   | Assess scope, find unknowns, and write an approved spec (plan mode)            |
| Create     | Plan how to build it      | `/plan`   | The plan is the contract for a fresh builder (plan mode)                       |
| Create     | Build from the plan       | `/build`  | Fresh builder, logged deviations                                               |
| Refine     | Clean up before testing   | `/tidy`   | Remove comment, dead-code, type, structural, test, and prose slop in place     |
| Refine     | Prove it works            | `/test`   | Refine test quality and prove code passes with real command output as evidence |
| Refine     | Review semantics & quality| `/review` | Independent review of correctness, plan adherence, deviations, and conventions |
| Release    | Ship with confidence      | `/ship`   | Verify readiness, rollout, and rollback before shipping                        |

Seeds live in `docs/seeds/` (`[idea-name].md` and `[idea-name].planted.md`), specs live in `docs/spec-<slug>.md` (the checkpoint artifact passed from `/spec` to `/plan`), and plans live in `docs/plan-<slug>.md` (passed from `/plan` to `/build`, which keeps `<plan>-notes.md`). Visual HTML pages from `make-pages` live in `docs/pages/`.

Phase commands and `check-install` run only when you invoke them; all other skills stay model-invocable so phase commands and agents can load them.

- **OpenCode:** the plugin's `/review` replaces OpenCode's built-in `/review`.
- **Claude Code & Antigravity:** plugin commands load namespaced as `/agent-primitives:<phase>`, leaving built-in `/plan` and `/review` intact.

## Quick Start

**OpenCode (recommended):** one plugin brings every skill and phase command:

```sh
opencode plugin add github:Tyler-Reagan/agent-primitives#main
```

**Any harness, skills only:**

```sh
npx skills add Tyler-Reagan/agent-primitives                 # all skills
npx skills add Tyler-Reagan/agent-primitives --list          # browse first
npx skills add Tyler-Reagan/agent-primitives --skill no-comments  # single skill
```

`npx skills` installs skills only. Use a native plugin route below to include phase commands. **Use one route per harness** to avoid duplicate skill loads.

| Harness                    | Route                                                | Guide                                                    |
| -------------------------- | ---------------------------------------------------- | -------------------------------------------------------- |
| **OpenCode** (recommended) | Native plugin (skills + phase commands)              | [`docs/opencode-setup.md`](docs/opencode-setup.md)       |
| **Claude Code**            | Native plugin (skills + `/agent-primitives:<phase>`) | [`docs/claude-code-setup.md`](docs/claude-code-setup.md) |
| **Cursor**                 | `npx skills add`                                     | [`docs/cursor-setup.md`](docs/cursor-setup.md)           |
| **Antigravity**            | Native plugin (skills + `/agent-primitives:<phase>`) | [`docs/antigravity-setup.md`](docs/antigravity-setup.md) |

See [`docs/getting-started.md`](docs/getting-started.md) for the full walkthrough. After installing, add the [one-time settings](#one-time-settings) and run `check-install` to verify your setup (`/check-install` in OpenCode and Cursor, `/agent-primitives:check-install` in Claude Code and Antigravity).

### One-time settings

```sh
# Ignore generated pages across every repo.
echo 'agent-pages/' >> ~/.config/git/ignore
```

Seeds, specs, plans, and their notes live in `docs/` (`docs/seeds/`, `docs/spec-<slug>.md`, `docs/plan-<slug>.md`); generated pages live in `<workspace>/agent-pages/`. In OpenCode, the plugin lets the Plan agent (used by `/ideate`, `/spec`, and `/plan`) write both; no config is needed (see [`docs/opencode-setup.md`](docs/opencode-setup.md#plan-mode)).

## All 25 Skills

The commands above are entry points. The pack includes 25 skills total (17 lifecycle skills and 8 non-lifecycle skills across Meta, Ideate, Understand, and Out of band), plus the dedicated `comment-sicko` subagent (`agents/comment-sicko.md`). Each skill is a structured workflow with steps, anti-rationalization tables, and evidence-backed verification. Every skill also works on its own by name.

Under the lifecycle phases, **Run** shows whether the phase command invokes the skill **Always** or **Conditional** (when applicable in that phase or invoked directly).

### Meta - Session rules and routing

| Skill                            | What It Does                                                                                                        | Use When                                                                                               |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| [`magus`](skills/magus/SKILL.md) | Sets working rules for an attended session and routes where a task enters the lifecycle (and which phases it skips) | Starting a non-trivial task without a phase command, or deciding which workflow phase or skill applies |

### Ideate (`/ideate`) - Capture and plant seeds

| Skill                                          | What It Does                                                                                                                                         | Use When                                                                                                   |
| ---------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| [`collect-seed`](skills/collect-seed/SKILL.md) | Runs a one-question-at-a-time interview with guesses attached until ~95% confidence, saving the confirmed seed to `docs/seeds/[idea-name].md`        | An ask is underspecified, or you invoke "collect seed" / "interview me" / "grill me"                       |
| [`plant-seed`](skills/plant-seed/SKILL.md)     | Expands a raw concept or seed through divergent lenses, stress-tests assumptions, and converges on a proposal in `docs/seeds/[idea-name].planted.md` | A rough idea needs exploration and stress-testing before specifying, or `collect-seed` hands off a seed    |

### Spec (`/spec`) - Clarify what to build

| Skill                                            | Run         | What It Does                                                                                                                                                                           | Use When                                                                                              |
| ------------------------------------------------ | ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| [`write-spec`](skills/write-spec/SKILL.md)       | Always      | Runs Phase 0 (scope check, `find-unknowns`, optional `docs/seeds/` lookup) and writes an approved spec in `docs/spec-<slug>.md` (with inline Capability Map if needed) before `/plan`  | Starting a new feature or significant change, decomposing multi-capability work, or writing delta specs |
| [`find-unknowns`](skills/find-unknowns/SKILL.md) | Conditional | Surfaces unknowns in the code, domain, prior decisions, and existing solutions as facts with `file:line`, turning open choices into defaults (called by `write-spec` or standalone) | Starting in unfamiliar code or an unfamiliar field, or asking for a blindspot pass before specifying  |

### Plan (`/plan`) - Break it down

| Skill                                      | Run    | What It Does                                                                                                                                                              | Use When                                                                  |
| ------------------------------------------ | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| [`write-plan`](skills/write-plan/SKILL.md) | Always | Writes a vertically sliced, dependency-ordered plan in `docs/plan-<slug>.md` (from `docs/spec-<slug>.md`) with checkpoints and acceptance checks for a fresh builder | A spec is approved or decisions are settled and you need tasks before building |

### Build (`/build`) - Write the code

| Skill                                                | Run    | What It Does                                                                                                                                    | Use When                                                  |
| ---------------------------------------------------- | ------ | ----------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| [`build-from-plan`](skills/build-from-plan/SKILL.md) | Always | Hands the plan file alone to a fresh builder with no access to the planning conversation, keeping `<plan>-notes.md` and logging every deviation | A plan with steps and acceptance checks is ready to build |

### Tidy (`/tidy`) - Code, test, and prose hygiene

| Skill                                                                      | Run         | What It Does                                                                                                                                                                     | Use When                                                                            |
| -------------------------------------------------------------------------- | ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| [`no-comments`](skills/no-comments/SKILL.md)                               | Always      | Spawns the [`comment-sicko`](agents/comment-sicko.md) agent on the diff, audits its report, reshapes accepted `MUST KILL` flags, and offers encodings for claimed constraints    | Removing narration comments, workaround sermons, or lint/type suppressions          |
| [`prune-dead-code`](skills/prune-dead-code/SKILL.md)                       | Always      | Deletes unreachable branches, unused imports/exports/helpers, commented-out code, stubs, and legacy internal compatibility shims (migrating callers in the same wave)           | Subtracting dead surface area or transitional shims after building                  |
| [`tighten-boundaries-and-types`](skills/tighten-boundaries-and-types/SKILL.md) | Always  | Concentrates validation and `try/catch` at real system boundaries, drops redundant internal guards, and eliminates `any` casts and blind type assertions                         | Cleaning up abnormal defensive code or compiler-silencing type escapes              |
| [`code-simplification`](skills/code-simplification/SKILL.md)               | Always      | Simplifies changed code for reader comprehension without changing behavior: flattens nesting, collapses pass-through wrappers, shrinks mutable state, removes duplication         | Lowering complexity and reader load after a build                                   |
| [`trim-test-bloat`](skills/trim-test-bloat/SKILL.md)                       | Conditional | Audits touched tests with the two-edit check (break behavior vs. change internals), rewriting or deleting tautologies, over-mocked wiring tests, duplicates, and dead fixtures   | Tests were added or modified in the diff                                            |
| [`unslop`](skills/unslop/SKILL.md)                                         | Conditional | Cuts AI writing tells from docs, READMEs, markdown, and user-facing copy while preserving meaning and tone                                                                       | Docs, markdown, or human-facing prose changed in the diff                           |
| [`no-prose`](skills/no-prose/SKILL.md)                                     | Conditional | Audits unstructured agent-facing instructions (`AGENTS.md`, `CLAUDE.md`, rules, skills), deletes prose restating code, and encodes enforceable rules into types, lints, or tests   | Agent instructions, rules, or skills changed in the diff                            |
| [`encode-guardrails`](skills/encode-guardrails/SKILL.md)                   | Conditional | Turns recurring mistakes or workarounds into structural checks (architecture → types → lint → behavioral test → docs last) and proves each check fails on a real violation       | A recurring mistake, workaround, or manual rule should be enforced structurally     |

### Test (`/test`) - Prove it works

| Skill                                      | Run    | What It Does                                                                                                                    | Use When                                                        |
| ------------------------------------------ | ------ | ------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| [`run-checks`](skills/run-checks/SKILL.md) | Always | Runs the project's lint, build, and tests plus the plan's acceptance checks directly, recording real command output as evidence | A tidied build is ready to verify before review, or testing any change |

### Review (`/review`) - Semantics and quality gates before merge

| Skill                                                        | Run    | What It Does                                                                                                                                                                | Use When                                       |
| ------------------------------------------------------------ | ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| [`review-against-plan`](skills/review-against-plan/SKILL.md) | Always | Runs an independent read-only review against the plan's settled decisions and `<plan>-notes.md` deviations, rather than the diff alone, reporting `DECISION-CHANGING` deviations first | A tidied, tested change is ready for review    |

### Ship (`/ship`) - Deploy with confidence

| Skill                                                                        | Run         | What It Does                                                                                                                    | Use When                                                                            |
| ---------------------------------------------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| [`shipping-and-launch`](skills/shipping-and-launch/SKILL.md)                 | Always      | Pre-launch checklists, feature flag lifecycle, staged rollouts, rollback procedures, monitoring setup, and error-budget gates   | Preparing to deploy or release a change                                             |
| [`git-workflow-and-versioning`](skills/git-workflow-and-versioning/SKILL.md) | Conditional | Trunk-based development, atomic commits, splitting messy diffs, PR summaries, semantic versioning, tags, and curated changelogs | Committing, branching, splitting uncommitted work, opening PRs, or cutting releases |
| [`documentation-and-adrs`](skills/documentation-and-adrs/SKILL.md)           | Conditional | Architecture Decision Records (ADRs), API/README docs, changelog maintenance, and git-based documentation drift detection       | Recording design decisions, updating public docs, or checking for stale docs        |

### Understand - Explain and verify understanding

| Skill                                      | What It Does                                                                                                     | Use When                                                              |
| ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| [`quiz`](skills/quiz/SKILL.md)             | Generates an HTML report on the diff (context, intuition, what changed) with a quiz you must pass before merging | Making sure you understand a diff, branch, or PR before merging       |
| [`buy-in-doc`](skills/buy-in-doc/SKILL.md) | Packages the demo/prototype, plan, and implementation notes into one shareable doc, leading with the demo        | Sharing a pitch or write-up to get buy-in on shipping a change        |
| [`eli5`](skills/eli5/SKILL.md)             | Explains a change or topic to someone with no prior context as one HTML page with big pictures and few words     | Explaining a change or topic to someone who needs a plain walkthrough |

### Out of band - Outside the lifecycle

| Skill                                            | What It Does                                                                                                                         | Use When                                                                                             |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------- |
| [`make-pages`](skills/make-pages/SKILL.md)       | Phase-agnostic visual tool: makes a standalone HTML or Markdown+Mermaid page in `docs/pages/` for options, mocks, or explainers      | Seeing beats reading in Ideate, Spec, Plan, or on demand (model-invocable)                           |
| [`check-install`](skills/check-install/SKILL.md) | Read-only scan of local skill directories for duplicate copies, broken symlinks, retired names, and missing `agent-pages/` gitignore | Verifying or troubleshooting your install with `/check-install` (only when you explicitly invoke it) |

## Repo

| Path                                                                          | Purpose                                                                                                                                                                                           |
| ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `skills/`                                                                     | Portable `SKILL.md` workflows shared across every harness                                                                                                                                         |
| `agents/`                                                                     | Dedicated subagent definitions (such as `comment-sicko.md`) loaded natively by OpenCode, Claude Code, and Cursor (with a synced skill reference fallback)                                         |
| `references/`                                                                 | Single source of truth for shared checklists synced into `skills/*/references/shared/`                                                                                                            |
| `commands-source/`                                                            | Single source of truth (`<phase>.toml`) for the phase commands                                                                                                                                    |
| `package.json`, `opencode-plugin/`, `.opencode/commands/`, `.opencode/skills`, `.opencode/agents` | OpenCode: the plugin's manifest and entry, generated phase commands and the `/check-install` wrapper, project skill and agent discovery                                           |
| `.claude-plugin/`, `.claude/commands/`                                        | Claude Code: plugin and marketplace manifests, generated phase commands                                                                                                                           |
| `.antigravity-plugin/`, `.antigravity/commands/`                              | Antigravity: plugin manifest, generated phase commands (as `/name`-only skills)                                                                                                                   |
| `.cursor-plugin/`                                                             | Cursor: plugin manifest                                                                                                                                                                           |
| `plugin.json`                                                                 | Agent Plugins manifest                                                                                                                                                                            |
| `docs/`                                                                       | Getting-started guide and per-harness setup guides                                                                                                                                                |
| `research/`                                                                   | Stateful notes on design philosophy and `inspo/` references                                                                                                                                       |
| `scripts/`                                                                    | `validate.sh` (repo checks before every commit), `sync-commands.sh` (writes phase-command wrappers), `sync-references.sh` (syncs shared references into skills), `python.sh` (finds Python 3.11+) |
| `AGENTS.md`, `CONTRIBUTING.md`                                                | Contributor invariants, repo map, and skill authoring guide                                                                                                                                       |
