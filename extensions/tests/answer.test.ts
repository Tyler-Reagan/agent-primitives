import assert from "node:assert/strict";
import test from "node:test";
import { formatAnswers, parseQuestions, recommendationAnswer } from "../answer.ts";

test("parseQuestions accepts plain and fenced JSON arrays of strings", () => {
  assert.deepEqual(parseQuestions('{"questions":["Keep /handoff?","Which model?"]}'), [
    "Keep /handoff?",
    "Which model?",
  ]);
  assert.deepEqual(parseQuestions('Sure:\n```json\n{"questions":["Only one"]}\n```'), ["Only one"]);
});

test("parseQuestions extracts the JSON object out of surrounding prose", () => {
  assert.deepEqual(parseQuestions('Here you go: {"questions":["A question"]} thanks'), [
    "A question",
  ]);
});

test("parseQuestions keeps commas before brackets inside strings and repairs trailing commas", () => {
  assert.deepEqual(parseQuestions('{"questions":["Use [a, ] or {b, }?"]}'), ["Use [a, ] or {b, }?"]);
  assert.deepEqual(parseQuestions('{"questions":["One",],}'), ["One"]);
});

test("parseQuestions rejects malformed payloads", () => {
  assert.deepEqual(parseQuestions('{"questions":[]}'), []);
  assert.equal(parseQuestions("No questions found"), null);
  assert.equal(parseQuestions('{"questions":[""]}'), null);
  assert.equal(parseQuestions('{"questions":[42]}'), null);
  assert.equal(parseQuestions('{"notQuestions":[]}'), null);
});

test("formatAnswers pairs each question with its answer and marks blanks", () => {
  assert.equal(
    formatAnswers(["Which model?", "Keep /handoff?"], ["deepseek", "  "]),
    "Q: Which model?\nA: deepseek\n\nQ: Keep /handoff?\nA: (no answer)",
  );
});

test("recommendationAnswer extracts the question's recommendation and falls back when absent", () => {
  assert.equal(
    recommendationAnswer("Keep /handoff? Recommendation: keep it. Reason: it is used daily."),
    "keep it.",
  );
  assert.equal(recommendationAnswer("Which model?"), "Go with your recommendation.");
});
