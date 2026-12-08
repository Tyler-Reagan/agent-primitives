---
name: interview-me
description: Puts a task's open decisions to the user, the ones that would change the architecture first, and records each answer in the plan file's Decisions table. Use when decisions are still open before a plan is written, when the user says "interview me" or "grill me", or in the Define phase (/spec).
license: MIT
metadata:
  author: Tyler Reagan (https://github.com/Tyler-Reagan), after Thariq Shihipar
---

# Interview me

## Overview

Thariq Shihipar's interview: "Interview me one question at a time about anything still ambiguous
in [X]. Prioritize questions where my answer would change the architecture." The user decides;
you bring the options, a recommendation and its reason, and write down what was settled so a
builder can follow it without the conversation.

Capability names (`ask-user`, `plan-dir`) mean what the agent-primitives rule says for this
harness; without the rule, use the defaults in brackets.

## When to Use

- Open choices remain after `find-unknowns`, or the user brings a task with obvious forks.
- The user asks to be interviewed or grilled on a task.
- Not for facts: find those yourself. Not when every decision is already settled.

## Process

1. **List the open decisions** from the plan file's Decisions table in `plan-dir`
   [`<workspace>/agent-pages/`] and from the conversation. Order them by how much each answer
   would change the architecture.
2. **Critique your options before presenting them.** Say which are conventional and which you're
   reaching for to meet a presumed expectation. Drop weak ones rather than pad the list.
3. **Ask** (`ask-user` [a plain question]): one question per call when its answer shapes the
   next; independent questions together in one form. Recommended option first, with a
   one-clause reason. If side-by-side options need seeing, make a page first (`make-pages`), end
   the turn on it, and ask next turn.
4. **Record each answer** in the Decisions table:

   | # | Decision | Recommended / settled | Alternatives | Why | Settled by |
   |---|---|---|---|---|---|

   "Settled by" is the user, or `default` when they left it to you. A dismissed form is not
   agreement: keep the recommendation as the default and mark it unanswered.
5. **Stop** when every row has a settled answer or a default the user has seen, then say which
   decisions are still on defaults.

## Common Rationalizations

| Rationalization | Reality |
|---|---|
| "I'll ask everything at once to save time." | When one answer shapes the next, a batch makes the user answer questions that no longer apply. |
| "No answer means they're fine with it." | A dismissed form is unanswered. Record it that way. |
| "More options look more thorough." | Weak options cost the user attention. Drop them. |
| "I'll remember what they said." | The builder never sees this conversation. If it's not in the table, it wasn't decided. |

## Red Flags

- A question whose answer is a fact you could have looked up.
- An option list with no recommendation, or a recommendation with no reason.
- A Decisions row without a default.
- A decision made in chat that isn't in the plan file.

## Verification

- [ ] Every row in Decisions has a recommended or settled value, alternatives, why, and settled by.
- [ ] Unanswered questions are marked so, with their default.
