# Thariq's prompts (exact quotes)

Source: `https://github.com/ThariqS/html-effectiveness` (fetched 2026-11-29, "not maintained").
Raw URL base: `https://raw.githubusercontent.com/ThariqS/html-effectiveness/main/`. Each page shows its
prompt in a "The prompt" card. Quotes are verbatim; surrounding curly quotes on some pages dropped.

## `unknowns/` (the loop)

| Stage | Technique | Page | Prompt |
|---|---|---|---|
| Before | Blindspot pass | `unknowns/01-blindspot-pass.html` | I'm adding a new SSO auth provider to Acme but I've never touched the auth module. Do a blindspot pass: find my unknown unknowns in this part of the codebase, explain each one, and tell me how to prompt you better for the implementation. |
| Before | Teach me the domain | `unknowns/02-color-grading-explainer.html` | I don't know what color grading is but I need to grade the Acme launch video. Teach me color grading well enough that I understand my unknown unknowns and can prompt you with real vocabulary. |
| Before | Design directions | `unknowns/03-design-directions.html` | I want a review-queue dashboard for Acme but I have no visual taste and don't know what's possible. Make me one HTML page with 4 wildly different design directions so I can react to them. |
| Before | Mock before you wire | `unknowns/04-toolbar-mock.html` | Before wiring anything up, make a single HTML file mocking Acme's new frame-annotation toolbar with fake data. I want to react to the layout before you touch the real app. |
| Before | Brainstorm options | `unknowns/05-churn-brainstorm.html` | Here's my rough problem: Acme users churn after onboarding. Search the codebase and brainstorm 10 places we could intervene, from cheapest to most ambitious. I'll tell you which ones resonate. |
| Before | Interview | `unknowns/06-interview.html` | Interview me one question at a time about anything still ambiguous in the annotation-export feature. Prioritize questions where my answer would change the architecture. |
| Before | Point at a reference | `unknowns/07-reference-port.html` | This Rust crate in vendor/rate-limiter implements the exact backoff behavior I want. Read it and reimplement the same semantics in our TypeScript API client — but first show me a semantics map so I can confirm you understood it. |
| Before | Plan, decisions first | `unknowns/08-implementation-plan.html` | Write an implementation plan for annotation export as HTML, but lead with the decisions I'm most likely to tweak: data model changes, new type interfaces, and anything user-facing. Bury the mechanical refactoring at the bottom — I trust you on that part. |
| During | Implementation notes | `unknowns/09-implementation-notes.html` | Keep an implementation-notes file as you build the export feature. If you hit an edge case that forces you to deviate from the plan, pick the conservative option, log it under 'Deviations', and keep going. |
| After | Buy-in doc | `unknowns/10-pitch-doc.html` | Package the prototype, the spec, and the implementation notes into a single doc I can drop in Slack to get buy-in on shipping annotation export. Lead with the demo. |
| After | Quiz before merge | `unknowns/11-change-quiz.html` | I want to make sure I understand everything that happened in this change before I merge. Give me an HTML report on the export-feature diff — context, intuition, what was done — with a quiz at the bottom that I must pass. |

Page framing: 02 says "ask Claude to teach you the domain's vocabulary — so your next prompt uses the
words a professional would"; 06 says "one question at a time, ordered by how much each answer would
change the architecture"; 11 says "the artifact won't let you feel done until you actually are".

## Top-level demos (plain prompts, same format)

| Use | Page | Prompt |
|---|---|---|
| Explore approaches | `01-exploration-code-approaches.html` | Show me three different ways to implement debounced search for the task filter input in our React codebase, with tradeoffs for each. |
| Explore visuals | `02-exploration-visual-designs.html` | Explore four visual directions for our empty-state component. Render each live so we can compare tone, density, and how well they hold up on light and dark surfaces. |
| Plan for handoff | `16-implementation-plan.html` | Create a thorough implementation plan for adding threaded comments to task cards. Include mockups, the data flow from client to persistence, the key code I'll need to write, and a risk table. Make it easy to skim on a phone — I'm going to pass this to the implementer as-is. |
| PR write-up | `17-pr-writeup.html` | Write up PR #312 for my reviewers. Explain the motivation, walk them through the change file by file with the why for each, show before/after behavior, and tell them exactly where to focus. They haven't touched the notification code in six months. |

Pages 03, 04, 05, 06–15, 18–19 have no prompt card in the markup (03 code review PR and 04 code
understanding are rendered examples only); 20 is an editor tool, not a prompt.
