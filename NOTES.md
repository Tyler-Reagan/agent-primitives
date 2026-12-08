# Notes from use

A rolling window of feedback on these components from real tasks. Newest first. Each entry ends
with what it led to: **patched** (where), **watching**, or **idea**. Prune entries once they have
been acted on; git history keeps them. When the same rub shows up twice, move it to Recurring.

## Recurring

*(nothing yet)*

## Ideas

*(nothing yet)*

## Recent

- **2026-12-05, portfolio redesign prompts for Juice (inspiration board → 4 directions → tuned
  refine → 2 inner pages; $2.89 of $10.26).** The run engineered the briefs, ran them over the Juice
  MCP and stopped before the port. What worked: collecting inspiration as a board with a drafted
  taste statement the user accepted in one line; a slider tuner page whose values box the user
  pasted back as the spec (round 1b got exactly that sky); `reference_ids` on the pick kept
  `/resume` and `/projects` in one look. Rubs:
  - The Plan edit rule `**/opencode-pages/**` never matches: in-workspace paths are checked
    relative (`opencode-pages/...`) and `*` already crosses `/`. Pages fell back to
    `~/.opencode/plan/`, where neither the pane nor browse (`file:` blocked) can open them →
    **patched** (`~/.config/opencode/opencode.json`, `README.md`, `skills/pathfinder/SKILL.md`:
    `opencode-pages/*` + `*/opencode-pages/*`, verified with `opencode debug agents`). Traced
    `deny browser *` + `deny skill browser`: present on every agent from built-in `opencode.browser`
    when no desktop browser pane is attached (normal in CLI/TUI).
  - Workaround that held: `python3 -m http.server --bind 127.0.0.1` over the folder, then browse
    on localhost; the same server let Code Mode `fetch` images into data URLs (it has no file
    access) → **patched** (documented as the TUI/CLI preview and asset fallback in
    `skills/pathfinder/SKILL.md`, `references/techniques.md`, and `skills/quiz/SKILL.md`).
  - I captured a screenshot to a temp dir and never copied it, so brief C got a loading-bar
    image; the builder caught and logged it → **watching** (verify every referenced asset exists
    before a build starts).
  - Juice with `count: 2` + `reference_ids` returned two near-identical variants; `count: 1` is
    enough for a refine → **idea** (Juice skill or plan default).
  - Juice invented content in 3 of 4 open briefs (a fake email, made-up projects, a "Designed by
    Thariq" credit) despite "invent nothing else"; the closed-world refine and inner-page briefs
    came back clean → **watching**.

- **2026-12-04, `@pathfinder` ran the Claude Code variant instead of this one (a bug report, then a
  plan and build).** This skill carried `opencode/autoinvoke: false`, so it was missing from the
  model's skill list (`SkillInstructions.load` filters on it). The `@` popup lists it and a picked
  mention injects it, but typed text injects nothing, so the agent grepped the disk and found the
  `pathfinder-cc` plugin's SKILL.md instead. Smaller rubs found on the way:
  - The Markdown plan can't be shown in the browser pane (hidden folder outside the workspace).
    Settled: embed its Route and decisions in the decisions-first page, keep the plan in place.
  - The repo paths in the docs still said `~/Projects/`; it lives in `~/src/github.com/` now. The
    `html-effectiveness` clone under `~/Projects/reference-repos` exists nowhere on this machine and
    is left as written.
  - Entry was wordy; the title and Route now come first and decisions go through `question`.

  Led to: **patched** (`pathfinder` 0.4.0: kept `autoinvoke: false` on purpose so it never starts
  unprompted; removed the `pathfinder-cc` plugin from this machine instead; harness guard at the top of
  the OpenCode and `agy` variants, prerequisite check, plan-preview rule, paths; repo README).
  The `pathfinder-cc` source stays in `claude-components`, uninstalled. Also **watching**: in a
  fresh session on a Claude model, `@pathfinder <task>` picked from the popup should load this skill
  and print its entry line; typed text alone loads nothing and may still wander to another variant.

- **2026-12-01, V2 compatibility review of `pathfinder` 0.2.0 and `quiz` 0.1.0 (no run; a reading
  pass over docs and source, then a plan).** Checked every harness claim the skills make against
  the V2 docs and `anomalyco/opencode` `dev` (2.4.3), plus this session's own tool catalog. What the
  pass found:
  - Three things the skills lean on are off by default: `todowrite` is experimental (the TUI may
    not render it), session search needs the `sqlite_fts` flag, and Code Mode `agent(prompt,
    {model})` needs `codemode_agents`. The `subagent` tool's `model` field is the reliable route.
    Later the same day: `codemode_agents` isn't opt-in-only, so `experimental.codemode_agents: true`
    turned `agent()` and `llm()` on live (no `agents.start()` in this release). Build now prefers
    `agent()` so the script runs the checks → **patched** (`pathfinder` Build).
  - Model routing removed from Build: no plan-named model, effort, retries or report schema; the
    builder inherits the session's model. Tyler wants to explore dedicated agent routing options on
    their own, so using Pathfinder for that, and before routing has been explored, was unnecessary
    complexity and risk → **patched** (`pathfinder` Build, `parallel-build.md`; reverses plan D3).
  - `explore` **can** run shell; its prompt asks it to behave read-only, the harness only blocks
    its edit tools. The "paste the diff because it can't run shell" workaround was wrong.
  - Built-in `/review` runs in the current session with the session's agent, so it can edit; V1 ran
    it as a subtask. That is acceptable here, so the interim `explore` reviewer and issue #1 are
    dropped rather than replaced with a custom command.
  - `/goal`'s judge does accept only evidence (tool output, file contents, command output), so the
    skill's claim held, but it runs on the session's own model and pauses after 3 stalled rounds.
  - `/diff` in the TUI is a git viewer with `d` for scope and `m` to mark reviewed, and no comments.
  - The desktop browser pane refuses files outside the workspace and inside hidden folders, so the
    pages both skills wrote to `~/.opencode/plan/` could never have been shown. Pages move to
    `opencode-pages/`.
  - Thariq's HTML gallery is worth having as a reference but not worth a config `references` entry:
    a one-line pointer in `techniques.md` costs nothing until a page is made. Markdown copies of its
    pages would teach nothing HTML-specific.

  Led to: **patched** (`pathfinder` 0.3.0: session title + plan Route instead of a todo list, plan
  files instead of session search, `/deslop` and `/review` in Inspect, pages in `opencode-pages/`;
  `quiz` 0.2.0: report location; `commands/deslop.md` new, adapted from OpenCode's `rmslop`;
  repo README: install steps). Also **watching**: no plugin yet. A plugin's only uncovered feature
  is pinned instructions that survive compaction (`instructions.entry.put`); everything else is
  held by the plan file, the Plan agent and symlinks. If a long run is compacted and then drifts
  from its plan, that marker is the first plugin worth writing, and nothing else.

- **2026-12-01, hermes-components pivot: Hermes → always-on assistant, coding workflow moved here
  (first full OpenCode run).** Survey was two parallel `explore` subagents (Hermes's intended use
  plus the live setup; every component classified), which turned up what the prompt didn't name:
  `pathfinder` live in 7 platform toolsets, `research/` referenced from this repo, and a recorded
  "attended only" want the pivot reversed. One `question` form of five settled the whole scope;
  every decision went to its recommended option. A fresh `general` builder ran the plan in about
  5 minutes with all acceptance checks passing and its deviations logged; the independent
  `explore` review found two small doc errors, fixed before the push.
  - Gateway restart and the pushing `sync-skills` were held for Inspect and done on Tyler's OK;
    keeping the outward steps out of the builder worked → **watching**.
  - Tyler wants the quiz as its own skill he runs himself, outside any flow → **patched**
    (`skills/quiz/`, new; `pathfinder` 0.2.0 no longer offers it). This supersedes the inherited
    "automatic quiz on completion" idea below.

## Inherited from hermes-components (Hermes era, to 2026-11-30)

Moved here on 2026-12-01 when coding left Hermes. Skill names in these entries are the Hermes
ones (`pathfinder`, `pane-agent-orchestration`, `unknowns`, …); the Hermes copies are archived and
git history in hermes-components keeps them.

Not exercised yet: the quiz before merge (declined on the portfolio redesign, and again on the pathfinder-cc port).

### Ideas

- **Assumption register:** a tool the agent calls to log an assumption as it goes, with the list
  shown at the end of the task. Thariq built this as a Claude Code mod.
- **Worker profile for Hermes panes:** a stripped Hermes profile (no memory, no self-improvement
  review, no cron/computer_use) for workers, so a brief isn't the only thing stopping them
  from editing Tyler's skills.
- **Automatic quiz on completion** *(superseded 2026-12-01: the quiz is a standalone skill Tyler
  runs himself, `skills/quiz/`)*: the change quiz offered when a task finishes, without asking.
  Leads, untested: Hermes's `/goal` judge already decides after each turn whether a goal is done;
  Jev could make the same cheap check.

### Recent

- **2026-11-30, jev-routing port → adopt jev-model-router instead (no PR; #39–#41 closed).**
  Survey changed the task. Two headless probes settled the open question in minutes (a
  `turn.step` rewrite moves the main session's model; `$.session.usage` exposes 5h/7d quota),
  and a delegated prior-art search found six public Jev routers for Claude Code. One of them
  (davila7's jev-model-router) already did the job with safer defaults, so the run ended as
  "install it" and no code was written. A delegated audit then listed its four send paths for
  the work machine.
  - The prior-art search came after the probes, the capability map and the first interview
    form; run first, it would have saved most of the Survey → **idea** (Survey: search for
    existing implementations before probing or charting a build).
  - The main session built a throwaway HTML page itself without loading `claude-design`, and
    side-panel rendering was misjudged as broken → **patched** (`claude-design`: delegate
    throwaway pages, judge them inline).
  - General preferences had crept into the `pathfinder` skill → **patched** (streamlined to
    0.2.1; delegated).
  - Subagent research reports included unverified claims (star counts, an arXiv paper);
    spot-checking the claims the decision rested on was cheap and held up → **watching**.

- **2026-11-30, pathfinder-hermes dogfood: jev-manager → pathfinder-cc (PR #42, draft).**
  First end-to-end run with the plugin enabled, on a real port. The loop held: run log + run map,
  the per-turn reminder, resume across two async subagent interrupts (builder + reviewer), the
  interview with clarify-timeout pause/restore, and offer/skip-by-default all worked as designed.
  Build went to a fresh builder from the plan alone; Inspect ran rule checks then an independent
  reviewer, which caught a real bug (a stale `.cursor-plugin` manifest still pointing at the
  renamed plugin).
  - Writing the plan body with a full-file write raced the plugin's live front-matter append
    ("modified since last read" + a clobber risk) → **patched** (`pathfinder` skill: write the
    body with `patch`, or re-read first).
  - The builder ran on `option: claude` and burned the Claude 5-hour subscription, dying at ~85%
    and forcing a local finish on DeepSeek → **watching** (Build should pick a builder model off
    the rate-limited subscription, or the attended agent finishes on failure).
  - The reminder + pending-offer line re-inject every turn while an offer is open (D5, by design);
    token cost real but acceptable → **watching**.
  - The quiz was declined a second time → **watching** (feeds the "automatic quiz on completion"
    idea).

- **2026-11-29, portfolio redesign: unknowns → plan → Herdr multi-agent build (PR #7, shipped).**
  The loop's first full run: HTML directions and hero studies → decisions-first plan (D1–D7) →
  hand-written kickoff → Hermes lead (Opus) in Herdr with routed workers (A, B1 Claude Code
  Opus; B2 Hermes DeepSeek V4 Pro at $0.09; C reviewer Hermes Sonnet) → review 21/0/2 → two
  rounds of Tyler's taste calls → merge. It ran 78 min, about 45 of them stalled. The spec held: the
  builders' notes logged their deviations and C caught the real ones (duplicate CTAs, misaligned
  columns, a wrong "Newest" label).
  - The Hermes terminal tool's shell isn't a child of the Herdr pane, so `HERDR_*` never reach it
    and `env_passthrough` can't help. Explicit pane IDs work → **patched**
    (`pane-agent-orchestration` step 1). The lead and I lost ~10 min to this.
  - The kickoff's Claude Code allowlist had no read-only shell, so A and B1 blocked at the first
    `cat` and sat for ~45 min until Tyler picked auto mode → **patched**
    (`pane-agent-orchestration` pre-flight).
  - The watchdog only read `agent list`, so it never flagged the stall: the lead was idle
    waiting on Tyler, which isn't `blocked` → **patched** (`pane-agent-orchestration`
    `references/step-away-watchdog.md`: tail every pane, the lead's included).
  - Hermes's background self-improvement review edited `dogfood` inside the reviewer's
    session despite the brief. Tyler kept the change → **idea** (worker profile).
  - There was no "Tyler looks" checkpoint before the review, so taste calls came after it and
    cost two extra rounds → **patched** (`pane-agent-orchestration` step 8).
  - The test browser timed out on every call because ~10 stale tabs had left the working tab
    backgrounded → **patched** (`dogfood` browser recipes).
  - Driving the lead with computer control was clumsy. `herdr pane run` from outside the
    pane was the clean pilot channel → **watching**.

- **2026-11-29, agent-setup audit (blindspot pass, HTML map, interview).** The three worked
  together. `clarify` blocks before a `::preview` renders → **patched** (`unknowns`: end the turn
  on the preview). Stale memory notes nearly made a question unfair → **patched** (`unknowns`:
  check facts live). Archiving `CuaDriver.app` broke `computer_use`, caught only by re-testing
  afterwards → **patched** (`agent-setup-audit` pitfalls). Symlinking skills in hid them from the
  curator → **patched** (`agent-setup-audit`, `AGENTS.md`).
