# Cursor Setup

Install `agent-primitives` in Cursor with the `skills` CLI.

## Install

```sh
npx skills add Tyler-Reagan/agent-primitives            # all skills
npx skills add Tyler-Reagan/agent-primitives --list     # browse first
npx skills add Tyler-Reagan/agent-primitives --skill unslop-comments
```

> **Note:** This repository includes `.cursor-plugin/plugin.json`, but native Cursor plugin installation is untested. Use `npx skills add` for now.

## Usage

Skills load from `~/.agents/skills/` or `~/.cursor/skills/`. Invoke any skill directly as `/<name>` (for example `/unslop-comments`, `/unslop-human-docs`, `/quiz`, `/magus`) or let Cursor select skills from their descriptions.

Because `npx skills` installs skills without phase-command wrappers, invoke the phase skills directly:

- **Ideate:** `collect-seed`, `plant-seed`
- **Spec:** `write-spec`, `find-unknowns`
- **Plan:** `write-plan`
- **Build:** `build-from-plan`, `test-driven-development`, `source-driven-development`, `debugging-and-error-recovery`
- **Tidy:** `unslop-comments`, `unslop-human-docs`, `prune-dead-code`, `unslop-agent-docs`, `harden-boundaries`, `encode-guardrails`, `simplify-code`, `simplify-tests`
- **Test:** `run-checks`
- **Review:** `review-against-plan`
- **Ship:** `shipping-and-launch`, `git-workflow-and-versioning`, `documentation-and-adrs`
- **Meta:** `magus`
- **Understand:** `quiz`, `buy-in-doc`, `eli5`
- **Out of band:** `make-pages`, `/check-install`

## Verify

Run `/check-install` to check shared skill folders for duplicate installs, broken symlinks, and `agent-pages/` gitignore.
