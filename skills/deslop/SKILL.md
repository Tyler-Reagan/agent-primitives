---
name: deslop
description: Removes AI-generated slop (restating comments, needless defensive code, type escapes, style drift) from a change, editing the files in place. Use when the user asks to deslop a diff, branch or path, or to remove AI slop before review or commit. Only when the user explicitly asks.
license: MIT
disable-model-invocation: true
metadata:
  author: Tyler Reagan (https://github.com/Tyler-Reagan), after OpenCode's rmslop command
  opencode/autoinvoke: false
---

# Deslop

Check the diff against the target the user gave (default: the merge-base with the default branch,
plus uncommitted changes), and remove all
AI-generated slop introduced in this change. Audit every changed file type, including code,
tests, `.proto` (regenerate generated code when needed), and config/YAML files.

This includes:

- Duplication the change introduced
- Over-written comments:
  - Delete comments that restate the code, narrate the edit ("now we...", "added for..."), narrate
    test steps, label a section the names already label, or describe the task or caller rather than
    the code
  - Delete docstrings that only repeat a signature, multi-line behavioral specs on self-explanatory
    types or fields, and banner or section-divider comments
  - Delete or trim comments that run past one line without a hidden reason behind them; do not keep
    a verbose comment just because other items in the file have comments
  - Keep a comment only if it records a why the code cannot show (an invariant, a workaround, or a
    surprising constraint), and shorten every comment you keep to the minimum needed
- Extra defensive checks or try/catch blocks that are abnormal for that area of the codebase
  (especially if called by trusted / validated codepaths)
- Casts to `any` to get around type issues
- Any other style that is inconsistent with the file
- Unnecessary emoji usage

Report at the end with a concise list of what you removed or shortened.
