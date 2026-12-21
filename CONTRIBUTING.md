# Contributing

How to write and change a skill, prompt or agent here. Adapted from Addy Osmani's
[`docs/skill-anatomy.md`](https://github.com/addyosmani/agent-skills/blob/main/docs/skill-anatomy.md)
(agent-skills, MIT).

## Build only the gap

Pi and its packages already ship some of what a dev-workflow skill could do: model switching,
subagents, a code-quality review (`/ponytail-review`). Before adding a skill or a step, verify they
do not already provide it. State what the workflow needs in plain language and let the agent use
its own tools.

## Layout

```
skills/<name>/SKILL.md                   required; the folder name is the skill name
skills/<name>/references/*.md            optional; skill-private references
skills/<name>/references/shared/*.md     generated copies synced from references/ by scripts/sync-references.sh
prompts/<phase>.md                      one per phase command
agents/<name>.md                         dedicated agents loaded through pi-subagents
references/*.md                          canonical shared checklists synced into consuming skills
```

Skills sit flat under `skills/`. The lifecycle phases (grouped into Create: Ideate · Spec · Plan ·
Build; Refine loop: Tidy · Test · Review; Release: Ship) and the Understand group (`quiz`,
`buy-in-doc`) live in the phase prompts and the README index, not in the folders. Don't add an empty `scripts/` or `references/` folder. Keep `SKILL.md` under
500 lines, and edit shared checklists only in root `references/` (then run
`scripts/sync-references.sh`).

## Front matter

Top-level keys are the [Agent Skills spec](https://agentskills.io) keys only: `name`,
`description`, `license`, `compatibility`, `metadata`, `allowed-tools`. Put vendor or runtime
settings under `metadata`.

- `name`: lowercase-hyphen (`^[a-z0-9]+(-[a-z0-9]+)*$`), at most 64 characters, equal to the folder.
- `description`: advisory max 220 characters each and 6,000 in total across all skills (`validate.sh`
  warns when either is exceeded but does not fail); quote the value if it contains `: `. Say what the skill does (third person), then one or
  more "Use when …" triggers. **Never summarize the workflow**: the description is in the
  agent's context at startup, and an agent that sees process steps there may follow the summary
  instead of reading the skill.
- `metadata.version` isn't used; the one version lives in `package.json`.

Phase prompts invoke skills, so a skill a prompt invokes stays model-invocable. A skill that no
prompt invokes may carry a top-level `disable-model-invocation: true`; its description must then end
with "Only when the user explicitly asks."

## Sections

A recommended flow, not a template. Equivalent headings are fine:

- **Overview**: what it does and why, in one or two sentences.
- **When to Use**: triggers, plus when not to use it.
- **Process**: numbered steps that are specific and actionable ("run the tests", not "make sure
  it works").
- **Common Rationalizations**: the excuses an agent uses to skip a step, each with its rebuttal.
- **Red Flags**: observable signs the skill is being violated.
- **Verification**: exit criteria, each backed by evidence (command output, a rendered page).

Two rules from Addy that apply everywhere: **if removing a line wouldn't change the agent's
behaviour, remove it**, and **describe the capability, not the mechanism**.

## Goals, not tools

Skill text states what the step needs in plain English ("ask the user", "start a builder in a fresh
context", "show the page or share its path"). Skills are standard Agent Skills and may name pi
features (`/model`, `/tree`, `/fork`, `/new`) where they help; avoid tool names that only one
other harness has. Seeds, specs, plans, and their notes
live in `docs/` (`docs/seeds/`, `docs/spec-<slug>.md`, `docs/plan-<slug>.md`). Generated pages live
in `<workspace>/agent-pages/`, which is gitignored globally. The user can give another path for either.

## Phase prompts

One prompt per lifecycle phase: `/ideate`, `/spec`, `/plan`, `/build`, `/tidy`, `/test`, `/review`,
`/ship`. Each is a pi prompt template, `prompts/<phase>.md`, edited by hand:

```markdown
---
description: "Spec: assess scope, find unknowns, write docs/spec-<slug>.md"
argument-hint: "<task>"
---
Input: ...
Output: ...
Stop: ...

Invoke the `write-spec` skill. ...

The task: $@
```

- Keep the Input / Output / Stop contract and the 3-6 numbered steps; the behaviour lives in the skills.
- Name each skill the prompt invokes as `` `name` skill `` or in a list; `validate.sh` checks that a
  backticked name followed by ` skill` is a real folder in `skills/`.
- Phases that only read code say "Read the code; do not change source unless the user asks."
- `$@` is where the user's arguments go.
- Never set `model` or `thinking`. Users override through `~/.pi/agent/prompts` or `/model`.
- No skill takes a phase name.

## Agents

A package agent is `agents/<name>.md` with `name` (equal to the file name) and `description` front
matter, plus the pi-subagents fields it needs (`acceptanceRole`, `tools`, `defaultContext`). It sets
no `model` or `thinking`. The owning skill keeps a byte-identical copy at
`skills/<skill>/references/<name>.md` (`cp agents/<name>.md skills/<skill>/references/<name>.md`),
so a skills-only install can paste it into a subagent prompt. `validate.sh` fails when the copy is
missing or differs.

## Versions

One version for the whole repo, in `package.json`. Bump it there.

## Before committing

```sh
scripts/validate.sh        # needs Python 3.11+; set AGENT_PRIMITIVES_PYTHON if python3 is older
```

It checks front matter, shared references, the phase prompts and the skills they name, agent front
matter and fallback sync, no `model`/`thinking` in shipped prompts and agents, the README index,
`package.json`, and the top-level file set. It warns when skill descriptions exceed the advisory
220/6,000-character budget. Update the README index when a skill is added, renamed or removed.
