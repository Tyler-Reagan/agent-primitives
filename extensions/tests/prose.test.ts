import assert from "node:assert/strict";
import test from "node:test";
import proseExtension, { findProseTells, isHumanMarkdown } from "../prose.ts";

test("isHumanMarkdown skips non-md and agent-facing docs", () => {
  assert.equal(isHumanMarkdown("README.md"), true);
  assert.equal(isHumanMarkdown("docs/guide.md"), true);
  assert.equal(isHumanMarkdown("src/app.ts"), false);
  assert.equal(isHumanMarkdown("AGENTS.md"), false);
  assert.equal(isHumanMarkdown("skills/zmk/SKILL.md"), false);
  assert.equal(isHumanMarkdown("CLAUDE.md"), false);
});

test("findProseTells catches mechanical tells and ignores code", () => {
  const clean = [
    "---",
    "title: Don't flag — delve in frontmatter",
    "---",
    "# Guide",
    "",
    "Use plain verbs and straight quotes.",
    "",
    "```ts",
    'const x = "delve — leverage 🚀";',
    "```",
    "",
    "Inline `delve — “curly”` is ignored.",
  ].join("\n");
  assert.deepEqual(findProseTells(clean), []);

  const sloppy =
    "This tool serves as a crucial hub — we leverage it in order to delve into “docs” 🚀.";
  const tells = findProseTells(sloppy);
  assert.equal(tells.length, 5);
});

test("findProseTells does not count legal symbols as emojis", () => {
  assert.deepEqual(findProseTells("Acme\u00a9 Widget\u00ae Gizmo\u2122"), []);
  assert.deepEqual(findProseTells("Ship it \u{1F680}"), ["decorative emojis (1)"]);
});

test("the tool_result hook checks only the newly written text", async () => {
  let handler: any;
  proseExtension({ on: (_name: string, fn: unknown) => (handler = fn) } as any);
  const run = (toolName: string, input: object) =>
    handler({ toolName, input: { path: "README.md", ...input }, content: [] });

  // Nothing is read from disk: only the input text is checked.
  assert.equal(await run("edit", { edits: [{ oldText: "a \u2014 b", newText: "Plain." }] }), undefined);
  assert.equal(await run("write", { content: "Plain." }), undefined);
  assert.match((await run("write", { content: "a \u2014 b" })).content[0].text, /em\/en dashes \(1\)/);

  // A fragment that stops inside a code block does not hide or expose its neighbours.
  const result = await run("edit", {
    edits: [{ newText: "```ts\nconst a = 1; // \u2014" }, { newText: "We delve." }],
  });
  assert.match(result.content[0].text, /AI vocabulary: delve/);
  assert.doesNotMatch(result.content[0].text, /em\/en dashes/);
});
