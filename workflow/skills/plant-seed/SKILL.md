---
name: plant-seed
description: Stress-tests a seed through divergent and convergent thinking into docs/<idea>/planted.md. Use when an idea needs exploring or stress-testing before specifying, or collect-seed hands off a seed.
---

# Plant seed

## Overview

Takes a raw concept — or a confirmed seed in `docs/<idea>/seed.md` — expands it through divergent lenses, stress-tests its assumptions, and converges on a sharp proposal saved to `docs/<idea>/planted.md`. This step is optional: clarity is the gate, not planting.

## When to Use

- You have a rough concept or a seed in `docs/<idea>/seed.md` that needs exploration before it can be trimmed or specified.
- You want to expand options and stress-test assumptions before committing to one direction.
- The user asks to "plant this seed", "ideate", "refine this idea", or "stress-test my idea".
- `collect-seed` hands off a confirmed seed that still needs stress-testing.

**When NOT to use:**

- The user does not yet know what they actually want (hand off to `collect-seed` first to capture the seed).
- The direction is already sharp and concrete and only needs trimming or a specification (hand off to `/breakdown` or `/spec`).

## Loading Constraints

This skill requires a live, interactive user. Do not run it in non-interactive or unattended contexts.

## Process

Adapt the conversation to what the user brings rather than filling out a rigid form.

### Phase 1: Understand & Expand (Divergent)

1. **Check for an existing seed.** Look for `docs/<idea>/seed.md` in the idea folder. If one exists, ground yourself in its Outcome, User, Why now, Success, Constraint, and Out of scope instead of re-asking what is already settled.
2. **Check whether the seed is actually clear.** If the user cannot yet state who this is for or what outcome they want, stop and hand off to `collect-seed` to capture the seed first.
3. **Restate as a crisp "How Might We" problem statement.** This sharpens what is really being solved.
4. **Ask 3-5 sharpening questions** (no more) if gaps remain:
   - Who is this for, specifically?
   - What does success look like?
   - What are the real constraints (time, tech, resources)?
   - What has been tried before?
   - Why now?

   Ask the user directly and wait for their answers before generating variations.
5. **Ground in the codebase when inside one.** Read relevant files to understand existing architecture, patterns, and prior art so variations reflect reality rather than fantasy.
6. **Generate 5-8 distinct variations** using lenses that fit the seed (pick selectively, not mechanically):
   - **Inversion:** What if we did the opposite?
   - **Constraint removal:** What if time, budget, or current tech were not limits?
   - **Audience shift:** What if this were built for a different user?
   - **Combination:** What if we merged this with an adjacent capability?
   - **Simplification:** What is the 10x simpler version that still solves the real problem?
   - **10x version:** What does this look like at an order-of-magnitude greater scale?
   - **Expert lens:** What would a domain expert find obvious that outsiders miss?

### Phase 2: Evaluate & Converge

After the user reacts to the variations, shift to convergent thinking:

1. **Cluster** what resonated into 2-3 meaningfully distinct directions (not cosmetic tweaks of the same idea).
2. **Stress-test each direction** on three criteria:
   - **User value:** Who benefits and how much? Painkiller or vitamin?
   - **Feasibility:** Technical and resource cost; what is the hardest part?
   - **Differentiation:** What makes it genuinely better than the current alternative?
3. **Surface hidden assumptions** for each direction:
   - What we are betting is true (and have not validated yet).
   - What could kill this direction.
   - What we are choosing to ignore for now, and why that is acceptable.
4. **Be candid, not agreeable.** If a direction is weak or overbuilt, say so plainly with the concrete downside. Simplicity beats breadth.

If stress-testing reveals that the core intent shifted or was never clear, hand back to `collect-seed` to re-capture the seed before planting it.

### Phase 3: Plant & Protect (Confirm and Stop)

Once the user chooses a direction, draft a concise one-pager:

