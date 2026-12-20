# Seed: pi-oriented package

## Outcome

Make `main` a pi-only package. The 8 phase commands (`/ideate`, `/spec`, `/plan`, `/build`, `/tidy`, `/test`, `/review`, `/ship`) become Markdown prompt templates that use `pi-prompt-template-model` frontmatter (`model`, `thinking`, `subagent`, `inheritContext`, `skill`). `/build` and `/review` run in fresh pi-subagents contexts through `agents/builder.md` and `agents/plan-reviewer.md`. The package ships skills, prompts, and agents, and has no extension code unless a real gap shows up.

## User

Tyler, and pi users. At work, where pi may not be available, Tyler uses the skills alone through `npx skills`, without phase commands or fresh-context orchestration.

## Why now

pi is the main dev harness. `pi-prompt-template-model` and `pi-subagents` already provide per-command model and thinking, fresh delegated contexts, and Markdown command discovery. Ponytail already covers coding taste, general review, debt tracking, task-to-PR automation, and pi plumbing. Keeping five harnesses pulls the framework away from that.

## Success

- Installing the package gives pi users 8 phase commands from `prompts/*.md`. There are no generated wrappers, no TOML, and no custom loader.
- `/build` and `/review` start a fresh subagent child with only the plan path, notes path, and rules.
- A user can set phase model and thinking by overriding the prompt frontmatter or the agent. The package ships no model default and does no automatic "different model" routing.
- `/review` always gets a fresh context. It uses the reviewer model the user configured, if any.
- Planning phases (`/ideate`, `/spec`, `/plan`) are not hard-blocked from editing. They instruct against editing source before the plan settles, and useful edits stay allowed.
- Skills are trimmed for pi: short descriptions, pi features named where they help (`/tree`, `/fork`, `/new`), and `magus` shrunk or removed.
- The OpenCode, Claude Code, Cursor, and Antigravity adapters, command generation, and most of `validate.sh` are deleted. The last multi-harness commit is tagged so it stays reachable.
- Skills remain standard Agent Skills installable with `npx skills`.

## Constraint

- Prerequisites, installed separately: `pi-subagents`, `pi-prompt-template-model`, and Ponytail.
- Use all three as-is; fork one only if a confirmed gap appears.
- No extension code until a feature needs it.
- No shipped model defaults or automatic model routing.
- Skills stay standard Agent Skills, even though pi features may be named.

## Out of scope

- Maintaining other harness adapters or their wrappers.
- Hard read-only gates or sandboxing.
- Plan-mode toggle, todo tracking, and a phase-status footer. The footer is deferred until it earns its place.
- Model defaults or routing.
- Parallel builders by default.
- Automated task-to-PR flow, plus any reimplementation of `/tree`, `/fork`, `/new`, or Ponytail's rules.
- A custom pi extension, unless spec finds a confirmed gap.

## Notes from Interview

- Defer to Ponytail for always-on coding taste, general quality review, `shortcut:` debt markers and `/ponytail-debt`, task-to-PR automation, and extension patterns. Narrow `review-against-plan` to plan adherence and deviations, strip baseline behaviors from `magus`, and allow `shortcut:` markers in `unslop-comments`.
- Cut `check-install` to the gitignore check, since pi already reports duplicate names.
- Drop invariants that no longer apply: command wrapper sync, per-harness manifests, `agents/` byte-sync with skill fallbacks, and the ban on harness-specific tool names. Keep skills portable to `npx skills`.
- Spec must verify: that prompt templates in a package manifest accept `model`/`thinking` frontmatter without shipping a default and can be overridden by user or project prompts; that `subagent: plan-reviewer` resolves a package-declared agent (`pi.subagents.agents`); that `inheritContext` omitted gives a fresh child; and what the phase prompts look like given `docs/` artifact conventions.
- Spec must also settle: package name and version bump (a breaking change), the legacy tag name, and which `validate.sh` checks survive.
