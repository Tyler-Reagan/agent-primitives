---
name: no-comments
description: Audits comments and lint or type suppressions in a change by spawning the Comment Sicko agent, fixes accepted reshape flags, and offers structural encodings for claimed constraints. Use when removing unnecessary comments or suppressions from a diff, branch, or path, or in the Tidy phase (/tidy).
license: MIT
metadata:
  author: Tyler Reagan (https://github.com/Tyler-Reagan), after Lauren Tan (pstack/no-comments)
---

# No Comments

## Overview

Comments that narrate code, defend workarounds, or duplicate what types and names already say rot faster than the code around them. Delegate the first pass to the `comment-sicko` agent so a fresh, skeptical reader deletes noise and flags internal surprises for reshaping.

## When to Use

- Cleaning up comments and lint/type suppressions in the Tidy phase (`/tidy`) before testing and review.
- Auditing a diff, branch, or path that has accumulated narration comments, commented-out code, workaround justifications, or `@ts-ignore` / `eslint-disable` / `# noqa` suppressions.
- Not for deleting public API doc comments, legal headers, or proven external/vendor constraints.

## Scope

Use the files or diff the user gave. Otherwise use the current diff against the default branch, plus uncommitted changes.

## Process

1. **Spawn Comment Sicko.** Run the `comment-sicko` agent on the scoped files or diff (if your harness does not load `agents/`, spawn a fresh subagent briefed with [references/comment-sicko.md](references/comment-sicko.md)). Pass only the scope; do not dilute or restate its rules.
2. **Audit its report and diff.** Defer to Comment Sicko's fresh perspective, but reject:
   - Any edits to application code (Comment Sicko only deletes comments/suppressions and flags symbols).
   - Scope escapes outside the target files/diff.
   - Deletions that broke a strict keep-list exception (legal header, proven external/vendor constraint, public API contract, formatter directive, or issue/RFC link).
   - Misstated `MUST KILL` reasons or flags that treat kept intentional code as guilty.
   - Missed scoped lint or type suppressions (`eslint-disable`, `@ts-ignore`, `@ts-expect-error`, `# noqa`, `#[allow(...)]`): correctness or safety suppressions stay actionable `MUST KILL`s.
   - Before accepting thin `IMPORTANT` or `do not remove` kills or keeps, trace the symbol or its git history. Restore a deletion only with an exact keep-list exception and scoped proof. If a kill is ambiguous, do not restore. If a keep is refuted or still ambiguous, delete it.
   - If the report is rejected, revert its edits and rerun once with the specific failure named. If a second run fails, revert, report it open, and stop.
3. **Reshape accepted `MUST KILL` findings.** Fix trivial flags directly (delete a dead path, drop an unused parameter, rename to make behavior obvious, or use the real API). For multi-file or structural reshapes, sketch the target shape before editing.
4. **Land the smallest root-cause fix in scope.** Remove every named workaround and every correctness/safety suppression by fixing the underlying code. If the root cause lies outside the current scope, land the smallest clean in-scope fix and report the rest open. Never bolt on symptom guards or widen the diff fence.
5. **Handle constraint comments.** For comments claiming `do not remove`, `do not change wording`, or `talk to X before changing` about code we own: offer the cheapest in-scope type, runtime check, test, or lint that enforces the constraint and ask the user before adding it. If approved, encode the check and delete the comment. Otherwise delete the comment, report the unenforced constraint open, and sketch any out-of-scope follow-up.
6. **Report concisely.** List touched files, comment/suppression deletion count, restored comments (if any), reruns, fixes landed for `MUST KILL` flags, encoding offers/encodings, and any open items.

## Common Rationalizations

| Rationalization | Reality |
|---|---|
| "I'll audit the comments myself instead of spawning Comment Sicko." | The author of the change defends their own comments. A fresh, hostile pass catches alibis you overlook. |
| "I'll shorten the workaround comment instead of deleting it." | A shorter alibi is still an alibi. Delete the comment and fix or flag the underlying surprise. |
| "That `eslint-disable` / `@ts-ignore` was already annoying to fix." | Correctness and safety suppressions hide real bugs; fix the code so the suppression dies. |
| "Let's keep the `IMPORTANT` comment just in case." | Verify the claim in code or git history. Unproven warnings mislead future readers; proven constraints belong in a type, lint, or test. |

## Red Flags

- Editing application code inside the Comment Sicko pass instead of the parent step.
- Restoring deleted comments without naming the exact keep-list exception and proving it applies.
- Polishing a narration or workaround comment into a shorter comment instead of deleting it.
- Leaving correctness or type-safety suppressions intact without fixing or flagging them.

## Verification

- [ ] `comment-sicko` ran in a fresh context on the scoped diff (or `references/comment-sicko.md` was used as fallback).
- [ ] Every restored comment (if any) cites an exact keep-list exception verified in code or git history.
- [ ] Every accepted `MUST KILL` flag is either fixed in scope or reported open with its reason.
- [ ] Every claimed internal constraint was offered an encoding (type, lint, or test) rather than kept as prose.
- [ ] Final report states deletion count, fixes, encodings, and open items.
