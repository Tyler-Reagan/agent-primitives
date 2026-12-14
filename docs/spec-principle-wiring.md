# Spec: Principle wiring and phase contracts — V1

Seeds: none

## Objective

agent-primitives is a phased workflow for attended work. The user must be able to stop after any
phase and find a defined output. The user must be able to start any phase by its command, or run
any skill alone. Principles adapted from pstack must apply in the same way in every phased run.

V1 does seven things:

1. Makes the phase commands the only owner of their skill lists and run conditions.
2. Gives each phase command one contract: input, output, and stop point.
3. Adds an `/ideate` command.
4. Adds a principle index and nine principle files to `magus`.
5. Makes the `magus` rules reach every phase, and closes the routing bypass.
6. Makes `/tidy` cite its principles at its steps.
7. Adds a check that every cited principle name has a file.

What the agent gets at each entry point after V1:

| Entry point | Rules | Principles | Skill |
|---|---|---|---|
| Phase command | Yes (the command points to `magus`) | Yes, where the command cites them | Yes |
| Task routed by `magus` | Yes | Index loaded; principles line required | Yes |
| Skill alone | No | Only what the skill already contains | Yes |

`magus` stays a meta skill that the model can load. It is not a mode, and it does not switch
anything on or off.

## Capability Map

| Module id | Responsibility | Depends on |
| --- | --- | --- |
| single-owner | Phase commands own their skill lists and conditions. `magus` keeps a name-only index of skills by phase and points to the commands. | — |
| phase-contracts | Each phase command states Input, Output, and Stop. A plan's notes file holds the task state. All phase artifacts use one location (see D1). | single-owner |
| ideate-command | `/ideate` runs `collect-seed`, then offers `plant-seed`. | phase-contracts |
| principle-index | The `magus` index (name, condition, file) and nine principle files with the MIT notice. | — |
| magus-rules | Phase commands point to the `magus` rules. Rules 5 and 8 are marked as the floor. A principles-line rule. The in-turn bypass is removed. The pre-phase routing row names its principles. | single-owner, principle-index |
| tidy-citations | `tidy.toml` cites the seven Tidy principles at its steps. The Tidy output lists the principles that changed a decision. | principle-index, phase-contracts |
| resolve-check | `validate.sh` fails when a principle name in `magus` or in a phase command has no file. | principle-index, tidy-citations |

Build order: single-owner -> phase-contracts -> ideate-command -> principle-index -> magus-rules
-> tidy-citations -> resolve-check

## Tech Stack

No change: Markdown skills with YAML front matter, TOML phase-command sources, Bash and Python
3.11+ scripts (`scripts/python.sh`), and optional Ruby for strict YAML parsing.

## Commands

```bash
LANG=C.UTF-8 bash scripts/validate.sh    # all repo checks; must print "ok" and exit 0
bash scripts/sync-commands.sh            # regenerate the phase-command wrappers
bash scripts/sync-commands.sh --check    # exit 1 if a wrapper is missing or stale
bash scripts/sync-references.sh --check  # shared references are in sync
```

Use a UTF-8 locale. Without one, the Ruby YAML step crashes and `validate.sh` still exits 0
(`scripts/validate.sh:88-104`).

## Project Structure

Files that V1 changes:

- `commands-source/*.toml`: all seven, plus the new `commands-source/ideate.toml`.
- Generated wrappers in `.claude/commands/`, `.opencode/commands/`, and
  `.antigravity/commands/<phase>/`. Change these only with `scripts/sync-commands.sh`.
- `scripts/sync-commands.sh:19-20` (`PHASES`, `PHASE_NAMES`) and `scripts/validate.sh:14`
  (`PHASE_COMMANDS`): add `ideate`.
- `scripts/validate.sh`: add the resolve check.
- `skills/magus/SKILL.md`.
- New: `skills/magus/references/principles/<name>.md` (nine files) and `LICENSE.md`.
- `README.md` and `AGENTS.md`: the phase lists. Manifests: `version`, and optionally `keywords`.
- Only if D1 is accepted: `opencode-plugin/index.ts`, `AGENTS.md` (the plugin invariant),
  `CONTRIBUTING.md:89-90`, `docs/getting-started.md:33`, `docs/opencode-setup.md`, `README.md:71`,
  `skills/buy-in-doc/SKILL.md:17`, and `skills/quiz/SKILL.md:22,31` (path text only).

