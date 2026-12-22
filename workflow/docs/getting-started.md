# Getting Started

`agent-primitives` is a [pi](https://pi.dev) package of pre-build workflow skills, five phase prompts, and the `comment-hater` agent. Every skill also works on its own. The earlier multi-harness version is the `v0.5.0-multi-harness` tag.

## Install

```sh
pi install git:github.com/Tyler-Reagan/agent-primitives
```

Optional: `/tidy` skips only its generic `pi-subagents` parallel-cleanup pass when the package is missing:

```sh
pi install npm:pi-subagents
```

To try a checkout, use `pi install /path/to/agent-primitives`.

Run `/reload` in a pi session, then type `/` to see `/ideate /breakdown /spec /plan /tidy` registered.

Without pi (for example on a work machine), `npx skills add Tyler-Reagan/agent-primitives` installs the skills alone. Run them by name.

## The pre-build workflow

Four commands run in order, ending at an approved plan file you hand to any external builder:

```text
  IDEATE   →   BREAKDOWN   →   SPEC    →   PLAN    ──▶  external builder
  /ideate      /breakdown      /spec       /plan
```

**Use threshold:** skip the workflow for small work touching 1 or 2 files with no open decisions; it leaves no docs. Make the change and run `/tidy` if you want a cleanup pass.

**Entry rule and back-edges:** start at the earliest unsettled phase. If a phase finds the input is not ready, it sends you back:

- unclear intent or a missing seed -> `/ideate`
- an idea that is not one independently shippable slice -> `/breakdown`
- a slice or its acceptance is unclear, or work falls outside the slice -> `/spec`
- a confirmed slice and acceptance -> `/plan`
- a genuine decision outside the slice -> the user

Each phase prompt invokes the skills for that phase:

1. **`/ideate [idea or ask]`**: capture a seed in `docs/<idea>/seed.md` (`collect-seed`), then optionally plant it in `docs/<idea>/planted.md` (`plant-seed`). Next: `/breakdown` or `/spec`.
2. **`/breakdown [idea]`**: clean landed task folders, then write the one-page `docs/<idea>/breakdown.md` contract trimmed to one independently shippable slice (`write-breakdown`). Holds no future inventory and no open-row ledger. Next: `/spec`.
3. **`/spec [slice]`**: Phase 0 reframe gate, one batched question gate, unknown finding (`write-spec`, plus `find-unknowns` when needed), and an approved one-slice spec at `docs/<idea>/tasks/<nn-slug>/spec.md` or flat `docs/<idea>/spec.md`. Next: `/plan`.
4. **`/plan [spec or plan path]`**: clean landed task folders, then write a self-contained, builder-agnostic plan at `docs/<idea>/tasks/<nn-slug>/plan.md` or flat `docs/<idea>/plan.md` (`write-plan`): cited sources, a `Slice boundary`, vertical S/M tasks, acceptance criteria, verification commands, and acceptance checks. No builder notes, no builder agent, no per-task commit field. Stop for your approval, then hand the plan file to your chosen external builder.

## Idea-doc layout and lifecycle

One folder per idea: `docs/<idea>/`.

```text
docs/<idea>/
  seed.md                   optional
  planted.md                optional
  breakdown.md              when the idea splits into independently shippable slices
  spec.md                   flat when no breakdown exists
  plan.md                   flat when no breakdown exists
  tasks/<nn-slug>/
    spec.md                 one slice when breakdown.md exists
    plan.md
```

Every live idea doc starts with `Consumer: ... Delete when: ...` before its `#` title; plans carry no YAML front matter. When a slice lands, log its merge sha and passing done-when checks in `breakdown.md` `Shipped log`, set `Status` to `shipped <sha>`, and remove the landed task folder. Once the idea ships, delete the idea folder in one commit, except the kept worked example under `docs/pre-build-workflow/`. Git history keeps the record.

## Standalone `/tidy`

`/tidy [target]` runs standalone on a target (by default the branch diff since merge-base plus uncommitted changes). It runs eight cleanup skills in ascending inference order: `unslop-comments` (via `comment-hater`), `unslop-human-docs`, `prune-dead-code`, `unslop-agent-docs`, `harden-boundaries`, `encode-guardrails`, `simplify-code`, and `simplify-tests`. If `pi-subagents` is installed, a fresh-context parallel-cleanup review runs first and feeds `unslop-comments` and `simplify-code`; if not, that pass is skipped and the prompt says so. It edits in place and reports; the caller or external builder verifies the full suite once.

## Choosing models

The package sets no model or thinking level. Switch the session model with `/model` before `/spec` or `/plan`. For the agent, set `subagents.agentOverrides` in pi's `settings.json`; to pin a model to one phase, copy its prompt to `~/.pi/agent/prompts/` and edit it (a `model:` line there needs `pi-prompt-template-model`). See the README for examples.

Do not copy this repository's `AGENTS.md` into your own projects; it applies only to contributors.
