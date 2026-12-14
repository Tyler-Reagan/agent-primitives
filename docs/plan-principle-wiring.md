---
task: "Principle wiring and phase contracts V1: docs/ artifacts in OpenCode, phase contracts, /ideate, magus principle index, /tidy citations, resolve check"
---

# Plan: Principle wiring and phase contracts — V1

Source spec: docs/spec-principle-wiring.md (approved 2026-12-14)

## Route

Ideate (skipped) → Spec ✓ → Plan ← → Build → Tidy → Test → Review → Ship

## Decisions

| # | Decision | Recommended / settled | Alternatives | Why | Settled by |
|---|---|---|---|---|---|
| 1 | Phase artifacts location (D1) | `docs/`. OpenCode's Plan agent gets edit rules for `docs/seeds/*`, `docs/spec-*.md`, `docs/plan-*.md`. Stale `agent-pages/` plan text goes. | Move artifacts to `agent-pages/` | `docs/` is the current convention (`8a3e851`) | User, spec approval |
| 2 | What `magus` is | A model-invocable meta skill: rules, router, principle index. Not a mode. | User-invoked mode | `CONTRIBUTING.md:49-56`; attended rules must reach every session | User, spec approval |
| 3 | Principles in V1 | Nine: the seven Tidy principles, Prove It Works, Laziness Protocol | Port all of pstack | Port on demand | User, spec approval |
| 4 | `/ideate` behavior (D2) | Runs `collect-seed`, then offers `plant-seed`. `plan-mode = true`. Stops after each seed file. | No command | Every phase needs a command | Spec default |
| 5 | Principles-line rule (D3) | `magus` rule 9 | A Verification item only | The rule must hold during work, not only at the end | Spec default |
| 6 | `magus` skill index (D4) | One line per phase: command, then its skills | Keep the routing table's Spine column | One owner: the phase commands | Spec default |
| 7 | License (D5) | `LICENSE.md` with the full pstack MIT text in the principles folder; one attribution line per leaf | Full notice in each leaf | MIT needs the notice once with the copies | Spec default |
| 8 | Version (D6) | 0.2.0 → 0.3.0 in every manifest | 0.2.1 | A new command is a minor change | Spec default |
| 9 | Draft phases (D7) | Build, Test, Review, Ship get only the contract block | Also cite principles | They are drafts | Spec default |
| 10 | Citation syntax | `Principles: Name; Name.` Names exactly as in the index, separated by semicolons, ended by a period | Commas; file ids | "Test Behavior, Not Implementation" contains a comma | Plan default |
| 11 | `magus` in each phase command's `skills` | Yes | Name `magus` without backticks | `scripts/validate.sh:183-185` fails when a prompt backticks a skill that `skills` does not list | Fact |
| 12 | Plugin edit-rule patterns | Six rules: relative and absolute (`*/`) forms of `docs/seeds/*`, `docs/spec-*.md`, `docs/plan-*.md` | `docs/*` | `docs/*` would let the Plan agent edit any doc | Plan default |
| 13 | Leaf adaptation | Drop front matter. Keep title and body. Move the rule from the description into the body where the body lacks it. Drop links to pstack-only skills. End with the attribution line. | Copy verbatim | Leaves are references, not skills | Plan default |
| 14 | Plugin check | `bun build` syntax check with `@opencode/plugin` external | Full type check | No `tsconfig.json` and no installed dependencies | Plan default |
| 15 | Tidy target definition | The `Scope:` line in `tidy.toml` becomes its `Input:` line | Keep both | One owner for the target | Plan default |

## Unknowns

