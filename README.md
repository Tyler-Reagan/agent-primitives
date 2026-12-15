# agent-primitives

Development-workflow skills and lifecycle phase commands for OpenCode (recommended), Claude Code, Cursor, and Antigravity. Skills state goals in plain language so each agent maps them to its own tools. Open [`docs/framework-architecture.html`](docs/framework-architecture.html) for an interactive visual diagram of the lifecycle, phase contracts, and harness setup.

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

The slash commands group into three meta-phases:

- **Create:** `/ideate`, `/spec`, `/plan`, and `/build` run in order. `/ideate`, `/spec`, and `/plan` run in plan mode.
- **Refine:** `/tidy`, `/test`, and `/review` run in a loop. If checks fail or code changes, restart Refine at `/tidy`.
- **Release:** `/ship` runs pre-launch readiness, rollout, and rollback checks.

Each phase command declares an `Input`, `Output`, and `Stop` contract and invokes its owned skills automatically. Every skill also runs on its own by name.

| Meta-phase | Goal | Command | Summary |
| --- | --- | --- | --- |
| Create | Capture an idea | `/ideate` | Capture a seed, then plant it in plan mode |
| Create | Define what to build | `/spec` | Assess scope, find unknowns, and write an approved spec in plan mode |
| Create | Plan how to build it | `/plan` | Write a plan contract for a fresh builder in plan mode |
| Create | Build from the plan | `/build` | Build in a fresh context and log every deviation |
| Refine | Clean up before testing | `/tidy` | Remove comment, dead-code, type, structural, test, and prose slop in place |
| Refine | Prove it works | `/test` | Run the test suite and plan acceptance checks with real command output |
| Refine | Review code and plan | `/review` | Run an independent read-only review of correctness, plan adherence, and deviations |
| Release | Ship with confidence | `/ship` | Verify readiness, rollout, and rollback before release |

Phase commands and `check-install` run only when you invoke them. All other skills stay model-invocable so phase commands and agents can load them.

- In OpenCode, the plugin's `/review` replaces OpenCode's built-in `/review`.
- In Claude Code and Antigravity, plugin commands load as `/agent-primitives:<phase>` so built-in `/plan` and `/review` stay intact.

### Artifact paths

- Seeds live in `docs/seeds/` as `[idea-name].md` and `[idea-name].planted.md`.
- Specs live in `docs/spec-<slug>.md` and pass from `/spec` to `/plan`.
- Plans live in `docs/plan-<slug>.md` and pass from `/plan` to `/build`, which tracks task state in `<plan>-notes.md`.
- Generated HTML pages from `make-pages`, `quiz`, `buy-in-doc`, and `eli5` live in `<workspace>/agent-pages/`.

## Quick start

Install the OpenCode plugin (recommended) to load every skill, subagent, and phase command:

```sh
opencode plugin add github:Tyler-Reagan/agent-primitives#main
```

To install skills only in any harness, run `npx skills`:

```sh
npx skills add Tyler-Reagan/agent-primitives                 # all skills
npx skills add Tyler-Reagan/agent-primitives --list          # browse first
npx skills add Tyler-Reagan/agent-primitives --skill unslop-comments  # single skill
```

Use a native plugin route below when you want phase commands. Pick one route per harness so skills do not load twice.

| Harness | Route | Guide |
| --- | --- | --- |
| OpenCode (recommended) | Native plugin with skills, agents, and phase commands | [`docs/opencode-setup.md`](docs/opencode-setup.md) |
| Claude Code | Native plugin with skills, agents, and `/agent-primitives:<phase>` | [`docs/claude-code-setup.md`](docs/claude-code-setup.md) |
| Cursor | `npx skills add` | [`docs/cursor-setup.md`](docs/cursor-setup.md) |
| Antigravity | Native plugin with skills and `/agent-primitives:<phase>` | [`docs/antigravity-setup.md`](docs/antigravity-setup.md) |

