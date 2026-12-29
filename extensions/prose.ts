import path from "node:path";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

const SKIP_BASENAMES = new Set(["agents.md", "claude.md", "skill.md"]);

const AI_VOCAB =
  /\b(additionally|crucial|delve|enhance|foster|landscape|pivotal|showcase|testament|underscore|vibrant|utilize|leverage)\b/gi;

const FILLER_PHRASES =
  /\b(serves as|stands as|boasts|in order to|it is important to note|i hope this helps|let me know if)\b/gi;

const CURLY_QUOTES = /[“”‘’]/g;
const DASHES = /[—–]/g;
const EMOJIS = /(?![©®™])\p{Extended_Pictographic}/gu;

export function isHumanMarkdown(filePath: string): boolean {
  if (!filePath.toLowerCase().endsWith(".md")) return false;
  return !SKIP_BASENAMES.has(path.basename(filePath).toLowerCase());
}

/** Strip YAML front matter, fenced code blocks, and inline code so prose checks ignore code. */
function stripNonProse(markdown: string): string {
  let text = markdown.replace(/^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/, "");
  // An unclosed fence runs to the end, so a fragment that stops mid-block is not read as prose.
  text = text.replace(/^([`~]{3,}).*\r?\n[\s\S]*?(?:^\1[ \t]*$|(?![\s\S]))/gm, "");
  return text.replace(/`[^`\r\n]+`/g, "");
}

function uniqueMatches(text: string, pattern: RegExp): string[] {
  const hits = text.match(pattern);
  if (!hits) return [];
  return [...new Set(hits.map((h) => h.toLowerCase()))];
}

export function findProseTells(...fragments: string[]): string[] {
  const prose = fragments.map(stripNonProse).join("\n");
  const tells: string[] = [];

  const dashes = prose.match(DASHES);
  if (dashes) tells.push(`em/en dashes (${dashes.length}) — use periods or commas`);

  const quotes = prose.match(CURLY_QUOTES);
  if (quotes) tells.push(`curly quotes (${quotes.length}) — use straight quotes`);

  const emojis = prose.match(EMOJIS);
  if (emojis) tells.push(`decorative emojis (${emojis.length})`);

  const vocab = uniqueMatches(prose, AI_VOCAB);
  if (vocab.length) tells.push(`AI vocabulary: ${vocab.join(", ")}`);

  const filler = uniqueMatches(prose, FILLER_PHRASES);
  if (filler.length) tells.push(`filler/inflated phrases: ${filler.join(", ")}`);

  return tells;
}

export default function proseExtension(pi: ExtensionAPI) {
  pi.on("tool_result", async (event) => {
    if (event.isError) return;
    if (event.toolName !== "write" && event.toolName !== "edit") return;

    const rawPath = event.input?.path;
    if (typeof rawPath !== "string" || !isHumanMarkdown(rawPath)) return;

    // Only the newly written text, so a small edit does not prompt rewriting older prose.
    const written =
      event.toolName === "write"
        ? [event.input.content as string]
        : (event.input.edits as { newText: string }[]).map((edit) => edit.newText);
    const tells = findProseTells(...written);
    if (tells.length === 0) return;

    const note = [
      `[prose] Mechanical tells in ${rawPath}:`,
      ...tells.map((t) => `- ${t}`),
      "Fix these inline (plain verbs, straight quotes, periods/commas instead of dashes, no emojis).",
    ].join("\n");

    return {
      content: [...event.content, { type: "text", text: `\n${note}` }],
    };
  });
}
