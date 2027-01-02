import type { ExtensionAPI, ExtensionContext } from "@earendil-works/pi-coding-agent";
import type { Component, EditorTheme, TUI } from "@earendil-works/pi-tui";

/**
 * Parse JSON, repairing trailing commas (a common small-model mistake) only when
 * the text is not already valid, so strings in valid JSON stay intact. Keeps the
 * extension free of runtime pi-ai imports so its pure helpers stay testable without pi.
 */
function parseJson<T>(json: string): T {
  try {
    return JSON.parse(json) as T;
  } catch {
    return JSON.parse(json.replace(/,\s*([}\]])/g, "$1")) as T;
  }
}

const EXTRACTION_PROMPT = `Extract every question the assistant is asking the user, from the assistant message below.

Return a JSON object with this exact shape:
{"questions":["question one","question two"]}

Rules:
- One string per question, in order.
- Preserve the full question text, including any "Recommendation:" or "Reason:" that belongs to it.
- Do not merge two questions into one string.
- If there are no questions, return {"questions":[]}.
- Return only the JSON object, no prose.`;

/** Parse a "questions" array of strings from the model's JSON output. */
export function parseQuestions(text: string): string[] | null {
  const candidates: string[] = [text.trim()];
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced) candidates.unshift(fenced[1].trim());
  const first = text.indexOf("{");
  const last = text.lastIndexOf("}");
  if (first !== -1 && last > first) candidates.push(text.slice(first, last + 1));

  for (const candidate of candidates) {
    try {
      const parsed = parseJson<unknown>(candidate);
      if (typeof parsed !== "object" || parsed === null) continue;
      const questions = (parsed as Record<string, unknown>).questions;
      if (!Array.isArray(questions)) continue;
      const out: string[] = [];
      let ok = true;
      for (const q of questions) {
        if (typeof q !== "string" || !q.trim()) {
          ok = false;
          break;
        }
        out.push(q.trim());
      }
      if (ok) return out;
    } catch {
      // try the next candidate
    }
  }
  return null;
}

async function extractQuestions(ctx: ExtensionContext, source: string): Promise<string[] | string> {
  const response = await ctx.modelRegistry.complete(
    ctx.model!,
    {
      systemPrompt: EXTRACTION_PROMPT,
      messages: [
        {
          role: "user",
          content: [{ type: "text", text: source }],
          timestamp: Date.now(),
        },
      ],
    },
    {},
  );
  if (response.stopReason === "aborted") return "Cancelled";
  if (response.stopReason === "error") return response.errorMessage ?? "question extraction failed";
  const text = response.content
    .filter((c): c is { type: "text"; text: string } => c.type === "text")
    .map((c) => c.text)
    .join("\n");
  const questions = parseQuestions(text);
  return questions ?? "question extraction returned invalid JSON";
}


/** Compile filled answers into the Q:/A: message body. */
export function formatAnswers(questions: string[], answers: string[]): string {
  return questions
    .map((q, i) => `Q: ${q}\nA: ${answers[i]?.trim() || "(no answer)"}`)
    .join("\n\n");
}

/** Fill answer with the recommendation embedded in the question, if present. */
export function recommendationAnswer(question: string): string {
  const match = question.match(/Recommendation:\s*(.+?)(?=\s*(?:Reason:|\n|$))/is);
  return match?.[1].trim() || "Go with your recommendation.";
}

export const CLARIFY_ANSWER = "Needs clarification: please explain the options and tradeoffs before I decide.";

