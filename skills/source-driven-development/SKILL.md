---
name: source-driven-development
description: Grounds framework, library, SDK, and tool implementation in authoritative official documentation matched to the project's actual installed dependency versions. Use when integrating external APIs, configuring unfamiliar frameworks or libraries, upgrading dependencies, or in the Build phase (/build) when tasks rely on version-sensitive external APIs.
license: MIT
metadata:
  author: Tyler Reagan (https://github.com/Tyler-Reagan), after Addy Osmani
---

# Source-Driven Development

## Overview

Training data goes stale across major releases, deprecated options, and renamed APIs. Before
writing code against an external framework, library, SDK, or CLI tool, verify the exact version
installed in the project and check authoritative official documentation for that version instead of
guessing from memory.

## When to Use

- Writing or updating code that calls external libraries, frameworks, SDKs, build tools, or cloud APIs.
- Upgrading dependencies or adopting version-sensitive configuration, migrations, or syntax.
- In `/build` when `build-from-plan` names `source-driven-development` for the plan's tasks.
- **Not for:** pre-spec codebase exploration or domain blindspot passes before planning
  (`find-unknowns` in `/spec`). This skill verifies external API/doc facts during implementation.

## Process

1. **Inspect installed dependency versions first.** Read the project's manifests and lockfiles
   (`package.json`, `package-lock.json`, `pnpm-lock.yaml`, `pyproject.toml`, `go.mod`,
   `Cargo.toml`, or equivalent) — or inspect installed package metadata locally — to establish the
   exact major/minor version in use before consulting any docs.
2. **Locate authoritative documentation for that version.**
   - Prefer primary sources: official vendor documentation, versioned API references, release
     notes/migration guides, or installed type definitions and source files in the workspace.
   - Do not rely on undated blog posts, forum snippets, or memory of another major version when
     official docs or installed types can answer the question directly.
3. **Verify signatures, options, and defaults before coding.** Check exact function names,
   parameter shapes, return types, error modes, configuration keys, and deprecation warnings for
   the installed version.
4. **Cite sources in notes or task output.** Record the official doc URL, version tag, or local
   type/source path you verified against in `<plan>-notes.md` (when building from a plan) or in
   your task summary so reviewers can trace why an API was used that way.
5. **Flag unverified assumptions explicitly.** If official documentation cannot be fetched (offline
   environment, private SDK, missing docs) and local types/source do not confirm the behavior:
   - Do not fabricate APIs or silently guess.
   - State what could not be verified, what assumption you had to make (or why you stopped), and
     record it under Deviations in `<plan>-notes.md` or in your report.

## Common Rationalizations

| Rationalization | Reality |
|---|---|
| "I know this framework well; checking docs slows me down." | Minor and major versions rename options, change defaults, and drop legacy hooks. Checking once is faster than debugging a hallucinated API. |
| "The latest docs are close enough." | Projects often pin an older major version. Always match docs to the manifest/lockfile version. |
| "I'll just copy the pattern from another file." | Existing code may use deprecated APIs or a different version; verify against official docs or installed types. |
| "Docs are unreachable, so I'll best-guess and move on." | Guessing silently embeds hidden bugs. Flag every unverified assumption explicitly. |

## Red Flags

- Writing external framework/SDK code without first checking the project's installed version.
- Mixing APIs from two different major versions of a library.
- Citing no source for a non-obvious configuration option, migration step, or API signature.
- Silently guessing when documentation is unavailable instead of flagging the unverified assumption.

## Verification

- [ ] Installed versions of relevant dependencies were read from project manifests, lockfiles, or local package metadata.
- [ ] External APIs, signatures, and configuration keys were verified against version-matched official docs or installed types/source.
- [ ] Sources are cited in `<plan>-notes.md` or task output, and any unverified assumptions are flagged explicitly.
