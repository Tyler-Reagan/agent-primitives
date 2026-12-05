# Techniques

Thariq Shihipar's prompts from `github.com/ThariqS/html-effectiveness`, folder `unknowns/`, with
the project details replaced by `[X]`. The full verbatim set, with sources, is in
`~/src/github.com/opencode-components/research/thariq-prompts.md`. Use a prompt as the brief for what you
do; you don't have to paste it.

The Antigravity column says where each technique runs in `agy`. It's a default, not a rule.

## Making pages

Choose the format by what the moment needs, before choosing a technique:

- **Markdown + Mermaid** for structure, flows, architecture, reports, and plans. Write to
  `<appDataDir>/brain/<conversation-id>/` with `ArtifactMetadata`; CLI `/artifact` (`Ctrl+R`)
  renders Mermaid (ASCII or Kitty graphics) and supports inline line comments (`c`) at a fraction
  of the tokens of HTML.
- **HTML** when seeing beats reading: side-by-side options, rendered design or tokens, motion,
  interaction, an editor you export from.
- **Chat** for anything short.

Before writing HTML, open the matching example in `~/Projects/reference-repos/html-effectiveness`
(its `index.html` and `unknowns/index.html` list the categories and the prompt behind each page).
Read one index and one or two pages; copy their structure, not the ivory/clay look.

- **In `agy` CLI:** write standalone HTML to `<appDataDir>/brain/<conversation-id>/scratch/`
  (persistent, never dirties git repos) and open with `open <path>` on macOS, or share the
  absolute path once.
- **In the Antigravity App:** use the built-in `generative_ui` skill to create an HTML artifact in
  `<appDataDir>/brain/<conversation-id>/` (inline via `<agent-embed>` or standalone in the side
  pane).

## Survey: what the user doesn't know they don't know

| Technique | Use when | Thariq's prompt | In Antigravity (`agy`) |
|---|---|---|---|
| Blindspot pass | Unfamiliar code | "Do a blindspot pass: find my unknown unknowns in this part of the codebase, explain each one, and tell me how to prompt you better for the implementation." | Parallel `research` subagents map the area; you turn their `file:line` facts into the unknowns |
| Teach me the domain | Unfamiliar field | "Teach me [X] well enough that I understand my unknown unknowns and can prompt you with real vocabulary." | A Markdown + Mermaid artifact (`/artifact`), or an HTML explainer in scratch / `generative_ui` |
| Brainstorm options | Rough problem, no solution yet | "Search the codebase and brainstorm 10 places we could intervene, from cheapest to most ambitious. I'll tell you which ones resonate." | `research` subagents for the search; the user picks in an `ask_question` multi-select form |
| Point at a reference | Existing code already does it | "Read it and reimplement the same semantics in [target] — but first show me a semantics map so I can confirm you understood it." | Semantics map as a Mermaid artifact (`/artifact`) or HTML in scratch, confirmed before Chart |
| Prior art | The task is to build or port a tool | Not Thariq's: search publicly for existing implementations before Chart. If one fits, make "adopt instead of build" the first decision; an adopt result ends the run with the recommendation and no plan. | Parent `search_web` or a `self` subagent (`research` has no network); spot-check the claims the decision rests on yourself |

Porting between harnesses: show a capability map (both harnesses' extension points side by side,
then the source's behaviours by use case with target support marked probed, documented-unprobed or
missing) before asking anything about scope. Settle "can the target do X at all?" with a small
live probe, not by reading.

## Chart: settle the route

| Technique | Use when | Thariq's prompt | In Antigravity (`agy`) |
|---|---|---|---|
| Divergent directions | No clear picture of the result | "Make me one HTML page with 4 wildly different design directions so I can react to them." Vary what each leads with, not only how it looks. | One HTML page in scratch (`open <path>`) or `generative_ui`; the pick goes through `ask_question` |
| Mock before you wire | UI work | "Before wiring anything up, make a single HTML file mocking [X] with fake data. I want to react to the layout before you touch the real app." | A standalone HTML file in scratch with fake data, no build step; verify it renders first |
| Interview | Decisions still open | "Interview me one question at a time about anything still ambiguous in [X]. Prioritize questions where my answer would change the architecture." | `ask_question`; independent questions share one call (or user invokes `/grill-me`) |
| Plan, decisions first | Plan with roughly three or more decisions, to end Chart | "Write an implementation plan for [X] as HTML, but lead with the decisions I'm most likely to tweak: data model changes, new type interfaces, and anything user-facing. Bury the mechanical refactoring at the bottom." | The Markdown plan in `~/.gemini/pathfinder/plans/` is the contract; mirror to `/artifact` for inline comments, or add an HTML decisions-first view in scratch when helpful |

## Build

| Technique | Thariq's prompt | In Antigravity (`agy`) |
|---|---|---|
| Implementation notes | "Keep an implementation-notes file as you build [X]. If you hit an edge case that forces you to deviate from the plan, pick the conservative option, log it under 'Deviations', and keep going." | `<plan>-notes.md`, kept by the `self` builder subagent (or workflow agent) |

## Optional, after Inspect

| Technique | Prompt | In Antigravity (`agy`) |
|---|---|---|
| Buy-in doc | "Package the prototype, the spec, and the implementation notes into a single doc I can drop in Slack to get buy-in on shipping [X]. Lead with the demo." (Thariq's) | Markdown artifact (`/artifact`) or standalone HTML in scratch |
| ELI5 | "Explain like I'm someone who knows nothing about this topic, using a HTML artifact with big pictures and few words." (not from Thariq's `unknowns/` set) | Standalone HTML in scratch (`open <path>`) or `generative_ui` HTML artifact |
