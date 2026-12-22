---
name: collect-seed
description: Interviews the user one question at a time with guesses, then saves the seed in docs/<idea>/seed.md. Use when an ask is underspecified, a raw idea needs capturing, or the user says "grill me".
---

# Collect seed

## Overview

What people first ask for and what they actually want are often different things. They ask for "a dashboard" because that is the conventional shape, not because a dashboard solves the real problem.

The cheapest moment to close that gap is before any spec, plan, or code exists. This skill runs a one-question-at-a-time interview, with your best guess attached to each question, until you reach ~95% confidence in the underlying intent. It writes the confirmed seed to `docs/<idea>/seed.md` for `plant-seed`, `/breakdown`, or `/spec`.

## When to Use

- The ask is missing at least one of: **who** benefits, **why** now, what **success** looks like, or the binding **constraint**.
- The request is conventional rather than specific ("build me X", "make it faster") and you cannot unpack it without guessing.
- You catch yourself silently filling in ambiguous requirements before a spec exists.
- The user explicitly asks: "interview me", "grill me", "capture this seed", or "stress-test my thinking".
- `plant-seed` hands back here because the core intent behind a seed is still unclear.

**When NOT to use:**

- The ask is unambiguous and self-contained ("rename this variable", "fix this typo").
- Work that touches 1 or 2 files with no open decisions — skip the workflow; it leaves no docs.
- Pure information requests ("how does X work?").
- The seed is already clear and the user wants divergent options to explore (hand off to `plant-seed`).
- You already have >=95% confidence in the intent (verify against the stop test below).

## Loading Constraints

This skill requires a live, interactive user. Do not run it in non-interactive or unattended runs; if an ask is underspecified there, report it as a blocker instead of guessing.

## Process

### 1. Hypothesize with a confidence number

Before asking anything, state your current best read of the seed in **one sentence**, plus an honest confidence number (0-100%):

```text
HYPOTHESIS: You want a way to track which experiments are running, and "dashboard" came to mind because it is the conventional answer.
CONFIDENCE: ~30% — missing: who it is for, what "early signal" means, and what success looks like.
```

When confidence is below ~70%, append a one-line reason naming what is still unresolved. That shows the user what the interview needs to uncover.

### 2. Ask one adaptive question at a time, with a guess attached

Ask the user one focused question per turn:

```text
Q: <one focused question>
GUESS: <your hypothesis for the answer, with the reasoning behind it>
```

Wait for the user to respond before asking the next question, and let each answer shape the next question.

- **One question at a time:** batches encourage skimming and lock in framing before earlier answers reshape the next question.
- **Attach a guess:** people react faster to a wrong guess than they generate an answer from scratch, and your guess exposes your hidden assumptions. Stay visibly willing to be wrong so a polite user does not just agree.

### 3. Listen for "want vs. should want"

Watch for answers that sound like convention rather than truth:

- Best-practice talk without specifics ("scalable", "clean architecture", "robust").
- Deferring to convention ("the standard way", "how most apps do it").
- Hedging ("I should probably...", "I think I am supposed to...").

When you hear this, ask:

> "If you did not have to justify this to anyone, what would you actually want?"

### 4. Restate the seed in the user's own words

When you reach the 95% confidence stop test — *you can predict the user's reaction to the next three questions you would ask* — write the seed back in 5-8 tight lines:

```text
Here is the seed as I understand it:

- Outcome:      <one line>
- User:         <one line — who benefits>
- Why now:      <one line — what changed>
- Success:      <one line — how we know it worked>
- Constraint:   <one line — the binding limit>
- Out of scope: <one line — what we are explicitly not doing>

Yes / no / refine?
```

`Out of scope` is mandatory. Half of misalignment comes from silent disagreement about what is not being built.

If several rounds pass and you still cannot predict the user's answers, stop grinding and say so: something foundational is missing and worth stepping back to examine.

### 5. Confirm with an explicit yes

Require an explicit "yes". These are **not** confirmation:

- "Whatever you think is best." — delegation, not alignment. Re-ask with two concrete options as a choice.
- "Sounds good." / "Sure, let's go." — ambiguous. Ask: "Anything you would refine?"
- Silence followed by "okay let's start." — fatigue, not convergence. Ask what you missed.

