# Research: where an attended developer's attention belongs (2026-11-29)

> Moved from hermes-components on 2026-12-01.
>
> **Cautions.** Thariq joined OpenAI on 2026-11-25. His loop is documented in detail only up to
> Jul–Sep 2026. The principles were reaffirmed on 2026-11-12; the stale and reversed points are
> listed below ("Stale or reversed"). If you find newer material from him, check it against that
> list. Don't rebuild MAGI's ideas (scores on questions, levels, confirm-or-escalate).

Session 4 research that led to dropping MAGI. Sources: about 30 AI Engineer talk transcripts
(ai.engineer/data), 25 Latent Space posts and wiki pages, and Thariq Shihipar's talks, posts and
podcasts. Evidence across the field is mostly vendor or lab anecdote; there are no controlled
studies. Raw extracts with exact quotes: `research/` (see "Files" below).

## Why MAGI was dropped

- **Jev was misused.** Scoring "which option is best?" on the agent's questions asks a System One
  model for deliberate design judgment. The thinking model writes the options and facts, so Jev's
  agreement is not independent, and scores moved with the wording (VERIFY.md, in hermes-components git history).
  Jev suits property questions ("does this need the user?", "is this task done?"). TypeSafe's
  own docs say the same: narrow typed questions, code in control.
- **Bitter lesson.** Most of MAGI (bars, split margins, reframes, reminders, held-back forms)
  was hand-built scaffolding to make the model ask well. Models are absorbing that.
- **It worked against the goal.** MAGI routed agreed decisions *away* from Tyler. Grilling
  is valuable because it makes him walk the branches himself.
- **Already covered:** Hermes ships `/plan`, `/goal`, `/review`, `clarify` and the optional
  `grill-me` skill. The catalog has `plan-mode`, `jev-judge` and `jev-approvals`.
- Last MAGI commit: `d7d3639` (code at `83802b0`), in hermes-components. Nothing was lost; it's all in git history.

## What the field says (AIE + Latent Space)

- **Broad agreement:** a human keeps deciding what to build and the hard-to-undo design choices.
  Nobody argues for reading every diff line by line forever.
- **Three camps:**
  - design first: Horthy, Nations, Pocock, Appleton;
  - harness and verification, with human review shrinking: Lopopolo, Osmani/Sonar, Voss;
  - understanding is permanent: Litt, "understand to participate".
- **Latent Space's editorial line** leans toward taking the human out of the loop ("Salty
  Lesson", go up a loop). Its counter-evidence is anecdotal but consistent: Cognition's no-review
  auto-merge decayed in about two weeks, and Cursor says video "is not a substitute for reviewing
  code".
- **Three findings that matter here:**
  1. Interviewing is being absorbed by models and harnesses, so don't build interrogation tooling.
  2. Design-time decisions aren't enough: stronger models hit more unspecified decisions during
     the build.
  3. Understanding is checked at the end too (Litt's quiz, Thariq's quiz).
- **Direction for Tyler (inferred):** the life of a decision, not "the design phase".
  - Capture: grill or interview at the start. Solved.
  - Carry: decisions made during the build are recorded. A gap.
  - Check: a quiz or explainer at the end. A gap, and cheap.
  - Codify: recurring decisions become rules or lints.

## Thariq Shihipar's baseline (Tyler's chosen reference)

Timeline: Claude Code at Anthropic until autumn 2026. Billed "Independent" at AIE Code
(2026-11-12). Joined OpenAI 2026-11-25 ("time to reinvent Codex"). Nothing published from OpenAI yet.

**Principles**
- **Find your unknowns.** The map (prompt, context) is not the territory, and the gap is your
  unknowns. He says this will "forever" be the skill, and that it matters more as models improve.
  Reaffirmed 2026-11-12.
- **HTML to understand the work.** Reaffirmed 2026-11-12 as something he "was right about".
- **The sweet side of the bitter lesson** (2026-11-12): models adapt to how people want to work,
  so "design the experience of building software". "How can we be AGI-pilled and human-centered?"
- **Revolution vs renaissance:** 2026 was the factory year, and "our job is to bring about the
  renaissance" (craft, quality).
- **Lean instructions:** Claude Code cut 80% of its system prompt, and "in the limit, Claude.md goes
  away". Prune instruction files whenever the model changes.

**The loop** (most detailed in Jul–Sep 2026)
- Before:
  - blind-spot pass;
  - divergent HTML options to react to;
  - interview, architecture-changing questions first;
  - references (point at code);
  - a web of HTML plan files, then implement in a fresh session.
- During:
  - implementation notes (log deviations, take the conservative call, keep going);
  - a register-assumption tool (a Claude Code mod he was building);
  - clear context often and restart from `git diff`;
  - rule-based checks first, then an adversarial reviewer in a fresh context.
- After:
  - a quiz before merging ("I only merge after I pass the quiz");
  - an HTML pitch or explainer doc;
  - `/eli5`.
- Newest (Nov, experimental): a **`/human` layer**. The agent owns the engine; one folder is
  code he reads, linted to read "like English". "Spec-driven development, but the spec is… a
  scripting language."

**Stale or reversed (don't adopt)**
- Bash/CLI first: "I actually prefer MCP to CLIs now".
- The human as QA or reviewer: "clearly not the case". He expects verification to fade, but not yet.
- Fire-and-return async prompting: it left him "disoriented".
- Effort levels, mods, artifacts and Claude Tag are tied to Claude Code.

**Confidence that the loop is current**
- Principles: high (about 80–85%).
- Specific techniques: medium (about 55–70%). Implementation notes are the most likely to be
  absorbed by the model.

**His published material**
- GitHub `ThariqS/html-effectiveness`: a gallery, "not maintained". Its `unknowns/` folder holds
  11 example artifacts, **each with his exact prompt at the top**. This is the primary source for
  his prompts.
- The only skill he authored: `eli5` in `anthropics/claude-plugins-community`, one line. "Explain
  like I'm someone who knows nothing about this topic, using a HTML artifact with big pictures and
  few words."
- The "unknowns" skill repos on GitHub are third-party.

**Ideas for Tyler's own plugin work (his ideas, not yet in Hermes)**
- A register-assumption tool with an end-of-task list (the Carry gap).
- An automatic quiz when a task completes (the Check gap). His mod uses a forked LLM call to ask
  "Has this task been completed?". That is a yes/no question Jev suits (inferred).
- He says harnesses "are under-utilizing decision models" for runtime logic.

## Files

- `research/thariq/`:
  - `talks-aie.json.txt`: four AIE talks, with techniques and quotes;
  - `blogs-podcast.json.txt`: the HTML post, the skills post and Latent Space "Next Era";
  - `blog-*.md`: the two posts in full;
  - `transcripts/`: Field Guide talk, panel, Sweet Side keynote, Latent Space Next Era,
    Revolution vs Renaissance (VTT, no speaker labels).
- `research/field/`:
  - `latent-space-planning-review.json.txt`: wayfinder, skill engineering, reviews, Litt,
    Pocock, Horthy;
  - `latent-space-autonomy.json.txt`: harnesses, cloud agents, factories, 2025 to Jul 2026.
- Re-fetchable:
  - AIE talks and transcripts: `https://ai.engineer/api/data/talks?format=json`,
    `https://ai.engineer/api/data/transcripts?format=json`.
  - Latent Space: `https://www.latent.space/sitemap.xml`.
