# agent-primitives

Pre-build workflow skills, phase prompts, and the comment-hater agent, packaged for [pi](https://pi.dev). Skills state goals in plain language. Open [`docs/framework-architecture.html`](docs/framework-architecture.html) for an interactive diagram of the workflow and phase contracts. The earlier multi-harness version (other agent harnesses included) is the `v0.5.0-multi-harness` tag.

```text
┌────────┐    ┌───────────┐    ┌──────┐    ┌──────┐        external builder
│ IDEATE │ ─▶ │ BREAKDOWN │ ─▶ │ SPEC │ ─▶ │ PLAN │ ──▶  plan file only, then
└────────┘    └───────────┘    └──────┘    └──────┘        merge, tidy, log
 /ideate       /breakdown       /spec       /plan
```

The four-command pre-build workflow stops at an approved, self-contained plan that any external builder can execute. The tidy prompt runs standalone when you want to clean up a diff or branch.

## Commands

The workflow runs four phases in order, with back-edges when a phase finds the input is not yet ready:

- **Use threshold:** skip the workflow for small work touching 1 or 2 files with no open decisions; it leaves no docs.
- **Entry rule and back-edges:** start at the earliest unsettled phase. `/ideate` captures a seed; `/breakdown` trims an idea to one independently shippable slice; `/spec` confirms that slice and its acceptance; `/plan` writes the builder-agnostic tasks. A phase that finds out-of-slice work or an unclear contract sends you back to an earlier phase: `/breakdown` when scope is more than one slice, `/spec` when the slice or its acceptance is unclear, or the user for a decision.
- **Tidy:** `/tidy` runs standalone on a target, cleaning up comments, prose, dead code, boundaries, guardrails, complexity, and tests before you hand the diff to checks or an external builder.

Each prompt in [`prompts/`](prompts/) declares an `Input`, `Output`, and `Stop` contract and invokes its owned skills. Every skill also runs on its own by name.

| Phase | Goal | Command | Summary |
| --- | --- | --- | --- |
| Ideate | Capture an idea | `/ideate` | Capture a seed, then optionally plant it |
| Breakdown | Trim to one slice | `/breakdown` | Clean landed tasks and trim the idea to one independently shippable slice |
| Spec | Define the slice | `/spec` | Reframe, find unknowns, and write an approved one-slice spec |
| Plan | Plan the slice | `/plan` | Write a self-contained, builder-agnostic plan with a Slice boundary |
| Tidy | Clean up standalone | `/tidy` | Remove comment, dead-code, type, structural, test, and prose slop in place |

### Where to start

| The task | Phase command | Skips |
| --- | --- | --- |
| An underspecified ask or a raw idea | `/ideate` | nothing |
| Small work: 1 or 2 files, no open decisions | make it, then `/tidy` | `/ideate`, `/breakdown`, `/spec`, `/plan` |
| An idea with several possible slices | `/breakdown` | `/ideate` unless the seed is missing |
| A clear one-slice idea | `/spec` | `/ideate`, `/breakdown` |
| A confirmed slice and acceptance | `/plan` | `/ideate`, `/breakdown`, `/spec` |
| A diff or branch to clean up | `/tidy` | `/ideate`, `/breakdown`, `/spec`, `/plan` |

### Idea-doc layout and lifecycle

One folder per idea: `docs/<idea>/`.

```text
docs/<idea>/
  seed.md                   optional, from /ideate
  planted.md                optional, from plant-seed
  breakdown.md              when the idea splits into independently shippable slices
  spec.md                   flat when no breakdown exists
  plan.md                   flat when no breakdown exists
  tasks/<nn-slug>/
    spec.md                 one slice when breakdown.md exists
    plan.md
```

- Every live idea doc starts with `Consumer: ... Delete when: ...` before its `#` title, and plans carry no YAML front matter.
- `breakdown.md` is a one-page contract: Big idea, Current slice, Why it stands alone, Not in this slice, Done when, Status (`active <task-slug>` or `shipped <sha>`), and a Shipped log. It holds no future inventory and no open-row ledger.
- When a slice lands, its merge sha and passing done-when checks are logged in `Shipped log`, `Status` becomes `shipped <sha>`, and the landed `docs/<idea>/tasks/<nn-slug>/` folder is removed.
- Once the idea ships, delete the idea folder in one commit, except the kept worked example under `docs/pre-build-workflow/`. Git history keeps the record.
- Plans are builder-agnostic and self-contained: cited sources, vertical S/M tasks, acceptance criteria, verification commands, and a `Slice boundary`. No builder notes, no builder agent, and no per-task commit field.

## Quick start

Install this package:

```sh
pi install git:github.com/Tyler-Reagan/agent-primitives
```

Optional: `/tidy` skips only its generic `pi-subagents` parallel-cleanup pass when the package is missing:

```sh
pi install npm:pi-subagents
```

On a machine without pi, install the skills alone and run them by name:

```sh
npx skills add Tyler-Reagan/agent-primitives                 # all skills
npx skills add Tyler-Reagan/agent-primitives --list          # browse first
npx skills add Tyler-Reagan/agent-primitives --skill unslop-comments  # single skill
```

Read [`docs/getting-started.md`](docs/getting-started.md) for the walkthrough.

### Choosing models

The package sets no model or thinking level. Override one where you need it.

Per agent, in pi's `settings.json` (pi-subagents `agentOverrides`):

```json
{ "subagents": { "agentOverrides": { "comment-hater": { "model": "<provider/model>" } } } }
```

Per phase, shadow a prompt by copying it to `~/.pi/agent/prompts/plan.md` and editing it. A `model:` line in its front matter takes effect only if you also install `pi-prompt-template-model`; pi alone ignores it, so use `/model` there.

## Skills

Each skill defines numbered steps, anti-rationalization checks, and evidence-backed verification. The package also ships one agent in [`agents/`](agents/): [`comment-hater`](agents/comment-hater.md), with a fallback copy under `skills/unslop-comments/references/`.

Under each phase, **Run** shows whether the phase command invokes the skill **Always** or **Conditional** (when matching conditions apply or when invoked directly).

### Ideate (`/ideate`)

| Skill | Run | What it does | Use when |
| --- | --- | --- | --- |
| [`collect-seed`](skills/collect-seed/SKILL.md) | Always | Runs an adaptive one-question-at-a-time interview with guesses attached, confirms the seed explicitly, and saves `docs/<idea>/seed.md` | An ask is underspecified, or you invoke "collect seed", "interview me", or "grill me" |
| [`plant-seed`](skills/plant-seed/SKILL.md) | Conditional | Expands a raw concept or seed through divergent lenses, tests assumptions, and saves `docs/<idea>/planted.md` | A rough idea needs exploration before specifying, or `collect-seed` hands off a seed |

### Breakdown (`/breakdown`)

| Skill | Run | What it does | Use when |
| --- | --- | --- | --- |
| [`write-breakdown`](skills/write-breakdown/SKILL.md) | Always | Writes the one-page `docs/<idea>/breakdown.md` contract trimmed to one independently shippable slice, cleans landed task folders, and hands off to `/spec` | An idea covers more than one slice, a slice feels too large, or a slice lands and needs logging |

### Spec (`/spec`)

| Skill | Run | What it does | Use when |
| --- | --- | --- | --- |
| [`write-spec`](skills/write-spec/SKILL.md) | Always | Runs the Phase 0 reframe gate and one batched question gate, then writes the approved one-slice spec in `docs/<idea>/spec.md` or `docs/<idea>/tasks/<nn-slug>/spec.md` | Starting a new slice, confirming what is in and out of scope, or writing an approved spec |
| [`find-unknowns`](skills/find-unknowns/SKILL.md) | Conditional | Finds codebase, domain, and design unknowns as facts with `file:line` citations and turns open choices into defaults inside the active spec | Starting in unfamiliar code or asking for a blindspot pass before specifying |

### Plan (`/plan`)

| Skill | Run | What it does | Use when |
| --- | --- | --- | --- |
| [`write-plan`](skills/write-plan/SKILL.md) | Always | Writes a self-contained, builder-agnostic plan with a Slice boundary, cited sources, vertically sliced S/M tasks, and verification commands | A one-slice spec is approved or a slice feels too large to start, and you need tasks before building |

### Tidy (`/tidy`)

`/tidy` runs standalone on a target. Skills run in ascending inference order: Low (factual and pattern checks), Medium (repo-grounded triage, boundaries, and enforcement), then High (design and behavioral contract judgment). A fresh-context `pi-subagents` parallel-cleanup review is optional and feeds generic deslop and verbosity findings into `unslop-comments` and `simplify-code`.

| Skill | Run | What it does | Use when |
| --- | --- | --- | --- |
| [`unslop-comments`](skills/unslop-comments/SKILL.md) | Always | Spawns [`comment-hater`](agents/comment-hater.md) on the diff, audits deletions, and hands off `MUST KILL` reshape targets and claimed constraints | Removing narration comments, commented-out code, workaround notes, or lint and type suppressions |
| [`unslop-human-docs`](skills/unslop-human-docs/SKILL.md) | Conditional | Cuts AI writing tells from human-facing docs, READMEs, markdown, and user-facing copy while preserving meaning and tone | Human-facing docs, markdown, or copy changed in the diff |
| [`prune-dead-code`](skills/prune-dead-code/SKILL.md) | Always | Deletes unused symbols, unreachable branches, superseded internal shims, dead test fixtures, and orphaned, skipped, or exact-duplicate tests across production and test files | Subtracting factual dead code or transitional shims after a build |
| [`unslop-agent-docs`](skills/unslop-agent-docs/SKILL.md) | Conditional | Audits `AGENTS.md`, `CLAUDE.md`, rules, and skills for context bloat, deletes claims restating code or checks, and hands off mechanically enforceable rules | Agent instructions, rules, or skills changed in the diff |
| [`harden-boundaries`](skills/harden-boundaries/SKILL.md) | Always | Moves validation and `try/catch` to real system boundaries, drops redundant internal guards, and parses boundary data into explicit domain types | Cleaning up redundant defensive code or loose boundary types |
| [`encode-guardrails`](skills/encode-guardrails/SKILL.md) | Conditional | Turns recurring mistakes and batched handoff constraints into structural checks (architecture, types, lint, behavioral test, docs last) and proves each check fails on a violation | A recurring mistake, workaround, or handed-off rule should be enforced structurally |
| [`simplify-code`](skills/simplify-code/SKILL.md) | Always | Lowers reader load, tightens mutable state and naming, removes speculative patterns, and executes accepted `MUST KILL` reshapes without changing behavior | Lowering complexity and reader load after a build |
| [`simplify-tests`](skills/simplify-tests/SKILL.md) | Conditional | Runs a fresh read-only behavioral audit of live tests using the two-edit check, collapsing equivalence classes and removing mock-wiring tautologies without editing production code | Live tests changed in the diff (runs last after production code settles) |

## Repo layout

| Path | Purpose |
| --- | --- |
| `skills/` | Portable `SKILL.md` workflows (flat; folder name = skill name) |
| `prompts/` | The five phase prompts: `ideate`, `breakdown`, `spec`, `plan`, `tidy` |
| `agents/` | `comment-hater`, with a synced fallback copy under `skills/unslop-comments/references/` |
| `package.json` | The pi package manifest and version |
| `docs/` | Visual architecture diagram ([`framework-architecture.html`](docs/framework-architecture.html)), getting-started guide, and the `pre-build-workflow/` worked example |
| `scripts/` | `validate.sh` and `python.sh` |
| `AGENTS.md`, `CONTRIBUTING.md` | Contributor invariants, repo map, and skill authoring guide |
