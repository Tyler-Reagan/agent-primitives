---
pathfinder:
  status: ended
  task: "Refine pathfinder and quiz for maximum compatibility with OpenCode V2's native features"
---

# Skills: V2 compatibility pass

The 2026-12-01 review of `skills/pathfinder` (0.2.0) and `skills/quiz` (0.1.0) against OpenCode V2
(v2.4.x) found behavior the skills claim that the harness doesn't provide, three features they
depend on that are off by default, and two places where the harness does more than the skills use.
This plan fixes the text, adds one command, and records what was verified so it isn't re-litigated.

Every claim below was checked against the V2 docs, the `anomalyco/opencode` source (`dev`, 2.4.3),
or this session's tool catalog. Sources are in the NOTES entry this plan adds.

## Decisions

| # | Decision | Recommended | Alternatives | Why | Settled by |
|---|---|---|---|---|---|
| D1 | Run map | Session title `Pathfinder · <task>` (via Code Mode `opencode.session.rename`) + a **Route** checklist in the plan file | Enable `experimental.todo`; keep todo only | `todowrite` is experimental and off by default; TUI rendering unverified. Both parts of this choice work on any install and survive a compaction (plan file) | Tyler, 2026-12-01 |
| D2 | Resume | List `~/.opencode/plan/*.md`, newest timestamp with `status: on` | `opencode.session.search` | Session search only exists when the `sqlite_fts` flag is on; not in this session's catalog | Tyler |
| D3 | Builder model | `subagent` tool's `model` field (`provider/model#variant`) | Code Mode `agent(prompt, {model})` (flag-gated `codemode_agents`), `ctx.session.switchModel` | The `subagent` input documents the field; `agent()` was absent from this session | Tyler |
| D4 | Independent review | Built-in `/review` (current session) + rule-based checks + `/diff`. Drop the interim `explore` reviewer and issue #1 | Reviewer subagent; replacing `/review` with a custom command | `/review` reads whole files, bugs-first, "be certain"; Tyler accepts that it can edit; a fresh context is less important than a review of final code. Replacing the built-in adds risk for no benefit | Tyler |
| D5 | Slop pass | New command `commands/deslop.md`, a near-copy of OpenCode's own `rmslop`, run in the current session, between build and checks | Subagent run; a `simplify`-style repo skill | The gaps Tyler sees in `simplify` are what `rmslop` already targets. OpenCode's command is the base; only duplication and sharper comment criteria are added | Tyler |
| D6 | Pages location | `<workspace>/opencode-pages/`, gitignored globally | `~/.opencode/plan/`; `docs/`; `pages/` | The browser pane fails on files outside the workspace or inside hidden folders; `pages/` and `docs/` collide with frameworks/normal use | Tyler |
| D7 | HTML usage | Choose by the moment: HTML for side-by-side options, rendered design, motion, interaction, exportable editors; Markdown + Mermaid/SVG in the file panel for structure and reports; chat otherwise. Decisions-first view once a plan has ~3+ decisions. The HTML view is never required | Always an HTML plan view; HTML only from named techniques | Tyler's dry run needed no pages and that was correct; OpenCode's system prompt has no format bias | Tyler |
| D8 | HTML references | Plain clone of `ThariqS/html-effectiveness` (Apache-2.0, 31 pages) at `~/Projects/reference-repos/html-effectiveness`; one pointer line where pages get made | Config `references` entry; fork; Markdown conversions of the pages | The pointer costs tokens only when a page is being made; a `references` entry bills every step. Markdown copies would teach nothing HTML-specific and drift | Tyler |
| D9 | Plugin | No plugin. Add a NOTES watch item for drift after compaction | Plugin now, for a pinned run marker | Everything else a plugin offers (state, edit blocking, loading) is already covered by the plan file, the Plan agent and symlinks. Only compaction-proof instructions are uncovered, and drift is unobserved | Tyler |
| D10 | Install | Skills via the config `skills` array (already working); `commands/deslop.md` symlinked into `~/.config/opencode/commands/`; README documents both plus the gitignore and Plan-edit rule | Loader plugin; inline JSON | Agents/commands can't be discovered from a config path; a symlink is one line to install and update | Tyler |
| D11 | Quiz report | HTML in `<workspace>/opencode-pages/`, same rules as D6/D7 | Markdown in the file panel | It is the one artifact that is always a page | Tyler |
| D12 | Pathfinder version | 0.3.0; quiz 0.2.0 | — | Behavior changes in both | Implied |

## Work

### 1. `skills/pathfinder/SKILL.md`

- **Front matter:** `version: "0.3.0"`.
- **Flow block (L23–32):** `Inspect` loses "an independent review" as a separate stage; it reads
  `checks · /deslop · your /diff · /review`. Add `Deslop` as the first Inspect step so the order is
  visible in the map.
