---
name: Quiz
description: Checks that the user understands a change before they merge it - an HTML report on the diff with a quiz they must pass. Load only when the user runs "@quiz" (optionally with a branch, commit range, PR or path).
license: MIT
metadata:
  author: Tyler Reagan (https://github.com/Tyler-Reagan), after Thariq Shihipar
  version: "0.2.0"
  opencode/autoinvoke: false
---

# Quiz

Thariq Shihipar's "quiz before merge" ("I only merge after I pass the quiz"), on its own. The
user runs it when they want it, on any change, with or without a Pathfinder run. His prompt:

> I want to make sure I understand everything that happened in this change before I merge. Give
> me an HTML report on the [X] diff — context, intuition, what was done — with a quiz at the
> bottom that I must pass.

The point is the user's understanding, not the code's quality: "the artifact won't let you feel
done until you actually are". Never start it yourself or offer it.

## 1. Pick the change

- `@quiz <target>`: a branch, a commit range, a PR number (`gh pr diff`), or a path.
- `@quiz` alone: uncommitted changes if there are any, else the current branch against its base
  (`git merge-base HEAD main`, or the repo's default branch). Say in one line which diff you took;
  if it's ambiguous (both uncommitted work and branch commits), ask with `question`.
- Read the whole diff and enough of the surrounding files to explain it. If a plan or notes file
  for this change exists (a Pathfinder plan in `~/.opencode/plan/` whose task matches, or
  `<plan>-notes.md`), read its Decisions and Deviations: they say what the user chose and what
  changed under them, which is where the best questions are.

## 2. The report

One HTML file, `<workspace>/opencode-pages/YYYY-MM-DD_HHMMSS-quiz-<slug>.html` (create the folder if
missing; it is gitignored globally). Short text, diagrams where they explain more than prose, real
names from the diff. Open `unknowns/11` in `~/Projects/reference-repos/html-effectiveness` for the
shape of a quiz page; copy its structure, not its look.

1. **Context:** what problem this change answers and where it sits in the system.
2. **Intuition:** the idea behind the approach, and the alternatives it didn't take.
3. **What was done:** the change file by file or by concern, with the lines that matter.
4. **Quiz:** 5–8 questions, numbered, no answers on the page.

Show it with `browser.tabs.open({ path })` in the desktop app; outside it, serve `opencode-pages/`
over `127.0.0.1` (`python3 -m http.server --bind 127.0.0.1 --directory opencode-pages`) for `browse`
(leave `OPENCODE_BROWSER_ALLOW_FILE_URLS` off) or give the absolute path once. Check it renders,
then end the turn so the user can read it.

## 3. The quiz

- **Ask about the why and the consequences:** why this approach, what breaks if a line is
  removed, what happens on an edge case, which decision would have to change to do X. Not trivia
  (names, counts, line numbers).
- Weight questions to the decisions and deviations, and to anything surprising in the diff.
- Mix formats: a few multiple-choice (plausible distractors) and at least two the user answers
  in their own words.
- Take the answers through one `question` form (free text is added automatically); if the user
  prefers, they can answer in chat.

## 4. Grade

- Per question: right, partly, or wrong, with the correct answer and the file:line that shows it.
- **Pass** only when every question is right or partly right on a minor point. Otherwise say which
  parts of the change they don't yet understand, explain them, and offer a short retest on just
  those (new questions, not the same ones).
- Be strict, not a rubber stamp. The quiz never blocks anything on its own; merging stays the
  user's call.
