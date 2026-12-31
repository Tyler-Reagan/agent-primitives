import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { chmodSync, lstatSync, mkdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { createInterface } from "node:readline";
import type { AgentToolResult, ExtensionAPI } from "@earendil-works/pi-coding-agent";
import {
  renderBffFlowHtml,
  sampleBffFlowSpec,
  validateFlowSpec,
  type BffFlowSpec,
} from "./lib/bff-flow-render.ts";

type Viewer = "browser" | "glimpse" | "auto";
type OpenTarget = "browser" | "glimpse";
type OpenStatus = "disabled" | "unsupported" | "dispatched" | "failed";

type OpenResult = {
  openAttempted: boolean;
  openStatus: OpenStatus;
  openTarget?: OpenTarget;
  openError?: string;
  fallbackFrom?: OpenTarget;
  fallbackError?: string;
};

type BffFlowParams = {
  filename: string;
  flow: BffFlowSpec;
  open?: boolean;
  viewer?: Viewer;
};

type BffFlowDetails = OpenResult & {
  path: string;
  viewer: Viewer;
  stepCount: number;
  grpcCount: number;
};

const frontendSchema = {
  type: "object",
  properties: {
    view: { type: "string", description: "Screen, route, or UI component (e.g. VariantDetectionStep)." },
    trigger: { type: "string", description: "What starts this step (e.g. Click Start Job, After PUT resolves, Check status every 5s)." },
    triggerKind: {
      type: "string",
      enum: ["user", "auto", "poll", "event"],
      description: "Actor/source starting this step: user (human click/submit), auto (code continuation with no new user action, e.g. callback/await/effect), poll (timer re-fetch), or event (server push/stream).",
    },
    forms: { type: "string", description: "Form fields, inputs, or selections owned by this step." },
    state: { type: "string", description: "Client state transition or UI lock (e.g. design: DRAFT -> PROCESSING)." },
    clientWork: { type: "string", description: "Work handled in the browser without backend handoff (e.g. local validation, direct S3 PUT)." },
    summary: { type: "string", description: "Optional short note if needed beyond the structured slots." },
  },
  additionalProperties: false,
} as const;

const backendSchema = {
  type: "object",
  properties: {
    service: { type: "string", description: "gRPC server, handler, or Temporal workflow (e.g. runs-server · PrimerJobs)." },
    pipeline: { type: "array", items: { type: "string" }, description: "Ordered activity or handler steps rendered as a vertical numbered stepper rail." },
    mutations: { type: "string", description: "Explicit DB, lock, or S3 writes (e.g. Mongo designs: status -> PROCESSING)." },
    compute: { type: "string", description: "Queue and compute target (e.g. Temporal primer-tt · EKS 8 CPU / 16Gi)." },
    summary: { type: "string", description: "Optional short note if needed beyond the structured slots." },
  },
  additionalProperties: false,
} as const;

const grpcSchema = {
  type: "object",
  properties: {
    rpc: { type: "string", description: "Service and RPC name, e.g. JobService.StartJob." },
    direction: { type: "string", enum: ["fe-to-be", "be-to-fe", "bidi"] },
    mode: { type: "string", enum: ["unary", "server-stream", "client-stream", "bidi-stream", "poll"] },
    protoFile: { type: "string", description: "Path to the .proto file defining this contract." },
    request: { description: "Request message shape as a JSON object (preferred) or formatted string." },
    response: { description: "Response or streamed event shape as a JSON object (preferred) or formatted string." },
  },
  required: ["rpc"],
  additionalProperties: false,
} as const;

const bffFlowParameters = {
  type: "object",
  properties: {
    filename: {
      type: "string",
      description: "Output HTML basename (e.g. job-launch-flow). .html is appended if missing.",
    },
    flow: {
      type: "object",
      properties: {
        title: { type: "string" },
        subtitle: { type: "string" },
        frontendLabel: { type: "string" },
        backendLabel: { type: "string" },
        steps: {
          type: "array",
          minItems: 1,
          items: {
            type: "object",
            properties: {
              title: { type: "string", description: "Short step headline." },
              lane: {
                type: "string",
                enum: ["frontend", "handoff", "backend"],
                description: "frontend (left only), handoff (crosses gRPC seam), or backend (right only).",
              },
              frontend: frontendSchema,
              grpc: grpcSchema,
              backend: backendSchema,
              branches: {
                type: "array",
                description: "Conditional guards or edge cases for this step.",
                items: {
                  type: "object",
                  properties: {
                    condition: { type: "string" },
                    detail: { type: "string" },
                    kind: { type: "string", enum: ["guard", "cancel"] },
                  },
                  required: ["condition", "detail"],
                  additionalProperties: false,
                },
              },
              artifacts: {
                type: "array",
                description: "Storage/S3 paths read or written in this step.",
                items: {
                  type: "object",
                  properties: {
                    bucket: { type: "string" },
                    path: { type: "string" },
                    direction: { type: "string", enum: ["input", "output"] },
                    via: { type: "string", enum: ["client", "server"] },
                  },
                  required: ["path", "direction"],
                  additionalProperties: false,
                },
              },
            },
            required: ["title", "lane"],
            additionalProperties: false,
          },
        },
      },
      required: ["title", "steps"],
      additionalProperties: false,
    },
    open: { type: "boolean", description: "Open the rendered HTML file after writing. Defaults to true." },
    viewer: {
      type: "string",
      enum: ["browser", "glimpse", "auto"],
      description: "Viewer to open with: browser (default), glimpse, or auto.",
    },
  },
  required: ["filename", "flow"],
  additionalProperties: false,
} as const;

export function outputFilename(input: unknown): string {
  if (typeof input !== "string") throw new Error("filename must be a string");
  const raw = input.trim().replace(/^@/, "");
  if (!raw) throw new Error("filename is required");
  if (raw.includes("/") || raw.includes("\\")) throw new Error("filename must be a basename, not a path");
  if (raw.includes("..")) throw new Error("filename must not contain '..'");
  if (/[\0-\x1f\x7f]/.test(raw)) throw new Error("filename must not contain control characters");
  return /\.html?$/i.test(raw) ? raw : `${raw}.html`;
}

export function resolveOutputDir(): string {
  const override = process.env.BFF_FLOW_OUTPUT_DIR?.trim();
  if (override) return resolve(override);
  return join(homedir(), ".agent", "diagrams");
}

function writeAtomically(targetPath: string, content: string): void {
  const existing = lstatSync(targetPath, { throwIfNoEntry: false });
  if (existing?.isSymbolicLink()) throw new Error(`${targetPath} must not be a symlink`);
  const tmp = `${targetPath}.${process.pid}.${randomUUID()}.tmp`;
  try {
    writeFileSync(tmp, content, { encoding: "utf8", flag: "wx" });
    if (existing) chmodSync(tmp, existing.mode & 0o7777);
    renameSync(tmp, targetPath);
  } finally {
    rmSync(tmp, { force: true });
  }
}

type WindowListener = { onMessage: (data: unknown) => void; closed: AbortSignal };

function runOpener(command: string, args: string[], openTarget: OpenTarget, listener?: WindowListener): Promise<OpenResult> {
  return new Promise((resolveResult) => {
    const child = spawn(command, args, { detached: true, stdio: listener ? ["ignore", "pipe", "ignore"] : "ignore", windowsHide: true });
    if (listener && child.stdout) {
      // glimpseui prints each window.glimpse.send(...) payload as one JSON line
      const lines = createInterface({ input: child.stdout });
      lines.on("line", (line) => {
        let data: unknown;
        try { data = JSON.parse(line); } catch { return; }
        listener.onMessage(data);
      });
      const closeWindow = () => { lines.close(); child.kill(); };
      listener.closed.addEventListener("abort", closeWindow, { once: true });
      child.once("close", () => listener.closed.removeEventListener("abort", closeWindow));
      (child.stdout as unknown as { unref(): void }).unref();
    }
    let settled = false;
    const settle = (result: OpenResult) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolveResult(result);
    };

    child.once("error", (err) => {
      settle({ openAttempted: true, openStatus: "failed", openTarget, openError: err.message });
    });
    child.once("exit", (code, signal) => {
      if (code !== 0) {
        settle({
          openAttempted: true,
          openStatus: "failed",
          openTarget,
          openError: code === null ? `opener exited with signal ${signal ?? "unknown"}` : `opener exited with code ${code}`,
        });
      }
    });

    const timer = setTimeout(() => {
      settle({ openAttempted: true, openStatus: "dispatched", openTarget });
    }, 250);
    child.unref();
  });
}

