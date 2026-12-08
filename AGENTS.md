# AGENTS.md

For agents working on this repo itself. The reusable assets are the skills in `skills/`; don't
copy this file into other projects or a global config.

agent-primitives is Tyler's set of development-workflow skills, written once for every harness
(OpenCode, Claude Code, Antigravity, Codex, Cursor). Read [CONTRIBUTING.md](CONTRIBUTING.md)
before adding or changing a skill: front matter, the opt-out, capability names and wrappers are
defined there and not repeated here.

## Invariants

- `bash scripts/validate.sh` passes before every commit.
- Each wrapped skill has a wrapper in both `.opencode/commands/` and `.gemini/commands/`, and none
  in `.claude/commands/` (Claude Code runs the skill instead).
- The README's lifecycle index lists every skill in `skills/` and `legacy/`.
- Every manifest carries the same `version`.
- Skill text names capabilities (`ask-user`, `pages-dir`, …), not harness tools.
- A builder working from a plan commits only as the plan says and never pushes.

## Repo map

```
AGENTS.md CLAUDE.md CONTRIBUTING.md LICENSE README.md plugin.json   top level (nothing else)
skills/<name>/                     portable skills (flat; name = folder)
  setup-agent-primitives/          writes the per-harness capability rule
    references/harnesses.md        capability × harness table, detection, rule locations
    references/rule-template.md    the rule text
legacy/<harness>/<name>/           harness-bound skills (pathfinder), outside the portable set
.opencode/commands/ .gemini/commands/   thin /name wrappers (not Claude: skills are /name there)
.opencode/skills -> ../skills      OpenCode project discovery
.claude-plugin/ .codex-plugin/ .cursor-plugin/ .agents/plugins/ plugin.json   install manifests
scripts/link.sh unlink.sh lib/common.sh   owner install: symlinks into each harness
scripts/validate.sh                checks run before commits
docs/plans/                        past plans
research/                          findings and sources behind the workflow; wants.md
```
