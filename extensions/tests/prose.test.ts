import assert from "node:assert/strict";
import test from "node:test";
import { findProseTells, isHumanMarkdown } from "../prose.ts";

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
