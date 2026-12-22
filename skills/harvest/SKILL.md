---
name: harvest
description: Turn my merged work since the last harvest into one redacted notes file under the career journal's harvests/, then commit and push. Runs on the machine that has the work repos.
argument-hint: "[since YYYY-MM-DD]"
disable-model-invocation: true
model: sonnet
allowed-tools: Bash(python3:*), Bash(git pull:*), Bash(git add:*), Bash(git commit:*), Bash(git push:*), Bash(grep:*), Read, Write, Edit
---

# Harvest

Run from the root of the career journal clone (`Tyler-Reagan/career-experience-journal`),
or any working directory if old harvests are not present locally (pass `--since YYYY-MM-DD`).

**Script path:** Use `digest.py` in the same directory as this `SKILL.md`.

Write raw material for `resume-builder`, which runs later, usually on another machine.
The output is **notes, not resume copy.** Don't polish the wording. Capture facts,
decisions, scope, long-horizon arcs, and numbers accurately and briefly.

## Economy rules (these matter most)

- `digest.py` does the fetching, heft scoring, Jira Epic/ticket clustering (`acli`),
  18-month lookback arc tracking, noise filtering, and trimming. You read its output.
  Never run `git log -p`, never read raw diffs, never run raw `acli`/`glab`, and don't
  browse source.
- Run **one** `mrs` digest per harvest. Batch all needed deep-dives into **one**
  `digest.py inspect <ref|KEY> ...` call (combined cap: **about 12 targets per run**)
  instead of serial `mr`/`jira` calls.
- Don't use subagents or web search. Check prior coverage with a single `grep`
  over `harvests/*.md` when prior harvests exist locally.
- Write the draft once, then update it at most once with Tyler's answers before pushing.

## Steps

1. If in a git repo with a remote, run `git pull`.
2. Digest:
   `python3 <digest.py> mrs $ARGUMENTS`
   - Pass `--since YYYY-MM-DD` if given. Otherwise the script reads the latest `until:`
     date from `harvests/`, and stops if none exists. In that case, ask once.
   - `mrs` automatically queries GitLab GraphQL for MR heft (commits, files, lines,
     open duration, notes), clusters by Jira Epic/ticket via `acli` when available,
     runs an 18-month metadata-only lookback for long-horizon arcs (no old harvests
     required), and lists resolved Jira items without MRs.
   - If `glab` is missing or not authenticated, fall back to
     `python3 <digest.py> git --since … --root <dir with work clones>`.
3. **Triage in one pass.** Start from the ranked **Major efforts & long-horizon arcs**
   section (Epics, multi-MR ticket clusters, long-tail arcs, and high-heft standalone
   MRs — quiet MRs with high commit/file volume matter just as much as discussed ones).
   Group kept work into **themes** (usually 2–6 per quarter). Include meaningful
   non-MR Jira items (RFCs, spikes, incidents) when they reflect real scope. Drop
   low-signal items silently.
4. **Deep-dive in one batched call** only where step 3 needs it (cap: ~12 targets):
   `python3 <digest.py> inspect group/project!iid PROJ-50 group/project!iid2 ...`
   (Fetches mixed MR refs and Jira Epic/ticket keys in parallel in a single turn.
   Single-target `mr` and `jira` subcommands also remain available.)
5. **Prior coverage (optional — skip if absent).**
   - If prior `harvests/*.md` files exist, run `grep -h "^## " harvests/*.md` once; if a
     theme continues an earlier harvest, note `extends: harvests/<file>.md`.
6. Write `harvests/<today>.md` (creating `harvests/` if needed) using the template below.
   Preserve long-horizon scope from `Arc (lookback)` and Epic metadata in the `- **Arc:**`
   line so `resume-builder` sees multi-quarter ownership even from a single harvest file.
7. **Leak check & pause before committing/pushing:**
   - Run `python3 <digest.py> check harvests/<today>.md` (auto-loads `~/.config/harvest/redact.txt`
     and `.harvest-redact.txt` if present). Fix clear leaks immediately.
   - **Stop and ask Tyler before `git commit`/`git push`.** Reply with:
     1. Draft file path
     2. Theme titles (with any multi-month/Epic arcs)
     3. Any remaining `check` hits needing a redact/keep call
     4. The "Gaps for Tyler" questions (plus a note that he can reply "push as-is")
8. **Fold answers & push:** On Tyler's reply, fold any answers into the relevant themes
   (attribute facts/numbers with `— Tyler`), remove answered items from Gaps, re-run
   `python3 <digest.py> check harvests/<today>.md`, then run:
   `git add harvests && git commit -m "harvest: <since> → <today>" && git push`
   (Skip edits if Tyler says "push as-is".)

## Template

```markdown
---
since: YYYY-MM-DD
until: YYYY-MM-DD
source: gitlab @<user>   # or: local git
---

## <Theme: the capability in plain words>
- **When / where:** Aug–Oct 2026 · <repos>
- **Arc:** 8.5 mo · 14 MRs · 3 repos since 2025-11 (Epic PROJ-50: 18 issues)   # include for multi-MR / multi-month / Epic efforts
- **Shipped:** 1–3 sentences on what exists now that didn't before and who/what uses it.
- **Hard part → decision:** constraint → choice → trade-off. Only if the evidence shows it.
- **My role:** sole / led / core contributor / contributor, as evidence supports.
- **Metrics:** `<value> — <source: !iid, KEY-123, or Tyler>`; write "none found" if none. Never estimate.
- **Tech:** named tech, comma-separated.
- **Refs:** !iid, !iid, PROJ-123
- extends: harvests/...   # only if step 5 hit

## Gaps for Tyler
Up to 5 questions that only Tyler can answer and that would strengthen a
claim. Examples: a number that lives in a dashboard, user or business impact,
team size, "was this your call?"
```

## Redaction

This repo is private, but it lives off the work machine.

- **OK:** named tech, product names, repo names, MR ids, Jira keys, the employer's name.
- **Remove:** customer, tenant, or collaborator names (`@handles`); bucket names; account
  IDs; hostnames or internal URLs; credentials/tokens/JWTs; log or thread dumps;
  proprietary algorithm or design specifics beyond what a public talk would say.
- For deterministic employer-specific leak checks (customer names, internal codenames,
  internal domains), list one term per line in `~/.config/harvest/redact.txt` or a
  gitignored `.harvest-redact.txt` in the journal root (`re:<pattern>` for regexes).