```markdown
Consumer: /breakdown or /spec. Delete when: this idea ships and is logged, or the idea closes.

# Planted Seed: [Idea Name]

Seed: [seed.md](seed.md) (if present)

## Problem Statement
[Crisp "How Might We" statement and who feels the pain]

## Recommended Direction
[The chosen approach and why it beat the alternatives]

## Key Assumptions
- [Assumption to validate]
- [What could kill this direction]

## MVP Scope
- [Minimum slice that proves the seed works]

## Not Doing (Deferred)
- [Explicit non-goals for V1]
```

1. Present the one-pager and ask the user to confirm or refine it.
2. After explicit confirmation, save it to `docs/<idea>/planted.md`, in the same `docs/<idea>/` folder as `seed.md`. Create `docs/<idea>/` if it does not exist. Keep the `Consumer:`/`Delete when:` line as the first line, before the title.
3. Offer the next step and name the next command with its exact artifact path:
   - Idea is not yet one independently shippable slice -> `/breakdown`, next artifact `docs/<idea>/breakdown.md`.
   - Slice and acceptance are clear -> `/spec`, next artifact `docs/<idea>/spec.md` (or `docs/<idea>/tasks/<nn-slug>/spec.md` when `breakdown.md` exists).
   - Return to `collect-seed` if a new underlying question surfaced.
4. **STOP YOUR TURN IMMEDIATELY.** Do not start writing a spec, plan, or code in this turn.

## Handoffs

- **`collect-seed`** (sibling in Ideate): hand off here when the user's underlying intent is unclear or shifts during convergence.
- **`/breakdown`** (`write-breakdown`): hand off when the idea needs trimming to one independently shippable slice; the confirmed proposal lives at `docs/<idea>/planted.md`, and the next artifact is `docs/<idea>/breakdown.md`.
- **`/spec`** (`write-spec`): primary downstream consumer when the slice and acceptance are clear; it reads `docs/<idea>/planted.md` and `docs/<idea>/seed.md` automatically in Phase 0, and the next artifact is `docs/<idea>/spec.md` or `docs/<idea>/tasks/<nn-slug>/spec.md`.

## Common Rationalizations

| Rationalization | Reality |
| --- | --- |
| "Every seed needs planting." | Planting is optional. Clarity is the gate; skip it when intent and slice are already clear. |
| "The first idea is good enough; skip divergence." | Jumping to the first shape locks in convention and misses the 10x simpler or stronger version. |
| "I will ask 10 questions to be thorough." | More than 5 questions exhausts attention. If core intent is that murky, hand off to `collect-seed`. |
| "All variations look good; I will avoid pushing back." | A yes-machine wastes the user's build cycle. Name weak assumptions and downsides plainly. |
| "Hidden assumptions are obvious." | Unstated bets are where ideas fail after code is written. Write them down explicitly. |
| "I will save the planted doc and start the spec right away." | Ideate and Spec are separate gates. Confirm the planted seed and stop the turn. |
| "The codebase doesn't matter yet." | Ignoring existing patterns inside an active repo produces fantasy options that fail in Spec. |

## Red Flags

- Generating variations before understanding who the idea is for and what success looks like.
- Offering 5 variations that are minor tweaks of the same concept instead of genuinely distinct lenses.
- Skipping hidden assumptions ("what could kill this") during convergence.
- Agreeing uncritically with an overbuilt or unfocused direction.
- Saving `docs/<idea>/planted.md` without explicit user confirmation or without the `Consumer:`/`Delete when:` first line.
- Continuing straight into `/breakdown`, `/spec`, or code edits in the same turn.

## Verification

- [ ] Checked `docs/<idea>/seed.md` for an existing seed before asking questions (and handed off to `collect-seed` if core intent was missing).
- [ ] Generated genuinely divergent variations and converged to 2-3 distinct directions with explicit stress-testing and hidden assumptions.
- [ ] Presented the planted seed one-pager with Problem Statement, Recommended Direction, Key Assumptions, MVP Scope, and Not Doing.
- [ ] Saved `docs/<idea>/planted.md` only after explicit user confirmation, with `Consumer:`/`Delete when:` as the first line.
- [ ] Stopped the turn immediately after saving and offering the next handoff with its exact artifact path.
