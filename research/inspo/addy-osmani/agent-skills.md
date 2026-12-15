# Addy Osmani — `agent-skills`

Source: [addyosmani/agent-skills](https://github.com/addyosmani/agent-skills) (MIT) and [skills.addy.ie/lifecycle](https://skills.addy.ie/lifecycle).

## What `agent-primitives` adopts

- **Six-phase lifecycle:** Define (`/spec`), Plan (`/plan`), Build (`/build`), Verify (`/test`), Review (`/review`), Ship (`/ship`). One command per phase, each composing that phase's skills.
- **Flat skill directory:** `skills/<name>/SKILL.md` with optional `references/` and `scripts/` subdirectories, one level deep. Every harness discovers flat folders.
- **Skill anatomy:** Front matter restricted to [Agent Skills spec](https://agentskills.io) keys (`name`, `description` with third-person summary + `"Use when …"` triggers, never summarizing workflow steps). Recommended sections: Overview, When to Use, Process, Common Rationalizations, Red Flags, Verification.
- **Writing discipline:**
  - If removing a line does not change agent behavior, remove it.
  - Describe the capability, not the mechanism.
  - Verification requires concrete evidence (command output, rendered page), not assertions.
- **Multi-harness distribution:** Single shared `skills/` core paired with native plugin manifests (`.claude-plugin/`, `.antigravity-plugin/`, `.cursor-plugin/`, `plugin.json`) and universal `npx skills add` support.
- **User-facing `docs/` layout:** `docs/getting-started.md` plus dedicated `<harness>-setup.md` guides for each supported harness.
- **Operating behaviours:** `magus` (Meta) takes `using-agent-skills`' core operating behaviours as its rules: surface assumptions, manage confusion, push back, enforce simplicity, scope discipline, verify with evidence.
- **Build-phase implementation skills:** `/build` adopts `test-driven-development`, `source-driven-development`, and `debugging-and-error-recovery` as conditional skills alongside `build-from-plan` (Always), and absorbs `incremental-implementation`'s slice-by-slice execution discipline directly into `build-from-plan`.

## Where `agent-primitives` diverges

- **Build only the gap:** `agent-skills` ships a broad production engineering catalog (26+ skills, specialist personas, domain checklists). `agent-primitives` builds only what harnesses do not already ship natively.
- **Attended personal workflow:** Skills center on keeping one developer in the loop on decisions and understanding (Thariq's loop), rather than team-wide process enforcement or autonomous `/build auto` runs.
- **No specialist personas (shared checklists synced selectively):** Review and verification stay inside the core skills without separate `agents/` personas. Shared checklists live canonically in root `references/` and sync into consuming skills' `references/shared/` via `scripts/sync-references.sh` so single-skill installs remain self-contained.
- **Single source of truth for phase commands:** Commands live once in `commands-source/<phase>.toml`; `scripts/sync-commands.sh` generates every harness wrapper and the README lifecycle index.
- **No Gemini CLI support:** Antigravity replaces Gemini CLI.
- **Lean meta skill, no duplicated catalog:** `magus` stays model-invocable like `using-agent-skills` (with no session-start hook), but skips duplicating a 25-row skill discovery tree—keeping only a compact where-to-start table mapping tasks to phases and skills so it doesn't compete with native description routing.