async function openFile(filePath: string, viewer: Viewer, listener?: WindowListener): Promise<OpenResult> {
  const openBrowser = async (): Promise<OpenResult> => {
    if (process.platform === "darwin") return runOpener("open", [filePath], "browser");
    if (process.platform === "linux") return runOpener("xdg-open", [filePath], "browser");
    if (process.platform === "win32") return runOpener("cmd", ["/c", "start", "", filePath], "browser");
    return { openAttempted: false, openStatus: "unsupported", openTarget: "browser" };
  };
  const openGlimpse = () =>
    runOpener("glimpseui", ["--width", "1280", "--height", "900", "--title", "BFF Split Timeline", filePath], "glimpse", listener);

  if (viewer === "browser") return openBrowser();
  if (viewer === "glimpse") return openGlimpse();

  const glimpseResult = await openGlimpse();
  if (glimpseResult.openStatus !== "failed") return glimpseResult;
  const browserResult = await openBrowser();
  return { ...browserResult, fallbackFrom: "glimpse", fallbackError: glimpseResult.openError ?? "glimpseui failed" };
}

type ResponseHost = {
  onResponse: (markdown: string, page: string) => void;
  closed: AbortSignal;
};

async function renderAndWrite(
  params: BffFlowParams,
  host?: ResponseHost,
): Promise<{ path: string; stepCount: number; grpcCount: number; openResult: OpenResult }> {
  if (params.open !== undefined && typeof params.open !== "boolean") {
    throw new Error("open must be a boolean when provided");
  }
  const viewer: Viewer = params.viewer ?? "browser";
  if (viewer !== "browser" && viewer !== "glimpse" && viewer !== "auto") {
    throw new Error("viewer must be browser, glimpse, or auto");
  }

  const spec = validateFlowSpec(params.flow);
  const filename = outputFilename(params.filename);
  const outDir = resolveOutputDir();
  if (lstatSync(outDir, { throwIfNoEntry: false })?.isSymbolicLink()) {
    throw new Error(`${outDir} must not be a symlink`);
  }
  mkdirSync(outDir, { recursive: true });
  const outPath = join(outDir, filename);
  // Only a page opened in Glimpse can send responses back into this session; browsers fall back to Copy reply.
  const sendBack = Boolean(host) && params.open !== false && viewer !== "browser";
  writeAtomically(outPath, renderBffFlowHtml(spec, { sendBack }));

  const listener: WindowListener | undefined =
    sendBack && host
      ? {
          onMessage: (data) => {
            const d = data as { type?: unknown; markdown?: unknown } | null;
            if (d?.type === "bff-flow:response" && typeof d.markdown === "string") host.onResponse(d.markdown, outPath);
          },
          closed: host.closed,
        }
      : undefined;

  const openResult: OpenResult =
    params.open === false
      ? { openAttempted: false, openStatus: "disabled" }
      : await openFile(outPath, viewer, listener);

  return {
    path: outPath,
    stepCount: spec.steps.length,
    grpcCount: spec.steps.filter((s) => s.lane === "handoff").length,
    openResult,
  };
}

