---
name: shrink-diff
description: Audit a git diff to cut net lines and files across fixtures, tests, production code, and docs while preserving behavior, safety limits, and readability. Use only when the user explicitly invokes shrink-diff or asks to shrink, trim, consolidate, or reduce the size of a diff, branch, pull request, or merge request; do not auto-trigger during normal coding or code review.
license: MIT
metadata:
  author: Tyler Reagan (https://github.com/Tyler-Reagan)
  version: "0.2.0"
---

# Shrink Diff

Reduce the net line and file footprint of a change before review or merge. Unlike a line-level slop pass that trims comments and local style noise, this workflow removes structural bloat: redundant fixtures and generators, duplicated test harnesses, parallel utilities that duplicate base-branch code, fragmented single-caller files, repeated orchestration, and transitional branch docs.

## 1. Measure the diff

1. Determine the diff target from the user's request (a commit range, base branch, pull request, merge request, or file path).
2. Default to the merge-base between `HEAD` and the repository's default branch (`origin/HEAD`, `main`, or `master`) plus uncommitted changes when the user specifies no target. Diff against `HEAD` when only uncommitted changes exist on the default branch.
3. State the resolved diff range in one line.
4. Run `git diff --numstat` and `git diff --stat` against the target. Group all changed files into four buckets and report the added/removed lines and file counts per bucket:
   - **Fixtures and generators:** Static test data (`testdata/`, `__fixtures__/`, snapshots, sample JSON/YAML/CSV payloads) and one-off dump or seed scripts.
   - **Tests:** Unit, integration, parity, and end-to-end test files, mocks, and test helpers.
   - **Production code:** Application source, schemas, configuration, and generated files.
   - **Docs and plans:** Markdown docs, design or implementation plans, runbooks, changelogs, and diagrams touched in the diff.
5. Check active review notes or static-analysis findings when available in the current session or local review tooling. Fold valid findings (such as scanner warnings on fixture loaders or unused exports) into the cut plan. Do not require network access or a specific git-host CLI.

## 2. Audit the buckets

Inspect the largest non-empty bucket first. Read both the changed files and neighboring files on the base branch before proposing cuts.

### Bucket A: Fixtures and generators

- Search neighboring modules on the base branch for existing fixtures, builders, or sample payloads before keeping new static data files.
- Replace large checked-in golden files and parity dumps with compact table-driven tests when the logic is deterministic or closed-form (such as math, coordinate transforms, parsers, or serializers). Keep inputs and expected outputs visible in the test file.
- Delete one-off fixture-generator or data-dump scripts once compact table tests cover the behavior, unless CI or documented repository workflows run those scripts.
- Keep golden files only when the serialized format itself is the contract under test (such as binary wire formats, recorded third-party payloads, or renderer snapshots).

### Bucket B: Tests and harnesses

- Consolidate duplicated mock servers, fake clients, database seeders, and fixture builders shared across two or more test files. Parameterize only the inputs that vary across scenarios.
- Derive cache validators (such as HTTP `ETag` values, content digests, versions, or timestamps) from the mock payload instead of hardcoding a constant string when sharing a mock transport across scenarios. Stateful caches under test then invalidate properly when a test swaps fixture data.
- Delete isolated unit tests for private callbacks, struct fields, or internal wiring when public-API tests in the same suite already execute those code paths.
- Remove full service or database bootstrap from tests that verify pure validation or error mapping already covered by unit tests, or merge those assertions into an existing integration test that already runs that setup.
- Merge fragmented test files (such as separate fixture, helper, and unit test files for the same module) into one cohesive test file when splitting them adds boilerplate without isolating slow suites.

### Bucket C: Production code and file layout

- Search the base branch for existing data structures, caches, retry loops, pagination helpers, error mappers, and query helpers before keeping a new utility. Extend an existing base-branch primitive with a focused constructor or option when the fit is clean instead of shipping a near-duplicate implementation.
- Merge small single-caller helper files, sidecar files, and internal glue types into the file that owns the primary boundary. Prefer fewer cohesive files with top-down flow over many small files.
- Extract a shared domain helper when two or more handlers, endpoints, or commands in the diff repeat the same validation, lookup, or mutation steps.
- Remove dead surface area introduced in the diff: unused error returns, unreferenced exports, single-caller configuration options, and narration comments. Edit source definitions and run the repository's code generator instead of hand-editing generated files.

### Bucket D: Docs and plans

- Remove transitional branch scaffolding from changed docs: superseded "Before" diagrams, stacked-branch staging notes, and step-by-step build logs. Keep historical alternatives only when the file is an architecture decision record (ADR) whose purpose is documenting rejected options.
- Deduplicate prose against tables and diagrams. Keep one representation (a compact table, a diagram, or short prose) instead of repeating the same steps in multiple forms.
- Reconcile changed docs against the post-consolidation code. Update file paths, symbol names, limits, and behavioral claims that drifted across stacked commits or during Bucket A–C cuts. Do not sweep untouched repository docs outside the diff.

## 3. Propose ranked cuts

1. Present a ranked list of proposed cuts ordered by net lines saved before editing files, unless the user explicitly asked to apply cuts immediately.
2. List three items for each proposed cut:
   - Target files to delete, merge, or edit.
   - Estimated line and file reduction.
   - Behavior and test coverage preserved.
3. Ask the user to approve all cuts or select a subset whenever a cut deletes a developer script, removes a fixture corpus, or modifies a shared base-branch module. Proceed directly when the user already instructed you to execute cuts without pausing.

## 4. Apply cuts under hard guardrails

1. Preserve correctness and safety limits. Keep all input validation, authentication and authorization checks, concurrency synchronization, timeouts, memory or row bounds, error handling, and external API or wire contracts intact.
2. Preserve readability. Do not compress clear control flow into dense one-liners, nested ternaries, or opaque abstractions to lower line count. Reduce diff size by removing redundant artifacts, merging unnecessary file splits, and reusing existing primitives.
3. Follow repository conventions. Respect project rules (`AGENTS.md`, `CONTRIBUTING.md`, formatter configs, and linter configs) for naming, imports, file layout, and tests.
4. Format only touched files. Do not reformat untouched lines or unrelated files on the base branch.

## 5. Verify without cache and report

1. Run the repository's build, typecheck, linter, and test commands for every touched module, including any base-branch module extended during consolidation. Disable test caching when the test runner provides an uncached flag so state-isolation bugs cannot pass from cached results.
2. Run `git status` and `git diff --stat` against the target to confirm no untracked artifacts, broken imports, or unintended edits remain.
3. Report the before-and-after diff totals (`+added / -removed` lines and net file count), summarize each applied cut, and list the verification commands executed.
4. Update changed in-branch docs directly when cuts rename or delete files, scripts, or symbols, and flag any external pull/merge request descriptions that reference the old names.