Fold any correction in and restate until you get an explicit yes.

### 6. Save the seed and stop the turn (CRITICAL)

Once the user confirms with an explicit "yes":

1. Save the confirmed seed to `docs/<idea>/seed.md`, using a short kebab-case `<idea>` folder name. Create `docs/<idea>/` if it does not exist.
2. Start the file with the idea-doc lifecycle line before its title: `Consumer: /breakdown or /spec. Delete when: this idea ships and is logged, or the idea closes.`, then `# Seed: <idea name>`, then the confirmed fields.
3. Offer the next step based on how defined the seed is:
   - Not yet one independently shippable slice -> `/breakdown` (with optional `plant-seed` if the user wants to stress-test first).
   - Slice and acceptance clear -> `/spec`.
   - Both handoffs name the next command and the exact artifact path.
4. **STOP YOUR TURN IMMEDIATELY.** Do not invoke downstream skills, draft a spec, or start coding in this turn. Hand control back to the user.

## Handoffs

- **`plant-seed`** (optional, sibling in Ideate): hand off here when the seed is confirmed in `docs/<idea>/seed.md` but the user wants divergent options, stress-testing, and MVP shaping before trimming. `plant-seed` also hands back here if ideation reveals that core intent is still unclear.
- **`/breakdown`** (`write-breakdown`): hand off here when the idea is not yet one independently shippable slice; the next artifact is `docs/<idea>/breakdown.md`.
- **`/spec`** (`write-spec`): hand off here when the confirmed slice and acceptance are clear; the next artifact is `docs/<idea>/spec.md`, or `docs/<idea>/tasks/<nn-slug>/spec.md` when `breakdown.md` exists.

## Common Rationalizations

| Rationalization | Reality |
| --- | --- |
| "The ask is clear enough." | If you cannot write the desired outcome in one sentence right now, run Step 1 first. |
| "Asking too many questions wastes their time." | Four targeted questions cost minutes. Building the wrong thing costs days. |
| "I will figure it out as I build." | Switching costs after code exists are an order of magnitude higher than catching the seed now. |
| "They said 'whatever you think', so I will decide." | Delegation is not alignment. Re-ask with two concrete choices. |
| "I should list five options to be thorough." | Options widen the search before the user knows what they want. One question with a guess narrows it. |
| "Attaching my guess leads the witness." | Reacting is faster than generating from scratch. Prevent sycophancy by staying visibly willing to be wrong. |
| "We have talked enough; I get it." | Test it: can you predict their reaction to the next three questions? If not, keep interviewing. |
| "They said 'sounds good', so we are done." | A polite exit is not confirmation. Restate concretely and get an explicit yes. |

## Red Flags

- Three or more questions in one message (batching, not interviewing).
- A question with no guess attached (surveying, not committing to a hypothesis).
- A confidence score below ~70% with no missing-info reason attached.
- Accepting "whatever you think" or "sounds good" as confirmation.
- Accepting buzzwords ("scalable", "clean", "modern") without probing what the user actually wants.
- Skipping the `Out of scope` line in the restate.
- Saving `docs/<idea>/seed.md` before the user gives an explicit yes or without the `Consumer:`/`Delete when:` first line.
- Starting `plant-seed`, `/breakdown`, `/spec`, or code changes in the same turn as confirmation.

## Verification

- [ ] Stated an explicit hypothesis and confidence number in the first turn (with a missing-info reason whenever below ~70%).
- [ ] Asked one adaptive question at a time, each with a guess attached.
- [ ] Probed "want vs. should want" whenever the user gave a convention-driven or buzzword answer.
- [ ] Restated the seed with Outcome, User, Why now, Success, Constraint, and Out of scope.
- [ ] Received an explicit "yes" before saving `docs/<idea>/seed.md`.
- [ ] Saved `docs/<idea>/seed.md` with the `Consumer:`/`Delete when:` line before its title.
- [ ] Stopped the turn immediately after saving the seed and offering the handoff to `/breakdown` or `/spec` (or optional `plant-seed`).
