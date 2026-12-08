> Moved from hermes-components on 2026-12-01; covers the coding workflow and the Claude Code ports.

# What I want from the ports (cache-clock, jev-manager)

Source: Tyler's own answers, 2026-11-28, updated 2026-11-29. "Inferred" lines are the assistant's
reading, not his words.

## Guiding rule
Every element must serve the user's decisions. No content, setting, or terminology for its own sake.
A UI he can see and interact with (like the Jev pane) is welcome only if it earns its space.

## Update 2026-11-29 (session 4)
- MAGI (`jev-decisions`) is dropped. Scoring every agent question with Jev misused a System One
  model, and most of the process was scaffolding that models will absorb ([`README.md`](README.md)).
- What MAGI was meant to give him, in his words: "that sense of understanding what is shaping a
  design and being consulted when it matters." He found Matt Pocock's grilling skill valuable
  because it kept him in the loop and forced him "to understand the choices behind what was being
  made." He is fine reaching this through existing tools and the Hermes harness.
- He aligns most with Thariq Shihipar and wants Thariq's way of working as the baseline before
  adding his own changes.
- Attended work only (desktop app, CLI). Unattended and managed-agent support is out of scope.
- He wants a collaborator who is honest and strict, not a rubber stamp.

## cache-clock

KEEP
- Context fill: the most useful part. It tells him whether to start fresh or continue a session.
- Countdown: also useful. It cues him to end or revisit a session before the cache times out.
- Always visible (chosen earlier over a warning-only or on-demand design).

LOW VALUE
- Handoff / compact-at-warning: "occasionally used bonus". Existing plugins (idle-compact) cover compaction.

INFERRED
- The decision it supports is fresh vs. continue, so context fill should be readable at a glance
  and sit next to the countdown.
- A wrong TTL is worse than none: show assumed values as assumed.

Constraints (checked 2026-11-28): Hermes core computes a cache window
(`session.context_breakdown -> prompt_cache`), but the desktop doesn't render it, and core
classifies the DirectSDK route as 30m "declared" (likely 1h). Only worth building once it's clear
how to show it persistently.

## jev-manager (what he valued in it)

KEEP (the underlying needs; MAGI's way of meeting them is dropped)
- Being consulted on design decisions. Split answers were valuable because they require his
  involvement: "efficient and targeted".
- A record of decisions in the plan: where he looks almost exclusively. He also looks at decisions
  when they are presented as questions.
- The phased flow (pre-planning, planning, review): "the jev-manager did more than just score the
  options of questions, it facilitated an entire flow of development." Critical.

DROP
- Skill routing (a switch he never touches).
- Arbitrary settings and terminology unrelated to the value he gets.
- Jev's scores on the agent's questions, in their old form (2026-11-29).

NOT RANKED
- Calibration/trust stats, spawn model choice, per-call pane.

## Other wants from the first ranking (2026-11-28)
- Comprehension on demand: no action (existing tools cover it).
- Human layer (Thariq): watch for a published artifact. *Update:* his "find your unknowns" loop
  and `/human` code layer are now the chosen baseline ([`README.md`](README.md)).
- Plain language to features: no action (Linear covers it).