Read [`docs/getting-started.md`](docs/getting-started.md) for the full walkthrough. After you install, apply the [one-time settings](#one-time-settings) and verify your setup with `/check-install` in OpenCode and Cursor, or `/agent-primitives:check-install` in Claude Code and Antigravity.

### One-time settings

Ignore `agent-pages/` in your global Git ignore file so generated HTML pages stay untracked across every repository:

```sh
echo 'agent-pages/' >> ~/.config/git/ignore
```

In OpenCode, `/ideate`, `/spec`, and `/plan` run on the Plan agent. The plugin lets that agent write phase artifacts in `docs/` and HTML pages in `<workspace>/agent-pages/` with no extra config. See [`docs/opencode-setup.md`](docs/opencode-setup.md#plan-mode) for the exact edit rules.

## Skills

Each skill defines numbered steps, anti-rationalization checks, and evidence-backed verification. The pack also ships the `comment-hater` subagent in [`agents/comment-hater.md`](agents/comment-hater.md).

Under each lifecycle phase, **Run** shows whether the phase command invokes the skill **Always** or **Conditional** (when matching conditions apply or when invoked directly).

### Meta

| Skill | What it does | Use when |
| --- | --- | --- |
| [`magus`](skills/magus/SKILL.md) | Routes tasks into the right lifecycle phase or skill and sets baseline operating behaviors | Starting a non-trivial task without a phase command, or deciding which workflow phase or skill applies |

### Ideate (`/ideate`)

| Skill | Run | What it does | Use when |
| --- | --- | --- | --- |
| [`collect-seed`](skills/collect-seed/SKILL.md) | Always | Runs a one-question-at-a-time interview with guesses attached until ~95% confidence and saves `docs/seeds/[idea-name].md` | An ask is underspecified, or you invoke "collect seed", "interview me", or "grill me" |
| [`plant-seed`](skills/plant-seed/SKILL.md) | Conditional | Expands a raw concept or seed through divergent lenses, tests assumptions, and saves `docs/seeds/[idea-name].planted.md` | A rough idea needs exploration before specifying, or `collect-seed` hands off a seed |

### Spec (`/spec`)

| Skill | Run | What it does | Use when |
| --- | --- | --- | --- |
| [`write-spec`](skills/write-spec/SKILL.md) | Always | Runs Phase 0 (scope check, `find-unknowns`, and `docs/seeds/` lookup) and writes an approved spec in `docs/spec-<slug>.md` | Starting a new feature, decomposing multi-capability work, or writing delta specs |
| [`find-unknowns`](skills/find-unknowns/SKILL.md) | Conditional | Finds codebase, domain, and design unknowns as facts with `file:line` citations and turns open choices into defaults | Starting in unfamiliar code or asking for a blindspot pass before specifying |

### Plan (`/plan`)

| Skill | Run | What it does | Use when |
| --- | --- | --- | --- |
| [`write-plan`](skills/write-plan/SKILL.md) | Always | Writes a vertically sliced, dependency-ordered plan in `docs/plan-<slug>.md` with checkpoints and acceptance checks | A spec is approved or decisions are settled and you need tasks before building |

### Build (`/build`)

| Skill | Run | What it does | Use when |
| --- | --- | --- | --- |
| [`build-from-plan`](skills/build-from-plan/SKILL.md) | Always | Hands the plan file alone to a fresh builder that executes slice by slice, applies conditional Build skills, updates `<plan>-notes.md`, and logs every deviation | A plan with tasks and acceptance checks is ready to build |
| [`test-driven-development`](skills/test-driven-development/SKILL.md) | Conditional | Drives implementation through failing behavioral tests written before production code (Red -> Green -> Refactor, test pyramid, DAMP over DRY) | Implementing new logic, changing observable behavior, or fixing bugs that need regression tests |
| [`source-driven-development`](skills/source-driven-development/SKILL.md) | Conditional | Verifies external framework, library, SDK, and tool APIs against official docs matched to the project's installed versions and cites sources | Integrating external APIs, configuring unfamiliar libraries, or upgrading dependencies |
| [`debugging-and-error-recovery`](skills/debugging-and-error-recovery/SKILL.md) | Conditional | Enforces a stop-the-line root-cause loop (Reproduce -> Localize -> Reduce -> Fix -> Guard) ending in a regression test for the fixed bug | A build breaks, tests fail unexpectedly, or a runtime defect needs fixing |

### Tidy (`/tidy`)

Skills run in ascending inference order: Low (factual and pattern checks), Medium (repo-grounded triage, boundaries, and enforcement), then High (design and behavioral contract judgment).

| Skill | Run | What it does | Use when |
| --- | --- | --- | --- |
| [`unslop-comments`](skills/unslop-comments/SKILL.md) | Always | Spawns [`comment-hater`](agents/comment-hater.md) on the diff, audits deletions, and hands off `MUST KILL` reshape targets and claimed constraints | Removing narration comments, commented-out code, workaround notes, or lint and type suppressions |
| [`unslop-human-docs`](skills/unslop-human-docs/SKILL.md) | Conditional | Cuts AI writing tells from human-facing docs, READMEs, markdown, and user-facing copy while preserving meaning and tone | Human-facing docs, markdown, or copy changed in the diff |
| [`prune-dead-code`](skills/prune-dead-code/SKILL.md) | Always | Deletes unused symbols, unreachable branches, superseded internal shims, dead test fixtures, and orphaned, skipped, or exact-duplicate tests across production and test files | Subtracting factual dead code or transitional shims after a build |
| [`unslop-agent-docs`](skills/unslop-agent-docs/SKILL.md) | Conditional | Audits `AGENTS.md`, `CLAUDE.md`, rules, and skills for context bloat, deletes claims restating code or checks, and hands off mechanically enforceable rules | Agent instructions, rules, or skills changed in the diff |
| [`harden-boundaries`](skills/harden-boundaries/SKILL.md) | Always | Moves validation and `try/catch` to real system boundaries, drops redundant internal guards, and removes `any` casts and blind assertions | Cleaning up redundant defensive code or type escapes |
| [`encode-guardrails`](skills/encode-guardrails/SKILL.md) | Conditional | Turns recurring mistakes and batched handoff constraints into structural checks (architecture, types, lint, behavioral test, docs last) and proves each check fails on a violation | A recurring mistake, workaround, or handed-off rule should be enforced structurally |
| [`simplify-code`](skills/simplify-code/SKILL.md) | Always | Flattens nesting, collapses live pass-through wrappers, shrinks mutable state, removes duplication, and executes accepted `MUST KILL` reshapes without changing behavior | Lowering complexity and reader load after a build |
| [`simplify-tests`](skills/simplify-tests/SKILL.md) | Conditional | Runs a fresh read-only behavioral audit of live tests using the two-edit check, collapsing equivalence classes and removing mock-wiring tautologies without editing production code | Live tests changed in the diff (runs last after production code settles) |

### Test (`/test`)

| Skill | Run | What it does | Use when |
| --- | --- | --- | --- |
| [`run-checks`](skills/run-checks/SKILL.md) | Always | Runs project lint, build, and tests plus the plan's acceptance checks directly and records real command output | A tidied build is ready to verify before review, or when testing any change |

### Review (`/review`)

| Skill | Run | What it does | Use when |
| --- | --- | --- | --- |
| [`review-against-plan`](skills/review-against-plan/SKILL.md) | Always | Runs an independent read-only review against settled plan decisions and `<plan>-notes.md`, putting `DECISION-CHANGING` deviations first | A tidied, tested change is ready for review |

### Ship (`/ship`)

| Skill | Run | What it does | Use when |
| --- | --- | --- | --- |
| [`shipping-and-launch`](skills/shipping-and-launch/SKILL.md) | Always | Runs pre-launch checklists, feature flag plans, staged rollouts, rollback procedures, monitoring checks, and error-budget gates | Preparing to deploy or release a change |
| [`git-workflow-and-versioning`](skills/git-workflow-and-versioning/SKILL.md) | Conditional | Covers trunk-based development, atomic commits, splitting diffs, PR summaries, semantic versioning, tags, and changelogs | Committing, branching, splitting uncommitted work, opening PRs, or cutting releases |
| [`documentation-and-adrs`](skills/documentation-and-adrs/SKILL.md) | Conditional | Maintains Architecture Decision Records (ADRs), API and README docs, changelogs, and git-based doc drift checks | Recording design decisions, updating public docs, or checking for stale docs |

### Understand

| Skill | What it does | Use when |
| --- | --- | --- |
| [`quiz`](skills/quiz/SKILL.md) | Generates an HTML diff report (context, intuition, and changes) with a quiz you pass before merging | Checking that you understand a diff, branch, or PR before merging |
| [`buy-in-doc`](skills/buy-in-doc/SKILL.md) | Packages the demo or prototype, plan, and notes into one shareable HTML page that leads with the demo | Sharing a write-up to get buy-in on shipping a change |
| [`eli5`](skills/eli5/SKILL.md) | Explains a change or topic as one HTML page with big pictures and few words | Explaining a change or topic to someone with no prior context |

### Out of band

| Skill | What it does | Use when |
| --- | --- | --- |
| [`make-pages`](skills/make-pages/SKILL.md) | Creates a standalone HTML page in `<workspace>/agent-pages/` for options, mocks, diagrams, or explainers | Seeing beats reading in Ideate, Spec, Plan, or on demand |
| [`check-install`](skills/check-install/SKILL.md) | Scans local skill folders read-only for duplicate copies, broken symlinks, retired names, and missing `agent-pages/` gitignore | Verifying or troubleshooting your install with `/check-install` (only when you invoke it) |

## Repo layout

| Path | Purpose |
| --- | --- |
| `skills/` | Portable `SKILL.md` workflows shared across every harness |
| `agents/` | Dedicated subagent definitions (such as `comment-hater.md`) with synced fallback copies under `skills/` |
| `references/` | Single source of truth for shared checklists synced into `skills/*/references/shared/` |
| `commands-source/` | Single source of truth (`<phase>.toml`) for phase commands |
| `package.json`, `opencode-plugin/`, `.opencode/` | OpenCode plugin manifest, plugin entry, generated phase commands, `/check-install` wrapper, and project discovery links |
| `.claude-plugin/`, `.claude/commands/` | Claude Code plugin and marketplace manifests and generated phase commands |
| `.antigravity-plugin/`, `.antigravity/commands/` | Antigravity plugin manifest and generated phase commands as `/name`-only skills |
| `.cursor-plugin/` | Cursor plugin manifest |
| `plugin.json` | Agent Plugins manifest |
| `docs/` | Visual architecture diagram ([`framework-architecture.html`](docs/framework-architecture.html)), getting-started guide, per-harness setup guides, and phase artifacts |
| `research/` | Stateful notes on design philosophy and `inspo/` references |
| `scripts/` | `validate.sh`, `sync-commands.sh`, `sync-references.sh`, and `python.sh` |
| `AGENTS.md`, `CONTRIBUTING.md` | Contributor invariants, repo map, and skill authoring guide |
