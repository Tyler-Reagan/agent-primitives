# Techniques

Thariq Shihipar's prompts from `github.com/ThariqS/html-effectiveness`, folder `unknowns/`, with
the project details replaced by `[X]`. The full verbatim set, with sources, is in
`~/src/github.com/opencode-components/research/thariq-prompts.md`. Use a prompt as the brief for what you
do; you don't have to paste it.

The OpenCode column says where each technique runs. It's a default, not a rule.

## Making pages

Choose the format by what the moment needs, before choosing a technique:

- **HTML** when seeing beats reading: side-by-side options, rendered design or tokens, motion,
  interaction, an editor you export from.
- **Markdown + Mermaid or SVG** for structure, flows, reports and plans. The file panel renders
  both, at a fraction of the tokens.
- **Chat** for anything short.

HTML loads Mermaid from a CDN, so offline or blocked, diagrams stay as source; Markdown renders it
natively. The plan can't be opened in the browser pane, so a decisions-first page embeds the plan's
rendered Route and decisions; the plan stays in `~/.opencode/plan/`.

Before writing HTML, open the matching example in `~/Projects/reference-repos/html-effectiveness`
(its `index.html` and `unknowns/index.html` list the categories and the prompt behind each page).
Read one index and one or two pages; copy their structure, not the ivory/clay look. Write pages to
`<workspace>/opencode-pages/` and open them with `browser.tabs.open({ path })`.

## Survey: what the user doesn't know they don't know

| Technique | Use when | Thariq's prompt | In OpenCode |
|---|---|---|---|
| Blindspot pass | Unfamiliar code | "Do a blindspot pass: find my unknown unknowns in this part of the codebase, explain each one, and tell me how to prompt you better for the implementation." | `explore` subagents map the area; you turn their facts into the unknowns |
| Teach me the domain | Unfamiliar field | "Teach me [X] well enough that I understand my unknown unknowns and can prompt you with real vocabulary." | An HTML explainer in `opencode-pages/`, or Markdown if it reads the same |
| Brainstorm options | Rough problem, no solution yet | "Search the codebase and brainstorm 10 places we could intervene, from cheapest to most ambitious. I'll tell you which ones resonate." | `explore` for the search; the user picks in a `question` form (multiple choice) |
| Point at a reference | Existing code already does it | "Read it and reimplement the same semantics in [target] — but first show me a semantics map so I can confirm you understood it." | The semantics map in `opencode-pages/` or as a Mermaid diagram, confirmed before Chart |
| Prior art | The task is to build or port a tool | Not Thariq's: search publicly for existing implementations before Chart. If one fits, make "adopt instead of build" the first decision; an adopt result ends the run with the recommendation and no plan. | A `general` subagent with web search; spot-check the claims the decision rests on yourself |

Porting between harnesses: show a capability map (both harnesses' extension points side by side,
then the source's behaviours by use case with target support marked probed, documented-unprobed or
missing) before asking anything about scope. Settle "can the target do X at all?" with a small
live probe, not by reading.

## Chart: settle the route

| Technique | Use when | Thariq's prompt | In OpenCode |
|---|---|---|---|
| Divergent directions | No clear picture of the result | "Make me one HTML page with 4 wildly different design directions so I can react to them." Vary what each leads with, not only how it looks. | One page in `opencode-pages/`; the pick goes through `question` |
| Mock before you wire | UI work | "Before wiring anything up, make a single HTML file mocking [X] with fake data. I want to react to the layout before you touch the real app." | A standalone file in `opencode-pages/` with fake data, no build step; verify it renders first |
| Interview | Decisions still open | "Interview me one question at a time about anything still ambiguous in [X]. Prioritize questions where my answer would change the architecture." | `question`; independent questions share one form |
| Plan, decisions first | Plan with roughly three or more decisions, to end Chart | "Write an implementation plan for [X] as HTML, but lead with the decisions I'm most likely to tweak: data model changes, new type interfaces, and anything user-facing. Bury the mechanical refactoring at the bottom." | The Markdown plan is the contract; a decisions-first page in `opencode-pages/` is optional reading |

## Build

| Technique | Thariq's prompt | In OpenCode |
|---|---|---|
| Implementation notes | "Keep an implementation-notes file as you build [X]. If you hit an edge case that forces you to deviate from the plan, pick the conservative option, log it under 'Deviations', and keep going." | `<plan>-notes.md`, kept by the builder subagent |

## Optional, after Inspect

| Technique | Prompt | In OpenCode |
|---|---|---|
| Buy-in doc | "Package the prototype, the spec, and the implementation notes into a single doc I can drop in Slack to get buy-in on shipping [X]. Lead with the demo." (Thariq's) | One HTML or Markdown file, in `opencode-pages/` |
| ELI5 | "Explain like I'm someone who knows nothing about this topic, using a HTML artifact with big pictures and few words." (not from Thariq's `unknowns/` set) | One HTML page in `opencode-pages/` |
