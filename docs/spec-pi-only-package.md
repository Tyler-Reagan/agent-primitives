# Spec: pi-only package — V1

Seeds: [docs/seeds/pi-oriented-package.md](seeds/pi-oriented-package.md)

## Objective

Make `main` a pi-only package. The 8 phase commands become plain Markdown prompt templates in `prompts/`. `/build` and `/review` hand work to fresh `builder` and `plan-reviewer` agents through pi-subagents. The package ships skills, prompts, and agents, with no extension code. Everything that exists only to serve OpenCode, Claude Code, Cursor, or Antigravity is deleted, and the last multi-harness commit is tagged.

Who benefits: Tyler and pi users. At work, where pi may be unavailable, the skills still install through `npx skills` and run by name.

**Migration test (Ponytail's ladder).** Each piece of the old framework is kept only if it needs to exist, pi or an installed package doesn't already do it, and it can't be cheaper. The result of that test, with reasons, is in Decisions.

## Capability Map

| Module id | Responsibility | Depends on |
| --- | --- | --- |
| `pi-surface` | `prompts/*.md` (8 phases), `agents/builder.md`, `agents/plan-reviewer.md`, `pi` manifest in `package.json` | — |
| `strip-harnesses` | Delete other-harness adapters, command generation, and their validator checks; tag the last multi-harness commit | `pi-surface` |
| `skill-trim` | Short descriptions, delete `magus` and `check-install`, narrow `review-against-plan`, allow `shortcut:` markers | — |

Build order: `pi-surface` -> `strip-harnesses`; `skill-trim` is independent and can go in either order.

## Tech Stack

- No code dependencies. Markdown, front matter, and one `package.json` manifest.
- Prerequisites, installed by the user: `pi-subagents` (0.90.0 at time of writing) and `@dietrichgebert/ponytail` (5.4.0).
- `pi-prompt-template-model` is **not** a prerequisite (see Decisions).
- `scripts/validate.sh` keeps Python 3.11+ through `scripts/python.sh`.

## Commands

```sh
bash scripts/validate.sh                 # repo checks; must pass before every commit
pi install ./                            # load this checkout as a pi package
pi list                                  # package is configured
# in a live pi session after /reload: type "/" and confirm the 8 phase commands appear
```

## Project Structure

```
package.json            pi manifest only (skills, prompts, subagents.agents)
prompts/<phase>.md      8 phase commands, one file each (replaces commands-source/*.toml)
agents/                 builder.md, plan-reviewer.md, comment-hater.md
skills/<name>/          standard Agent Skills (unchanged layout; 26 skills after trim)
references/             unchanged (refactor tracked in issue #28)
scripts/                python.sh, sync-references.sh, validate.sh (slimmed)
docs/                   seeds, specs, plans, getting-started.md (rewritten for pi)
```

Deleted: `.claude/`, `.claude-plugin/`, `.cursor-plugin/`, `.antigravity/`, `.antigravity-plugin/`, `.opencode/`, `opencode-plugin/`, `commands-source/`, `plugin.json`, `CLAUDE.md`, `scripts/sync-commands.sh`, `docs/{claude-code,cursor,antigravity,opencode}-setup.md`.

## Code Style

Prompt files follow pi prompt-template format: `description` and `argument-hint` in front matter, body with `{{args}}` replaced by `$@`. Example shape for a planning phase:

```markdown
---
description: Spec: assess scope, find unknowns, write docs/spec-<slug>.md
argument-hint: "<task>"
---
Input: ...
Output: `docs/spec-<slug>.md`.
Stop: after the spec is saved, for explicit approval.

Invoke the `write-spec` skill. Read the code; change none of it unless the user asks.
...
The task: $@
```

The body keeps the existing Input / Output / Stop contract and numbered steps from `commands-source/*.toml`; only the wrapper changes.

## Testing Strategy

There is no executable code, so verification is `scripts/validate.sh` plus a live pi session:

- `validate.sh` covers skill front matter, strict YAML parsing of descriptions, README and lifecycle-index coverage, prompt-to-skill references, agent/fallback byte sync, and the single `package.json` version.
- A manual pass in a scratch repo: all 8 commands appear and expand, `/build` launches `builder` in a fresh child, `/review` launches `plan-reviewer`, and a missing `subagent` tool fails closed with an install message.

## Boundaries

- **Always:** run `bash scripts/validate.sh` before committing; keep skills standard Agent Skills; keep `docs/seeds/`, `docs/spec-*.md`, `docs/plan-*.md`, and `agent-pages/` as the artifact paths; keep the builder from pushing and committing only as the plan says.
- **Ask first:** deleting `docs/framework-architecture.html` instead of updating it (decided: update); adding any extension code; renaming or deleting a skill other than `magus` and `check-install`.
- **Never:** ship a model or thinking default in any prompt or agent; edit a phase's prompt without keeping its Input/Output/Stop contract; touch `references/` or `scripts/sync-references.sh` (issue #28).

## Success Criteria

1. `pi install ./` loads the package, and after `/reload` the 8 phase commands (`/ideate /spec /plan /build /tidy /test /review /ship`) are available with no unknown-command or name-collision warnings. *(Manual, live pi.)*
2. `/build <plan>` runs the work in a child created from `agents/builder.md` with fresh context, and the child's prompt contains only the plan path, notes path, applicable conditional skill names, and the build rules. *(Manual, inspect the child session.)*
3. `/review` runs `plan-reviewer` in a fresh read-only child and reports findings and deviations; it also tells the user to run `/ponytail-review` for the quality lens, and says so without failing when Ponytail is absent.
4. With `pi-subagents` removed, `/build` and `/review` stop with a message naming `pi install npm:pi-subagents`. They do not fall back to doing the work in the current session.
5. No file in `prompts/` or `agents/` sets `model`, `thinking`, or any default for either. A user override works through pi-subagents `agentOverrides` or by shadowing the prompt in `~/.pi/agent/prompts`; the README shows one example of each.
6. `package.json` has a `pi` manifest exposing `skills`, `prompts`, and `subagents.agents`; no `@opencode/plugin`, no `exports`, and `pi-package` is in `keywords`.
7. None of the deleted paths listed under Project Structure exist, `git tag` shows the legacy tag on the last multi-harness commit, and `bash scripts/validate.sh` passes.
8. Skill front-matter `description` text totals at most 6,000 characters across all skills (from 9,820 today), each at most 220 characters and still carrying its "Use when" trigger.
9. `skills/magus/` and `skills/check-install/` are gone. README and the lifecycle index list every remaining skill, and the README carries the one-line global-gitignore setup for `agent-pages/`.
10. `review-against-plan` covers plan adherence, deviations, and acceptance checks only; correctness, readability, and security move to a pointer at `ponytail-review`. `comment-hater` and its fallback copy keep `shortcut:` comments.

## Out of Scope (Deferred)

- Extension code, a phase-status footer, and any read-only gate or sandbox: not needed for the contract, and a footer is cosmetic.
- Model defaults, automatic different-model review, and per-phase settings schema: users override through existing pi-subagents and pi mechanisms.
- Forking `pi-subagents`, Ponytail, or `pi-prompt-template-model`. Revisit only on a confirmed gap.
- Upstream PR to `pi-prompt-template-model` so it scans package prompts: only worth doing if per-phase in-session model switching is ever wanted.
- Parallel builders (`skills/build-from-plan/references/parallel-build.md` stays as-is), task-to-PR automation, and the `references/` refactor (issue #28).
- A `legacy` branch to maintain. The tag only keeps the old state reachable.

## Unknowns & Decisions

### Verified facts (`file:line`)

- `pi-prompt-template-model` 0.12.3 loads prompts only from `~/.pi/agent/prompts`, `<cwd>/.pi/prompts`, and `prompts` entries in user/project `settings.json`; it never reads installed pi packages (`prompt-loader.ts:1974-2020`). Package prompts therefore never get its `model`/`subagent` frontmatter.
- Pi core does load package prompts: a package manifest may expose `prompts`, and "Pi can load templates from ... a Pi package" (`pi-coding-agent/docs/prompt-templates.md:5`; `packages.md` "Create a package").
- Agents ship in packages through `pi.subagents.agents` or `pi-subagents.agents`, load above builtins and below user/project agents (`pi-subagents/docs/agents.md:32`); settings `agentOverrides` replace model, context, tools, or other fields of a matching package agent (`docs/agents.md:254`).
- Bundled agent frontmatter shows the fields a package agent can set: `tools`, `acceptanceRole`, `thinking`, `systemPromptMode`, `inheritProjectContext`, `inheritSkills`, `defaultContext` (`pi-subagents/agents/oracle.md:1-11`). `worker` defaults to fresh context (`pi-subagents/docs/workflows.md:13`).
- Pi packages that depend on other pi packages must include them in their tarball (`packages.md`, "Declare dependencies"), so prerequisites are documented, not declared.
- The current package is an OpenCode plugin: `exports` -> `opencode-plugin/index.ts`, dependency `@opencode/plugin`, version 0.5.0 (`package.json:1-20`); `plugin.json` also carries 0.5.0.
- `build-from-plan` already says "a subagent or fresh session" and keeps the build rules inline (`skills/build-from-plan/SKILL.md:36-60`); `review-against-plan` reviews correctness, readability, and security (`skills/review-against-plan/SKILL.md:34-38`).
- `unslop-comments` spawns `comment-hater` and keeps a fallback copy at `skills/unslop-comments/references/comment-hater.md` (`skills/unslop-comments/SKILL.md:27`); only one agent exists today (`agents/comment-hater.md`).
- `scripts/validate.sh` (367 lines) mixes checks worth keeping (front matter, strict YAML at line 86, README coverage) with harness checks to drop (tool-name ban at 107-130, OpenCode/Claude wrappers at 132-165, plugin manifests at 199-281, reserved `/ship` name at 296).
- `skills/check-install/scripts/status.py` hard-codes `OUR_SKILLS` (line 18) and is 176 lines; the README already documents the gitignore line.
- Skill descriptions total 9,820 characters across 28 skills (`awk` over `skills/*/SKILL.md`, includes the `description:` prefix).

### Decisions

1. **Drop `pi-prompt-template-model` as a prerequisite** *(changes the seed)*. Its three features are worth little here: fresh `/build` and `/review` is done by the agent file (`defaultContext`) and an explicit `subagent` call in the prompt; delegated model/thinking is done by `agentOverrides`; in-session model switching for `/spec` and `/plan` is `/model`. Keeping it costs a discovery gap (above) plus a `settings.json` edit or extension to close it. Prerequisites are now `pi-subagents` and Ponytail.
2. **Package name and version:** keep `agent-primitives`, bump to **0.6.0** (pre-1.0 breaking change). `package.json` is the only manifest, so the "every manifest carries the same version" check reduces to one file.
3. **Legacy tag:** `v0.5.0-multi-harness` on the current `main` HEAD before any deletion. No branch to maintain.
4. **Phase prompts are plain pi templates** in `prompts/<phase>.md`, one per phase, bodies lifted from `commands-source/*.toml` (`{{args}}` -> `$@`). `/ideate`, `/spec`, `/plan` say "read the code; change none of it unless the user asks" (replaces `plan-mode = true`, which only OpenCode honored).
5. **`/build` and `/review` call the agents explicitly.** Each prompt tells the model to launch the named agent with the pi-subagents tool in a fresh context and stop with an install message if that tool is missing. Fail closed; no in-session fallback.
6. **Agents:** `builder` (read, edit, write, bash tools; fresh context; no model or thinking), `plan-reviewer` (read-only; fresh context; no model or thinking). Their bodies carry the build rules and the plan-adherence review brief. Each has a fallback copy under its owning skill's `references/`, byte-synced like `comment-hater` today, so `npx skills` installs still work at work. The sync check generalizes from one agent to every `agents/*.md`.
7. **Delete `magus`.** Pi already lists skills to the model, its baseline behaviors duplicate Ponytail, and its routing table moves into the README as a short phase table. Fails the ladder's "does it need to exist?"
8. **Delete `check-install` entirely** *(narrows the seed's "cut to the gitignore check")*. Pi startup diagnostics already report duplicate names, and the gitignore line is one line in the README. Reverse if you want a skill for it.
9. **Narrow `review-against-plan`** to plan adherence, deviations, and acceptance checks; point to `ponytail-review` for correctness, security, load, and tests. Ponytail is a prerequisite but not a hard fail: absent, `/review` says so and continues.
10. **Validator slimming:** keep front matter, strict YAML, README and lifecycle-index coverage, prompt-skill references, agent/fallback sync, and the version check. Drop the harness tool-name ban (skills may now name pi features such as `/tree`, `/fork`, `/new` where they help), wrappers, plugin manifests, and the reserved-name check. Rewrite `AGENTS.md` and `CONTRIBUTING.md` invariants to match.
11. **Skill trim target:** descriptions at most 220 characters, trigger first. No skill renames and no content changes beyond the items above.
12. **Keep everything else:** `docs/` artifact paths and stop-for-approval behavior, TDD/source-driven/debugging, the Tidy skills, `comment-hater` and `unslop-comments` (plus a keep clause for `shortcut:` markers).

## Open Questions

None blocking. Settled by read-only checks (static reads of installed packages; nothing was run in a live pi session):

- **Writer and reviewer agent frontmatter** (`pi-subagents/docs/agents.md`, `agents/worker.md:1-12`, `agents/reviewer.md:1-9`). `acceptanceRole` is `writer` or `read-only`, and custom writers must declare `writer` explicitly. Omitting `model` is valid; a package agent with no model falls back to the parent session model (`docs/models.md:14`). Use:

  ```yaml
  ---
  name: builder
  description: Executes an approved plan from its file alone, one slice at a time
  acceptanceRole: writer
  systemPromptMode: replace
  inheritProjectContext: true
  inheritSkills: false
  tools: read, grep, find, ls, bash, edit, write, contact_supervisor
  defaultContext: fresh
  ---
  ```

  ```yaml
  ---
  name: plan-reviewer
  description: Read-only review of a change against its plan, notes, and deviations
  acceptanceRole: read-only
  systemPromptMode: replace
  inheritProjectContext: true
  inheritSkills: false
  tools: read, grep, find, ls, contact_supervisor
  defaultContext: fresh
  ---
  ```

  `plan-reviewer` has no `bash`, matching the builtin `reviewer`. Test commands are the user's to run in `/test`.
- **Git and local package loading** (`pi-subagents/src/agents/agents.js:197-224,264-355`). `pi.subagents.agents` and the top-level `pi-subagents.agents` both load from npm, `git:`, `https://`, and local-path packages declared in `settings.json`. Add `"pi": {"subagents": {"agents": ["./agents"]}}` to `package.json`. Project-scope packages load only after project trust. Not verified: Pi's actual clone directory for `git:` packages. The spec's manual check (Success Criteria 2) covers it.
- **Command-name collisions.** None of `/ideate /spec /plan /build /tidy /test /review /ship` collides with a pi built-in (`pi-coding-agent/dist/core/slash-commands.js:2`), pi-subagents, Ponytail, or any installed package. No `ap-` prefix. Extension-versus-extension clashes get `:N` suffixes, and an extension command would shadow a same-named package prompt (`docs/extensions.md:315,1758`). `/review` and `/plan` are the likeliest names for a later package to take. Not found in the docs: a rule for two prompt templates with the same name.
- **`docs/framework-architecture.html`: update, not delete.** About 60-70% stays meaningful. Delete panel 4 (multi-harness pipeline and OpenCode Plan mode, lines 731-840) and its tab button. Delete panel 2 too (606-710), since `magus` routing is its whole content. Edit the `SKILLS` array (953-983, 28 -> 26 skills) and `PHASES.planMode` fields, drop the "4 Harnesses" stat and badge (428, 451, 463), and bump the version. Net about -220 lines, about 15 hunks. `README.md:3,190` link to it and must stay valid.
- **`shortcut:` keep clause.** `agents/comment-hater.md` and `skills/unslop-comments/references/comment-hater.md` are identical today. Add one bullet after the issue/RFC bullet in both, byte-identical:

  ```
  - `shortcut: <limit>, <when to upgrade>` markers that name both a concrete limit and an upgrade trigger. A marker with no trigger (Ponytail tags these `no-trigger`) is meat.
  ```

  The leash line already kills ambiguous cases. Also extend the exception list in `skills/unslop-comments/SKILL.md:31` with "or `shortcut:` marker with limit and upgrade trigger".

### Invariants the plan must rewrite

- `AGENTS.md`: 6-9 (harness intro), 14-17 (wrapper generation), 18-22 (manifest and wrapper rules, "no Gemini CLI"), 23-24 (lifecycle index drops its `check-install` exception), 25 (single manifest), 26-31 (OpenCode plugin), repo map ~40-60. Keep 32-34 (agents byte-sync, minus the Antigravity wording), 35-36 (skills may now name pi features), and 37 (builder never pushes).
- `CONTRIBUTING.md`: 27, 31, 48-55 (opt-out), 84-97 (goals, not tools), 99-111 (wrappers), 113-150 (phase commands), 162-166, 178-180 (validator scope).
- `README.md`: lines 3 and 190 (diagram links), and all harness tables.
