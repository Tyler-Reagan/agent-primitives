# Overlap audit: shipped assets vs installed tools and candidate extensions

Draft for approval. Per `docs/spec-sharpen-focus-overlap-audit.md` and
`docs/plan-sharpen-focus-overlap-audit.md`, no repo asset changes happen before explicit approval
in the disposition map below.

## 1. Comparison snapshot

Snapshot recorded 2026-12-20 with `pi` 1.10.0.

### Inclusion predicate

An installed tool/extension is relevant when it directly performs a repo skill's or phase's job or
a substantial subset of it; candidate extensions are considered only from `nicobailon` and
`earendil-works` and only under the same predicate.

### `pi list`

Command: `pi list` (exit status 0)

```text
User packages:
  https://github.com/earendil-works/pi-claude-code
    /Users/tylerreagan/.pi/agent/git/github.com/earendil-works/pi-claude-code
  npm:billion-context
    /Users/tylerreagan/.pi/agent/npm/node_modules/billion-context
  npm:pi-mcp-adapter
    /Users/tylerreagan/.pi/agent/npm/node_modules/pi-mcp-adapter
  npm:modern-web-guidance
    /Users/tylerreagan/.pi/agent/npm/node_modules/modern-web-guidance
  npm:pi-subagents
    /Users/tylerreagan/.pi/agent/npm/node_modules/pi-subagents
  npm:pi-web-access
    /Users/tylerreagan/.pi/agent/npm/node_modules/pi-web-access
  npm:openwiki
    /Users/tylerreagan/.pi/agent/npm/node_modules/openwiki
  npm:@dietrichgebert/ponytail
    /Users/tylerreagan/.pi/agent/npm/node_modules/@dietrichgebert/ponytail
  npm:pi-model-switch
    /Users/tylerreagan/.pi/agent/npm/node_modules/pi-model-switch
  npm:pi-agy-tether
    /Users/tylerreagan/.pi/agent/npm/node_modules/pi-agy-tether
  git:github.com/nicobailon/visual-explainer
    /Users/tylerreagan/.pi/agent/git/github.com/nicobailon/visual-explainer
  npm:pi-prompt-template-model
    /Users/tylerreagan/.pi/agent/npm/node_modules/pi-prompt-template-model
  npm:pi-plan-limits
    /Users/tylerreagan/.pi/agent/npm/node_modules/pi-plan-limits
  git:github.com/Tyler-Reagan/agent-primitives
    /Users/tylerreagan/.pi/agent/git/github.com/Tyler-Reagan/agent-primitives
```

### Installed package/tool accounting

Every package installed in `pi list`, plus the installed sub-tools/skills and pi built-ins that
could plausibly collide with a shipped asset, is either in the bounded comparison set or excluded
with a reason.

| Installed package/tool | In bounded set? | Reason / inspected surface |
| --- | --- | --- |
| `earendil-works/pi-claude-code` | Excluded | Provider package only; no repo skill or phase job. |
| `billion-context` | Excluded | Context compression tooling; no repo skill or phase job. |
| `pi-mcp-adapter` | Excluded | MCP adapter; no repo skill or phase job. |
| `modern-web-guidance` | Excluded | Installed skills `modern-web-guidance` (web-platform guidance) and `chrome-extensions` (Manifest V3 build/publish); no shipped skill or phase performs those jobs. `chrome-extensions` is a skill inside this package, not a separate installed package. |
| `pi-subagents` | Included | Subagent orchestration plus installed skills `pi-subagents` and `council-mode` and prompts `parallel-cleanup`, `review-loop`, `parallel-review`, `gather-context-and-clarify`, `council`, `parallel-research`; directly overlaps `/build` and `/review` delegation, `/tidy` cleanup, and clarification/context gathering. |
| `pi-web-access` | Excluded | Web search/fetch capability; no shipped skill or phase's job is web search/fetch itself. |
| `openwiki` | Excluded | Installed skills `mermaid-diagrams` and `write-connector`; no shipped skill or phase authors Mermaid diagrams or wiki connectors as its job. |
| `@dietrichgebert/ponytail` | Included | Installed skills `ponytail`, `ponytail-review`, `ponytail-audit`, `ponytail-debt`, `ponytail-gain`, `ponytail-help`, `ponytail-task-to-pr`; overlaps simplicity cleanup, review, whole-repo audit, and task-to-PR workflow. |
| `pi-model-switch` | Excluded | Model switching; no repo skill or phase job. |
| `pi-agy-tether` | Excluded | Antigravity ACP provider; no repo skill or phase job. |
| `nicobailon/visual-explainer` | Included | Installed skill `visual-explainer` plus commands `compare`, `diff-review`, `fact-check`, `generate-slides`, `generate-video`, `generate-visual-plan`, `generate-web-diagram`, `plan-review`, `project-recap`, `state-machine`; directly overlaps visual HTML explanations, plans, and reviews. |
| `pi-prompt-template-model` | Excluded | Ships `prompt-template-authoring` with model selection; repo phase prompts and shipped agents never set `model` or `thinking` (`AGENTS.md:14-15`, `CONTRIBUTING.md:98`) and are edited by hand; no shipped skill performs prompt-template authoring. |
| `pi-plan-limits` | Excluded | Plan-usage footer; no repo skill or phase job. |
| `git:github.com/Tyler-Reagan/agent-primitives` | Excluded | This repository itself; not an external overlap. |
| pi built-ins (`pi` 1.10.0) | Excluded | Built-in file/search/shell tools and commands; none directly performs a shipped skill's or phase's job. |

