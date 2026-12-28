export type FlowLane = "frontend" | "handoff" | "backend";
export type GrpcDirection = "fe-to-be" | "be-to-fe" | "bidi";
export type GrpcMode = "unary" | "server-stream" | "client-stream" | "bidi-stream" | "poll";

export interface FrontendDetail {
  view?: string;
  trigger?: string;
  forms?: string;
  state?: string;
  clientWork?: string;
  summary?: string;
}

export interface BackendDetail {
  service?: string;
  pipeline?: string[];
  mutations?: string;
  compute?: string;
  summary?: string;
}

export interface FlowBranch {
  condition: string;
  detail: string;
  kind?: "guard" | "cancel";
}

export interface FlowArtifact {
  bucket?: string;
  path: string;
  direction: "input" | "output";
  via?: "client" | "server";
}

export interface GrpcHandoff {
  rpc: string;
  direction?: GrpcDirection;
  mode?: GrpcMode;
  protoFile?: string;
  request?: string | Record<string, unknown>;
  response?: string | Record<string, unknown>;
}

export interface BffFlowStep {
  title: string;
  lane: FlowLane;
  frontend?: FrontendDetail;
  grpc?: GrpcHandoff;
  backend?: BackendDetail;
  branches?: FlowBranch[];
  artifacts?: FlowArtifact[];
}

export interface BffFlowSpec {
  title: string;
  subtitle?: string;
  frontendLabel?: string;
  backendLabel?: string;
  steps: BffFlowStep[];
}

const VALID_LANES = new Set<FlowLane>(["frontend", "handoff", "backend"]);
const VALID_DIRECTIONS = new Set<GrpcDirection>(["fe-to-be", "be-to-fe", "bidi"]);
const VALID_MODES = new Set<GrpcMode>(["unary", "server-stream", "client-stream", "bidi-stream", "poll"]);

function requireNonEmptyString(value: unknown, field: string): string {
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(`${field} must be a non-empty string`);
  }
  return value.trim();
}

function optionalString(value: unknown, field: string): string | undefined {
  if (value === undefined || value === null) return undefined;
  if (typeof value !== "string") throw new Error(`${field} must be a string`);
  const trimmed = value.trim();
  return trimmed || undefined;
}

function optionalPayload(value: unknown, field: string): string | undefined {
  if (value === undefined || value === null) return undefined;
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed || undefined;
  }
  if (typeof value === "object") return JSON.stringify(value, null, 2);
  throw new Error(`${field} must be a string or JSON object`);
}

function optionalStringArray(value: unknown, field: string): string[] | undefined {
  if (value === undefined || value === null) return undefined;
  if (!Array.isArray(value) || !value.every((v) => typeof v === "string")) {
    throw new Error(`${field} must be an array of strings`);
  }
  const items = value.map((v) => v.trim()).filter(Boolean);
  return items.length ? items : undefined;
}

function validateFrontend(value: unknown, field: string): FrontendDetail {
  if (!value || typeof value !== "object") throw new Error(`${field} must be an object`);
  const raw = value as Record<string, unknown>;
  const detail: FrontendDetail = {
    view: optionalString(raw.view, `${field}.view`),
    trigger: optionalString(raw.trigger, `${field}.trigger`),
    forms: optionalString(raw.forms, `${field}.forms`),
    state: optionalString(raw.state, `${field}.state`),
    clientWork: optionalString(raw.clientWork, `${field}.clientWork`),
    summary: optionalString(raw.summary, `${field}.summary`),
  };
  if (!detail.view && !detail.trigger && !detail.forms && !detail.state && !detail.clientWork && !detail.summary) {
    throw new Error(`${field} must include at least one of view, trigger, forms, state, clientWork, or summary`);
  }
  return detail;
}

function validateBackend(value: unknown, field: string): BackendDetail {
  if (!value || typeof value !== "object") throw new Error(`${field} must be an object`);
  const raw = value as Record<string, unknown>;
  const detail: BackendDetail = {
    service: optionalString(raw.service, `${field}.service`),
    pipeline: optionalStringArray(raw.pipeline, `${field}.pipeline`),
    mutations: optionalString(raw.mutations, `${field}.mutations`),
    compute: optionalString(raw.compute, `${field}.compute`),
    summary: optionalString(raw.summary, `${field}.summary`),
  };
  if (!detail.service && !detail.pipeline?.length && !detail.mutations && !detail.compute && !detail.summary) {
    throw new Error(`${field} must include at least one of service, pipeline, mutations, compute, or summary`);
  }
  return detail;
}

function validateBranches(value: unknown, field: string): FlowBranch[] | undefined {
  if (value === undefined || value === null) return undefined;
  if (!Array.isArray(value)) throw new Error(`${field} must be an array`);
  const branches = value.map((item, idx) => {
    if (!item || typeof item !== "object") throw new Error(`${field}[${idx}] must be an object`);
    const raw = item as Record<string, unknown>;
    const kind = raw.kind === undefined ? undefined : (raw.kind as "guard" | "cancel");
    if (kind !== undefined && kind !== "guard" && kind !== "cancel") {
      throw new Error(`${field}[${idx}].kind must be guard or cancel`);
    }
    return {
      condition: requireNonEmptyString(raw.condition, `${field}[${idx}].condition`),
      detail: requireNonEmptyString(raw.detail, `${field}[${idx}].detail`),
      kind,
    };
  });
  return branches.length ? branches : undefined;
}