## Code Style

The contract block goes in each phase command prompt, before the numbered steps:

```text
Input: <artifact or target>
Output: <artifact path, or "a report in chat" when there is no plan>
Stop: <the point where the turn ends>
Follow the `magus` rules.
```

A citation goes in a step of a phase command, after the skill it applies to:

```text
2. `prune-dead-code`: remove dead code ... Principles: Subtract Before You Add, Migrate Callers Then Delete Legacy APIs.
```

The format for a principle file:

```markdown
# Boundary Discipline

<The rule in two to four sentences. No agent, subagent, or harness terms.>

- <Bullet from the pstack leaf, kept only if it applies to attended work.>

Adapted from pstack by Lauren Tan (MIT). See LICENSE.md in this folder.
```

Skill text states goals in plain language and names no harness tools (`validate.sh` checks for
tool names).

## Testing Strategy

The repo has no eval harness. V1 is verified in four ways:

1. `validate.sh` and `sync-commands.sh --check` for structure.
2. The grep commands in Success Criteria.
3. A proof for each new check: break one name on purpose, see the check fail with a message that
   names it, then restore the name and see it pass.
4. A manual walkthrough in one harness of the three entry points: phase command, a task routed by
   `magus`, and a skill run alone.

## Boundaries

- **Always:**
  - Run `LANG=C.UTF-8 bash scripts/validate.sh` before each commit.
  - Change the wrappers only with `scripts/sync-commands.sh`.
  - Keep the MIT attribution in each principle file.
  - Keep `magus` model-invocable.
- **Ask first:**
  - The OpenCode Plan-agent change and the `AGENTS.md` invariant it touches (D1).
  - Bumping the version.
  - Porting any principle beyond the nine.
  - Editing any skill other than `magus`, except the stale plan text in `quiz` and `buy-in-doc` (D1).
  - Pushing.
- **Never:**
  - Put principle names in the body of a skill other than `magus`.
  - Change the Rationalizations, Red Flags, or Verification sections of any skill other than `magus`.
  - Port "Never Block on the Human" or "Separate Before Serializing Shared State".
  - Cite principles in a draft phase (Build, Test, Review, Ship).
  - Make `magus` a mode that only the user can start.

## Success Criteria

1. `LANG=C.UTF-8 bash scripts/validate.sh` prints `ok` and exits 0.
2. `bash scripts/sync-commands.sh --check` exits 0.
3. `commands-source/` holds eight files, including `ideate.toml`. `README.md` lists `/ideate`,
   and the `AGENTS.md` phase lists include `ideate`.
4. Each phase command has the contract block. This loop prints nothing:
   ```bash
   for f in commands-source/*.toml; do
     for k in Input Output Stop; do grep -q "^$k:" "$f" || echo "$f: no $k"; done
     grep -qF '`magus`' "$f" || echo "$f: no magus pointer"
   done
   ```
5. `magus` no longer offers the bypass: `grep -n "spine skills directly" skills/magus/SKILL.md`
   prints nothing.
6. Each run condition is written in one place only. `magus` names the Tidy conditional skills but
   gives no conditions for them, and `tidy.toml` keeps its conditions.
7. `skills/magus/references/principles/` holds nine principle files and `LICENSE.md`.
   `grep -L "Lauren Tan" skills/magus/references/principles/*.md` prints nothing.
8. The principle files contain no multi-agent terms:
   `grep -liE "subagent|swarm|worker|unattended|fan.?out" skills/magus/references/principles/`
   prints nothing.
9. The `magus` index lists the nine principles, each with its name, condition, and file. Each
   listed file exists.
10. `tidy.toml` names each of the seven Tidy principles. The `build`, `test`, `review`, and `ship`
    commands name none of the nine.