**Found (`file:line`):**
- Plan-agent edit rules: `opencode-plugin/index.ts:114-115`. Instructions: `:98-102`. Comment: `:95-97`. Denied-edit message: `:135`.
- `/spec` and `/plan` wrappers carry `agent: plan` (`.opencode/commands/spec.md:4`, `plan.md:4`). `sync-commands.sh` adds it when `plan-mode = true`.
- Phase lists are hard-coded: `scripts/sync-commands.sh:19-20`, `scripts/validate.sh:14`.
- `validate.sh` requires `README.md` to contain `` `/<phase> `` for each phase (`scripts/validate.sh:297`), and `magus` to name every skill except `magus` and `check-install` (`:300-307`).
- Stale "plans live in `agent-pages/`" text: `CONTRIBUTING.md:89-90`, `docs/getting-started.md:33` and `:75`, `docs/opencode-setup.md:18` and `:72-75`, `README.md:67` and `:71`, `skills/quiz/SKILL.md:22` and `:31`, `skills/buy-in-doc/SKILL.md:17` and `:25`. The pages that `quiz:37` and `buy-in-doc:30` write stay in `agent-pages/`.
- `magus`: Rule 5 is at line 34, rule 8 at 40, the routing table at 49-56, the bypass at 58, and the conditional table at 64-78.
- `tidy.toml`: the Scope line is at 17, the steps at 19-29, and the report at 31.
- The pstack leaves are at `/home/user/cursor-plugins/pstack/skills/principle-<id>/SKILL.md`, or on GitHub as `Tyler-Reagan/cursor-plugins` → `pstack/skills/principle-<id>/SKILL.md`. The license is `pstack/LICENSE` (MIT, Copyright (c) 2026 Lauren Tan).
- None of the nine leaves contain multi-agent terms. Three need edits:
  - `type-system-discipline` ends with a link to `typescript-best-practices`, which is not in this repo.
  - In `migrate-callers-then-delete-legacy-apis`, the main rule is only in the description.
  - In `encode-lessons-in-structure`, the main rule is only in the description.
- Baseline: `LANG=C.UTF-8 bash scripts/validate.sh` prints `ok: 25 skills, ...`. Without a UTF-8 locale, the Ruby step crashes and the script still exits 0.

**To verify (default if it cannot be):**
- Whether OpenCode's `*` matches across `/` in edit rules. Default: mirror the existing `agent-pages/*` and `*/agent-pages/*` pair. Verify in OpenCode in Acceptance check 16.
- Whether the Plan agent can create `docs/seeds/` when the folder is missing. Default: assume the edit tool creates the folder. Verify in OpenCode in Acceptance check 16.

## Dependency Graph & Risks

```
T1 → T2                    artifact-paths
T3                         single-owner
T1, T3 → T4, T5            phase-contracts
T4 → T6 → T7               ideate-command
T8, T9                     principle leaves
T3, T6, T8, T9 → T10       magus-rules + index
T5, T10 → T11              tidy-citations
T10, T11 → T12             resolve-check
T6 → T13                   manifests and version
```

Risks:
- **Medium.** Prose that contains the literal "Principles:" breaks the resolve check. Mitigation: use the literal only in real citations. Rule 9 and the Tidy report line describe the line without the literal.
- **Medium.** OpenCode behavior cannot be run here. Mitigation: Acceptance check 16 is a manual check in OpenCode.
- **Low.** Three tasks edit `skills/magus/SKILL.md` (T3, T6, T10). Mitigation: the tasks run in sequence. Keep the file under 500 lines.

## Tasks

Run every `validate.sh` call as `LANG=C.UTF-8 bash scripts/validate.sh`. Never edit files in
`.claude/commands/`, `.opencode/commands/`, or `.antigravity/commands/` by hand. Run
`bash scripts/sync-commands.sh` after each change to `commands-source/` or to the phase lists. Keep
notes in `docs/plan-principle-wiring-notes.md`. Commit after each task. Never push.

### Task 1: Let OpenCode's Plan agent write the docs/ phase artifacts
- **Scope:** M (3 files)
- **Depends on:** None
- **Read first:** `opencode-plugin/index.ts`, `AGENTS.md` (the OpenCode plugin invariant), `docs/opencode-setup.md`
- **Files:** `opencode-plugin/index.ts`, `AGENTS.md`, `docs/opencode-setup.md`
- **Changes:**
  - In `agent.permissions.push(...)`, keep the two `agent-pages` rules. Add six rules: `docs/seeds/*`, `*/docs/seeds/*`, `docs/spec-*.md`, `*/docs/spec-*.md`, `docs/plan-*.md`, `*/docs/plan-*.md`. Each has `action: "edit"` and `effect: "allow"`.
  - In `PLAN_SELECTED`, say this: write seeds, specs, and plans only at `docs/seeds/`, `docs/spec-<slug>.md`, and `docs/plan-<slug>.md`, and pages only in `agent-pages/`. Keep the other sentences.
  - Rewrite the comment at `:95-97` to match. Rewrite the denied-edit message at `:135` to name both places.
  - Update the `AGENTS.md` invariant. The plugin's only change to OpenCode is the Plan agent: its plan folder becomes `<workspace>/agent-pages/` for pages, and it may also edit the `docs/` phase artifacts (instructions, eight edit rules, and the denied-edit message).
  - In `docs/opencode-setup.md`, rewrite line 18 and the Plan mode section (lines 72-77) to match. Keep the note against broad patterns.
- **Acceptance criteria:**
  - [ ] Six new rules exist and the two `agent-pages` rules remain.
  - [ ] The plugin builds.
  - [ ] `AGENTS.md` and `docs/opencode-setup.md` describe eight rules and the two places.
- **Verify:** `grep -cE 'resource: "(\*/)?docs/(seeds/\*|spec-\*\.md|plan-\*\.md)"' opencode-plugin/index.ts` → `6`; `bun build opencode-plugin/index.ts --target=bun --external '@opencode/plugin' --outfile /tmp/plugin-check.js` → exit 0; `validate.sh` → `ok`
- **Commit:** `feat(opencode): let the Plan agent write docs/ seeds, specs, and plans`

### Task 2: Remove the stale "plans live in agent-pages/" text
- **Scope:** M (5 files)
- **Depends on:** Task 1
- **Read first:** each line listed under Files
- **Files:**
  - `CONTRIBUTING.md:89-90`
  - `docs/getting-started.md:33` and `:75`
  - `README.md:67` and `:71`
  - `skills/quiz/SKILL.md:22` and `:31`
  - `skills/buy-in-doc/SKILL.md:17` and `:25`
- **Changes:**
  - Say that seeds, specs, plans, and notes live in `docs/` (`docs/seeds/`, `docs/spec-<slug>.md`, `docs/plan-<slug>.md`), and that generated pages live in `<workspace>/agent-pages/`.
  - In `quiz:31` and `buy-in-doc:25`, look for the plan and notes in `docs/plan-*.md` (or at a path the user gave).
  - In `getting-started:75`, say that without the plugin the Plan agent can write neither the `docs/` artifacts nor `agent-pages/`.
  - Change only the path text in the two skills.
- **Acceptance criteria:**
  - [ ] No file says that plans live in `agent-pages/`.
  - [ ] `quiz` and `buy-in-doc` look for the plan in `docs/`.
- **Verify:** `grep -rniE "plans?[a-z ]* live in .*agent-pages|the plan in .*agent-pages" README.md CONTRIBUTING.md docs skills opencode-plugin | grep -v principle-wiring` → no output; `validate.sh` → `ok`
- **Commit:** `docs: plans, specs, and seeds live in docs/; agent-pages/ holds pages`

### Checkpoint A: After Tasks 1-2
- [ ] `validate.sh` prints `ok`
- [ ] The Task 1 and Task 2 Verify commands still pass

### Task 3: Make the phase commands the only owner of their skills
- **Scope:** S (1 file)
- **Depends on:** None
- **Read first:** `skills/magus/SKILL.md`, `commands-source/*.toml` (the `skills` lists)
- **Files:** `skills/magus/SKILL.md`
- **Changes:**
  - Remove the "Spine skills" column from the routing table (header, separator, and each row).
  - Delete the conditional-table rows for `trim-test-bloat`, `unslop`, `no-prose`, and `encode-guardrails`.
  - Rename the conditional section's intro to "Skills that no phase command lists. Add them when their trigger applies."
  - Add a `## Skill index` section after "Where to start". Its intro is "Each phase command owns its skills and when they run. This index only names them." Add one line per phase:
    - `` `/spec`: `write-spec` `` (it uses `find-unknowns`)
    - `` `/plan`: `write-plan` ``
    - `` `/build`: `build-from-plan` ``
    - `` `/tidy`: `no-comments`, `prune-dead-code`, `tighten-boundaries-and-types`, `code-simplification`, `trim-test-bloat`, `unslop`, `no-prose`, `encode-guardrails` ``
    - `` `/test`: `run-checks` ``
    - `` `/review`: `review-against-plan` ``
    - `` `/ship`: `shipping-and-launch` ``
- **Acceptance criteria:**
  - [ ] No trigger text remains in `magus` for a skill that a phase command lists.
  - [ ] Each phase's index line names exactly its `skills` list, without `magus`.
- **Verify:** `python3 -c "import tomllib,glob,re;m=open('skills/magus/SKILL.md').read();[print(f,s) for f in glob.glob('commands-source/*.toml') for s in tomllib.load(open(f,'rb'))['skills'] if s!='magus' and not re.search(r'^- \`/'+f.split('/')[-1][:-5]+r'\`:.*\`'+s+r'\`',m,re.M)]"` → no output; `grep -c "Tidy (conditional)" skills/magus/SKILL.md` → `0`; `validate.sh` → `ok`
- **Commit:** `refactor(magus): phase commands own their skills; magus keeps a name index`

### Task 4: Contracts for Spec, Plan, and Build
- **Scope:** M (3 source files, plus generated wrappers)
- **Depends on:** Tasks 1, 3
- **Read first:** `commands-source/spec.toml`, `plan.toml`, `build.toml`; `scripts/sync-commands.sh:40-47`
- **Files:** `commands-source/spec.toml`, `commands-source/plan.toml`, `commands-source/build.toml`
- **Changes:** Add `"magus"` to each `skills` list. Put the block below at the start of each prompt, each line at column 0, followed by a blank line:
  - spec:
    ```
    Input: the task below, and any matching seed in `docs/seeds/`.
    Output: `docs/spec-<slug>.md`.
    Stop: after the spec is saved, for explicit user approval.
    Follow the `magus` rules.
    ```
  - plan:
    ```
    Input: the approved `docs/spec-<slug>.md`, or the path given.
    Output: `docs/plan-<slug>.md`.
    Stop: after the plan is saved, for explicit user approval.
    Follow the `magus` rules.
    ```
  - build:
    ```
    Input: `docs/plan-<slug>.md`, or the path given.
    Output: commits as the plan says, and `<plan>-notes.md` next to the plan.
    Stop: after the builder reports and each decision-changing deviation is put to the user.
    Follow the `magus` rules.
    ```
  - Then run `bash scripts/sync-commands.sh`.
- **Acceptance criteria:**
  - [ ] Each of the three has `Input:`, `Output:`, `Stop:`, and the `magus` pointer.
  - [ ] The wrappers are in sync.
- **Verify:** `for f in commands-source/{spec,plan,build}.toml; do for k in Input Output Stop; do grep -q "^$k:" $f || echo "$f $k"; done; grep -qF '\`magus\`' $f || echo "$f magus"; done` → no output; `bash scripts/sync-commands.sh --check` → exit 0; `validate.sh` → `ok`
- **Commit:** `feat(commands): input, output, and stop contracts for spec, plan, build`

### Task 5: Contracts for Tidy, Test, Review, and Ship
- **Scope:** M (4 source files, plus generated wrappers)
- **Depends on:** Tasks 1, 3
- **Read first:** `commands-source/tidy.toml`, `test.toml`, `review.toml`, `ship.toml`
- **Files:** `commands-source/tidy.toml`, `commands-source/test.toml`, `commands-source/review.toml`, `commands-source/ship.toml`
- **Changes:** Add `"magus"` to each `skills` list. Put the block below at the start of each prompt. In `tidy.toml`, the `Input:` line replaces the `Scope:` line (Decision 15).
  - tidy:
    ```
    Input: the target given, else the branch since its merge-base plus uncommitted changes.
    Output: edits in place, and a report. With a plan, add the report under "Tidy" in `<plan>-notes.md`.
    Stop: after the report.
    Follow the `magus` rules.
    ```
  - test:
    ```
    Input: the plan's acceptance checks when a plan exists, plus the project's lint, build, and tests.
    Output: the real output under "Acceptance checks" in `<plan>-notes.md`; without a plan, a report in chat.
    Stop: after the report.
    Follow the `magus` rules.
    ```
  - review:
    ```
    Input: the diff, plus the plan and `<plan>-notes.md` when they exist.
    Output: the findings and deviations. With a plan, add them under "Review" in `<plan>-notes.md`.
    Stop: after the findings.
    Follow the `magus` rules.
    ```
  - ship:
    ```
    Input: the change, after `/tidy`, `/test`, and `/review`.
    Output: a GO or NO-GO call with the rollout and rollback plans. With a plan, add it under "Ship" in `<plan>-notes.md`.
    Stop: after the readiness call. Merging, tagging, and deploying stay the user's call.
    Follow the `magus` rules.
    ```
  - Then run `bash scripts/sync-commands.sh`.
- **Acceptance criteria:**
  - [ ] Each of the four has `Input:`, `Output:`, `Stop:`, and the `magus` pointer.
  - [ ] `tidy.toml` has no `Scope:` line.
  - [ ] The wrappers are in sync.
- **Verify:** the Task 4 loop over `commands-source/{tidy,test,review,ship}.toml` → no output; `grep -c "^Scope:" commands-source/tidy.toml` → `0`; `bash scripts/sync-commands.sh --check` → exit 0; `validate.sh` → `ok`
- **Commit:** `feat(commands): input, output, and stop contracts for tidy, test, review, ship`

### Task 6: Add the /ideate command
- **Scope:** M (5 source files, plus generated wrappers)
- **Depends on:** Task 4
- **Read first:** `scripts/sync-commands.sh:15-48`, `scripts/validate.sh:14` and `:283-296`, `skills/collect-seed/SKILL.md`, `skills/plant-seed/SKILL.md`, the `README.md` Commands section
- **Files:** `commands-source/ideate.toml` (new), `scripts/sync-commands.sh`, `scripts/validate.sh`, `skills/magus/SKILL.md`, `README.md`
- **Changes:**
  - `ideate.toml`:
    - `phase = "Ideate"`
    - `description = "Ideate: capture a seed in docs/seeds/<idea-name>.md, then optionally plant it into a stress-tested proposal"`
    - `argument-hint = "[idea or ask]"`
    - `skills = ["collect-seed", "plant-seed", "magus"]`
    - `plan-mode = true`
    - The prompt:
      ```
      Input: the idea or ask below, and any matching seed in `docs/seeds/`.
      Output: `docs/seeds/<idea-name>.md`, then `docs/seeds/<idea-name>.planted.md` if the user plants it.
      Stop: after each seed file is saved, for the user's confirmation.
      Follow the `magus` rules.

      Read the code, change none of it.

      1. If no seed exists for this idea, invoke the `collect-seed` skill and save the confirmed seed. Stop the turn.
      2. When the user wants to explore or stress-test the seed, invoke the `plant-seed` skill and save the planted proposal. Stop the turn.
      3. When the seed is concrete enough to specify, say so. Next: `/spec`.

      The idea: {{args}}
      ```
  - Add `ideate` and `Ideate` at the start of `PHASES` and `PHASE_NAMES` (`sync-commands.sh:19-20`) and of `PHASE_COMMANDS` (`validate.sh:14`).
  - In `magus`:
    - Add `` `/ideate` `` first in the "When to Use" list (line 20).
    - The meta-phase line reads "**Create** (optional `/ideate`, then `/spec` → `/plan` → `/build`, one-way)".
    - Add a first routing row: `| An underspecified ask or a raw idea | `/ideate` | nothing |`.
    - Add the index line `` - `/ideate`: `collect-seed`, `plant-seed` ``.
    - Delete the `collect-seed` and `plant-seed` rows from the conditional table.
  - In `README.md`:
    - "7 slash commands" becomes "8 slash commands", and the Create list starts with `/ideate`.
    - Add a first table row: `| Create | Capture an idea | `/ideate` | Capture a seed, then plant it (plan mode) |`.
    - "the seven lifecycle phases" (`:77`) and "the seven phase commands" (`:166`) become "eight".
    - The Ideate heading becomes "### Ideate (`/ideate`) - Capture and plant seeds".
  - Then run `bash scripts/sync-commands.sh`.
- **Acceptance criteria:**
  - [ ] The three `ideate` wrappers exist, and the OpenCode wrapper has `agent: plan`.
  - [ ] `magus` routes raw ideas to `/ideate` and has no trigger rows for its skills.
  - [ ] `validate.sh` passes with eight phase commands.
- **Verify:** `ls .claude/commands/ideate.md .opencode/commands/ideate.md .antigravity/commands/ideate/SKILL.md` → three paths; `grep -c "^agent: plan" .opencode/commands/ideate.md` → `1`; `bash scripts/sync-commands.sh --check` → exit 0; `validate.sh` → `ok`
- **Commit:** `feat(commands): add /ideate for collect-seed and plant-seed`

### Task 7: Name /ideate in the remaining docs
- **Scope:** M (4 files)
- **Depends on:** Task 6
- **Read first:** `AGENTS.md:14` and `:47`, `CONTRIBUTING.md:115`, `docs/opencode-setup.md:3` and `:68`, `docs/getting-started.md:3`
- **Files:** `AGENTS.md`, `CONTRIBUTING.md`, `docs/opencode-setup.md`, `docs/getting-started.md`
- **Changes:**
  - Add `ideate` (or `/ideate`) first in each phase list.
  - "seven" becomes "eight" where it counts phases or phase commands (`AGENTS.md:47`, `docs/opencode-setup.md:3`, `docs/getting-started.md:3`).
- **Acceptance criteria:**
  - [ ] Each phase list names `/ideate`.
  - [ ] No doc counts seven phases.
- **Verify:** `grep -c "ideate" AGENTS.md CONTRIBUTING.md docs/opencode-setup.md docs/getting-started.md` → each ≥ 1; `grep -rniE "seven|7 slash" README.md AGENTS.md CONTRIBUTING.md docs/*.md | grep -v principle-wiring` → no output; `validate.sh` → `ok`
- **Commit:** `docs: list /ideate with the other phase commands`

### Checkpoint B: After Tasks 3-7
- [ ] `validate.sh` prints `ok` with eight phase commands
- [ ] `bash scripts/sync-commands.sh --check` exits 0
- [ ] Acceptance checks 3-6 pass

### Task 8: Port the first five principle files and the license
- **Scope:** M (5 new files)
- **Depends on:** None
- **Read first:** the pstack leaves listed below and `pstack/LICENSE` (see Unknowns for the path)
- **Files:** `skills/magus/references/principles/LICENSE.md`, `boundary-discipline.md`, `type-system-discipline.md`, `subtract-before-you-add.md`, `migrate-callers-then-delete-legacy-apis.md`
- **Changes:**
  - Write `LICENSE.md` with the first line `# pstack license`, a blank line, then the full text of `pstack/LICENSE`.
  - For each leaf, apply Decision 13:
    - No front matter.
    - Keep the `# Title` and body.
    - In `migrate-callers-then-delete-legacy-apis.md`, start the body with the rule from its description: "Migrate callers and delete the old API in the same wave instead of preserving compatibility layers."
    - In `type-system-discipline.md`, delete the line that links to `typescript-best-practices`.
    - End each leaf with a blank line and `Adapted from pstack by Lauren Tan (MIT). See LICENSE.md in this folder.`
- **Acceptance criteria:**
  - [ ] Five files exist, and each leaf has the attribution line.
  - [ ] No leaf has front matter or a link to a pstack-only skill.
- **Verify:** `ls skills/magus/references/principles/ | wc -l` → `5`; `grep -L "Lauren Tan" skills/magus/references/principles/*.md` → no output; `grep -rl "typescript-best-practices\|^---" skills/magus/references/principles/` → no output; `validate.sh` → `ok`
- **Commit:** `feat(magus): port four pstack principles with the MIT notice`

### Task 9: Port the other five principle files
- **Scope:** M (5 new files)
- **Depends on:** Task 8
- **Read first:** the pstack leaves listed below; `skills/magus/references/principles/boundary-discipline.md` (the format)
- **Files:** `skills/magus/references/principles/test-behavior-not-implementation.md`, `minimize-reader-load.md`, `encode-lessons-in-structure.md`, `laziness-protocol.md`, `prove-it-works.md`
- **Changes:** Apply Decision 13, as in Task 8. In `encode-lessons-in-structure.md`, start the body with the rule from its description: "When you write the same instruction a second time, or see a recurring correction, encode the rule as a lint, metadata flag, runtime check, or script instead of more text."
- **Acceptance criteria:**
  - [ ] Ten files exist in the folder (nine leaves and `LICENSE.md`).
  - [ ] Each leaf has the attribution line and no multi-agent terms.
- **Verify:** `ls skills/magus/references/principles/ | wc -l` → `10`; `grep -L "Lauren Tan" skills/magus/references/principles/*.md` → no output; `grep -liE "subagent|swarm|worker|unattended|fan.?out" skills/magus/references/principles/` → no output; `validate.sh` → `ok`
- **Commit:** `feat(magus): port five more pstack principles`

### Task 10: Principle index and rules in magus
- **Scope:** S (1 file)
- **Depends on:** Tasks 3, 6, 8, 9
- **Read first:** `skills/magus/SKILL.md`, Decision 10
- **Files:** `skills/magus/SKILL.md`
- **Changes:**
  - Add a `## Principles` section after the Skill index. Use this intro: "Read a principle's file before you cite it. Cite principles in this form, with names exactly as below." Then add this table:

    | Principle | Apply when | File |
    |---|---|---|
    | Boundary Discipline | Wiring validation, error handling, or adapters at a system edge | `references/principles/boundary-discipline.md` |
    | Type System Discipline | Designing types or a signature in a typed language | `references/principles/type-system-discipline.md` |
    | Subtract Before You Add | Sequencing an addition, refactor, or rewrite | `references/principles/subtract-before-you-add.md` |
    | Migrate Callers Then Delete Legacy APIs | Introducing a new internal API while old callers exist | `references/principles/migrate-callers-then-delete-legacy-apis.md` |
    | Test Behavior, Not Implementation | Writing, changing, or keeping a test | `references/principles/test-behavior-not-implementation.md` |
    | Minimize Reader Load | Shaping or reviewing code that is hard to trace | `references/principles/minimize-reader-load.md` |
    | Encode Lessons in Structure | Writing the same instruction twice, or seeing a recurring correction | `references/principles/encode-lessons-in-structure.md` |
    | Laziness Protocol | Sizing a diff, or tempted to add an abstraction or layer | `references/principles/laziness-protocol.md` |
    | Prove It Works | Before you call a task done | `references/principles/prove-it-works.md` |

  - Append to rule 5: "This rule is the floor. Principles: Prove It Works."
  - Append to rule 8: "This rule is the floor. Principles: Laziness Protocol."
  - Add rule 9: "**Name your principles.** Give each non-trivial decision a principles line. The line names each principle from the index that changed the decision, separated by semicolons, or says none." Do not write the literal citation form in this rule.
  - Replace the line-58 sentence "Phase commands are user-invoked; recommend the command when the user should steer the phase switch, or invoke the spine skills directly when continuing in-turn." with "Phase commands are user-invoked. Recommend the phase command, and do not run a phase's skills in its place."
  - In the "One file, obvious approach" row, the command cell becomes "make it (Principles: Laziness Protocol; Prove It Works.), then `/tidy`, `/test`, `/review`".
  - Add a Red Flag: "A design decision without a principles line."
  - Add a Verification item: "- [ ] Each non-trivial decision has a principles line, or says none."
- **Acceptance criteria:**
  - [ ] The index has nine rows, and each file exists.
  - [ ] The bypass is gone, and rule 9 exists.
  - [ ] `magus` stays model-invocable and under 500 lines.
- **Verify:** `grep -c "^| .* | \`references/principles/" skills/magus/SKILL.md` → `9`; `grep -n "spine skills directly" skills/magus/SKILL.md` → no output; `grep -c "disable-model-invocation" skills/magus/SKILL.md` → `0`; `wc -l < skills/magus/SKILL.md` → under 500; `validate.sh` → `ok`
- **Commit:** `feat(magus): principle index, floor rules, rule 9, and no in-turn bypass`

### Task 11: Tidy cites its principles
- **Scope:** S (1 source file, plus generated wrappers)
- **Depends on:** Tasks 5, 10
- **Read first:** `commands-source/tidy.toml`, the `magus` Principles index
- **Files:** `commands-source/tidy.toml`
- **Changes:**
  - Append citations to these step lines:
    - `prune-dead-code`: `Principles: Subtract Before You Add; Migrate Callers Then Delete Legacy APIs.`
    - `tighten-boundaries-and-types`: `Principles: Boundary Discipline; Type System Discipline.`
    - `code-simplification`: `Principles: Minimize Reader Load.`
    - `trim-test-bloat`: `Principles: Test Behavior, Not Implementation; Migrate Callers Then Delete Legacy APIs.`
    - `no-prose`: `Principles: Encode Lessons in Structure.`
    - `encode-guardrails`: `Principles: Encode Lessons in Structure.`
  - The report line becomes "Report a concise summary of what changed, and the principles that changed a decision, or none. Next: `/test` (if `/test` or `/review` later alters code, restart Refine at `/tidy`)."
  - Run `bash scripts/sync-commands.sh`.
- **Acceptance criteria:**
  - [ ] `tidy.toml` names all seven Tidy principles.
  - [ ] `build`, `test`, `review`, and `ship` name none of the nine.
- **Verify:** `for p in "Subtract Before You Add" "Migrate Callers Then Delete Legacy APIs" "Boundary Discipline" "Type System Discipline" "Minimize Reader Load" "Test Behavior, Not Implementation" "Encode Lessons in Structure"; do grep -qF "$p" commands-source/tidy.toml || echo "missing $p"; done` → no output; `grep -lE "Principles:" commands-source/{build,test,review,ship}.toml` → no output; `bash scripts/sync-commands.sh --check` → exit 0; `validate.sh` → `ok`
- **Commit:** `feat(tidy): cite the principles each step applies`

### Task 12: Resolve check in validate.sh
- **Scope:** S (1 file)
- **Depends on:** Tasks 10, 11
- **Read first:** `scripts/validate.sh:157-200` (the Python check style), the `magus` Principles index
- **Files:** `scripts/validate.sh`
- **Changes:** Add a Python check that prints one failure line per problem. Follow the style at `:157-200`.
  1. Parse the `## Principles` table in `skills/magus/SKILL.md`, using rows that match `` | name | condition | `references/principles/<file>.md` | ``.
  2. Fail if a listed file is missing under `skills/magus/`.
  3. Fail if a `.md` file in `skills/magus/references/principles/` (other than `LICENSE.md`) is not listed.
  4. Fail if a leaf lacks "Lauren Tan".
  5. In `skills/magus/SKILL.md` and `commands-source/*.toml`, find each `Principles: ([^.\n]+)\.`, and split the match on `;`. Fail on each name (after trimming) that is not in the index and is not `none`. The message names the file and the name.
- **Acceptance criteria:**
  - [ ] The check passes on the repo.
  - [ ] A broken name fails, and the message names it.
  - [ ] Restoring the name passes.
- **Verify:**
  - `validate.sh` → `ok`
  - `sed -i 's/Principles: Boundary Discipline;/Principles: Boundary Disciplin;/' commands-source/tidy.toml && LANG=C.UTF-8 bash scripts/validate.sh; git checkout commands-source/tidy.toml` → the output names `Boundary Disciplin` and exits non-zero
  - `validate.sh` again → `ok`
- **Commit:** `feat(validate): every cited principle must resolve to a file`

### Checkpoint C: After Tasks 8-12
- [ ] `validate.sh` prints `ok`
- [ ] Acceptance checks 7-14 pass

### Task 13: Manifests: /ideate and version 0.3.0
- **Scope:** M (6 files, one-line edits)
- **Depends on:** Task 6
- **Read first:** each file below
- **Files:** `package.json`, `plugin.json`, `.antigravity-plugin/plugin.json`, `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`, `.cursor-plugin/plugin.json`
- **Changes:**
  - Every `version` becomes `0.3.0`.
  - Every description's `(/spec /plan ...)` becomes `(/ideate /spec /plan /build /tidy /test /review /ship)`.
  - Add `"ideate"` before `"spec"` in each `keywords` list that names the phases.
- **Acceptance criteria:**
  - [ ] All versions are `0.3.0`.
  - [ ] Each description names `/ideate`.
- **Verify:** `grep -rhoE '"version": "[0-9.]+"' package.json plugin.json .antigravity-plugin .claude-plugin .cursor-plugin | sort -u` → only `"version": "0.3.0"`; `grep -L "/ideate" package.json plugin.json .antigravity-plugin/plugin.json .claude-plugin/plugin.json .claude-plugin/marketplace.json .cursor-plugin/plugin.json` → no output; `validate.sh` → `ok`
- **Commit:** `chore: 0.3.0 with /ideate in the manifests`

### Checkpoint D: Done
- [ ] All acceptance checks below pass, or the notes say why one could not run

## Acceptance checks

1. `LANG=C.UTF-8 bash scripts/validate.sh` → prints `ok: 25 skills, ...` and exits 0.
2. `bash scripts/sync-commands.sh --check` → exits 0.
3. `ls commands-source | wc -l` → `8`; `grep -F '`/ideate' README.md` → at least one line.
4. `for f in commands-source/*.toml; do for k in Input Output Stop; do grep -q "^$k:" "$f" || echo "$f: no $k"; done; grep -qF '`magus`' "$f" || echo "$f: no magus pointer"; done` → no output.
5. `grep -n "spine skills directly" skills/magus/SKILL.md` → no output.
6. `grep -cE "\| (trim-test-bloat|unslop|no-prose|encode-guardrails|collect-seed|plant-seed) \|" skills/magus/SKILL.md` → `0` (no trigger rows for skills a phase command owns). `grep -c "when tests were added" commands-source/tidy.toml` → `1`.
7. `ls skills/magus/references/principles/ | wc -l` → `10`; `grep -L "Lauren Tan" skills/magus/references/principles/*.md` → no output.
8. `grep -rliE "subagent|swarm|worker|unattended|fan.?out" skills/magus/references/principles/` → no output.
9. `grep -c "^| .* | \`references/principles/" skills/magus/SKILL.md` → `9`.
10. Task 11's Verify loop → no output, and `grep -lE "Principles:" commands-source/{build,test,review,ship}.toml` → no output.
11. `grep -nE "This rule is the floor\. Principles: (Prove It Works|Laziness Protocol)\." skills/magus/SKILL.md` → two lines; `grep -c "Name your principles" skills/magus/SKILL.md` → `1`; `grep -c "without a principles line" skills/magus/SKILL.md` → `1`; `grep -c "Principles: Laziness Protocol; Prove It Works." skills/magus/SKILL.md` → `1`.
12. Task 12's broken-name proof → fails and names `Boundary Disciplin`; after the restore, check 1 passes.
13. `grep -c "disable-model-invocation" skills/magus/SKILL.md` → `0`; `wc -l < skills/magus/SKILL.md` → under 500.
14. `git diff --stat origin/main -- skills/ | grep -v "skills/magus/"` → only `skills/quiz/SKILL.md`, `skills/buy-in-doc/SKILL.md`, and the summary line. `grep -rlE "Principles: " skills --include=SKILL.md | grep -v magus` → no output.
15. Manual, in one harness:
    - `/tidy` on a small diff reports a principles list, or none.
    - Ask `magus` about a one-file change. It recommends a phase command, and it does not run the Tidy skills in-turn.
    - Ask for `prune-dead-code` by itself. Its output names no principle.
16. Manual, in OpenCode with the plugin from this branch:
    - `/ideate` writes `docs/seeds/<idea-name>.md` in a repo without `docs/seeds/`.
    - `/spec` writes `docs/spec-<slug>.md`.
    - `/plan` writes `docs/plan-<slug>.md`.
    - An attempt by the Plan agent to edit `README.md` is still denied.
    - `grep -rniE "plans?[a-z ]* live in .*agent-pages" README.md CONTRIBUTING.md docs skills opencode-plugin | grep -v principle-wiring` → no output.