function validateArtifacts(value: unknown, field: string): FlowArtifact[] | undefined {
  if (value === undefined || value === null) return undefined;
  if (!Array.isArray(value)) throw new Error(`${field} must be an array`);
  const artifacts = value.map((item, idx) => {
    if (!item || typeof item !== "object") throw new Error(`${field}[${idx}] must be an object`);
    const raw = item as Record<string, unknown>;
    const direction = raw.direction as "input" | "output";
    if (direction !== "input" && direction !== "output") {
      throw new Error(`${field}[${idx}].direction must be input or output`);
    }
    const via = raw.via === undefined ? undefined : (raw.via as "client" | "server");
    if (via !== undefined && via !== "client" && via !== "server") {
      throw new Error(`${field}[${idx}].via must be client or server`);
    }
    return {
      bucket: optionalString(raw.bucket, `${field}[${idx}].bucket`),
      path: requireNonEmptyString(raw.path, `${field}[${idx}].path`),
      direction,
      via,
    };
  });
  return artifacts.length ? artifacts : undefined;
}

function validateGrpc(value: unknown, field: string): GrpcHandoff {
  if (!value || typeof value !== "object") throw new Error(`${field} must be an object`);
  const raw = value as Record<string, unknown>;
  const direction = (raw.direction ?? "fe-to-be") as GrpcDirection;
  if (!VALID_DIRECTIONS.has(direction)) {
    throw new Error(`${field}.direction must be one of: fe-to-be, be-to-fe, bidi`);
  }
  const mode = (raw.mode ?? "unary") as GrpcMode;
  if (!VALID_MODES.has(mode)) {
    throw new Error(`${field}.mode must be one of: unary, server-stream, client-stream, bidi-stream, poll`);
  }
  return {
    rpc: requireNonEmptyString(raw.rpc, `${field}.rpc`),
    direction,
    mode,
    protoFile: optionalString(raw.protoFile, `${field}.protoFile`),
    request: optionalPayload(raw.request, `${field}.request`),
    response: optionalPayload(raw.response, `${field}.response`),
  };
}

export function validateFlowSpec(input: unknown): BffFlowSpec {
  if (!input || typeof input !== "object") throw new Error("flow must be an object");
  const raw = input as Record<string, unknown>;
  const title = requireNonEmptyString(raw.title, "flow.title");
  if (!Array.isArray(raw.steps) || raw.steps.length === 0) {
    throw new Error("flow.steps must be a non-empty array");
  }

  const steps: BffFlowStep[] = raw.steps.map((item, idx) => {
    const prefix = `flow.steps[${idx}]`;
    if (!item || typeof item !== "object") throw new Error(`${prefix} must be an object`);
    const step = item as Record<string, unknown>;
    const lane = step.lane as FlowLane;
    if (!VALID_LANES.has(lane)) {
      throw new Error(`${prefix}.lane must be one of: frontend, handoff, backend`);
    }

    const frontend = step.frontend !== undefined ? validateFrontend(step.frontend, `${prefix}.frontend`) : undefined;
    const backend = step.backend !== undefined ? validateBackend(step.backend, `${prefix}.backend`) : undefined;
    const grpc = step.grpc !== undefined ? validateGrpc(step.grpc, `${prefix}.grpc`) : undefined;

    if (lane === "frontend" && !frontend) {
      throw new Error(`${prefix} has lane="frontend" and requires frontend details`);
    }
    if (lane === "backend" && !backend) {
      throw new Error(`${prefix} has lane="backend" and requires backend details`);
    }
    if (lane !== "handoff" && grpc) {
      throw new Error(`${prefix} only allows grpc when lane="handoff"`);
    }
    if (lane === "handoff" && !grpc) {
      throw new Error(`${prefix} has lane="handoff" and requires grpc details`);
    }
    if (lane === "handoff" && !frontend && !backend) {
      throw new Error(`${prefix} has lane="handoff" and requires frontend or backend details`);
    }

    return {
      title: requireNonEmptyString(step.title, `${prefix}.title`),
      lane,
      frontend,
      grpc,
      backend,
      branches: validateBranches(step.branches, `${prefix}.branches`),
      artifacts: validateArtifacts(step.artifacts, `${prefix}.artifacts`),
    };
  });

  return {
    title,
    subtitle: optionalString(raw.subtitle, "flow.subtitle"),
    frontendLabel: optionalString(raw.frontendLabel, "flow.frontendLabel") ?? "Frontend",
    backendLabel: optionalString(raw.backendLabel, "flow.backendLabel") ?? "Backend",
    steps,
  };
}

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function renderPayloadCode(raw: string | Record<string, unknown>): string {
  let formatted = typeof raw === "string" ? raw : JSON.stringify(raw, null, 2);
  if (typeof raw === "string") {
    try {
      formatted = JSON.stringify(JSON.parse(raw), null, 2);
    } catch {
      // Non-JSON proto text: keep verbatim
    }
  }
  return escapeHtml(formatted).replace(
    /(&quot;(?:\\u[\da-fA-F]{4}|\\[^u]|(?!&quot;)[^\\])*?&quot;)(?=\s*:)|(&quot;(?:\\u[\da-fA-F]{4}|\\[^u]|(?!&quot;)[^\\])*?&quot;)|\b(true|false|null)\b|\b(-?\d+(?:\.\d+)?)\b|(\/\/[^\n]*)/g,
    (match, key, str, bool, num, comment) => {
      if (key) return `<span class="tok-key">${key}</span>`;
      if (str) return `<span class="tok-str">${str}</span>`;
      if (bool) return `<span class="tok-bool">${bool}</span>`;
      if (num) return `<span class="tok-num">${num}</span>`;
      if (comment) return `<span class="tok-comment">${comment}</span>`;
      return match;
    },
  );
}

