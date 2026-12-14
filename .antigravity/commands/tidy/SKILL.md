---
# Generated from commands-source/tidy.toml by scripts/sync-commands.sh; edit that file, not this one.
name: tidy
description: "Tidy: clean up comments, dead code, boundaries, types, complexity, tests, and prose before testing. Arguments: [target]. Only when the user explicitly asks."
disable-model-invocation: true
---

Input: the target given, else the branch since its merge-base plus uncommitted changes.
Output: edits in place, and a report. With a plan, add the report under "Tidy" in `<plan>-notes.md`.
Stop: after the report.
Follow the `magus` rules.

Always run on code changes:
1. `no-comments`: spawn Comment Sicko on the diff, fix accepted reshape flags, and encode or drop claimed constraints.
2. `prune-dead-code`: remove dead code, unused exports/imports, and legacy compatibility shims. Principles: Subtract Before You Add; Migrate Callers Then Delete Legacy APIs.
3. `tighten-boundaries-and-types`: drop redundant internal guards and eliminate type escapes (`any`, blind casts). Principles: Boundary Discipline; Type System Discipline.
4. `code-simplification`: flatten nesting, collapse pass-through wrappers, and lower reader load without changing behavior. Principles: Minimize Reader Load.

Run conditionally when matching files or patterns are in the diff:
- `trim-test-bloat`: when tests were added or modified. Principles: Test Behavior, Not Implementation; Migrate Callers Then Delete Legacy APIs.
- `unslop`: when docs, markdown, or user-facing prose changed.
- `no-prose`: when agent instructions, rules, or skills changed. Principles: Encode Lessons in Structure.
- `encode-guardrails`: when a recurring mistake or workaround should become a type, lint, or test. Principles: Encode Lessons in Structure.

Report a concise summary of what changed, and the principles that changed a decision, or none. Next: `/test` (if `/test` or `/review` later alters code, restart Refine at `/tidy`).

The user's arguments: whatever the user typed after /tidy