/** Show upstream-style one-question-at-a-time Q&A editor. */
async function showAnswerEditor(questions: string[], ctx: ExtensionContext): Promise<string | null> {
  const { Editor, Key, matchesKey, visibleWidth, wrapTextWithAnsi } = await import(
    "@earendil-works/pi-tui"
  );
  /** Interactive one-question-at-a-time Q&A component. */
  class QnAComponent implements Component {
    private questions: string[];
    private answers: string[];
    private currentIndex = 0;
    private editor: InstanceType<typeof Editor>;
    private tui: TUI;
    private onDone: (result: string | null) => void;
    private showingConfirmation = false;
    private cachedWidth?: number;
    private cachedLines?: string[];

    private dim = (s: string) => `\x1b[2m${s}\x1b[0m`;
    private bold = (s: string) => `\x1b[1m${s}\x1b[0m`;
    private cyan = (s: string) => `\x1b[36m${s}\x1b[0m`;
    private green = (s: string) => `\x1b[32m${s}\x1b[0m`;
    private yellow = (s: string) => `\x1b[33m${s}\x1b[0m`;
    private gray = (s: string) => `\x1b[90m${s}\x1b[0m`;

    constructor(questions: string[], tui: TUI, onDone: (result: string | null) => void) {
      this.questions = questions;
      this.answers = questions.map(() => "");
      this.tui = tui;
      this.onDone = onDone;

      const editorTheme: EditorTheme = {
        borderColor: this.dim,
        selectList: {
          selectedPrefix: this.cyan,
          selectedText: (s: string) => `\x1b[44m${s}\x1b[0m`,
          description: this.gray,
          scrollInfo: this.dim,
          noMatch: this.yellow,
        },
      };

      this.editor = new Editor(tui, editorTheme);
      this.editor.disableSubmit = true;
      this.editor.onChange = () => {
        this.invalidate();
        this.tui.requestRender();
      };
    }

    private saveCurrentAnswer(): void {
      this.answers[this.currentIndex] = this.editor.getText();
    }

    private navigateTo(index: number): void {
      if (index < 0 || index >= this.questions.length) return;
      this.saveCurrentAnswer();
      this.currentIndex = index;
      this.editor.setText(this.answers[index] || "");
      this.invalidate();
    }

    private submit(): void {
      this.saveCurrentAnswer();
      this.onDone(formatAnswers(this.questions, this.answers));
    }

    private cancel(): void {
      this.onDone(null);
    }

    invalidate(): void {
      this.cachedWidth = undefined;
      this.cachedLines = undefined;
    }

    handleInput(data: string): void {
      if (this.showingConfirmation) {
        if (matchesKey(data, Key.enter) || data.toLowerCase() === "y") {
          this.submit();
          return;
        }
        if (matchesKey(data, Key.escape) || data.toLowerCase() === "n") {
          this.showingConfirmation = false;
          this.invalidate();
          this.tui.requestRender();
          return;
        }
        return;
      }

      if (matchesKey(data, Key.escape)) {
        this.cancel();
        return;
      }

      if (matchesKey(data, Key.right)) {
        if (this.currentIndex < this.questions.length - 1) {
          this.navigateTo(this.currentIndex + 1);
          this.tui.requestRender();
        }
        return;
      }
      if (matchesKey(data, Key.left)) {
        if (this.currentIndex > 0) {
          this.navigateTo(this.currentIndex - 1);
          this.tui.requestRender();
        }
        return;
      }

      if (matchesKey(data, Key.ctrl("r")) || matchesKey(data, Key.ctrl("c"))) {
        this.editor.setText(
          matchesKey(data, Key.ctrl("r"))
            ? recommendationAnswer(this.questions[this.currentIndex])
            : CLARIFY_ANSWER,
        );
        this.saveCurrentAnswer();
        if (this.currentIndex < this.questions.length - 1) {
          this.navigateTo(this.currentIndex + 1);
        }
        this.invalidate();
        this.tui.requestRender();
        return;
      }

      if (matchesKey(data, Key.enter) && !matchesKey(data, Key.shift("enter"))) {
        this.saveCurrentAnswer();
        if (this.currentIndex < this.questions.length - 1) {
          this.navigateTo(this.currentIndex + 1);
        } else {
          this.showingConfirmation = true;
          this.invalidate();
        }
        this.tui.requestRender();
        return;
      }

      this.editor.handleInput(data);
      this.invalidate();
      this.tui.requestRender();
    }

    render(width: number): string[] {
      if (this.cachedLines && this.cachedWidth === width) {
        return this.cachedLines;
      }

      const lines: string[] = [];
      const boxWidth = Math.min(width - 4, 120);
      const contentWidth = boxWidth - 4;
      const horizontalLine = (count: number) => "─".repeat(count);

      const boxLine = (content: string, leftPad = 2): string => {
        const paddedContent = " ".repeat(leftPad) + content;
        const contentLen = visibleWidth(paddedContent);
        const rightPad = Math.max(0, boxWidth - contentLen - 2);
        return this.dim("│") + paddedContent + " ".repeat(rightPad) + this.dim("│");
      };

      const emptyBoxLine = () => this.dim("│") + " ".repeat(boxWidth - 2) + this.dim("│");

      const padToWidth = (line: string): string => {
        const len = visibleWidth(line);
        return line + " ".repeat(Math.max(0, width - len));
      };

      lines.push(padToWidth(this.dim("╭" + horizontalLine(boxWidth - 2) + "╮")));
      const title = `${this.bold(this.cyan("Questions"))} ${this.dim(`(${this.currentIndex + 1}/${this.questions.length})`)}`;
      lines.push(padToWidth(boxLine(title)));
      lines.push(padToWidth(this.dim("├" + horizontalLine(boxWidth - 2) + "┤")));

      const progressParts: string[] = [];
      for (let i = 0; i < this.questions.length; i++) {
        const answered = (this.answers[i]?.trim() || "").length > 0;
        const current = i === this.currentIndex;
        if (current) {
          progressParts.push(this.cyan("●"));
        } else if (answered) {
          progressParts.push(this.green("●"));
        } else {
          progressParts.push(this.dim("○"));
        }
      }
      lines.push(padToWidth(boxLine(progressParts.join(" "))));
      lines.push(padToWidth(emptyBoxLine()));

      const q = this.questions[this.currentIndex];
      const wrappedQuestion = wrapTextWithAnsi(`${this.bold("Q:")} ${q}`, contentWidth);
      for (const line of wrappedQuestion) {
        lines.push(padToWidth(boxLine(line)));
      }

      lines.push(padToWidth(emptyBoxLine()));

      const answerPrefix = this.bold("A: ");
      const editorWidth = contentWidth - 4 - 3;
      const editorLines = this.editor.render(editorWidth);
      for (let i = 1; i < editorLines.length - 1; i++) {
        lines.push(padToWidth(boxLine(i === 1 ? answerPrefix + editorLines[i] : "   " + editorLines[i])));
      }

      lines.push(padToWidth(emptyBoxLine()));
      lines.push(padToWidth(this.dim("├" + horizontalLine(boxWidth - 2) + "┤")));

      const footer = this.showingConfirmation
        ? `${this.yellow("Submit all answers?")} ${this.dim("(Enter/y to confirm, Esc/n to cancel)")}`
        : `${this.dim("←/→")} nav · ${this.dim("Enter")} ${this.currentIndex < this.questions.length - 1 ? "next" : "submit"} · ${this.dim("Ctrl+R")} recommend · ${this.dim("Ctrl+C")} clarify · ${this.dim("Esc")} cancel`;
      lines.push(...wrapTextWithAnsi(footer, contentWidth).map((line) => padToWidth(boxLine(line))));
      lines.push(padToWidth(this.dim("╰" + horizontalLine(boxWidth - 2) + "╯")));

      this.cachedWidth = width;
      this.cachedLines = lines;
      return lines;
    }
  }

  return ctx.ui.custom<string | null>(
    (tui, _theme, _kb, done) => {
      return new QnAComponent(questions, tui, done);
    },
    { blocked: { kind: "question", message: "Answer questions" } },
  );
}