function renderPipeline(nodes: string[]): string {
  return `<div class="pipeline" role="list" aria-label="Workflow steps">${nodes
    .map(
      (node, idx) =>
        `${idx > 0 ? `<svg class="pipe-arrow" width="14" height="10" viewBox="0 0 14 10" aria-hidden="true"><path d="M1 5h10M8.5 2L11.5 5l-3 3" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>` : ""}<span class="pipe-node" role="listitem">${escapeHtml(node)}</span>`,
    )
    .join("")}</div>`;
}

function renderSlot(label: string, contentHtml: string, className = ""): string {
  return `<dt class="slot-label">${label}</dt><dd class="slot-val${className ? ` ${className}` : ""}">${contentHtml}</dd>`;
}

function renderFrontendCard(fe: FrontendDetail, title: string, showTitle: boolean): string {
  const slots = [
    fe.view ? renderSlot("View", `<code>${escapeHtml(fe.view)}</code>`, "val-accent-fe") : "",
    fe.trigger ? renderSlot("Trigger", escapeHtml(fe.trigger)) : "",
    fe.forms ? renderSlot("Forms", `<code>${escapeHtml(fe.forms)}</code>`) : "",
    fe.state ? renderSlot("State", `<code>${escapeHtml(fe.state)}</code>`) : "",
    fe.clientWork ? renderSlot("Client work", escapeHtml(fe.clientWork)) : "",
  ]
    .filter(Boolean)
    .join("");

  return `
    <div class="node-card node-frontend">
      ${showTitle ? `<h2 class="node-title">${escapeHtml(title)}</h2>` : ""}
      ${slots ? `<dl class="spec-grid">${slots}</dl>` : ""}
      ${fe.summary ? `<p class="node-caption">${escapeHtml(fe.summary)}</p>` : ""}
    </div>`;
}

function renderBackendCard(be: BackendDetail, title: string, showTitle: boolean): string {
  const slots = [
    be.service ? renderSlot("Service", `<code>${escapeHtml(be.service)}</code>`, "val-accent-be") : "",
    be.pipeline?.length ? renderSlot("Flow", renderPipeline(be.pipeline)) : "",
    be.mutations ? renderSlot("Mutations", `<code>${escapeHtml(be.mutations)}</code>`) : "",
    be.compute ? renderSlot("Compute", `<code>${escapeHtml(be.compute)}</code>`) : "",
  ]
    .filter(Boolean)
    .join("");

  return `
    <div class="node-card node-backend">
      ${showTitle ? `<h2 class="node-title">${escapeHtml(title)}</h2>` : ""}
      ${slots ? `<dl class="spec-grid">${slots}</dl>` : ""}
      ${be.summary ? `<p class="node-caption">${escapeHtml(be.summary)}</p>` : ""}
    </div>`;
}

function renderRpcLabel(rpc: string): string {
  const dot = rpc.indexOf(".");
  if (dot > 0 && dot < rpc.length - 1) {
    return `<span class="rpc-svc">${escapeHtml(rpc.slice(0, dot))}</span><span class="rpc-method">${escapeHtml(rpc.slice(dot + 1))}</span>`;
  }
  return `<span class="rpc-method">${escapeHtml(rpc)}</span>`;
}

function renderBridgeSvg(direction: GrpcDirection): string {
  const arrowRight =
    '<path d="M4 10 H152" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/><path d="M145 5.5 L153 10 L145 14.5" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/>';
  const arrowLeft =
    '<path d="M156 10 H8" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/><path d="M15 5.5 L7 10 L15 14.5" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/>';
  const arrowBidi =
    '<path d="M10 10 H150" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/><path d="M16 5.5 L8 10 L16 14.5 M144 5.5 L152 10 L144 14.5" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/>';
  const paths = direction === "be-to-fe" ? arrowLeft : direction === "bidi" ? arrowBidi : arrowRight;
  return `<svg class="bridge-svg" viewBox="0 0 160 20" preserveAspectRatio="none" aria-hidden="true">${paths}</svg>`;
}

