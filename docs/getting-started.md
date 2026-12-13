# Getting Started

`agent-primitives` provides development-workflow skills and lifecycle phase commands, written OpenCode-first (recommended); also for Claude Code, Cursor, and Antigravity (desktop app and CLI). Every skill works on its own, or as part of the six-phase lifecycle.

## The lifecycle

```text
  DEFINE      PLAN       BUILD       VERIFY     REVIEW       SHIP
  /spec   →   /plan   →  /build   →  /test   →  /review   →  /ship
```

Each phase command invokes the skills for that phase:

1. **`/spec <task>`** — Run Phase 0 (scope check, `find-unknowns`, optional `docs/seeds/` lookup) and write an approved spec in `docs/spec-<slug>.md` in plan mode (`write-spec`).
2. **`/plan [spec or plan path]`** — Write a vertically sliced implementation plan in `docs/plan-<slug>.md` with checkpoints and acceptance checks for a fresh builder (`write-plan`).
3. **`/build [plan path]`** — Hand the plan to a fresh builder that implements it and records deviations in `<plan>-notes.md` (`build-from-plan`).
4. **`/test [plan path]`** — Run the plan's acceptance checks and the project's test suite (`run-checks`).
5. **`/review [target]`** — Remove AI code slop, then run an independent review against the plan and build notes (`deslop`, `review-against-plan`).
6. **`/ship [target]`** — Run pre-launch readiness checks, rollout strategy, and rollback planning (`shipping-and-launch`; plus conditional `git-workflow-and-versioning` and `documentation-and-adrs`).

**Meta:** `magus` sets the session's working rules and routes where a task enters the lifecycle (model-invocable, or invoke directly by name).

**Ideate (standalone, before `/spec`):** `collect-seed` and `plant-seed` capture raw seeds (`docs/seeds/[idea-name].md`) and plant them through divergent/convergent exploration (`docs/seeds/[idea-name].planted.md`).

**Understand:** `quiz`, `buy-in-doc`, and `eli5` sit outside the lifecycle and run on demand whenever a change or topic needs help being understood or shared.

Plans and generated pages live in `<workspace>/agent-pages/` (gitignored globally), or at a path you pass explicitly.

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
  npx skills add Tyler-Reagan/agent-primitives --skill deslop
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

3. If you use OpenCode without the plugin, read [OpenCode Setup](opencode-setup.md#plan-mode): the Plan agent can't write to `agent-pages/` without it.

## Verify your install

Run `check-install` in any harness after installing, updating a harness, or moving a local clone:

- **OpenCode / Cursor:** `/check-install`
- **Claude Code / Antigravity:** `/agent-primitives:check-install`

`check-install` is read-only. It scans shared skill folders for duplicate installs, broken symlinks, and retired skill names, and checks that `agent-pages/` is ignored by Git.
