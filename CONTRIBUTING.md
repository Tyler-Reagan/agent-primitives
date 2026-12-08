# Contributing

How to write and change a skill here. Adapted from Addy Osmani's
[`docs/skill-anatomy.md`](https://github.com/addyosmani/agent-skills/blob/main/docs/skill-anatomy.md)
(agent-skills, MIT), with this repo's own rules for harness differences.

## Build only the gap

Every harness already ships some of what a dev-workflow skill could do: plan modes, review
commands, goal loops, question forms. Before adding a skill or a step, check it against the
built-ins of each harness in [`skills/setup-agent-primitives/references/harnesses.md`](skills/setup-agent-primitives/references/harnesses.md)
and build only what none of them already does. When a harness does have the feature, the skill names the
capability, and `setup-agent-primitives` maps it to that harness's own feature in a small
always-applied rule. A skill reads that rule when it's there and uses its defaults when it isn't.

## Layout

```
skills/<name>/SKILL.md            required; the folder name is the skill name
skills/<name>/references/*.md     optional; read only when the workflow reaches them
skills/<name>/references/harness/<harness>.md   optional; harness-specific notes
legacy/<harness>/<name>/          harness-bound skills outside the portable set
```

Skills sit flat under `skills/`: every harness discovers flat folders. The lifecycle phase
(Define · Plan · Build · Verify · Review · Ship · Meta) lives in the phase commands and the
README index, not in the folders. Don't add
an empty `scripts/` or `references/` folder. Keep `SKILL.md` under 500 lines, and link supporting
files directly from it (one level deep).

## Front matter

Top-level keys are the [Agent Skills spec](https://agentskills.io) keys only: `name`,
`description`, `license`, `compatibility`, `metadata`, `allowed-tools`. Put vendor or runtime
settings under `metadata`.

- `name`: lowercase-hyphen (`^[a-z0-9]+(-[a-z0-9]+)*$`), at most 64 characters, equal to the folder.
- `description`: at most 1024 characters. Say what the skill does (third person), then one or
  more "Use when …" triggers. **Never summarize the workflow**: the description is in the
  agent's context at startup, and an agent that sees process steps there may follow the summary
  instead of reading the skill.
- `metadata.version` isn't used; the one version lives in the manifests (below).

**The one exception, the opt-out.** The phase commands carry the opt-out (see Phase commands),
so a skill a command invokes must stay model-invocable: in Claude Code an opted-out skill is out of
context and a command can't load it. A skill that no command invokes, with side effects (writes
config) or a flow the user should start themselves, may carry a top-level
`disable-model-invocation: true`. It must then also carry `metadata.opencode/autoinvoke: false`,
and its description must end with "Only when the user explicitly asks." (Antigravity and Codex
have no flag that reads it, so the sentence does the job there.) One skill opts out:
`setup-agent-primitives`.

```yaml
---
name: setup-agent-primitives
description: Writes a small always-applied rule … Use when … Only when the user explicitly asks.
license: MIT
disable-model-invocation: true
metadata:
  author: Tyler Reagan (https://github.com/Tyler-Reagan)
  opencode/autoinvoke: false
---
```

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

## Capabilities, not tools

Skill text names a capability from this vocabulary, never a harness's tool:

| Capability | Meaning | Default when the rule is absent |
|---|---|---|
| `ask-user` | Ask a structured question | A plain-text question in chat |
| `explore-readonly` | A read-only explorer subagent | Read the files yourself |
| `fresh-builder` | A subagent with a fresh context | Do the work in this session, from the plan file alone |
| `plan-mode` | Map-making with no code edits | Don't edit code until the user says go |
| `plan-dir` | Where plan files go | `<workspace>/agent-pages/` |
| `pages-dir` | Where HTML pages go | `<workspace>/agent-pages/` |
| `show-page` | Show an HTML page to the user | Give the absolute path once |
| `review` | An independent review of a diff | A fresh read-only subagent, else a self-review against the plan |
| `goal-loop` | A built-in "work until done" loop | None; name the acceptance checks |
| `session-title` | Name the session | Skip |

Write "ask the user (`ask-user`)", never `question` or `AskUserQuestion`. Harness tool names may
appear only in:

- the setup rule and `skills/setup-agent-primitives/references/`;
- a skill's `references/harness/<harness>.md`;
- the adapter folders (`.claude/`, `.gemini/`, `.opencode/`, the plugin manifests), though the
  phase commands name capabilities too;
- `legacy/`.

`scripts/validate.sh` greps `skills/` for the common tool names and for old paths.

## Wrappers

A skill the user runs by name (`setup-agent-primitives`, `deslop`, `quiz`) gets a thin same-name
command wrapper, but only where the harness doesn't already make a skill `/name`:

| File | Shape |
|---|---|
| `.opencode/commands/<name>.md` | front matter `description`; body "Invoke the `<name>` skill …" with `$ARGUMENTS` (OpenCode loads skills through `@`, not `/name`) |
| `.gemini/commands/<name>.toml` | `description = "…"`, `prompt = """…"""` with `{{args}}` (Gemini CLI; kept until probed) |

No `.claude/commands/` wrapper: Claude Code runs a skill over a same-name command file, so it
would never run (`scripts/validate.sh` rejects one). Keep the two in parity. A wrapper only points
at the skill; the behaviour lives in `SKILL.md`.

## Phase commands

One command per lifecycle phase, after Addy's: `/spec` (Define), `/plan`, `/build`, `/test`
(Verify), `/review`, `/ship`. Each phase has one or more skills, and its command invokes them;
the README index lists which.

| File | Shape |
|---|---|
| `.claude/commands/<phase>.md` | front matter `description`, `argument-hint`, `disable-model-invocation: true`; the plugin loads it as `/agent-primitives:<phase>` |
| `.opencode/commands/<phase>.md` | front matter `description`; `agent: plan` on `spec` and `plan`, so OpenCode holds `plan-mode` |
| `.gemini/commands/<phase>.toml` | `description = "…"`, `prompt = """…"""` |

- **The command carries the opt-out;** every skill it invokes stays model-invocable.
- **The body is thin,** at most 25 lines: "Invoke the `<a>` skill, then `<b>`", the phase's 3-6
  steps, and the user's arguments (`$ARGUMENTS`, `{{args}}`). The behaviour lives in the skills.
- **Backticked names** in a command are skills or capabilities, nothing else.
- **No skill takes a phase name** or a name Claude Code reserves or replaces (`ship`, `verify`,
  `simplify`).

`scripts/validate.sh` checks that each phase command exists in all three folders, that a
`.claude/commands` file has `description` and `disable-model-invocation: true`, that every skill
a command invokes exists and is model-invocable, that every `.opencode`/`.gemini` command is a
phase command or a same-name wrapper, that no skill folder takes a reserved name, and that the
README lists every skill and phase command.

## Versions

One version for the whole repo, the same in every manifest: `plugin.json`,
`.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`, `.codex-plugin/plugin.json`,
`.cursor-plugin/plugin.json`, `.agents/plugins/marketplace.json`. Bump all of them together.

## Before committing

```sh
bash scripts/validate.sh
```

It checks the front matter, the opt-out, the phase commands, wrapper parity, the README index,
the manifests' versions and JSON, tool names in skill text and the top-level file set. Update the
README index when a skill is added, renamed or removed.
