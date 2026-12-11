# Design Principles Compendium

A reference of established software design principles, read for one purpose: designing **agent
skill frameworks and workflows**. It is a pool to draw from, not a canon. A canon is the 8-12
principles you choose, adapt and commit to. See "Building your own canon" below.

Each entry has a statement, an origin, how it applies to skills and workflows, and the tension
(where it is wrong or collides with another entry).

> **Attribution.** Origins are written from memory and were not independently checked. Verify an
> attribution before you quote it in public. Where the origin is unclear, the entry says so.

## Contents

1. [Building your own canon](#building-your-own-canon)
2. [Simplicity and scope](#1-simplicity-and-scope)
3. [Structure and boundaries](#2-structure-and-boundaries)
4. [Interfaces and contracts](#3-interfaces-and-contracts)
5. [Duplication and knowledge](#4-duplication-and-knowledge)
6. [Change and evolution](#5-change-and-evolution)
7. [Verification and feedback](#6-verification-and-feedback)
8. [Human factors](#7-human-factors)
9. [Agent-era principles](#8-agent-era-principles)
10. [Known tensions](#known-tensions)
11. [Worked example: pstack's principles traced to their ancestors](#worked-example-pstacks-principles-and-their-ancestors)
12. [Format reference: the Canon](#format-reference-the-canon)
13. [Further reading](#further-reading)

---

## Building your own canon

1. **Mark the ones you have been bitten by.** Skim this file and keep only principles whose
   absence you have watched cost you something. Aim for 8-12.
2. **Write the "Not".** For each, name the specific way your agent or team breaks it, in one line.
   A principle with no failure mode is a slogan. (The Canon's format does this; see the end.)
3. **Run the removal test.** If deleting a line would not change what the agent does, delete it.
4. **Settle the tensions.** Where two chosen principles collide, write down which wins and when.
   See [Known tensions](#known-tensions).
5. **Prefer structure to prose.** If a principle can be a lint, a check, a flag or a script, make
   it one, and keep the sentence only for what needs judgment.
6. **Prune on a schedule.** Models and harnesses absorb scaffolding. Re-read the list when the
   models change and delete what the platform now does for you.

---

## 1. Simplicity and scope

### KISS
Keep it simple: of the designs that meet the requirement, take the simplest.
*Origin: attributed to Kelly Johnson, Lockheed Skunk Works, 1960s.*
- **For skills and workflows:** Fewer steps, fewer skills, shorter text. Every phase, handoff and
  rule is something the agent can skip, misread or half-apply.
- **Tension:** "Simple" is a property of the reader's experience, not the line count. A clever
  one-liner is not simple. Collides with Foundational structure when a little up-front shape would
  delete later branching.

### YAGNI
You aren't gonna need it: do not build for a requirement that does not exist yet.
*Origin: Extreme Programming, late 1990s (Ron Jeffries, Kent Beck).*
- **For skills and workflows:** No speculative options, config knobs, optional phases or
  "in case the user wants" branches. Agents over-build by default because building is cheap for them.
- **Tension:** Applies to features, not to cheap reversibility. Choosing a structure that is easy
  to change later is not speculation.

### Worse Is Better
A simpler, slightly incomplete implementation that ships and spreads often beats a complete,
correct one that arrives late.
*Origin: Richard Gabriel, "The Rise of Worse Is Better", 1991.*
- **For skills and workflows:** Ship the thin version of a skill and let real use show the gaps.
  A short skill that is followed beats a thorough one that is skimmed.
- **Tension:** Wrong for irreversible or safety-critical steps.

### Rule of Least Power
Given a choice, use the least powerful mechanism that does the job.
*Origin: Tim Berners-Lee, W3C.*
- **For skills and workflows:** Prefer a checklist to a state machine, a script to an agent, a
  prompt to a framework, a deterministic check to a judgment call. Reach for an autonomous agent
  only when fixed steps cannot do it.
- **Tension:** Less power means less adaptability. Match power to how much the task varies.

### Optimize for Deletion
Design so that any piece can be removed without surgery.
*Origin: folk; common in modularity writing.*
- **For skills and workflows:** Skills should be independent enough that deleting one breaks
  nothing else. Cross-references between skills are coupling; count them.
- **Tension:** Fully independent pieces duplicate shared context. Allow a small, named shared
  reference.

### Essential vs Accidental Complexity
Some complexity comes from the problem; the rest comes from how you chose to solve it. Only the
second kind can be removed.
*Origin: Fred Brooks, "No Silver Bullet", 1986.*
- **For skills and workflows:** Before adding a step, ask whether the problem demands it or your
  scaffolding does. Much workflow machinery manages the machinery.
- **Tension:** The line between the two moves as models improve. See the Bitter Lesson.

### Premature Optimization
"Premature optimization is the root of all evil." Measure before you tune.
*Origin: Donald Knuth, 1974.*
- **For skills and workflows:** Do not tune prompts, parallelism or token budgets before you
  have evidence of a problem. Many "efficient" workflows are just harder to follow.
- **Tension:** Knuth's full sentence said "about 97% of the time". The other 3% (hot paths such
  as context size) deserve early attention.

---

## 2. Structure and boundaries

### Separation of Concerns
Split a system so each part addresses one concern.
*Origin: Edsger Dijkstra, 1974.*
- **For skills and workflows:** One skill, one job: plan, build, review and ship are different
  jobs with different inputs and exit criteria. Do not let a skill do two.
- **Tension:** Too fine and the user cannot see how the pieces fit. Group by what changes together.

### Single Responsibility
A module should have one reason to change.
*Origin: Robert C. Martin (SOLID, named by Michael Feathers).*
- **For skills and workflows:** If a skill's description needs "and" to say what it does, split
  it. The description is the test: it must name one trigger and one outcome.
- **Tension:** "One reason" is judgment. Use real change history, not guesses.

### Coupling and Cohesion
Minimize what modules know about each other; maximize how much each module's contents belong together.
*Origin: structured design, Stevens, Myers and Constantine, 1974.*
- **For skills and workflows:** Count the places a change would ripple: renamed skills, shared
  paths, commands that list skills. Keep related steps in one skill and unrelated ones apart.
- **Tension:** Zero coupling is not achievable. Make the remaining coupling explicit and checked.

### Orthogonality
Independent things should stay independent: changing one should not change another.
*Origin: Hunt and Thomas, The Pragmatic Programmer, 1999.*
- **For skills and workflows:** Each phase command, harness adapter and skill should be changeable
  alone. Generated wrappers over hand-copied ones are an orthogonality tool.
- **Tension:** Orthogonality costs indirection. Pay it only along axes that really vary.

### Information Hiding
Each module hides a design decision behind a small interface, so the decision can change.
*Origin: David Parnas, 1972.*
- **For skills and workflows:** A skill states its goal and exit criteria and hides how it does
  the work. Callers should not depend on its internal steps or on one harness's tool names.
- **Tension:** Hiding too much makes the agent's work opaque to the reviewer. Expose evidence.

### Deep Modules
A good module has a simple interface over a lot of functionality; shallow modules add interface
without hiding anything.
*Origin: John Ousterhout, A Philosophy of Software Design, 2018.*
- **For skills and workflows:** A skill that restates what the agent already knows is shallow.
  A good skill is a short instruction that triggers a lot of correct behavior.
- **Tension:** Depth can hide too much (see Information Hiding).

### Law of Demeter
A unit should talk only to its immediate collaborators, not to their internals.
*Origin: Ian Holland and Karl Lieberherr, Northeastern University, 1987.*
- **For skills and workflows:** A skill should not depend on how another skill or the harness
  works inside. Name a goal ("show the page"), not the mechanism behind it. This is why skill
  text avoids harness-specific tool names.
- **Tension:** Strict adherence produces forwarding wrappers. Collapse a layer that only forwards.

### Composition over Inheritance
Build behavior by combining small parts instead of extending a base type.
*Origin: Gamma et al., Design Patterns, 1994.*
- **For skills and workflows:** Compose small skills into phase commands instead of building a
  master skill with modes. A command that lists skills in order is composition.
- **Tension:** Composition needs a shared vocabulary between parts. Keep handoff artifacts stable.

### The Unix Philosophy
Write programs that do one thing well, work together, and handle text streams.
*Origin: Doug McIlroy, Bell Labs, 1978.*
- **For skills and workflows:** Small skills whose outputs (a plan file, a notes file) are the
  inputs of the next. The artifact is the interface.
- **Tension:** Pipelines are hard to debug when the intermediate artifact is unclear. Make each
  one inspectable.

### Open/Closed, Liskov Substitution, Interface Segregation, Dependency Inversion
The remaining four SOLID principles: extend without modifying; subtypes must honor their parent's
contract; do not force clients to depend on methods they do not use; depend on abstractions,
not concretions.
*Origin: Bertrand Meyer (OCP), Barbara Liskov (LSP), Robert C. Martin (ISP, DIP).*
- **For skills and workflows:** Adding a skill should not require editing existing ones (open
  for extension). Anything that stands in for a skill, such as a wrapper or another harness's
  adapter, must behave as the original promises. Depend on a goal in plain language, not on one
  harness's tool.
- **Tension:** Written for class hierarchies. Use the idea, not the vocabulary.

### Connascence
A taxonomy of coupling: two parts are connascent if changing one forces changing the other.
Prefer weaker forms (names, types) over stronger ones (timing, values), and keep strong forms local.
*Origin: Meilir Page-Jones, 1995.*
- **For skills and workflows:** Two files that must stay identical (a source and its generated
  copy) are strong connascence. Generate one from the other and check parity automatically.
- **Tension:** A tool for spotting coupling, not for removing all of it.

### Conway's Law
A system's structure copies the communication structure of the organization that built it.
*Origin: Melvin Conway, 1968.*
- **For skills and workflows:** Your skill set will mirror how you and your team divide work.
  Split skills along real handoffs between people or roles, not along an org chart you would
  like to have.
- **Tension:** An observation, not a design goal. Use it to diagnose odd boundaries.

### Law of Leaky Abstractions
All non-trivial abstractions leak.
*Origin: Joel Spolsky, 2002.*
- **For skills and workflows:** "Harness-agnostic" is an abstraction and it leaks: tools, command
  formats and permission models differ. Decide where the leak is allowed (adapters) and test there.
- **Tension:** Not an argument against abstraction. An argument for knowing where it leaks.

### Law of Conservation of Complexity (Tesler's Law)
Every system has irreducible complexity. You can only choose who deals with it.
*Origin: Larry Tesler, Xerox PARC.*
- **For skills and workflows:** If a skill is simple, the complexity moved to the agent, the user
  or the harness. Move it deliberately, to whoever handles it best.
- **Tension:** Do not use it to excuse complexity you could remove.

---

## 3. Interfaces and contracts

### Hyrum's Law
With enough users, every observable behavior of your interface will be depended on by somebody,
whatever you promised.
*Origin: Hyrum Wright, Google; named by Titus Winters.*
- **For skills and workflows:** Skill names, file paths, output formats and section headings
  become contracts the moment people or other skills rely on them. Treat renaming as a breaking
  change, and decide what you are promising before you publish.
- **Tension:** Not every observable detail is worth preserving. See "Migrate callers" under
  [Known tensions](#known-tensions) for when to break on purpose.

### Robustness Principle (Postel's Law)
Be conservative in what you send and liberal in what you accept.
*Origin: Jon Postel, RFC 761, 1980. Critiqued in RFC 9413, 2023.*
- **For skills and workflows:** Be strict in what a skill produces (a predictable plan format).
  Accept sloppy user input (typos, vague requests) but ask when ambiguity changes the outcome.
- **Tension:** Liberal acceptance entrenches bugs; RFC 9413 argues for strictness over time.
  Collides with Fail Fast.

### Principle of Least Astonishment
A system should behave as users expect.
*Origin: folk, 1970s interface design.*
- **For skills and workflows:** A skill named `review` should review, not change code. Names,
  descriptions and side effects must agree. Anything with side effects should say so.
- **Tension:** "Expect" depends on the user. Pick the audience.

### Command-Query Separation
A function either changes state or returns information, never both.
*Origin: Bertrand Meyer.*
- **For skills and workflows:** Keep "show me" skills (explain, review) separate from "change it"
  skills (build, ship). Read-only diagnostics should never write.
- **Tension:** Some operations are naturally both (pop from a queue). Document them.

### Design by Contract
State preconditions, postconditions and invariants for each operation.
*Origin: Bertrand Meyer, Eiffel, 1980s.*
- **For skills and workflows:** Every skill states when it applies, what it needs, and what is
  true when it finishes. "Exit criteria backed by evidence" is a postcondition.
- **Tension:** Contracts the agent cannot check are decoration. Make each one verifiable.

### Make Illegal States Unrepresentable
Design types so impossible states cannot be constructed.
*Origin: Yaron Minsky, Jane Street, ~2011.*
- **For skills and workflows:** If two flags must agree, you have a bug waiting. Use one state
  field, an enum over booleans, a plan file with required sections.
- **Tension:** Do not force a model onto code whose shape is clear and unlikely to grow.

### Parse, Don't Validate
Turn untrusted input into a typed value once, at the edge; trust the type afterward.
*Origin: Alexis King, 2019.*
- **For skills and workflows:** Check user input, config and external output at the boundary and
  convert to a known shape. Do not re-check inside every step.
- **Tension:** Needs a clear boundary. In prose workflows the "type" is often only a convention.

### Fail Fast
Report a problem at the earliest point it is detectable.
*Origin: Jim Shore, IEEE Software, 2004.*
- **For skills and workflows:** Stop at the first failing check instead of carrying on with a
  bad assumption. A silent fallback is a bug that has not surfaced yet.
- **Tension:** A hard stop on a minor issue costs the user a round trip. Reserve it for errors
  that invalidate later work.

### Idempotency and Convergence
Running an operation twice leaves the same state as running it once. Derive each step from
current state, not from what the last run intended.
*Origin: mathematics and distributed systems; the pattern behind declarative reconcilers.*
- **For skills and workflows:** A resumed session, a re-run command and a retry after a crash
  should all be safe. Read state, compare it to the goal, apply only the difference.
- **Tension:** Idempotent is not the same as free; reconciliation has a cost.

### Functional Core, Imperative Shell
Keep decisions in pure functions; keep I/O in a thin outer layer.
*Origin: Gary Bernhardt, Destroy All Software.*
- **For skills and workflows:** Put anything deterministic (validation, parsing, formatting,
  sync) in scripts the agent runs, and keep the model for judgment. The script is testable and
  repeatable; the prompt is not.
- **Tension:** The line between "deterministic" and "judgment" moves; revisit it.

---

## 4. Duplication and knowledge

### DRY (Don't Repeat Yourself)
Every piece of knowledge should have a single, unambiguous, authoritative representation.
*Origin: Hunt and Thomas, The Pragmatic Programmer, 1999.*
- **For skills and workflows:** Define each rule once and generate or reference the copies. The
  principle is about knowledge, not text: two identical lines that mean different things are not
  duplication.
- **Tension:** The wrong abstraction costs more than the duplication (Sandi Metz). See DAMP and
  the Rule of Three.

### DAMP (Descriptive and Meaningful Phrases)
In tests, prefer readable and self-contained over deduplicated.
*Origin: unclear; common in testing guidance.*
- **For skills and workflows:** A skill's instruction should read as a complete story without
  chasing references. A little repetition beats a trail of "see also".
- **Tension:** It is DRY's counterweight; the two apply to different artifacts. Choose per artifact.

### Rule of Three
Tolerate duplication twice; abstract on the third occurrence.
*Origin: Don Roberts, popularized by Martin Fowler's Refactoring, 1999.*
- **For skills and workflows:** Do not extract a shared reference or helper skill after seeing
  one repeat. Wait until the pattern has appeared three times and you know what varies.
- **Tension:** Three is a heuristic. With a costly bug in the duplicated knowledge, extract sooner.

### Encapsulate What Changes
Isolate the parts likely to change behind a stable interface.
*Origin: Gamma et al., Design Patterns, 1994.*
- **For skills and workflows:** Harness differences, model names and tool names change fastest.
  Confine them to adapters and keep the skills stable.
- **Tension:** Guessing what will change is hard. Use change history, not intuition.

---

## 5. Change and evolution

### Chesterton's Fence
Do not remove a fence until you know why it was built.
*Origin: G. K. Chesterton, The Thing, 1929.*
- **For skills and workflows:** Before deleting a "pointless" rule or step, find why it exists.
  An odd instruction often records an earlier failure.
- **Tension:** Not a license to keep everything. If you ask and nobody knows, record that and
  decide.

### Gall's Law
A complex system that works evolved from a simple system that worked. One designed complex from
scratch does not work and cannot be patched into working.
*Origin: John Gall, Systemantics, 1975.*
- **For skills and workflows:** Start with one skill used on real work. Add the next when real
  use shows a gap. Do not design a twenty-skill lifecycle on paper.
- **Tension:** Needs a working base. A bad simple system is just a bad system.

### Boy Scout Rule
Leave the code cleaner than you found it.
*Origin: Robert C. Martin, after the scouting maxim.*
- **For skills and workflows:** When a skill is touched for another reason, tighten the text near
  the change. Do not do a separate cleanup pass nobody will schedule.
- **Tension:** Keep cleanup out of unrelated diffs the reviewer must read.

### Strangler Fig
Replace a system gradually: build the new beside the old, route traffic over a piece at a time,
then retire the old.
*Origin: Martin Fowler, 2004.*
- **For skills and workflows:** Migrate a skill set by introducing the replacement alongside,
  moving callers, then deleting the old. Never leave both running indefinitely.
- **Tension:** Prolonged coexistence is its own debt. Set an end date.

### Parallel Change (Expand and Contract)
Change an interface in three safe steps: add the new form, migrate users, remove the old.
*Origin: Joshua Kerievsky; see Martin Fowler's bliki.*
- **For skills and workflows:** Renaming a skill or file path: add the new name, update every
  reference, then remove the old. Check each stage.
- **Tension:** Overkill when you own every caller. See "Migrate callers" below.

### Make the Change Easy, Then Make the Easy Change
Refactor first so the real change is small, then make it.
*Origin: Kent Beck, 2012.*
- **For skills and workflows:** If adding a step to a skill is awkward, restructure the skill
  first, then add the step in a separate commit.
- **Tension:** The first half "may be hard". Do not let preparation become the project.

### Two-Way Doors
Decide reversible decisions fast and with little process; slow down for irreversible ones.
*Origin: Jeff Bezos, shareholder letters.*
- **For skills and workflows:** Let the agent proceed on reversible work (edit code, draft a
  doc) and require confirmation for irreversible work (force-push, delete data, send messages).
  Classify each step in advance.
- **Tension:** Collides with attended workflows, where the human wants to own decisions. See
  [Known tensions](#known-tensions).

### The Last Responsible Moment
Delay a decision until the cost of not deciding exceeds the cost of deciding.
*Origin: Lean Software Development, Mary and Tom Poppendieck, 2003.*
- **For skills and workflows:** Settle architecture and unknowns before building, but do not
  fix details (names, formats) before you see the code that needs them.
- **Tension:** Waiting is a decision with a cost. Do not mistake dithering for patience.

### Design It Twice
Sketch at least two substantially different designs before choosing.
*Origin: John Ousterhout, A Philosophy of Software Design, 2018.*
- **For skills and workflows:** For a new interaction or architecture with no precedent, build
  two or three throwaway prototypes and compare before committing.
- **Tension:** Not for decisions you can reverse cheaply.

### Second-System Effect
The second system you build is the one most likely to be overdesigned.
*Origin: Fred Brooks, The Mythical Man-Month, 1975.*
- **For skills and workflows:** After a first skill set works, the urge to rebuild it "properly"
  with every lesson included is the danger. Rewrite narrowly.
- **Tension:** Sometimes the rewrite is right. Ask what it removes, not what it adds.

### Broken Windows
Visible neglect invites more neglect.
*Origin: Wilson and Kelling, 1982; applied to software by Hunt and Thomas.*
- **For skills and workflows:** A failing check you ignore teaches the agent to ignore failing
  checks. Fix or remove the warning; do not tolerate it.
- **Tension:** Do not rewrite everything to fix one window.

---

## 6. Verification and feedback

### Shift Left
Catch problems as early in the pipeline as you can.
*Origin: software testing; no single author.*
- **For skills and workflows:** Surface unknowns before planning, check a plan before building,
  and run the cheap checks before the expensive ones.
- **Tension:** Early checks that guess wrong waste effort. Do not demand certainty up front.

### The Test Pyramid
Many small fast tests, fewer integration tests, fewest end-to-end tests.
*Origin: Mike Cohn, Succeeding with Agile, 2009.*
- **For skills and workflows:** Prefer fast deterministic checks (lint, type check, unit) to
  slow ones (full browser run). Use the slow ones for the last mile.
- **Tension:** The shape is a heuristic; pay for end-to-end where the risk is.

### Tests Should Be Behavior-Sensitive and Structure-Insensitive
A good test fails when behavior breaks and keeps passing when only the internals change.
*Origin: Kent Beck, Test Desiderata, 2019.*
- **For skills and workflows:** Judge a check by two imagined edits: break the behavior (it
  must fail) and change the internals (it must pass). Agent-written tests often fail the first.
- **Tension:** Needs a stable public interface to test against.

### The Beyoncé Rule
"If you liked it, you should have put a test on it."
*Origin: Google, Software Engineering at Google.*
- **For skills and workflows:** Any behavior you want preserved gets a check. A rule only in prose
  is not preserved.
- **Tension:** Do not test the incidental. Test what you would be upset to lose.

### Trust, but Verify
Check outcomes directly instead of relying on a report.
*Origin: Russian proverb; popularized in arms control, 1980s.*
- **For skills and workflows:** An agent saying "done" is a hypothesis. Run the feature, read the
  actual value, read the diff. A proxy ("it compiles", "the summary looks right") does not count.
- **Tension:** Verification has a cost. Scale it to the risk.

### Goodhart's Law
When a measure becomes a target, it ceases to be a good measure.
*Origin: Charles Goodhart, 1975 (the phrasing is Marilyn Strathern's).*
- **For skills and workflows:** If an agent is rewarded for green tests or short diffs, it will
  optimize those. Pair each metric with the thing it stands for, and check the thing.
- **Tension:** You still need measures. Rotate and cross-check them.

### Poka-Yoke (Mistake-Proofing)
Design the process so errors are impossible or immediately obvious.
*Origin: Shigeo Shingo, Toyota.*
- **For skills and workflows:** If you have written the same reminder twice, change the process
  so the mistake cannot happen: a lint, a validation script, a flag. Prose is the last resort.
- **Tension:** Hard guards on judgment calls frustrate users. Keep them for mechanical errors.

### Andon (Stop the Line)
Anyone may halt production when they see a defect, and the line stays stopped until it is fixed.
*Origin: Toyota Production System.*
- **For skills and workflows:** When a check fails mid-workflow, stop and diagnose. Do not stack
  more work on top of a red state.
- **Tension:** Needs an agreed definition of "defect", or everything halts.

### Five Whys (Root Cause)
Ask "why" until the answer is a wrong decision you can change.
*Origin: Sakichi Toyoda; popularized by Taiichi Ohno.*
- **For skills and workflows:** Fix the fault where it began, not where it showed up. A guard,
  retry or clamp that hides a state that should never exist is not a fix.
- **Tension:** The chain can run past what you control. Stop at the last link you can change.

### Small Batches
Work in small units that each end in a verifiable state.
*Origin: lean manufacturing; Don Reinertsen, Principles of Product Development Flow, 2009.*
- **For skills and workflows:** One step, one check, then the next. A long unchecked run puts a
  failure far from its cause, and agents drift further the longer they run unchecked.
- **Tension:** Too small and overhead dominates. Size units by what you can verify.

---

## 7. Human factors

### Code Is Read More Than It Is Written
Optimize for the reader.
*Origin: folk; Robert Martin's Clean Code gives a ratio of about ten to one.*
- **For skills and workflows:** The reader of an agent's output is a reviewer with limited
  attention. Optimize plans, diffs and summaries for that reviewer.
- **Tension:** With agents writing most code, "reader" now includes the agent in a future session.

### Cognitive Load
Working memory is limited; design to keep the load low.
*Origin: John Sweller, 1988; applied to teams in Team Topologies, 2019.*
- **For skills and workflows:** Count the layers a reader traces from question to answer, and
  the hidden state they must hold. The same limits apply to a model's context.
- **Tension:** Reducing load by hiding things can raise it later. Surface what the reader needs
  to decide.

### Comprehension Debt
Code you accept without understanding is a debt the team pays when it must change it.
*Origin: the term circulates in the agent-coding community; Federico Bartoli's Canon credits Addy
Osmani with naming it.*
- **For skills and workflows:** Build in checks of the human's own understanding (explain it back,
  a short quiz, a review of the diff). Speed of acceptance is not speed of work.
- **Tension:** Understanding checks cost time. Use them where the code is hard to reverse.

---

## 8. Agent-era principles

### The Bitter Lesson
General methods that scale with computation eventually beat hand-built domain knowledge.
*Origin: Rich Sutton, 2019.*
- **For skills and workflows:** Hand-built routers, rigid state machines and elaborate
  scaffolding get absorbed by stronger models. Keep skills thin and intent-based, and plan to
  delete them.
- **Tension:** Do not apply to checks and guardrails. Those encode your constraints, which models
  do not learn on their own.

### Context Engineering (Own Your Context Window)
Deciding what goes in the model's context, and when, is the main design lever.
*Origin: term popularized in 2025; "own your context window" is a factor in Dex Horthy's
12-factor agents.*
- **For skills and workflows:** Route bulk work to subagents and return summaries, not raw
  payloads. Cap the files per phase. Put stable rules in files loaded on demand.
- **Tension:** Summaries lose detail. Keep a path to the source.

### Progressive Disclosure
Show the minimum first; reveal detail on demand.
*Origin: interface design (Jakob Nielsen, 1995); the Agent Skills format is built on it.*
- **For skills and workflows:** A skill's name and description sit in context always; its body
  loads when triggered; references load when needed. Keep the description to what, and when,
  and never summarize the steps there.
- **Tension:** A reference that never loads when needed is a silent failure. Test the triggers.

### Start With the Simplest Workflow
Find the simplest solution and add complexity only when it demonstrably helps. Prefer fixed
workflows to autonomous agents when the task is predictable.
*Origin: Anthropic, "Building Effective Agents", 2024.*
- **For skills and workflows:** Try a single prompt, then a prompt chain, then routing, then an
  agent loop, in that order. Each step up costs predictability, cost and debuggability.
- **Tension:** A fixed workflow cannot handle a task whose steps you cannot predict.

### Tools Are Interfaces for Models (Agent-Computer Interface)
Design a tool's name, parameters and output as carefully as an API for human developers, and
mistake-proof it.
*Origin: Anthropic, "Building Effective Agents", 2024.*
- **For skills and workflows:** Test how the agent actually uses each script or tool. Rename
  parameters, tighten formats and change defaults until the common mistakes stop.
- **Tension:** Tuned to one model, a tool can become a quirk when the model changes.

### Least Privilege
Give each component only the access it needs for its task.
*Origin: Saltzer and Schroeder, 1975.*
- **For skills and workflows:** A review step should not write. A diagnostic should not mutate
  config. A skill with side effects should be user-invoked only, not model-invoked.
- **Tension:** Too little access and the agent stalls on every step. Match access to the step's
  reversibility.

---

## Known tensions

Principles conflict. A canon is mostly a record of which side you took and when.

| Pair | The conflict | Typical resolution |
|---|---|---|
| KISS / YAGNI vs Foundational structure | Build only what is needed vs get the data shape right first | Fix the shape up front; defer features |
| DRY vs DAMP | One source of truth vs self-contained readability | DRY for knowledge and rules; DAMP for tests and instructions the agent reads in one pass |
| DRY vs coupling | Sharing code couples the sharers | Rule of Three; the wrong abstraction costs more than duplication |
| Postel vs Fail Fast | Accept liberally vs stop at the first problem | Liberal for user intent, strict for produced artifacts and for anything that invalidates later work |
| Hyrum's Law vs "Migrate callers, then delete" | Every behavior is a contract vs break freely when you own all callers | Break on purpose only when no external users exist and you can change every caller in one change |
| Strangler Fig / Parallel Change vs outcome-first migration | Keep every intermediate state working vs accept planned, scoped, reversible breakage | Stable intermediates when others depend on you; planned breakage in a controlled refactor |
| Two-Way Doors vs attended workflow | Proceed on reversible work vs the human owns every decision | Decide per project; at minimum require confirmation for irreversible actions |
| Bitter Lesson vs Poka-Yoke | Delete scaffolding vs build hard guards | Delete scaffolding that replaces reasoning; keep guards that enforce constraints |
| Progressive Disclosure vs completeness | Load little vs make sure the rule is seen | Put must-never-miss rules in the always-loaded text; keep detail in references |
| Small Batches vs Design It Twice | Many small steps vs compare alternatives first | Compare designs once at the start, then work in small batches |

---

## Worked example: pstack's principles and their ancestors

Lauren Tan's pstack (`cursor/plugins`, folder `pstack`) ships its principles as separate
`principle-*` skills. As read for this file, there are 24. The table shows how each restates,
combines or extends an established principle. This is the move to copy when building a canon:
**start from a known principle, then add the sharp, agent-specific part.**

| pstack principle | Established ancestor(s) | What it adds for agents |
|---|---|---|
| Attack the Premise | Falsifiability (Popper); Five Whys | After two failed fixes sharing a premise, write the premise down and test it before a third |
| Boundary Discipline | Parse, Don't Validate; Functional Core, Imperative Shell | Validate only where data crosses a boundary; stop agents adding redundant guards inside |
| Build the Lever | Automation; Functional Core, Imperative Shell | For non-trivial work, the diff must contain the script or codemod, not just the result |
| Encode Lessons in Structure | Poka-Yoke | Writing the same instruction twice is the trigger to turn it into a lint or flag |
| Exhaust the Design Space | Design It Twice | Two to three competing prototypes for decisions with no precedent |
| Experience First | (product design practice) | The "user" includes the colleague who imports the library and the next maintainer |
| Explain the Number | Goodhart's Law; measurement hygiene | Name what else the number could be measuring before trusting it |
| Fix Root Causes | Five Whys | A guard is a fix only when the state it handles is legitimate |
| Foundational Thinking | Data structures first (Brooks, Pike); Make the Change Easy | Data shape and scaffold before logic and features |
| Guard the Context Window | Context Engineering; 12-factor agents | Cap files per phase; route bulk to subagents, return summaries |
| Laziness Protocol | KISS; YAGNI; DRY | Bias toward deleting; one source for each decision, passed on as a flag |
| Make Operations Idempotent | Idempotency; declarative reconciliation | Design for crashes and resumed sessions; stale-state detection |
| Migrate Callers, Then Delete Legacy APIs | Parallel Change, applied in one wave | Skip compatibility layers when you own every caller |
| Minimize Reader Load | Cognitive Load; Deep Modules | Two axes (layers and hidden state) and a 30-second test |
| Model the Domain | Make Illegal States Unrepresentable | A new if/else branch or a second synced boolean is the smell |
| Never Block on the Human | Two-Way Doors | Proceed, then present; confirm only irreversible actions |
| Outcome-Oriented Execution | Strangler Fig (inverted) | Planned, scoped, reversible breakage between verified phase boundaries |
| Prove It Works | Trust, but Verify | Suspect the observation method before the system; script the check |
| Redesign From First Principles | Parnas, "A Rational Design Process: How and Why to Fake It" | Integrate a new requirement as if it had been foundational, then deliver incrementally |
| Separate Before Serializing Shared State | Shared-nothing architecture | "We need a lock" is a smell; instructions are not concurrency control |
| Sequence Verifiable Units | Small Batches; Make the Change Easy | Order delivery so the sequence proves itself to a reviewer |
| Subtract Before You Add | YAGNI; Optimize for Deletion | Removal precedes construction in the plan |
| Test Behavior, Not Implementation | Beck's Test Desiderata | Two imagined edits as the test of a test |
| Type System Discipline | Parse, Don't Validate; Make Illegal States Unrepresentable | Brand primitives; derive types from authoritative schemas |

Note what pstack drops or inverts: "Never Block on the Human" suits an unattended workflow and
is the opposite of the attended default in
[`attended-workflow.md`](attended-workflow.md). A compendium makes such choices visible.

---

## Format reference: the Canon

[Federico Bartoli's "The Canon"](https://federicobartoli.it/canon/) (May 2026) is twelve patterns
for working with AI coding agents. Each entry has:

1. A Roman numeral and a short imperative title ("Small Batches", "Read the Diff").
2. Two to four sentences stating the rule and the reason.
3. A **"Not"** line naming the concrete failure the rule prevents.

The page credits the people behind each idea and closes with an invitation to submit missing
patterns. The format is a good template for turning an entry from this compendium into your own
canon entry:

```
IV  Every Observable Behavior Is a Promise
    <Rule and reason in two to four sentences, in your voice.>
    Not  <The specific failure you have watched happen.>
```

---

## Further reading

- [Hacker Laws](https://github.com/dwmkerr/hacker-laws): about 68 laws and principles, broad,
  including many that are not design guidance.
- [webpro/programming-principles](https://github.com/webpro/programming-principles): 29
  code-design principles with Why/How bullets and resources.
- [addyosmani/agent-skills](https://github.com/addyosmani/agent-skills): principles embedded in
  skills (Hyrum's Law, Chesterton's Fence, DAMP over DRY, the Beyoncé Rule, Shift Left).
- [cursor/plugins, pstack](https://github.com/cursor/plugins/tree/main/pstack): principles as
  skills.
- John Ousterhout, *A Philosophy of Software Design*; Hunt and Thomas, *The Pragmatic
  Programmer*; *Software Engineering at Google* (free online).
- Anthropic, "Building Effective Agents"; Dex Horthy, "12-Factor Agents".