- **Legibility → "Where we are" (L46–48):** replace the `todo` rule with: set the session title
  once at entry and again only when the run's shape changes —
  `opencode.session.rename({ title: "Pathfinder · <task>" })` — short enough for `/sessions`; the
  **Route** checklist in the plan file is the map, updated in place. No status lines in chat.
- **Resume (L69–71):** replace "or find it with session search" with: list `~/.opencode/plan/*.md`,
  take the newest by filename timestamp with `status: on`; rebuild the Route and say where the run
  is. Mention `opencode.session.search` only as a fallback *if* the tool is listed.
- **Plan contract (L88–91):** add **Route** as a required section (stage · technique, the order the
  run intends). Change "An HTML view leads with the decisions" to: a decisions-first page in
  `opencode-pages/` is worth making once the plan has roughly three or more decisions; otherwise
  the Markdown plan alone.
- **HTML bullet (L78–80):** pages go to `<workspace>/opencode-pages/` (created if missing; the
  folder is gitignored globally). Show with `browser.tabs.open({ path })` in the desktop app;
  elsewhere give the absolute path once. The pane refuses files outside the workspace and inside
  hidden folders, so `<plan>`-adjacent HTML in `~/.opencode/plan/` is not an option. Verify a page
  renders before asking for a reaction.
- **Build (L99–106):** "When the model differs from the session's, start the builder with the
  `subagent` tool's `model` field (`provider/model#variant`)". Delete the Code Mode `agent()` route.
- **Inspect (L113–124):** rewrite as:
  1. Rule-based checks: lint, build, tests, the plan's acceptance checks. Run them yourself.
  2. `/deslop` on the change, then re-run the checks it could have broken.
  3. Offer `/diff` (git viewer: `d` for All/Committed/Uncommitted/Last turn, `m` marks reviewed).
     Note that the TUI diff has no commenting: taste calls go back in chat.
  4. `/review` for the independent read, with the plan path and the notes path in the same message
     so it checks the decisions, not only the code. `/review` runs in this session and **can edit**;
     if a run needs it read-only, run it before switching off Plan.
  5. Report findings together with the notes' deviations.
- **`/goal` (L108–109):** keep, and correct the detail: the judge runs on the session's own model,
  accepts only tool output, file contents and command output as evidence, and pauses after 3 stalled
  rounds, after 50 rounds, or on Esc.
- **Rules (L136–138):** `/goal`, `/diff` and `/review` are now verified native commands; keep the
  convention of naming harness vs. command vs. text-only.
- **Gotchas:** replace the two stale items (browser-pane uncertainty, "no run map pane") with:
  - The browser pane cannot open files outside the workspace or inside hidden folders; that is why
    pages live in `opencode-pages/` and plans stay in `~/.opencode/plan/`.
  - `todowrite` is experimental and off by default, and session search needs the `sqlite_fts` flag;
    neither can be assumed. The session title and the plan's Route are the map.
  - `/review` can edit; see Inspect.
  - `explore` can run shell: it cannot edit through the edit tools, but it is not a sandbox.

### 2. `skills/pathfinder/README.md`

- Intro (L6–9): build runs in a fresh `general` context; the review is the built-in `/review` in the
  current session, after the rule-based checks, `/deslop` and your `/diff` look.
- Flow diagram: Inspect block becomes `checks → /deslop → /diff (your taste calls) → /review`;
  remove "interim: read-only explore subagent … issue #1"; the bottom line becomes
  `session title + plan Route = where the run is`.
- "What holds each part" table: row 3 Build — model via `subagent`'s `model`; row 4 Inspect —
  checks + `/deslop` (text/command), `/diff` (you), `/review` (harness command, in-session).
- Known gaps: delete the reviewer gap and the session-search gap; add the TUI diff has no comments,
  and `todowrite` is opt-in (the reason for D1).
- Files table: add `commands/deslop.md` under the repo, not the skill.

### 3. `skills/pathfinder/references/techniques.md`

- New short section at the top, **Making pages** (the only place the rules are written):
  - Format first: HTML for side-by-side options, rendered design/tokens, motion, interaction,
    exportable editors; Markdown + Mermaid or SVG (file panel renders both) for structure, flows,
    reports and plans; chat otherwise.
  - Before writing HTML, open the matching example in
    `~/Projects/reference-repos/html-effectiveness` (categories in its `index.html`,
    `unknowns/index.html`); copy structure, not its ivory/clay look. One index, one or two pages.
  - Write pages to `<workspace>/opencode-pages/`; open with `browser.tabs.open({ path })`.
- "Plan, decisions first" (L32): `Use when` becomes "Plan with ~3+ decisions, to end Chart";
  OpenCode column: "Markdown plan is the contract; a decisions-first page is optional".
- L15, L17, L29, L30, L44, L45: replace "beside the plan" with `opencode-pages/` where a file is
  named; no other rewording.

