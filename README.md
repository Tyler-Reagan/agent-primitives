# agent-primitives

Development-workflow skills, phase prompts, and builder and reviewer agents, packaged for [pi](https://pi.dev). Skills state goals in plain language. Open [`docs/framework-architecture.html`](docs/framework-architecture.html) for an interactive diagram of the lifecycle and phase contracts. The earlier multi-harness version (other agent harnesses included) is the `v0.5.0-multi-harness` tag.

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

The phase prompts group into three meta-phases:

- **Create:** `/ideate`, `/spec`, `/plan`, and `/build` run in order. The first three only read the code unless you ask otherwise.
- **Refine:** `/tidy`, `/test`, and `/review` run in a loop. If checks fail or code changes, restart Refine at `/tidy`.
- **Release:** `/ship` runs pre-launch readiness, rollout, and rollback checks.

Each prompt in [`prompts/`](prompts/) declares an `Input`, `Output`, and `Stop` contract and invokes its owned skills. Every skill also runs on its own by name.

| Meta-phase | Goal | Command | Summary |
| --- | --- | --- | --- |
| Create | Capture an idea | `/ideate` | Capture a seed, then plant it |
| Create | Define what to build | `/spec` | Assess scope, find unknowns, and write an approved spec |
| Create | Plan how to build it | `/plan` | Write a plan contract for a fresh builder |
| Create | Build from the plan | `/build` | Launch the `builder` agent in a fresh context and log every deviation |
| Refine | Clean up before testing | `/tidy` | Remove comment, dead-code, type, structural, test, and prose slop in place |
| Refine | Prove it works | `/test` | Run the test suite and plan acceptance checks with real command output |
| Refine | Review against the plan | `/review` | Launch the read-only `plan-reviewer` agent on plan adherence, deviations, and acceptance checks |
| Release | Ship with confidence | `/ship` | Verify readiness, rollout, and rollback before release |

### Where to start

| The task | Phase command | Skips |
| --- | --- | --- |
| An underspecified ask or a raw idea | `/ideate` | nothing |
| One file, obvious approach | make it, then `/tidy`, `/test`, `/review` | `/spec`, `/plan`, `/build` |
| Files and approach already named | `/plan` | `/spec` |
| Unfamiliar code, open forks, or several goals | `/spec` | nothing |
| A plan with steps and acceptance checks | `/build` | `/spec`, `/plan` |
| A diff or branch with no plan | `/tidy`, `/test`, `/review` (reviews the diff alone) | `/spec`, `/plan`, `/build` |
| About to merge or deploy | `/ship` | nothing |

### Artifact paths

- Seeds live in `docs/seeds/` as `[idea-name].md` and `[idea-name].planted.md`.
- Specs live in `docs/spec-<slug>.md` and pass from `/spec` to `/plan`.
- Plans live in `docs/plan-<slug>.md` and pass from `/plan` to `/build`, which tracks task state in `<plan>-notes.md`.
- Generated HTML pages from `make-pages`, `quiz`, `buy-in-doc`, and `eli5` live in `<workspace>/agent-pages/`.

## Quick start

Install the prerequisites, then this package:

```sh
pi install npm:pi-subagents                                # /build and /review launch agents through it
pi install npm:@dietrichgebert/ponytail                    # /ponytail-review, the code-quality lens
pi install git:github.com/Tyler-Reagan/agent-primitives
```

`/build` and `/review` stop and ask you to install `pi-subagents` when it is missing; they never do the work in your current session. Ponytail is optional for `/review`.

Install the package with `pi install`, not `pi -e`: `-e` loads the prompts but not `agents/`, so `/build` and `/review` cannot find `builder` or `plan-reviewer`. To try a checkout, `pi install /path/to/agent-primitives`.

On a machine without pi, install the skills alone and run them by name:

```sh
npx skills add Tyler-Reagan/agent-primitives                 # all skills
npx skills add Tyler-Reagan/agent-primitives --list          # browse first
npx skills add Tyler-Reagan/agent-primitives --skill unslop-comments  # single skill
```

Read [`docs/getting-started.md`](docs/getting-started.md) for the walkthrough.

### One-time settings

Ignore `agent-pages/` in your global Git ignore file so generated HTML pages stay untracked across every repository:

```sh
echo 'agent-pages/' >> ~/.config/git/ignore
```

### Choosing models

The package sets no model or thinking level. Override one where you need it.

Per agent, in pi's `settings.json` (pi-subagents `agentOverrides`):

```json
{ "subagents": { "agentOverrides": { "plan-reviewer": { "model": "<provider/model>" } } } }
```

Per phase, shadow a prompt by copying it to `~/.pi/agent/prompts/spec.md` and editing it. A `model:` line in its front matter takes effect only if you also install `pi-prompt-template-model`; pi alone ignores it, so use `/model` there.

## Skills

Each skill defines numbered steps, anti-rationalization checks, and evidence-backed verification. The package also ships three agents in [`agents/`](agents/): `builder`, `plan-reviewer`, and `comment-hater`.

Under each lifecycle phase, **Run** shows whether the phase command invokes the skill **Always** or **Conditional** (when matching conditions apply or when invoked directly).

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
| [`test-driven-development`](skills/test-driven-development/SKILL.md) | Conditional | Drives implementation through failing behavioral tests written before production code (Red, Green, Refactor; test pyramid; DAMP over DRY) | Implementing new logic, changing observable behavior, or fixing bugs that need regression tests |
| [`source-driven-development`](skills/source-driven-development/SKILL.md) | Conditional | Verifies external framework, library, SDK, and tool APIs against official docs matched to the project's installed versions and cites sources | Integrating external APIs, configuring unfamiliar libraries, or upgrading dependencies |
| [`debugging-and-error-recovery`](skills/debugging-and-error-recovery/SKILL.md) | Conditional | Enforces a stop-the-line root-cause loop (Reproduce, Localize, Reduce, Fix, Guard) ending in a regression test for the fixed bug | A build breaks, tests fail unexpectedly, or a runtime defect needs fixing |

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
| [`review-against-plan`](skills/review-against-plan/SKILL.md) | Always | Runs an independent read-only review against settled plan decisions and `<plan>-notes.md`, putting `DECISION-CHANGING` deviations first, then points to `/ponytail-review` for code quality | A tidied, tested change is ready for review |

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

## Repo layout

| Path | Purpose |
| --- | --- |
| `skills/` | Portable `SKILL.md` workflows |
| `prompts/` | The eight phase prompts, one Markdown file each |
| `agents/` | `builder`, `plan-reviewer`, and `comment-hater`, each with a synced fallback copy under its owning skill's `references/` |
| `references/` | Single source of truth for shared checklists synced into `skills/*/references/shared/` |
| `package.json` | The pi package manifest and version |
| `docs/` | Visual architecture diagram ([`framework-architecture.html`](docs/framework-architecture.html)), getting-started guide, and phase artifacts |
| `scripts/` | `validate.sh`, `sync-references.sh`, and `python.sh` |
| `AGENTS.md`, `CONTRIBUTING.md` | Contributor invariants, repo map, and skill authoring guide |