Also checked: `rex` was named in the spec's working snapshot but is **not installed** (no `pi list`
entry); `chrome-extensions` is not a separate installed package (it is the skill inside
`modern-web-guidance`).

### Candidate extensions (public source inspected, never installed)

All candidates named in the spec were inspected from their public repositories/README/skill files
only; none were installed. All were inspectable, so none carries
`not inspectable — <reason>`. Each has Status: candidate.

| Candidate | URL | Version / commit | Source inspected | Status |
| --- | --- | --- | --- | --- |
| `nicobailon/skill-diet` | https://github.com/nicobailon/skill-diet | 0.2.0 @ `b93e14766ef3` | `README.md`, `package.json`, `skills/skill-diet/SKILL.md`, `skills/skill-model-gap/SKILL.md` | candidate |
| `nicobailon/test-purge` | https://github.com/nicobailon/test-purge | unknown (no `package.json` in tree) @ `7eec3861ca09` | `README.md`, `skills/test-purge/SKILL.md`, `skills/test-purge/references/measure.md` | candidate |
| `nicobailon/grill-for-unknowns` | https://github.com/nicobailon/grill-for-unknowns | 0.1.3 @ `d8d5f4b422b8` | `README.md`, `package.json`, `plugins/grill-for-unknowns/SKILL.md` | candidate |
| `nicobailon/pi-review-loop` | https://github.com/nicobailon/pi-review-loop | 0.4.4 @ `878d1a50ceff` | `README.md`, `package.json`, `index.ts`, `prompts/double-check.md`, `prompts/double-check-plan.md` | candidate |
| `nicobailon/pi-design-deck` | https://github.com/nicobailon/pi-design-deck | 0.6.0 @ `c90479e5bcc7` | `README.md`, `package.json`, `skills/design-deck/SKILL.md`, `prompts/deck.md`, `prompts/deck-plan.md`, `prompts/deck-discover.md` | candidate |
| `nicobailon/pi-interview-tool` | https://github.com/nicobailon/pi-interview-tool | 0.14.1 (npm name `pi-interview`) @ `d1cd9194a892` | `README.md`, `package.json`, `index.ts` | candidate |
| `nicobailon/pi-better` | https://github.com/nicobailon/pi-better | 0.2.0 @ `509967c7dda0` | `README.md`, `package.json` | candidate |
| `nicobailon/pi-annotate` | https://github.com/nicobailon/pi-annotate | 0.5.2 @ `cebb68deb28d` | `README.md`, `package.json`, `chrome-extension/` | candidate |
| `earendil-works/pi-review` | https://github.com/earendil-works/pi-review | `@earendil-works/pi-review` 0.1.0 @ `f1de05050493` | `README.md`, `package.json`, `review.ts` | candidate |
| `earendil-works/pi-review-loop` | https://github.com/earendil-works/pi-review-loop | 0.3.0 @ `3822e126b8b9` | `README.md`, `package.json`, `src/` | candidate |
| `earendil-works/explainer` | https://github.com/earendil-works/explainer | unknown (no version field; package `explainer-skill`) @ `98935b002a16` | `README.md`, `package.json`, `SKILL.md` | candidate |

The two `pi-review-loop` packages are distinct: `nicobailon/pi-review-loop` is an automatic
agent self-review loop (`/review-start`, `/review-plan`, `review_loop` tool); `earendil-works/pi-review-loop`
is an incremental diff review window (`/diff-review`, inline comments in the editor).

### Known overlap areas checklist (Success Criterion 4)

- [ ] `/review` vs `ponytail-review` / `pi-review`
- [ ] `tidy` + `simplify-tests` vs `test-purge` / `ponytail`
- [ ] `find-unknowns` + `collect-seed` vs `grill-for-unknowns` / `pi-interview-tool`
- [ ] `make-pages` / `eli5` / `buy-in-doc` vs `visual-explainer` / `explainer` / `pi-design-deck`
- [ ] `unslop-agent-docs` vs `skill-diet`