export default function answerExtension(pi: ExtensionAPI) {
  const answerHandler = async (ctx: ExtensionContext) => {
    if (!ctx.hasUI) {
      ctx.ui.notify("answer requires interactive mode", "error");
      return;
    }
    if (!ctx.model) {
      ctx.ui.notify("No model selected", "error");
      return;
    }

    const branch = ctx.sessionManager.getBranch();
    let source: string | undefined;
    for (let i = branch.length - 1; i >= 0; i--) {
      const entry = branch[i];
      if (entry.type !== "message") continue;
      const msg = entry.message;
      if (!("role" in msg) || msg.role !== "assistant") continue;
      if (msg.stopReason !== "stop") {
        ctx.ui.notify(`Last assistant message incomplete (${msg.stopReason})`, "error");
        return;
      }
      const text = msg.content
        .filter((c): c is { type: "text"; text: string } => c.type === "text")
        .map((c) => c.text)
        .join("\n");
      if (text.trim()) {
        source = text;
        break;
      }
    }
    if (!source) {
      ctx.ui.notify("No assistant messages found", "error");
      return;
    }

    const extracted = await extractQuestions(ctx, source);
    if (typeof extracted === "string") {
      if (extracted !== "Cancelled") ctx.ui.notify(extracted, "error");
      return;
    }
    if (extracted.length === 0) {
      ctx.ui.notify("No questions found in the last message", "info");
      return;
    }

    const filled = await showAnswerEditor(extracted, ctx);
    if (filled === null) {
      ctx.ui.notify("Cancelled", "info");
      return;
    }

    pi.sendMessage(
      {
        customType: "answers",
        content: "I answered your questions in the following way:\n\n" + filled,
        display: true,
      },
      { triggerTurn: true },
    );
  };

  pi.registerCommand("answer", {
    description: "Extract questions from the last assistant message into a fill-in editor",
    handler: (_args, ctx) => answerHandler(ctx),
  });
  pi.registerShortcut("ctrl+.", {
    description: "Extract and answer questions",
    handler: answerHandler,
  });
}