function renderConnectorSvg(side: "left" | "right"): string {
  const path =
    side === "left"
      ? '<path d="M0 10 H78" stroke="currentColor" stroke-width="1.5" stroke-dasharray="3 3"/><circle cx="78" cy="10" r="3" fill="currentColor"/>'
      : '<circle cx="82" cy="10" r="3" fill="currentColor"/><path d="M82 10 H160" stroke="currentColor" stroke-width="1.5" stroke-dasharray="3 3"/>';
  return `<svg class="conn-svg conn-${side}" viewBox="0 0 160 20" preserveAspectRatio="none" aria-hidden="true">${path}</svg>`;
}

function renderProtoDrawer(grpc: GrpcHandoff, index: number): string {
  const hasReq = Boolean(grpc.request);
  const hasRes = Boolean(grpc.response);
  if (!hasReq && !hasRes && !grpc.protoFile) return "";

  return `
    <div class="drawer proto-drawer" data-drawer="proto-${index}" hidden>
      <div class="drawer-bar">
        <code class="drawer-rpc">${escapeHtml(grpc.rpc)} <span class="drawer-mode">(${escapeHtml(grpc.mode ?? "unary")})</span></code>
        ${grpc.protoFile ? `<code class="drawer-file">${escapeHtml(grpc.protoFile)}</code>` : ""}
      </div>
      ${
        hasReq || hasRes
          ? `<div class="payload-grid${hasReq && hasRes ? "" : " payload-single"}">
              ${hasReq ? `<div class="payload-pane"><div class="pane-label pane-req">Request</div><pre><code>${renderPayloadCode(grpc.request!)}</code></pre></div>` : ""}
              ${hasRes ? `<div class="payload-pane"><div class="pane-label pane-res">Response</div><pre><code>${renderPayloadCode(grpc.response!)}</code></pre></div>` : ""}
            </div>`
          : ""
      }
    </div>`;
}

function renderDetailsDrawer(step: BffFlowStep, index: number): string {
  const hasBranches = Boolean(step.branches?.length);
  const hasArtifacts = Boolean(step.artifacts?.length);
  if (!hasBranches && !hasArtifacts) return "";

  const branchesHtml = hasBranches
    ? `<div class="detail-group">
        ${step
          .branches!.map(
            (b) =>
              `<div class="branch-row branch-${b.kind ?? "guard"}"><span class="branch-cond">${escapeHtml(b.condition)}</span><span class="branch-sep">→</span><span>${escapeHtml(b.detail)}</span></div>`,
          )
          .join("")}
      </div>`
    : "";

  const artifactsHtml = hasArtifacts
    ? `<div class="detail-group">
        ${step
          .artifacts!.map(
            (a) =>
              `<div class="artifact-row"><span class="art-dir art-${a.direction}">${a.direction}</span><code class="art-path">${a.bucket ? `${escapeHtml(a.bucket)}/` : ""}${escapeHtml(a.path)}</code>${a.via ? `<span class="art-via">${a.via}</span>` : ""}</div>`,
          )
          .join("")}
      </div>`
    : "";

  return `<div class="drawer details-drawer" data-drawer="details-${index}" hidden>${branchesHtml}${artifactsHtml}</div>`;
}

function renderStepRow(step: BffFlowStep, index: number): string {
  const num = index + 1;
  const hasProto = Boolean(step.grpc && (step.grpc.request || step.grpc.response || step.grpc.protoFile));
  const branchCount = step.branches?.length ?? 0;
  const artifactCount = step.artifacts?.length ?? 0;

  const feHtml = step.frontend ? renderFrontendCard(step.frontend, step.title, step.lane === "frontend") : "";
  const beHtml = step.backend ? renderBackendCard(step.backend, step.title, step.lane === "backend") : "";

  const spineCenter = step.grpc
    ? `<button type="button" class="grpc-bridge" data-toggle="proto-${index}" aria-expanded="false" ${hasProto ? "" : "disabled"}>
        <span class="bridge-rpc">${renderRpcLabel(step.grpc.rpc)}</span>
        ${renderBridgeSvg(step.grpc.direction ?? "fe-to-be")}
        <span class="bridge-mode">${escapeHtml(step.grpc.mode ?? "unary")}${hasProto ? " ▾" : ""}</span>
      </button>`
    : `<div class="lane-connector">
        ${renderConnectorSvg(step.lane === "frontend" ? "left" : "right")}
        <span class="spine-num num-${step.lane}">${num}</span>
      </div>`;

  const detailsLabel = [
    branchCount ? `${branchCount} guard${branchCount > 1 ? "s" : ""}` : "",
    artifactCount ? `${artifactCount} S3` : "",
  ]
    .filter(Boolean)
    .join(" · ");

  return `
    <section class="flow-row lane-${step.lane}" data-step-index="${index}" tabindex="0">
      ${
        step.lane === "handoff"
          ? `<div class="row-title"><span class="row-num">${num}</span><h2>${escapeHtml(step.title)}</h2></div>`
          : ""
      }

      <div class="split-grid">
        <div class="cell-fe">${feHtml}</div>
        <div class="cell-seam">${spineCenter}</div>
        <div class="cell-be">${beHtml}</div>
      </div>

      ${
        detailsLabel
          ? `<div class="row-more"><button type="button" class="text-toggle" data-toggle="details-${index}" aria-expanded="false">+ ${detailsLabel}</button></div>`
          : ""
      }
      ${step.grpc ? renderProtoDrawer(step.grpc, index) : ""}
      ${renderDetailsDrawer(step, index)}
    </section>`;
}

