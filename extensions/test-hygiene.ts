import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

const TEST_HYGIENE_RULE = [
  "When writing or editing tests:",
  "- Test observable behavior through the public interface (returns, errors, state, external effects), never private helpers or internal call order.",
  "- Two-edit check: every test must fail if behavior breaks and survive if internals are refactored.",
  '- One case per distinct boundary; pair "never happens" assertions with a "does happen" case.',
].join("\n");

export default function testHygieneExtension(pi: ExtensionAPI) {
  pi.on("before_agent_start", async (event) => {
    if (!event.systemPromptOptions?.sections) return;
    event.systemPromptOptions.sections.test_hygiene = TEST_HYGIENE_RULE;
  });
}