11. Rules 5 and 8 in `magus` name Prove It Works and Laziness Protocol as their detail. `magus` has
    a principles-line rule, a Red Flag for "a design decision without a principles line", and a
    Verification item for it. The "One file, obvious approach" row names Laziness Protocol and
    Prove It Works.
12. The resolve check works: a broken principle name in `tidy.toml` makes `validate.sh` fail and
    name it. Restoring the name makes it pass.
13. `magus` has no `disable-model-invocation`, and `skills/magus/SKILL.md` stays under 500 lines.
14. Outside `skills/magus/`, no skill body names a principle (front-matter attribution lines do not
    count). `git diff --stat origin/main -- skills/` shows changes only in `skills/magus/`, plus
    `skills/quiz/SKILL.md` and `skills/buy-in-doc/SKILL.md` if D1 is accepted.
15. Manual walkthrough:
    - `/tidy` on a small diff reports a principles list, or "none".
    - A one-file task routed by `magus` gets a recommendation to run a phase command, not
      in-turn skill runs.
    - `prune-dead-code` run alone names no principle.
16. If D1 is accepted:
    - `opencode-plugin/index.ts` allows Plan-agent edits to `docs/seeds/*`, `docs/spec-*.md`, and
      `docs/plan-*.md`, in relative and absolute form.
    - No file says that plans or specs live in `agent-pages/`. This prints nothing:
      `grep -rniE "plans?[a-z ]* live in .*agent-pages" README.md CONTRIBUTING.md docs skills opencode-plugin`
    - In OpenCode, `/spec` writes `docs/spec-<slug>.md` and `/plan` writes `docs/plan-<slug>.md`.

## Out of Scope (Deferred)

- Principle citations in Build, Test, Review, and Ship: these phases are drafts. Complete them first.
- Principle handoff to a fresh builder: depends on Build.
- Reviewer spot-checks of principle lines: depends on Review.
- Principle citations in `/spec`, `/plan`, and `/ideate`: the next delta. Port each design principle
  when its first citation lands.
- The other pstack principles: ported only on demand.
- `metadata.principles` in skill front matter: it is not known whether each harness passes front
  matter to the agent.
- Widening the `magus` trigger to cover direct skill use: it would end "skill alone means plain".
- An eval harness for behavior with and without principles: no harness exists.
- Making `validate.sh` fail when its Ruby YAML step crashes (`scripts/validate.sh:88-104`): a
  separate fix.

## Unknowns & Decisions

