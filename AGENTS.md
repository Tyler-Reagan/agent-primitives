# AGENTS.md

For agents working on this repo itself. The reusable assets are the skills in `skills/`; don't
copy this file into other projects or a global config.

agent-primitives is Tyler's set of development-workflow skills, phase prompts and agents, packaged
for pi. Read [CONTRIBUTING.md](CONTRIBUTING.md) before adding or changing a skill, prompt or agent:
front matter, descriptions, prompts and agents are defined there and not repeated here. The
multi-harness version is the `v0.5.0-multi-harness` tag.

## Invariants

- `bash scripts/validate.sh` passes before every commit.
- Each phase command (`ideate spec plan build tidy test review ship`) lives in
  `prompts/<phase>.md` and is edited by hand. No prompt or shipped agent sets `model` or `thinking`.
- `package.json` is the only manifest and carries the version.
- Every skill a phase prompt invokes stays model-invocable.
- The README lists every skill and phase command; the lifecycle index lists every skill.
- Dedicated agents live in `agents/<name>.md`; every `agents/<name>.md` stays byte-for-byte in sync
  with a fallback copy in its owning skill's `references/` (`builder` in `build-from-plan`,
  `plan-reviewer` in `review-against-plan`, `comment-hater` in `unslop-comments`) so skills-only
  installs (`npx skills`) still work.
- Skills are standard Agent Skills and may name pi features where they help.
- A builder working from a plan commits only as the plan says and never pushes.

## Repo map

```
AGENTS.md CONTRIBUTING.md LICENSE README.md package.json   top level (nothing else)
skills/<name>/                     portable skills (flat; name = folder)
prompts/<phase>.md                 the 8 phase commands, one pi prompt template each
agents/<name>.md                   builder, plan-reviewer, comment-hater (fallback copies under skills/*/references/)
references/                        shared checklists synced into skills/*/references/shared/
package.json                       pi manifest: skills, prompts, subagents.agents; the version
scripts/python.sh                  finds Python 3.11+ for the scripts below
scripts/sync-references.sh         syncs references/ into the skills
scripts/validate.sh                checks run before commits
docs/                              getting-started, architecture diagram, seeds, specs, plans
```
