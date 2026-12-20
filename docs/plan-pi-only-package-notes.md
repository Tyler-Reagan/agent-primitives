# Notes: pi-only package

## Task log

- T1 06bcd15 — settled docs committed; local tag v0.5.0-multi-harness on 8caa113 (not pushed).
- T2 af16a65 — ideate, spec, plan prompts.
- T3 6673de2 — builder agent, fallback copy, `/build` prompt, SKILL.md pointer.
- T4 de9cf0f — plan-reviewer agent, fallback copy, `/review` prompt, narrowed skill.
- T5 12ea8ad — tidy, test, ship prompts.
- T6 8eac903 — validator rewritten for pi layout.
- T7 950d95e — harness files deleted, pi `package.json` 0.6.0, `TOP_FILES` tightened.
- T8 adda9fd — magus and check-install deleted; routing table saved under "Task 17 inputs".
- T9 2fb6d39 — `shortcut:` keep clause in both comment-hater copies and unslop-comments SKILL.md (its description trimmed too).
- T10 d45b3e3 — ideate/spec/plan descriptions trimmed.
- T11 9c61e06 — build descriptions trimmed.
- T12 235bbd7 — tidy descriptions (1/2).
- T13 29755df — tidy/test/ship descriptions (2/2).
- T14 b91bb57 — git/docs/pages descriptions.
- T15 15c01c9 — understand-group descriptions.
- T16 f185a01 — validator caps descriptions at 220 each, 6000 total (checked: a 382-char eli5 description gave `FAIL skills/eli5/SKILL.md ... (max 220)`, exit 1; reverted).
- T17 f54ca44 — README and getting-started rewritten for pi.
- T18 47aaff8 — AGENTS.md and CONTRIBUTING.md rewritten.
- T19 HEAD of the branch (this notes file is in the same commit, so its hash cannot be written here; run `git log -1`) — architecture diagram updated.

## Task 17 inputs (magus routing, from skills/magus/SKILL.md)

The lifecycle has three meta-phases: **Create** (optional `/ideate`, then `/spec` → `/plan` → `/build`, one-way), **Refine** (`/tidy` → `/test` → `/review`, a loop that restarts at `/tidy` if checks fail or code changes), and **Release** (`/ship`, one-way).

| The task | Phase command | Skips |
|---|---|---|
| An underspecified ask or a raw idea | `/ideate` | nothing |
| One file, obvious approach | make it, then `/tidy`, `/test`, `/review` | `/spec`, `/plan`, `/build` |
| Files and approach already named | `/plan` | `/spec` |
| Unfamiliar code, open forks, or several goals | `/spec` | nothing |
| A plan with Steps and Acceptance checks | `/build` | `/spec`, `/plan` |
| A diff or branch with no plan | `/tidy`, `/test`, `/review` (reviews the diff alone) | `/spec`, `/plan`, `/build` |
| About to merge or deploy | `/ship` | nothing |

Conditional / on-demand skills (trigger -> skill): blindspot pass outside `/spec` -> `find-unknowns`; seeing beats reading -> `make-pages`; commits/branches/PRs/releases -> `git-workflow-and-versioning`; ADRs/public docs/drift -> `documentation-and-adrs`; verify understanding of a diff -> `quiz`; shareable pitch -> `buy-in-doc`; plain visual explainer -> `eli5`.

## Deviations

None are DECISION-CHANGING.

- T7 verify greps and Checkpoint B: the plan's check lists top-level `agent-pages`; it exists locally (ignored by the global git ignore) so `ls` matched.
- T6: the validator keeps `disable-model-invocation` handling but drops the `opencode/autoinvoke` metadata requirement (no skill uses the opt-out now). The spec-key list still allows the key.
- T6: the prompt-to-skill check is one-way, as Decision 13 says (backticked name followed by ` skill` must exist); the old "skills list agrees with prompt" check went with the TOML.
- T6: validator also checks no `model:`/`thinking:` in `prompts/` and any shipped agent (Decision 13 says "agents that ship"; applied to all of `agents/`, comment-hater has none).
- T3/T4: the agent bodies are new text written from the rules in the plan, spec, and old SKILL.md; the "Never push" and "stop if no default/verification" lines are included. `/build` and `/review` prompts also still say "Invoke `build-from-plan` / `review-against-plan`".
- T4: `plan-reviewer` body says that without a plan it reviews the diff alone, matching the skill's "When to Use".
- T10-T15: no description needed more than 220 characters; the longest is 210. Descriptions use "/tidy" and "/build" shorthand instead of "the Tidy phase (/tidy)". Total 4,772 characters.
- T10-T15 verify: the "only the first 12 lines changed" diff check printed nothing for every task.
- T17: README and getting-started say a `model:` front-matter line in a shadowed prompt only takes effect with `pi-prompt-template-model` (Decision 1 says pi core does not honor it); the README example for the prompt route is therefore "copy and edit", and `/model` is named as the pi-native route. Conservative reading of the spec; not verified live.
- T17: the README `agentOverrides` example is nested under `subagents.agentOverrides`, matching the shape in `~/.pi/agent/settings.json` on this machine.
- T19: the checks `grep -ciE 'cursor'` on the diagram returns 2; both are CSS `cursor: pointer` (lines 132, 249), not the Cursor product. Left alone.
- T19: panel 3 (skills catalog) became panel 2 and its tab renamed; the "non-lifecycle" stat reads 4 (quiz, buy-in-doc, eli5, make-pages). The agents stat now lists three agents.
- The notes file is committed inside the T19 commit (amended in), per the instruction to commit it with the final task.

## Acceptance checks (real output)

1. `bash scripts/validate.sh` -> `ok: 26 skills, phase prompts, agents, shared references, README, package.json, top level`, exit 0.
2. `git rev-parse v0.5.0-multi-harness | cut -c1-7` -> `8caa113`.
3. `ls prompts` -> `build.md ideate.md plan.md review.md ship.md spec.md test.md tidy.md`; `ls agents` -> `builder.md comment-hater.md plan-reviewer.md`.
4. harness-file `git ls-files | grep` -> no output.
5. `grep -rnE '^(model|thinking):' prompts agents/builder.md agents/plan-reviewer.md` -> no output.
6. `0.6.0 true true {"skills":["./skills"],"prompts":["./prompts"],"subagents":{"agents":["./agents"]}}`
7. description total -> `4772`; `ls skills | wc -l` -> `26`.
8. `git grep -ln 'magus\|check-install' -- . ':!docs/plan-*' ':!docs/spec-*' ':!docs/seeds'` -> no output.
9. Before the notes file was committed: `git status --short` showed only this untracked notes file; `git log --oneline v0.5.0-multi-harness..HEAD | wc -l` -> 19 (one per task). After the amend the tree is clean and the count is still 19.
10. Not run: needs a live pi session (`pi install` plus `/reload`); not attempted from this non-interactive build.
11. Not run: needs a live pi session with pi-subagents to launch `/build`.
12. Not run: needs a live pi session to launch `/review`.
13. Not run: needs a live pi session with pi-subagents disabled.