- **Verified facts (`file:line`):**
  - `magus` stays model-invocable by a recorded decision: `CONTRIBUTING.md:49-56`.
  - `validate.sh` requires `magus` to name every skill except `magus` and `check-install`:
    `scripts/validate.sh:300-307`. So `magus` keeps a name-only skill index.
  - The phase list is hard-coded in two scripts: `scripts/sync-commands.sh:19-20` and
    `scripts/validate.sh:14`.
  - Each skill in a command's `skills` list must appear in its prompt, and the prompt must pass
    `{{args}}`: `scripts/sync-commands.sh:40-47`.
  - The bypass: "invoke the spine skills directly when continuing in-turn"
    (`skills/magus/SKILL.md:58`).
  - Rule 5 is at `skills/magus/SKILL.md:34` and rule 8 at `:40`. The pre-phase routing row is at `:51`.
  - The conditions are written twice: `skills/magus/SKILL.md:69-72` and
    `commands-source/tidy.toml:25-30`.
  - Only Spec and Plan stop for approval (`spec.toml:15`, `plan.toml:15`). Build, Test, and Tidy
    end with "Next" (`build.toml:13`, `test.toml:13`, `tidy.toml:31`).
  - Task state is already in the notes file: `skills/build-from-plan/SKILL.md:42`,
    `skills/run-checks/SKILL.md:30`.
  - Artifact location:
    - Seeds, specs, plans, and notes live in `docs/`. Commit `8a3e851` (2026-12-09) moved plans
      there from `agent-pages/`, one day after the Plan-agent change (`29fac41`, 2026-12-08). 11
      skill and command files use the `docs/` paths.
    - `agent-pages/` is for generated pages: `make-pages`, and the `quiz` HTML.
    - Text left over from before `8a3e851` still says plans live in `agent-pages/`:
      `CONTRIBUTING.md:89-90`, `docs/getting-started.md:33`, `docs/opencode-setup.md:18`,
      `opencode-plugin/index.ts:95-98`, `skills/buy-in-doc/SKILL.md:17`, and
      `skills/quiz/SKILL.md:22` and `:31`. `quiz` looks for the plan in the wrong place.
  - The OpenCode gap:
    - `/spec` and `/plan` run on the Plan agent (`agent: plan` in `.opencode/commands/spec.md` and
      `plan.md`).
    - The plugin allows that agent to edit only `agent-pages/*` and `*/agent-pages/*`
      (`opencode-plugin/index.ts:114-115`). The setup guide says every other edit is denied
      (`docs/opencode-setup.md:75`).
    - So in OpenCode, `/spec` and `/plan` cannot write `docs/spec-*.md` or `docs/plan-*.md`.
      This is inferred from the plugin code and the setup guide. It was not tested in OpenCode.
  - Seeds are "5-8 tight lines" (`skills/collect-seed/SKILL.md:74`), so seeds get no principles list.
  - Six Tidy skills credit seven pstack principles in their front matter: Subtract Before You Add,
    Migrate Callers Then Delete Legacy APIs, Boundary Discipline, Type System Discipline, Test
    Behavior Not Implementation, Minimize Reader Load, and Encode Lessons in Structure. Prove It
    Works and Laziness Protocol complete the nine.
  - pstack is MIT, Copyright (c) 2026 Lauren Tan (`cursor-plugins/pstack/LICENSE`).
  - Baseline: `LANG=C.UTF-8 bash scripts/validate.sh` prints `ok` (25 skills).
- **To verify during /plan:**
  - Whether each of the nine pstack leaves holds agent-specific text. Prove It Works and Encode
    Lessons in Structure were not read in full.
  - What the `skills` field of a phase command drives beyond validation. This decides whether
    `magus` goes in that field or is only named in the prompt.
- **Decisions (settled in discussion):**
  - `magus` holds the rules, the router, and the principle index. It is not a mode.
  - Skills do not change, and they name no principles.
  - Phase commands cite principles. Draft phases cite none.
  - Principles are ported on demand. V1 ports nine.
  - "Never Block on the Human" and "Separate Before Serializing Shared State" are not ported.
  - A principles line may say "none".
- **Defaults still standing (correct any):**
  - D2. `/ideate` runs `collect-seed`, then offers `plant-seed`. It uses `plan-mode = true` and
    stops after each seed file.
  - D3. The principles-line rule becomes `magus` rule 9.
  - D4. The `magus` skill index is one line per phase: the phase command, then the names of its
    skills.
  - D5. One `LICENSE.md` with the full MIT text sits in the principles folder. Each leaf carries a
    one-line attribution.
  - D6. The version goes from 0.2.0 to 0.3.0 in every manifest.
  - D7. In the draft phases, V1 adds only the contract block.

## Open Questions

- **D1. Let OpenCode's Plan agent write the phase artifacts, and remove the stale text.**
  Phase artifacts stay in `docs/`.
  - Recommended: fix this inside this spec, because the phase contracts name these paths.
    1. Add Plan-agent edit rules for `docs/seeds/*`, `docs/spec-*.md`, and `docs/plan-*.md`. Each
       needs a relative and an absolute form, like the `agent-pages/` rules.
    2. Update the Plan-agent instructions and the plugin comment (`opencode-plugin/index.ts:95-98`).
    3. Fix the stale lines listed under Verified facts.
    4. Update the `AGENTS.md` invariant that limits the plugin to `agent-pages/`.
  - The alternative is a separate fix. Until it lands, the phase contracts for `/spec` and `/plan`
    are not met in OpenCode, the recommended harness.
- **Capability Map.** Confirm the seven modules and their order before `/plan` details them.
