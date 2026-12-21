# AGENTS.md

For agents working on this repo itself. The reusable assets are the skills in `skills/`; don't
copy this file into other projects or a global config.

agent-primitives is Tyler's set of pre-build workflow skills, phase prompts and the comment-hater
agent, packaged for pi. The four-command workflow is `/ideate`, `/breakdown`, `/spec`, `/plan`,
ending at a self-contained plan for an external builder; `/tidy` runs standalone. Read
[CONTRIBUTING.md](CONTRIBUTING.md) before adding or changing a skill, prompt or agent: front
matter, descriptions, prompts and agents are defined there and not repeated here. The
multi-harness version is the `v0.5.0-multi-harness` tag.

## Invariants

- `bash scripts/validate.sh` passes before every commit.
- Each phase command (`ideate breakdown spec plan tidy`) lives in `prompts/<phase>.md` and is
  edited by hand. No prompt or shipped agent sets `model` or `thinking`.
- `package.json` is the only manifest and carries the version.
- Every skill a phase prompt invokes stays model-invocable.
- The README lists every skill and phase command.
- Dedicated agents live in `agents/<name>.md`; every `agents/<name>.md` stays byte-for-byte in
  sync with a fallback copy in its owning skill's `references/` (`comment-hater` in
  `unslop-comments`) so skills-only installs (`npx skills`) still work.
- Skills are standard Agent Skills and may name pi features where they help.
- Plans are builder-agnostic and self-contained, with no builder notes, no builder agent, and no
  per-task commit field.

## Repo map

```
AGENTS.md CONTRIBUTING.md LICENSE README.md package.json   top level (nothing else)
skills/<name>/                     portable skills (flat; name = folder)
prompts/<phase>.md                 the 5 phase commands (ideate, breakdown, spec, plan, tidy)
agents/<name>.md                   comment-hater (fallback copy under skills/unslop-comments/references/)
package.json                       pi manifest: skills, prompts, subagents.agents; the version
scripts/python.sh                  finds Python 3.11+ for the script below
scripts/validate.sh                checks run before commits
docs/                              getting-started, architecture diagram, pre-build-workflow/ worked example
```
