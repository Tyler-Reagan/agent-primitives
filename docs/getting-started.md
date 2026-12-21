# Getting Started

`agent-primitives` is a [pi](https://pi.dev) package of development-workflow skills, eight phase prompts, and `builder` and `plan-reviewer` agents. Every skill also works on its own. The earlier multi-harness version is the `v0.5.0-multi-harness` tag.

## Install

```sh
pi install npm:pi-subagents                                # /build, /review, and /tidy use subagents
pi install npm:@dietrichgebert/ponytail                    # /ponytail-review, the code-quality lens
pi install git:github.com/nicobailon/visual-explainer      # optional visual HTML pages and explainers
pi install git:github.com/Tyler-Reagan/agent-primitives
```

Install with `pi install`, not `pi -e`: `-e` loads the prompts but not `agents/`, so `/build` and `/review` cannot find `builder` or `plan-reviewer`. To try a checkout, `pi install /path/to/agent-primitives`.

Run `/reload` in a pi session, then type `/` to see `/ideate /spec /plan /build /tidy /test /review /ship`.

Without pi (for example on a work machine), `npx skills add Tyler-Reagan/agent-primitives` installs the skills alone. Run them by name.

## The lifecycle

Phases group into three meta-phases: **Create** (one-way), **Refine** (a loop whenever checks fail or code changes), and **Release** (one-way).

```text
  CREATE (one-way, IDEATE optional)         REFINE (loop on failure/edit)      RELEASE
  IDEATE  →  SPEC    →  PLAN    →  BUILD  →  TIDY   →  TEST   →  REVIEW   →   SHIP
  /ideate    /spec      /plan      /build    /tidy     /test     /review      /ship
                                               ▲         │          │
                                               └─────────┴──────────┘
```

Each phase prompt invokes the skills for that phase:

1. **`/ideate [idea or ask]`** (optional): capture a seed in `docs/seeds/[idea-name].md` (`collect-seed`), then optionally plant it (`plant-seed`).
2. **`/spec <task>`**: scope check, unknowns, and an approved spec in `docs/spec-<slug>.md` (`write-spec`).
3. **`/plan [spec or plan path]`**: a vertically sliced plan in `docs/plan-<slug>.md` for a fresh builder (`write-plan`).
4. **`/build [plan path]`**: launches the `builder` agent in a fresh context; it executes the plan slice by slice and records deviations in `<plan>-notes.md` (`build-from-plan`, plus `test-driven-development`, `source-driven-development`, `debugging-and-error-recovery` when they apply). Needs `pi-subagents`; without it the prompt stops and tells you to install it.
5. **`/tidy [target]`**: eight cleanup skills in ascending inference order (`unslop-comments` via `comment-hater`, `unslop-human-docs`, `prune-dead-code`, `unslop-agent-docs`, `harden-boundaries`, `encode-guardrails`, `simplify-code`, `simplify-tests`), with a fresh-context `pi-subagents` parallel-cleanup review feeding `unslop-comments` and `simplify-code`.
6. **`/test [plan path]`**: the plan's acceptance checks and the project's suite (`run-checks`). If a fix alters code, restart at `/tidy`.
7. **`/review [target]`**: the read-only `plan-reviewer` agent checks plan adherence, deviations, and acceptance checks (`review-against-plan`), then points you to `/ponytail-review` for correctness, security, load, and tests.
8. **`/ship [target]`**: readiness, rollout, and rollback (`shipping-and-launch`, plus `git-workflow-and-versioning` and `documentation-and-adrs`).

**Understand:** `quiz` and `buy-in-doc` sit outside the lifecycle and run on demand.

Seeds, specs, plans, and notes live in `docs/`. Generated pages live in `<workspace>/agent-pages/`.

## One-time settings

1. Ignore `agent-pages/` in your global Git ignore file:

   ```sh
   echo 'agent-pages/' >> ~/.config/git/ignore
   ```

2. Optional: clone the HTML reference gallery used by `quiz`:

   ```sh
   git clone https://github.com/ThariqS/html-effectiveness ~/Projects/reference-repos/html-effectiveness
   ```

## Choosing models

The package sets no model or thinking level. Switch the session model with `/model` before `/spec` or `/plan`. For the agents, set `subagents.agentOverrides` in pi's `settings.json`; to pin a model to one phase, copy its prompt to `~/.pi/agent/prompts/` and edit it (a `model:` line there needs `pi-prompt-template-model`). See the README for examples.

Do not copy this repository's `AGENTS.md` into your own projects; it applies only to contributors.
