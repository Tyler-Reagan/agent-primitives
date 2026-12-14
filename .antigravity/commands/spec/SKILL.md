---
# Generated from commands-source/spec.toml by scripts/sync-commands.sh; edit that file, not this one.
name: spec
description: "Spec: assess scope, find unknowns, and write an approved spec in docs/spec-<slug>.md. Arguments: <task>. Only when the user explicitly asks."
disable-model-invocation: true
---

Input: the task below, and any matching seed in `docs/seeds/`.
Output: `docs/spec-<slug>.md`.
Stop: after the spec is saved, for explicit user approval.
Follow the `magus` rules.

Invoke the `write-spec` skill on the task below.

Read the code, change none of it.

1. Run Phase 0: assess scope, gather codebase facts with `file:line`, and check `docs/seeds/` if present. If objectives, scope, or requirements are too unclear to specify, stop and suggest the user ideate first.
2. If a shipped spec already exists for this area in `docs/spec-<slug>.md`, write a delta spec instead of overwriting it.
3. Surface assumptions up front, resolve open choices, and write `docs/spec-<slug>.md` (including a Capability Map section if multi-capability) covering all six core areas, testable success criteria, out-of-scope items, and unknowns/decisions.
4. Summarize the spec and stop the turn for explicit user approval. Next: `/plan`.

The task: whatever the user typed after /spec