export default function bffFlowExtension(pi: ExtensionAPI) {
  // Close Glimpse windows on session shutdown so a late Send to agent never hits a stale pi handle.
  const session = new AbortController();
  pi.on("session_shutdown", () => session.abort());
  const host: ResponseHost = {
    onResponse: (markdown, page) =>
      pi.sendMessage(
        {
          customType: "bff_flow_response",
          content: `The reader replied on ${page}:\n\n${markdown}`,
          display: true,
          details: { page },
        },
        { triggerTurn: true, deliverAs: "followUp" },
      ),
    closed: session.signal,
  };

  pi.registerTool<typeof bffFlowParameters, BffFlowDetails>({
    name: "bff_flow",
    label: "BFF Split Timeline",
    description:
      "Render an interactive split-screen timeline (Frontend left, gRPC seam center, Backend right) to self-contained HTML in ~/.agent/diagrams/ with inline reader feedback (Send to agent in Glimpse, Copy reply in browser).",
    promptSnippet: "Visualize a frontend <-> gRPC <-> backend product flow as an interactive bisecting timeline.",
    promptGuidelines: [
      "Use bff_flow when the user wants to visualize how a UI flow handles client state locally and hands off over gRPC protos to a BFF, Temporal workflows, K8s jobs, or other backend services.",
      "Before rendering, investigate the actual UI components, .proto definitions, and backend handlers/workflows so every RPC name, JSON payload shape, trigger, and state field matches the code.",
      "Normalize the diagram across all steps: use consistent Service.Method names for every gRPC RPC (never mix bare Method names with Service.Method), and set triggerKind (user, auto, poll, or event) on every frontend trigger when verified.",
      "Never fabricate or silently drop missing information. Leave unverified protoFile, request, response, triggerKind, or Service prefixes unset so the renderer flags them visibly as gaps to verify, and summarize those gaps in your reply.",
      "Populate the explicit Frontend slots (view, trigger, triggerKind, forms, state, clientWork) and Backend slots (service, pipeline, mutations, compute) plus JSON objects for grpc request/response instead of prose.",
      "Use viewer='glimpse' when the user wants feedback sent directly back into this chat; browser mode copies the formatted reply to clipboard.",
    ],
    parameters: bffFlowParameters,
    executionMode: "sequential",
    async execute(_toolCallId: string, params: BffFlowParams, signal?: AbortSignal): Promise<AgentToolResult<BffFlowDetails>> {
      signal?.throwIfAborted();
      const viewer: Viewer = params.viewer ?? "browser";
      const { path, stepCount, grpcCount, openResult } = await renderAndWrite({ ...params, viewer }, host);
      let text = `Wrote ${path} (${stepCount} steps, ${grpcCount} gRPC handoffs).`;
      if (openResult.openStatus === "dispatched") {
        text += ` Opened in ${openResult.openTarget}.`;
        if (openResult.openTarget === "glimpse") {
          text += " When the reader presses Send to agent, their feedback arrives here as a message.";
        }
      } else if (openResult.openStatus === "failed") {
        text += ` Open failed (${openResult.openTarget}): ${openResult.openError ?? "unknown error"}.`;
      }
      return {
        content: [{ type: "text", text }],
        details: { path, viewer, stepCount, grpcCount, ...openResult },
      };
    },
  });

  pi.registerCommand("bff-flow", {
    description: "Visualize a frontend <-> gRPC <-> backend flow as a bisecting timeline (use '/bff-flow demo' for a sample)",
    handler: async (args, ctx) => {
      const target = args.trim();
      if (target === "demo") {
        const { path, openResult } = await renderAndWrite(
          {
            filename: "bff-flow-demo.html",
            flow: sampleBffFlowSpec(),
            open: true,
            viewer: "browser",
          },
          host,
        );
        const status =
          openResult.openStatus === "dispatched"
            ? `Opened demo timeline: ${path}`
            : `Wrote demo timeline: ${path} (${openResult.openStatus})`;
        if (ctx.hasUI) ctx.ui.notify(status, "info");
        return;
      }

      const prompt = target
        ? `Trace the frontend-to-backend flow for ${target}. Inspect the relevant UI components, gRPC .proto definitions, and backend handlers/workflows, then call the bff_flow tool to render an interactive split timeline.`
        : "Trace the current feature's frontend-to-backend flow (UI components, client state, gRPC .proto handoffs, and backend BFF/Temporal/K8s steps) and call the bff_flow tool to render an interactive split timeline.";

      pi.sendUserMessage(prompt);
    },
  });
}
