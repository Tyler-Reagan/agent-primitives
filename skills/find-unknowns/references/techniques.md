# Survey techniques

Thariq Shihipar's prompts from `github.com/ThariqS/html-effectiveness`, folder `unknowns/`, with
the project details replaced by `[X]`. Use a prompt as the brief for what you do; you don't have
to paste it.

| Technique | Use when | Prompt | How |
|---|---|---|---|
| Blindspot pass | Unfamiliar code | "Do a blindspot pass: find my unknown unknowns in this part of the codebase, explain each one, and tell me how to prompt you better for the implementation." | `explore-readonly` maps the area; you turn their facts into the unknowns |
| Teach me the domain | Unfamiliar field | "Teach me [X] well enough that I understand my unknown unknowns and can prompt you with real vocabulary." | An explainer page (`make-pages`), or Markdown if it reads the same |
| Brainstorm options | Rough problem, no solution yet | "Search the codebase and brainstorm 10 places we could intervene, from cheapest to most ambitious. I'll tell you which ones resonate." | `explore-readonly` for the search; the user picks in one `ask-user` with multiple choice |
| Point at a reference | Existing code already does it | "Read it and reimplement the same semantics in [target] — but first show me a semantics map so I can confirm you understood it." | The semantics map as a page or a Mermaid diagram, confirmed before the plan |
| Prior art | The task is to build or port a tool | Not Thariq's: search publicly for existing implementations first. If one fits, make "adopt instead of build" the first decision; an adopt result ends the task with the recommendation and no plan. | A subagent with web search; spot-check the claims the decision rests on yourself |

**Porting between harnesses:** show a capability map (both harnesses' extension points side by
side, then the source's behaviours by use case with target support marked probed,
documented-unprobed or missing) before asking anything about scope. Settle "can the target do X
at all?" with a small live probe, not by reading.