export function renderBffFlowHtml(input: BffFlowSpec): string {
  const spec = validateFlowSpec(input);
  const rowsHtml = spec.steps.map(renderStepRow).join("\n");

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(spec.title)}</title>
  <style>
    :root {
      /* Nord Dark — crisp contrast, minimal chrome */
      --bg: #1e232c;
      --bg-fe: #212834;
      --bg-be: #1e242c;
      --surface: #2b313d;
      --surface-raised: #333a48;
      --surface-code: #232833;
      --border: #3d4658;
      --border-strong: #55627a;
      --seam: #49546a;
      --text: #eceff4;
      --text-secondary: #cfd6e3;
      --text-muted: #98a4ba;
      --fe: #88c0d0;
      --fe-border: #5f95a6;
      --grpc: #ebcb8b;
      --grpc-soft: #363126;
      --grpc-border: #c9a763;
      --be: #a3be8c;
      --be-soft: #28352d;
      --be-border: #789464;
      --guard: #d08770;
      --cancel: #df7782;
      --tok-key: #88c0d0;
      --tok-str: #a3be8c;
      --tok-num: #b48ead;
      --tok-bool: #ebcb8b;
      --tok-comment: #818fa8;
      --sans: -apple-system, BlinkMacSystemFont, "Segoe UI", "Helvetica Neue", sans-serif;
      --mono: ui-monospace, "SFMono-Regular", Menlo, Monaco, Consolas, monospace;
    }

    * {
      box-sizing: border-box;
      scrollbar-width: thin;
      scrollbar-color: var(--border-strong) var(--bg);
    }
    *::-webkit-scrollbar { width: 8px; height: 8px; }
    *::-webkit-scrollbar-track { background: var(--bg); }
    *::-webkit-scrollbar-thumb {
      background: var(--border-strong);
      border-radius: 999px;
      border: 2px solid var(--bg);
    }
    *::-webkit-scrollbar-thumb:hover { background: var(--text-muted); }
    pre::-webkit-scrollbar-track { background: var(--surface-code); }
    pre::-webkit-scrollbar-thumb { border-color: var(--surface-code); }
    [hidden] { display: none !important; }
    ::selection { background: color-mix(in srgb, var(--fe) 30%, transparent); }

    body {
      margin: 0;
      font-family: var(--sans);
      font-size: 14px;
      line-height: 1.5;
      color: var(--text);
      background: linear-gradient(to right, var(--bg-fe) 0 50%, var(--bg-be) 50% 100%);
      font-variant-numeric: tabular-nums;
    }

    .topbar {
      position: sticky;
      top: 0;
      z-index: 30;
      background: var(--bg);
      border-bottom: 1px solid var(--border);
    }
    .topbar-inner {
      max-width: 1280px;
      margin: 0 auto;
      padding: 12px 24px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
    }

    h1 {
      margin: 0;
      font-size: 1.25rem;
      font-weight: 650;
      letter-spacing: -0.02em;
      line-height: 1.25;
    }
    .subtitle {
      margin: 2px 0 0;
      font-size: 0.85rem;
      color: var(--text-muted);
    }

    .toolbar {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-shrink: 0;
    }
    .btn {
      appearance: none;
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--text-secondary);
      font-family: var(--sans);
      font-size: 0.82rem;
      font-weight: 500;
      padding: 6px 12px;
      border-radius: 6px;
      cursor: pointer;
    }
    .btn:hover { border-color: var(--border-strong); color: var(--text); }
    .btn[aria-pressed="true"] {
      border-color: var(--grpc-border);
      background: var(--grpc-soft);
      color: var(--grpc);
    }
    .btn:focus-visible, .grpc-bridge:focus-visible, .text-toggle:focus-visible {
      outline: 2px solid var(--fe);
      outline-offset: 2px;
    }

    .axis-bar {
      position: sticky;
      top: var(--topbar-h, 58px);
      z-index: 20;
      background: linear-gradient(to right, var(--bg-fe) 0 50%, var(--bg-be) 50% 100%);
      border-bottom: 1px solid var(--border);
    }
    .axis-inner {
      max-width: 1280px;
      margin: 0 auto;
      padding: 8px 24px;
      display: grid;
      grid-template-columns: minmax(0, 1fr) 256px minmax(0, 1fr);
      font-size: 0.82rem;
      font-weight: 600;
    }
    .axis-fe { color: var(--fe); text-align: right; padding-right: 16px; }
    .axis-mid { color: var(--grpc); text-align: center; font-family: var(--mono); font-size: 0.78rem; }
    .axis-be { color: var(--be); text-align: left; padding-left: 16px; }

    .canvas {
      position: relative;
      max-width: 1280px;
      margin: 0 auto;
      padding: 28px 24px 88px;
    }
    .canvas::before {
      content: "";
      position: absolute;
      top: 0;
      bottom: 40px;
      left: 50%;
      width: 1.5px;
      transform: translateX(-50%);
      background: var(--seam);
      pointer-events: none;
    }

    .flow-row {
      position: relative;
      margin-bottom: 32px;
      transition: opacity 160ms ease;
      outline: none;
    }
    .flow-row.is-dim { opacity: 0.42; }

    .row-title {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      margin-bottom: 10px;
      position: relative;
      z-index: 2;
    }
    .row-title > * { background: var(--bg); }
    .row-num {
      font-family: var(--mono);
      font-size: 0.78rem;
      color: var(--text-muted);
      padding: 0 4px;
    }
    .row-title h2 {
      margin: 0;
      font-size: 0.94rem;
      font-weight: 600;
      color: var(--text);
      padding: 2px 10px;
    }

    .split-grid {
      display: grid;
      grid-template-columns: minmax(0, 1fr) 256px minmax(0, 1fr);
      align-items: center;
      position: relative;
      z-index: 2;
    }

    .node-card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 14px 16px;
    }
    .flow-row.is-active .node-frontend { border-color: var(--fe-border); }
    .flow-row.is-active .node-backend { border-color: var(--be-border); }

    .node-title {
      margin: 0 0 10px;
      font-size: 0.94rem;
      font-weight: 600;
      line-height: 1.35;
    }

    /* Aligned label | value definition grid */
    .spec-grid {
      margin: 0;
      display: grid;
      grid-template-columns: 88px minmax(0, 1fr);
      row-gap: 7px;
      column-gap: 12px;
      align-items: baseline;
    }
    .slot-label {
      font-size: 0.78rem;
      font-weight: 550;
      color: var(--text-muted);
      white-space: nowrap;
    }
    .slot-val {
      margin: 0;
      min-width: 0;
      font-size: 0.84rem;
      color: var(--text-secondary);
      overflow-wrap: anywhere;
    }
    .slot-val code {
      font-family: var(--mono);
      font-size: 0.8rem;
      color: var(--text);
    }
    .val-accent-fe code { color: var(--fe); font-weight: 600; }
    .val-accent-be code { color: var(--be); font-weight: 600; }

    .node-caption {
      margin: 10px 0 0;
      padding-top: 8px;
      border-top: 1px solid var(--border);
      font-size: 0.82rem;
      color: var(--text-muted);
      max-width: 64ch;
    }

    .pipeline {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 5px;
    }
    .pipe-node {
      font-family: var(--mono);
      font-size: 0.78rem;
      padding: 3px 8px;
      border-radius: 6px;
      border: 1px solid var(--be-border);
      background: var(--be-soft);
      color: var(--text);
    }
    .pipe-arrow { color: var(--be); flex: 0 0 auto; }

    .cell-seam {
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 0 4px;
    }

    .lane-connector {
      position: relative;
      width: 100%;
      height: 24px;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .conn-svg { width: 100%; height: 20px; }
    .conn-left { color: var(--fe); }
    .conn-right { color: var(--be); }
    .spine-num {
      position: absolute;
      width: 24px;
      height: 24px;
      border-radius: 999px;
      border: 1.5px solid var(--border-strong);
      background: var(--bg);
      font-family: var(--mono);
      font-size: 0.75rem;
      font-weight: 650;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .num-frontend { border-color: var(--fe); color: var(--fe); }
    .num-backend { border-color: var(--be); color: var(--be); }

    .grpc-bridge {
      width: 100%;
      appearance: none;
      border: none;
      background: transparent;
      color: var(--grpc);
      cursor: pointer;
      padding: 4px 0;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 3px;
    }
    .grpc-bridge:disabled { cursor: default; }
    .grpc-bridge:hover:not(:disabled) .bridge-rpc { border-color: var(--grpc); }
    .bridge-rpc {
      display: flex;
      flex-direction: column;
      align-items: center;
      font-family: var(--mono);
      background: var(--grpc-soft);
      border: 1px solid var(--grpc-border);
      border-radius: 6px;
      padding: 5px 10px;
      max-width: 244px;
      text-align: center;
    }
    .rpc-svc { font-size: 0.75rem; color: var(--grpc); line-height: 1.25; }
    .rpc-method { font-size: 0.8rem; font-weight: 650; color: var(--text); line-height: 1.25; }
    .bridge-svg { width: 100%; height: 20px; color: var(--grpc); }
    .bridge-mode {
      font-family: var(--mono);
      font-size: 0.76rem;
      color: var(--grpc);
      background: var(--bg);
      padding: 2px 8px;
      border-radius: 999px;
    }

    .row-more {
      margin-top: 8px;
      text-align: center;
      position: relative;
      z-index: 2;
    }
    .text-toggle {
      appearance: none;
      border: none;
      background: var(--bg);
      color: var(--text-muted);
      font-family: var(--sans);
      font-size: 0.8rem;
      padding: 3px 10px;
      border-radius: 6px;
      cursor: pointer;
    }
    .text-toggle:hover, .text-toggle[aria-expanded="true"] { color: var(--text); }

    .drawer {
      margin-top: 12px;
      background: var(--surface);
      border: 1px solid var(--border-strong);
      border-radius: 10px;
      overflow: hidden;
      position: relative;
      z-index: 2;
    }
    .proto-drawer { border-color: var(--grpc-border); }
    .drawer-bar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 10px 16px;
      background: var(--surface-raised);
      border-bottom: 1px solid var(--border);
    }
    .drawer-rpc { font-family: var(--mono); font-size: 0.84rem; font-weight: 650; color: var(--grpc); }
    .drawer-mode { font-weight: 400; color: var(--text-muted); }
    .drawer-file { font-family: var(--mono); font-size: 0.78rem; color: var(--text-muted); overflow-wrap: anywhere; }

    .payload-grid {
      display: grid;
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    }
    .payload-grid.payload-single { grid-template-columns: 1fr; }
    .payload-pane { min-width: 0; padding: 12px 16px 14px; }
    .payload-pane + .payload-pane { border-left: 1px solid var(--border); }
    .pane-label { font-size: 0.78rem; font-weight: 600; margin-bottom: 8px; }
    .pane-req { color: var(--fe); }
    .pane-res { color: var(--be); }
    .payload-pane pre {
      margin: 0;
      padding: 12px 14px;
      border-radius: 6px;
      background: var(--surface-code);
      border: 1px solid var(--border);
      overflow-x: auto;
      font-family: var(--mono);
      font-size: 0.82rem;
      line-height: 1.55;
    }
    .tok-key { color: var(--tok-key); }
    .tok-str { color: var(--tok-str); }
    .tok-num { color: var(--tok-num); }
    .tok-bool { color: var(--tok-bool); }
    .tok-comment { color: var(--tok-comment); }

    .details-drawer {
      padding: 12px 16px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .detail-group { display: flex; flex-direction: column; gap: 6px; }
    .branch-row, .artifact-row {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      gap: 8px;
      font-size: 0.84rem;
      color: var(--text-secondary);
    }
    .branch-cond { font-family: var(--mono); font-size: 0.78rem; font-weight: 650; color: var(--guard); }
    .branch-cancel .branch-cond { color: var(--cancel); }
    .branch-sep { color: var(--text-muted); }

    .art-dir {
      font-family: var(--mono);
      font-size: 0.75rem;
      font-weight: 650;
      text-transform: uppercase;
    }
    .art-input { color: var(--fe); }
    .art-output { color: var(--be); }
    .art-path { font-family: var(--mono); font-size: 0.8rem; color: var(--text); overflow-wrap: anywhere; }
    .art-via { font-size: 0.78rem; color: var(--text-muted); }

    @media (max-width: 900px) {
      body { background: var(--bg); }
      .axis-bar { display: none; }
      .canvas::before { left: 16px; transform: none; }
      .split-grid { grid-template-columns: 1fr; gap: 10px; padding-left: 24px; }
      .row-title, .row-more { justify-content: flex-start; text-align: left; padding-left: 24px; }
      .lane-connector { display: none; }
      .spec-grid { grid-template-columns: 1fr; row-gap: 2px; }
      .slot-val { margin-bottom: 6px; }
      .payload-grid { grid-template-columns: 1fr; }
      .payload-pane + .payload-pane { border-left: none; border-top: 1px solid var(--border); }
      .drawer { margin-left: 24px; }
    }
  </style>
</head>
<body>
  <header class="topbar" id="topbar">
    <div class="topbar-inner">
      <div>
        <h1>${escapeHtml(spec.title)}</h1>
        ${spec.subtitle ? `<p class="subtitle">${escapeHtml(spec.subtitle)}</p>` : ""}
      </div>
      <div class="toolbar">
        <button type="button" class="btn" id="btn-protos" aria-pressed="false">Protos</button>
        <button type="button" class="btn" id="btn-step" aria-pressed="false">Step</button>
      </div>
    </div>
  </header>

  <div class="axis-bar" aria-hidden="true">
    <div class="axis-inner">
      <div class="axis-fe">${escapeHtml(spec.frontendLabel ?? "Frontend")}</div>
      <div class="axis-mid">gRPC</div>
      <div class="axis-be">${escapeHtml(spec.backendLabel ?? "Backend")}</div>
    </div>
  </div>

  <main class="canvas">
    ${rowsHtml}
  </main>

  <script>
    (() => {
      const rows = Array.from(document.querySelectorAll(".flow-row"));
      const topbar = document.getElementById("topbar");
      const btnProtos = document.getElementById("btn-protos");
      const btnStep = document.getElementById("btn-step");

      let active = 0;
      let stepMode = false;
      let protosOpen = false;

      const syncTop = () => document.documentElement.style.setProperty("--topbar-h", topbar.offsetHeight + "px");

      function renderFocus(scroll) {
        rows.forEach((row, i) => {
          row.classList.toggle("is-active", stepMode && i === active);
          row.classList.toggle("is-dim", stepMode && i !== active);
        });
        btnStep.setAttribute("aria-pressed", String(stepMode));
        if (scroll && rows[active]) rows[active].scrollIntoView({ behavior: "smooth", block: "center" });
      }

      function setDrawer(key, open) {
        const drawer = document.querySelector('[data-drawer="' + key + '"]');
        if (!drawer) return;
        drawer.hidden = !open;
        document.querySelectorAll('[data-toggle="' + key + '"]').forEach((b) => b.setAttribute("aria-expanded", String(open)));
      }

      btnProtos.addEventListener("click", () => {
        protosOpen = !protosOpen;
        btnProtos.setAttribute("aria-pressed", String(protosOpen));
        document.querySelectorAll('[data-drawer^="proto-"]').forEach((el) => setDrawer(el.getAttribute("data-drawer"), protosOpen));
      });

      btnStep.addEventListener("click", () => {
        stepMode = !stepMode;
        renderFocus(stepMode);
      });

      document.querySelectorAll("[data-toggle]").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          const key = btn.getAttribute("data-toggle");
          const drawer = document.querySelector('[data-drawer="' + key + '"]');
          if (drawer) setDrawer(key, drawer.hidden);
        });
      });

      rows.forEach((row) => {
        row.addEventListener("click", () => {
          if (!stepMode) return;
          active = Number(row.dataset.stepIndex);
          renderFocus(false);
        });
      });

      document.addEventListener("keydown", (e) => {
        if (e.metaKey || e.ctrlKey || e.altKey) return;
        if (e.key === "ArrowRight" || e.key === "j" || e.key === "ArrowDown") {
          e.preventDefault();
          if (stepMode) active = Math.min(rows.length - 1, active + 1);
          else stepMode = true;
          renderFocus(true);
        } else if (e.key === "ArrowLeft" || e.key === "k" || e.key === "ArrowUp") {
          e.preventDefault();
          if (stepMode) active = Math.max(0, active - 1);
          else stepMode = true;
          renderFocus(true);
        } else if (e.key === "Escape" && stepMode) {
          stepMode = false;
          renderFocus(false);
        } else if (e.key === "p") {
          e.preventDefault();
          btnProtos.click();
        }
      });

      window.addEventListener("resize", syncTop);
      syncTop();
    })();
  </script>
