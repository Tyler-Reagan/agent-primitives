# Contributing

How to write and change a skill here. Adapted from Addy Osmani's
[`docs/skill-anatomy.md`](https://github.com/addyosmani/agent-skills/blob/main/docs/skill-anatomy.md)
(agent-skills, MIT), with this repo's own rules for harness differences.

## Build only the gap

Every harness already ships some of what a dev-workflow skill could do: plan modes, review
commands, goal loops, question forms. Before adding a skill or a step, check it against the
built-ins of each harness in [`research/harness-capabilities-2026-12-07.md`](research/harness-capabilities-2026-12-07.md)
and build only what none of them already does. When a harness does have the feature, the skill says what it needs and the agent uses its own
tool for it (see "Intents, not tools").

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
context and a command can't load it. A skill that no command invokes, with side effects or a flow
the user should start themselves, may carry a top-level
`disable-model-invocation: true`. It must then also carry `metadata.opencode/autoinvoke: false`,
and its description must end with "Only when the user explicitly asks." (Antigravity and Codex
have no flag that reads it, so the sentence does the job there.) One skill opts out:
`check-install`.

```yaml
---
name: check-install
description: Checks how agent-primitives is installed … Use when … Only when the user explicitly asks.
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

## Intents, not tools

Skill text says what it needs in plain words and what to do without it. It never names a
harness's tool or a capability label. The wording, the same in every skill:

| Need | Write | Fallback |
|---|---|---|
| Ask the user | "ask the user (your question tool if you have one, else a plain question)" | A plain question in chat |
| Read-only exploring | "a read-only subagent" | Read the files yourself |
| Fresh builder | "a subagent given only the plan path" (add: say "fresh context" if subagents inherit the conversation) | Do the work in this session, from the plan file alone |
| Plan mode | "don't edit code until the user says go (use your harness's plan mode if it has one)" | The same sentence |
| Plan folder | "where your harness's plan mode says plans go, else `<workspace>/agent-pages/`" | `<workspace>/agent-pages/` |
| Pages | `<workspace>/agent-pages/` | None needed |
| Show a file | "with your harness's tool for showing files" | Give the absolute path once |
| Review | "a fresh read-only subagent on the diff", never a `/review` command (this repo's can replace the built-in) | A self-review against the plan |
| Goal loop | "if your harness has a goal loop" | Name the acceptance checks |

At most one caveat sentence per intent, and only if it holds in every harness. A skill has no
`references/harness/` folder: harness mechanics go in `research/`.

Harness tool names may appear only in:

- the adapter folders (`.claude/`, `.opencode/`, `.antigravity/`, the plugin manifests);
- `legacy/`;
- `skills/check-install/references/` and `skills/check-install/scripts/` (harness folders and file names).

`scripts/validate.sh` greps `skills/` for the common tool names, for the old capability labels,
and for `references/harness/`.

## Wrappers

A skill the user runs by name (`check-install`, `deslop`, `quiz`) gets a thin same-name
command wrapper, but only where the harness doesn't already make a skill `/name`:

| File | Shape |
|---|---|
| `.opencode/commands/<name>.md` | front matter `description`; body "Invoke the `<name>` skill …" with `$ARGUMENTS` (OpenCode loads skills through `@`, not `/name`) |

No `.claude/commands/` wrapper: Claude Code runs a skill over a same-name command file, so it
would never run (`scripts/validate.sh` rejects one). Antigravity needs none: its skills are
already `/name`. A wrapper only points
at the skill; the behaviour lives in `SKILL.md`.

## Phase commands

One command per lifecycle phase, after Addy's: `/spec` (Define), `/plan`, `/build`, `/test`
(Verify), `/review`, `/ship`. Each phase has one or more skills, and its command invokes them;
the README index lists which.

Each command is written once, in `commands-source/<phase>.toml`; each harness gets its native
form, generated. Only native, current install routes get one: Gemini CLI is replaced by
Antigravity, and Codex plugins carry skills only. The folder isn't named `commands/` because
Claude Code's and Cursor's plugins scan a root `commands/` by default and Antigravity warns about
one; `validate.sh` rejects any root path a harness scans unless it's meant to be loaded.

| File | Shape |
|---|---|
| `commands-source/<phase>.toml` | **the source**, fields below |
| `.claude/commands/<phase>.md` | generated: front matter `description`, `argument-hint`, `disable-model-invocation: true`; the plugin loads it as `/agent-primitives:<phase>` |
| `.opencode/commands/<phase>.md` | generated: front matter `description`, and `agent: plan` when `plan-mode` is true |
| `.antigravity/commands/<phase>/SKILL.md` | generated: a skill named `<phase>` with `disable-model-invocation: true`, run only as `/<phase>` (Antigravity has no command files); `.antigravity-plugin/plugin.json` adds the folder to the plugin's skills |
| README.md, between the `lifecycle-index` markers | generated: the phase tables |

The source's fields, all required, nothing else (TOML, read with Python 3.11+'s `tomllib`):

| Field | Type | Meaning |
|---|---|---|
| `phase` | string | `Define`, `Plan`, `Build`, `Verify`, `Review` or `Ship` |
| `description` | string | `<Phase>: <what it does>`; the README index drops the prefix |
| `argument-hint` | string | what the user types after the command, e.g. `<task>`, `[plan path]` |
| `skills` | list of strings | the skills the prompt invokes, in order |
| `plan-mode` | boolean | the phase reads code but changes none (OpenCode runs it on the Plan agent) |
| `prompt` | string (`"""…"""`) | the body; `{{args}}` where the user's arguments go |

Edit only `commands-source/`, then run `scripts/sync-commands.sh`. A new phase also goes in that
script's `PHASES` and `PHASE_NAMES`, and in `validate.sh`'s `PHASE_COMMANDS`.

- **The command carries the opt-out;** every skill it invokes stays model-invocable.
- **The prompt is thin,** at most 25 lines: "Invoke the `<a>` skill, then `<b>`", the phase's 3-6
  steps, and `{{args}}`. The behaviour lives in the skills.
- **`skills` and the prompt agree:** every listed skill is named in the prompt, and every skill the
  prompt names is listed. Other backticked names are plain text.
- **No skill takes a phase name** or a name Claude Code reserves or replaces (`ship`, `verify`,
  `simplify`).

`scripts/validate.sh` checks that:

- each phase command has its source and all three wrappers, and every generated file (wrappers,
  README index) matches what `sync-commands.sh` would write;
- `commands-source/` holds only the sources, each with exactly the fields above;
- every skill a command lists exists and is model-invocable, and matches the prompt;
- no harness loads two primitives with the same name from this repo, through its plugin or with
  the repo open, and no root path is one a harness scans by default unless it's in
  `root_paths_in_use` (both from `skills/check-install/references/harness-paths.json`, through
  check-install's shared loader `scripts/harness_data.py`), and its `our_names` match the repo's
  skills and commands;
- a `.claude/commands` file has `description` and `disable-model-invocation: true`, every
  `.opencode` command is a phase command or a same-name wrapper, no skill folder takes a reserved
  name, and the README lists every skill and phase command.

## Versions

One version for the whole repo, the same in every manifest: `plugin.json`,
`.antigravity-plugin/plugin.json`, `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`, `.codex-plugin/plugin.json`,
`.cursor-plugin/plugin.json`, `.agents/plugins/marketplace.json`. Bump all of them together.

## Before committing

```sh
scripts/validate.sh        # needs Python 3.11+; set AGENT_PRIMITIVES_PYTHON if python3 is older
```

It checks the front matter, the opt-out, the phase commands, wrapper parity, the README index,
the manifests' versions and JSON, tool names in skill text and the top-level file set. Update the
README index when a skill is added, renamed or removed.