### 4. `skills/pathfinder/references/parallel-build.md`

- Item 6: several `subagent` calls in one response, each with the `model` field when the plan names
  one; drop Code Mode `agent()`.

### 5. `skills/quiz/SKILL.md`

- `version: "0.2.0"`.
- Step 2 report path: `<workspace>/opencode-pages/YYYY-MM-DD_HHMMSS-quiz-<slug>.html`. Keep reading
  Pathfinder plans from `~/.opencode/plan/`.
- Step 2: one line — before writing the page, open `unknowns/11` in
  `~/Projects/reference-repos/html-effectiveness` for the quiz-page shape; write to
  `opencode-pages/`; show with `browser.tabs.open({ path })`.
- Everything else stands (grading, retest, "never start it yourself").

### 6. `commands/deslop.md` (new)

```md
---
description: Remove AI code slop
---

Check the diff against $ARGUMENTS (default: the merge-base with the default branch, plus
uncommitted changes), and remove all AI generated slop introduced in this change.

This includes:

- Duplication the change introduced
- Extra comments that a human wouldn't add or is inconsistent with the rest of the file: ones that
  restate the code, narrate the edit ("now we...", "added for..."), or describe the task rather
  than the code. Keep only comments that record a why the code can't show
- Docstrings that only repeat a signature, and banner or section-divider comments
- Extra defensive checks or try/catch blocks that are abnormal for that area of the codebase (especially if called by trusted / validated codepaths)
- Casts to any to get around type issues
- Any other style that is inconsistent with the file
- Unnecessary emoji usage

Report at the end with only a 1-3 sentence summary of what you changed
```

Not to be added: the "neither pass can change behavior or public interfaces" rule, a "say why you
left it" report, a mandated typecheck run, or `agent`/`subagent` front matter. Those were considered
and dropped (D5) to stay close to OpenCode's version.

### 7. `README.md`

- Table: add `commands/deslop.md` — "Slop pass on a diff: OpenCode's own `rmslop` command, adapted
  to any repo and run as `/deslop`". Update the pathfinder row (0.3.0: V2-native run map, built-in
  `/review`, `/deslop`, pages in `opencode-pages/`).
- Install: keep the skills array; add:
  - commands: `ln -sf ~/src/github.com/opencode-components/commands/deslop.md ~/.config/opencode/commands/deslop.md`
  - `~/.config/git/ignore` gets `opencode-pages/` (once, so no repo's `.gitignore` is touched)
  - Plan agent needs write access to pages: under `agents.plan.permissions`
    `{ "action": "edit", "resource": "**/opencode-pages/**", "effect": "allow" }`
  - gallery: `git clone https://github.com/ThariqS/html-effectiveness ~/Projects/reference-repos/html-effectiveness`
- Note that no agents are shipped yet, so nothing is symlinked into `agents/`.

### 8. `NOTES.md`

One entry at the top of **Recent**, in the file's format: what the review found (the three off-by-
default features, `explore` can shell, `/review` in-session and can edit, `/goal` judge accepts only
evidence — confirmed, `browser.tabs.open` refuses hidden/outside paths), what it led to (**patched**
pathfinder 0.3.0 / quiz 0.2.0 / `commands/deslop.md`), and the plugin decision as **watching**
("if a run is compacted and then drifts, pin the run marker from a plugin — that is the only
uncovered feature"). Move "automatic quiz on completion" nothing — already superseded.

### 9. Housekeeping

- Clone the gallery (D8). No fork; upstream is unmaintained and we add nothing to it.
- Leave the repo's three unpushed commits alone; this work becomes a fourth.

## Verification

- `grep -rn "todo list\|session search\|agent(prompt\|issue #1\|~/.opencode/plan/.*html" skills/`
  returns nothing.
- `grep -rn "opencode-pages" skills/ commands/ README.md` finds every page-writing step.
- Fresh OpenCode session: `@pathfinder` and `@quiz` load; neither appears in the model's skill list.
- `/deslop` appears in `/` after the symlink, and runs `git diff` against a scratch branch.
- A page written to `<workspace>/opencode-pages/` opens in the desktop pane; a page in
  `~/.opencode/plan/` does not (reproduce once, then stop relying on it).
- Plan agent can write a page and a quiz report (permission rule above) and still cannot touch code.
- `/diff` in the TUI: confirm whether it offers comments; adjust the one sentence in SKILL.md if it
  does.

## Open / unverified

- TUI diff commenting (above).
- Whether `sqlite_fts` and `codemode_agents` are on in release builds; irrelevant to the text now,
  which no longer relies on either.
- `opencode` is not on this shell's PATH, so every session-level check above needs a live TUI.

## End of run

Built and checked in `bbb3482`; the NOTES entry is written. Only the live-TUI checks in
Verification are outstanding (no `opencode` binary on this shell's PATH).
