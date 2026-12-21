# Planted Seed: Sharpen Focus via Overlap Audit

Seed: [docs/seeds/sharpen-focus-overlap-audit.md](docs/seeds/sharpen-focus-overlap-audit.md)

## Problem Statement
How might we remove what agent-primitives duplicates relative to Tyler's installed tools while keeping the workflow that is genuinely his (ideation, spec, planning, cleanup), so sessions don't get conflicting or bloated guidance?

## Recommended Direction
**Direction A — two-pile disposition audit.**
- Split the repo into **workflow primitives** (phase prompts, seed/spec/plan artifacts and approval gates, `tidy` sequencing, agents) and **capability skills** (simplify, dead code, debugging, TDD, git, docs, pages, quiz, eli5, etc.).
- Reconcile every capability skill against a filtered comparison set: installed tools relevant to the surface (obvious non-overlaps filtered out), plus related extensions from pi power users — nicobailon (`pi-subagents`, `pi-web-access`, `visual-explainer`) and earendil-works/maintainers (`pi`, `pi-claude-code`, etc.) — as candidate replacements even if not currently installed.
- Record one disposition per item in a reviewed map: `KEEP` (distinct), `WRAP` (thin invoke), `COMPLEMENT` (keep only the missing part), `REPLACE` (tool covers it), `DROP` (unneeded), naming the candidate tool and whether it is installed or a candidate to install.
- Ask the phase question for `build`/`test`/`review`/`ship` (and `tidy`): does an installed/candidate tool own this step, does it collapse into another phase, or does it remain — decided in the same map.
- `tidy` skills count as capability; the `tidy` phase prompt stays workflow and is rewritten only to sequence whatever survives.
- Apply edits only after Tyler approves the map. No new overlap-prevention mechanism.

## Key Assumptions
- The workflow/capability split is useful despite `tidy` being the fuzzy boundary — resolved by treating its skills as capability and its prompt as workflow.
- A dedicated, narrower installed tool is usually better on the same surface; a repo item survives only as a wrapper, complement, or genuinely distinct process.
- Approval-gated artifacts and phase gates have no installed equivalent and remain distinct.
- **What could kill this:** the map reveals installed tools replace most of `tidy` too, forcing a bigger rewrite of the phase prompt — acceptable, but changes the size of the change.

## MVP Scope
- Produce the disposition map (item → disposition → tool evidence, installed vs candidate → lines saved) and get approval.
- Apply approved replacements/wraps/complements/drops across `skills/`, `prompts/`, `agents/`, and synced `references/`.
- Update `README`, lifecycle index, and `package.json` metadata; pass `bash scripts/validate.sh`.

## Not Doing (Deferred)
- Start-from-zero rebuild or thin-orchestrator rewrite (Direction B).
- General marketplace sweep or unrelated tools; only installed-relevant plus those power-user maintainers' related extensions.
- A standing overlap check or doc (YAGNI).
- Optimizing for package consumers; they're an afterthought.
- Rewriting workflow primitives beyond what a whole-step replacement requires.