</body>
</html>`;
}

export function sampleBffFlowSpec(): BffFlowSpec {
  return {
    title: "Batch Job Launch & Live Progress",
    subtitle: "Client-side validation with gRPC handoff to BFF, Temporal, and K8s",
    frontendLabel: "Frontend · React UI",
    backendLabel: "Backend · BFF, Temporal & K8s",
    steps: [
      {
        title: "Draft job parameters locally",
        lane: "frontend",
        frontend: {
          view: "JobConfigDrawer.tsx",
          forms: "datasetUri, concurrency, memoryGb",
          state: "dirty = true · localErrors = []",
          clientWork: "Zod schema validation + cost estimate from cached pricing (zero RPC)",
        },
      },
      {
        title: "Submit job spec over gRPC",
        lane: "handoff",
        frontend: {
          view: "JobConfigDrawer.tsx",
          trigger: 'Click "Launch Job"',
          state: "status: idle → submitting · idempotencyKey = uuid",
        },
        grpc: {
          rpc: "JobService.StartJob",
          direction: "fe-to-be",
          mode: "unary",
          protoFile: "proto/jobs/v1/job_service.proto",
          request: {
            idempotency_key: "9c1f-4e2a-8b10",
            spec: {
              dataset_uri: "s3://runs/ds-42/input.parquet",
              concurrency: 8,
              memory_gb: 16,
            },
          },
          response: {
            run_id: "run_01J9XK2M",
            state: "QUEUED",
          },
        },
        backend: {
          service: "JobServiceHandler.StartJob",
          pipeline: ["AuthZ", "Idempotency", "Insert Run", "StartWorkflow"],
          mutations: "Postgres runs: insert QUEUED",
          compute: "BFF · Temporal queue: batch-jobs",
        },
      },
      {
        title: "Orchestrate K8s Job via Temporal",
        lane: "backend",
        backend: {
          service: "RunBatchJobWorkflow",
          pipeline: ["SubmitJob", "WaitPod (25m)", "UploadArtifacts", "MarkComplete"],
          mutations: "S3 PUT results.parquet · Postgres runs: QUEUED → SUCCEEDED",
          compute: "Temporal batch-jobs · K8s Job (8 CPU / 16Gi)",
        },
      },
      {
        title: "Stream status & logs to UI",
        lane: "handoff",
        frontend: {
          view: "RunProgressPanel.tsx",
          trigger: "Subscribe on run_id",
          state: "runState: QUEUED → RUNNING · progressPct = 64",
        },
        grpc: {
          rpc: "JobService.WatchRun",
          direction: "be-to-fe",
          mode: "server-stream",
          protoFile: "proto/jobs/v1/job_service.proto",
          request: {
            run_id: "run_01J9XK2M",
            since_seq: 42,
          },
          response: {
            seq: 43,
            state: "RUNNING",
            progress_pct: 64,
            log_line: "Shard 5/8 complete",
          },
        },
        backend: {
          service: "JobServiceHandler.WatchRun",
          pipeline: ["Replay since_seq", "Subscribe", "Stream Events"],
          compute: "BFF · Redis Pub/Sub",
        },
      },
      {
        title: "Inspect metrics & filter locally",
        lane: "frontend",
        frontend: {
          view: "RunSummaryView.tsx",
          forms: "filter, sortColumn",
          state: "stream = closed",
          clientWork: "Client-side table sorting, filtering, and CSV export",
        },
      },
    ],
  };
}
