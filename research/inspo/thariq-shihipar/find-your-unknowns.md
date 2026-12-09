# Thariq Shihipar — "Find Your Unknowns" Loop

Primary reference workflow for `agent-primitives`.

## Core principles

- **Find your unknowns:** The map (prompt and context) is not the territory. The gap between them is your unknown unknowns. Surfacing that gap remains the core human skill as models improve.
- **HTML for understanding:** Use self-contained HTML when density, visual comparison, layout, interaction, or shareability beat Markdown. Markdown remains better for short plans and structural docs.
- **The sweet side of the bitter lesson:** Models adapt to how people want to work. Design the experience of building software to be human-centered rather than fighting model capabilities with rigid scaffolding.
- **Craft over factory output:** Prioritize quality, clarity, and developer understanding over raw autonomous throughput.
- **Lean instructions:** Prune instruction files aggressively as models improve. Remove guidance that no longer changes model behavior.
- **The `/human` layer (exploratory concept):** Let the agent own the underlying engine while keeping a small, readable specification or scripting layer that the human owns and reads directly.

## The workflow loop

### Before building (`/spec`, `/plan`)

- Run a blind-spot pass to surface unknown unknowns (`find-unknowns`).
- Generate divergent HTML options or mocks to react to before wiring real code (`make-pages`).
- Interview one question at a time, starting with architecture-changing decisions (`interview-me`).
- Point at reference code to establish exact semantics.
- Write a decisions-first plan, then implement in a fresh context (`write-plan`).

### During building (`/build`, `/test`, `/review`)

- Keep implementation notes alongside the plan (`<plan>-notes.md`). When hitting an unspecified edge case, take the conservative choice, log the deviation, and continue (`build-from-plan`).
- Clear context often and restart from `git diff` and the plan file.
- Run rule-based checks first (`run-checks`), then an independent review in a fresh context (`review-against-plan`).

### After building (`/ship`)

- Pass a comprehension quiz before merging (`quiz`).
- Generate a shareable HTML pitch or buy-in doc leading with the demo (`buy-in-doc`).
- Offer a plain-language visual explainer (`eli5`).

## Deliberately not adopted

- **Human as manual QA or line-by-line diff reviewer:** Rule-based checks, `deslop`, and independent reviews handle mechanical defects; human attention stays on decisions and understanding.
- **Fire-and-return async prompting:** Leaves the developer disoriented; `agent-primitives` targets attended work.
- **Harness-specific mods:** Custom runtime hooks, effort-level flags, and Claude-only artifact features are excluded to keep skills portable across harnesses.
- **CLI-only dogmatism:** Prefer whichever interface (MCP, native tool, or CLI) fits the harness cleanly.

## Primary sources

- [ThariqS/html-effectiveness](https://github.com/ThariqS/html-effectiveness) — Gallery of HTML artifacts with verbatim prompts in `unknowns/` (cataloged in [`prompts.md`](prompts.md)).
- [Using Claude Code: The unreasonable effectiveness of HTML](https://claude.dev/blog/using-claude-code-the-unreasonable-effectiveness-of-html/) — Why and when HTML beats Markdown.
- [Lessons from building Claude Code: How we use skills](https://claude.dev/blog/lessons-from-building-claude-code-how-we-use-skills/) — Skill categories, folder structure, and keeping skills focused.
- `eli5` skill in `anthropics/claude-plugins-community` — Minimal prompt pattern for visual explainers.
- Talks and podcasts: AI Engineer ("Sweet Side of the Bitter Lesson", "Field Guide"), Latent Space ("Next Era"), and "Revolution vs Renaissance".
