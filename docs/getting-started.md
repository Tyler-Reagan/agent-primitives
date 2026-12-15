# Getting Started

`agent-primitives` provides development-workflow skills and lifecycle phase commands, written OpenCode-first (recommended); also for Claude Code, Cursor, and Antigravity (desktop app and CLI). Every skill works on its own, or as part of the phased lifecycle.

## The lifecycle

Phases group into three meta-phases: **Create** (one-way), **Refine** (a loop whenever checks fail or code changes), and **Release** (one-way).

```text
  CREATE (one-way, IDEATE optional)         REFINE (loop on failure/edit)      RELEASE
  IDEATE  →  SPEC    →  PLAN    →  BUILD  →  TIDY   →  TEST   →  REVIEW   →   SHIP
  /ideate    /spec      /plan      /build    /tidy     /test     /review      /ship
                                               ▲         │          │
                                               └─────────┴──────────┘
```

Each phase command invokes the skills for that phase:

1. **`/ideate [idea or ask]`** (optional, before `/spec`): Capture a raw seed (`docs/seeds/[idea-name].md`) with `collect-seed`, then optionally plant it through divergent/convergent exploration (`docs/seeds/[idea-name].planted.md`) with `plant-seed` in plan mode.
2. **`/spec <task>`**: Run Phase 0 (scope check, `find-unknowns`, optional `docs/seeds/` lookup) and write an approved spec in `docs/spec-<slug>.md` in plan mode (`write-spec`).
3. **`/plan [spec or plan path]`**: Write a vertically sliced implementation plan in `docs/plan-<slug>.md` with checkpoints and acceptance checks for a fresh builder (`write-plan`).
4. **`/build [plan path]`**: Hand the plan to a fresh builder that executes slice by slice and records deviations in `<plan>-notes.md` (`build-from-plan`; plus conditional `test-driven-development`, `source-driven-development`, and `debugging-and-error-recovery`).
5. **`/tidy [target]`**: Run 8 inference-tiered cleanup skills in ascending order: Low (`unslop-comments` via `comment-hater`, `unslop-human-docs`, `prune-dead-code`), Medium (`unslop-agent-docs`, `harden-boundaries`, `encode-guardrails`), and High (`simplify-code`, `simplify-tests`).
6. **`/test [plan path]`**: Run the plan's acceptance checks and the project's test suite (`run-checks`). If fixing a failure alters code, restart Refine at `/tidy`.
7. **`/review [target]`**: Run an independent read-only review of correctness, plan adherence, deviations, and conventions (`review-against-plan`). If review leads to code edits, restart Refine at `/tidy`.
8. **`/ship [target]`**: Run pre-launch readiness checks, rollout strategy, and rollback planning (`shipping-and-launch`; plus conditional `git-workflow-and-versioning` and `documentation-and-adrs`).

**Meta:** `magus` routes tasks into the right lifecycle phase or skill and sets baseline operating behaviors (model-invocable, or invoke directly by name).

**Understand:** `quiz`, `buy-in-doc`, and `eli5` sit outside the lifecycle and run on demand whenever a change or topic needs help being understood or shared.

Seeds, specs, plans, and their notes live in `docs/` (`docs/seeds/`, `docs/spec-<slug>.md`, `docs/plan-<slug>.md`). Generated pages live in `<workspace>/agent-pages/` (gitignored globally). Either can go at a path you pass explicitly.

## Choose one install route per harness

Do not combine `npx skills add` and a native plugin in the same harness. Several harnesses read shared directories (`~/.agents/skills`, `~/.claude/skills`), so two routes cause duplicate skills.

- **OpenCode (recommended):** one plugin brings every skill and phase command:

  ```sh
  opencode plugin add github:Tyler-Reagan/agent-primitives#main
  ```

- **Universal (skills only):**

  ```sh
  npx skills add Tyler-Reagan/agent-primitives            # all skills
  npx skills add Tyler-Reagan/agent-primitives --list     # browse first
  npx skills add Tyler-Reagan/agent-primitives --skill unslop-comments
  ```

- **Per-harness setup (native plugins and phase commands):**
  - [OpenCode](opencode-setup.md) (recommended)
  - [Claude Code](claude-code-setup.md)
  - [Cursor](cursor-setup.md)
  - [Antigravity](antigravity-setup.md)

Do not copy this repository's `AGENTS.md` or `CLAUDE.md` into your own projects. Those files apply only to contributors working on `agent-primitives`.

## One-time settings

1. Ignore `agent-pages/` in your global Git ignore file so generated HTML pages are never committed:

   ```sh
   echo 'agent-pages/' >> ~/.config/git/ignore
   ```

2. Optional: clone the HTML reference gallery used by `make-pages` and `quiz`:

   ```sh
   git clone https://github.com/ThariqS/html-effectiveness ~/Projects/reference-repos/html-effectiveness
   ```

3. If you use OpenCode without the plugin, read [OpenCode Setup](opencode-setup.md#plan-mode): without it, the Plan agent can write neither the `docs/` artifacts nor `agent-pages/`.

## Verify your install

Run `check-install` in any harness after installing, updating a harness, or moving a local clone:

- **OpenCode / Cursor:** `/check-install`
- **Claude Code / Antigravity:** `/agent-primitives:check-install`

`check-install` is read-only. It scans shared skill folders for duplicate installs, broken symlinks, and retired skill names, and checks that `agent-pages/` is ignored by Git.
