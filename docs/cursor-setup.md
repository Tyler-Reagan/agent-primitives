# Cursor Setup

Install `agent-primitives` in Cursor with the `skills` CLI.

## Install

```sh
npx skills add Tyler-Reagan/agent-primitives            # all skills
npx skills add Tyler-Reagan/agent-primitives --list     # browse first
npx skills add Tyler-Reagan/agent-primitives --skill deslop
```

> **Note:** This repository includes `.cursor-plugin/plugin.json`, but native Cursor plugin installation is untested. Use `npx skills add` for now.

## Usage

Skills load from `~/.agents/skills/` or `~/.cursor/skills/`. Invoke any skill directly as `/<name>` (for example `/deslop`, `/quiz`, `/magus`) or let Cursor select skills from their descriptions.

Because `npx skills` installs skills without phase-command wrappers, invoke the phase skills directly:

- **Ideate:** `collect-seed`, `plant-seed`
- **Define:** `write-spec`, `find-unknowns`
- **Plan:** `write-plan`
- **Build:** `build-from-plan`
- **Verify:** `run-checks`
- **Review:** `deslop`, `review-against-plan`
- **Ship:** `shipping-and-launch`, `git-workflow-and-versioning`, `documentation-and-adrs`
- **Meta:** `magus`
- **Understand:** `quiz`, `buy-in-doc`, `eli5`
- **Out of band:** `make-pages`, `/check-install`

## Verify

Run `/check-install` to check shared skill folders for duplicate installs, broken symlinks, and `agent-pages/` gitignore.
