import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import bffFlowExtension, { outputFilename } from "../bff-flow.ts";
import { renderBffFlowHtml, sampleBffFlowSpec, validateFlowSpec } from "../lib/bff-flow-render.ts";

test("outputFilename appends .html and rejects non-strings, path traversal, or control chars", () => {
  assert.equal(outputFilename("job-flow"), "job-flow.html");
  assert.equal(outputFilename("job-flow.html"), "job-flow.html");
  assert.equal(outputFilename("@job-flow"), "job-flow.html");

  assert.throws(() => outputFilename(123), /must be a string/);
  assert.throws(() => outputFilename(""), /required/);
  assert.throws(() => outputFilename("../escape"), /basename/);
  assert.throws(() => outputFilename("sub/file"), /basename/);
  assert.throws(() => outputFilename("bad..name"), /\.\./);
  assert.throws(() => outputFilename("bad\x00name"), /control/);
});

test("validateFlowSpec enforces required fields and lane-specific contracts", () => {
  assert.throws(() => validateFlowSpec(null), /object/);
  assert.throws(() => validateFlowSpec({ title: " ", steps: [] }), /flow\.title/);
  assert.throws(() => validateFlowSpec({ title: "T", steps: [] }), /non-empty array/);
  assert.throws(
    () => validateFlowSpec({ title: "T", steps: [{ title: "Step", lane: "invalid" }] }),
    /lane must be one of/,
  );
  assert.throws(
    () => validateFlowSpec({ title: "T", steps: [{ title: "Step", lane: "frontend" }] }),
    /requires frontend details/,
  );
  assert.throws(
    () => validateFlowSpec({ title: "T", steps: [{ title: "Step", lane: "frontend", frontend: {} }] }),
    /at least one of view/,
  );
  assert.throws(
    () =>
      validateFlowSpec({
        title: "T",
        steps: [{ title: "Step", lane: "frontend", frontend: { view: "X" }, grpc: { rpc: "S.M" } }],
      }),
    /only allows grpc when lane="handoff"/,
  );
  assert.throws(
    () => validateFlowSpec({ title: "T", steps: [{ title: "Step", lane: "backend" }] }),
    /requires backend details/,
  );
  assert.throws(
    () => validateFlowSpec({ title: "T", steps: [{ title: "Step", lane: "backend", backend: {} }] }),
    /at least one of service/,
  );
  assert.throws(
    () => validateFlowSpec({ title: "T", steps: [{ title: "Step", lane: "handoff" }] }),
    /requires grpc details/,
  );
  assert.throws(
    () => validateFlowSpec({ title: "T", steps: [{ title: "Step", lane: "handoff", grpc: { rpc: "S.M" } }] }),
    /requires frontend or backend details/,
  );

  const spec = validateFlowSpec(sampleBffFlowSpec());
  assert.equal(spec.steps.length, 5);
});

test("renderBffFlowHtml renders explicit Frontend/Backend slots and gRPC JSON seams", () => {
  const html = renderBffFlowHtml(sampleBffFlowSpec());
  assert.match(html, /^<!doctype html>/i);
  assert.match(html, /<\/html>$/i);
  assert.match(html, /JobService\.StartJob/);
  assert.match(html, /JobService\.WatchRun/);
  assert.match(html, /server-stream/);
  assert.match(html, /slot-label">View</);
  assert.match(html, /slot-label">Forms</);
  assert.match(html, /slot-label">Client work</);
  assert.match(html, /slot-label">Service</);
  assert.match(html, /slot-label">Mutations</);
  assert.match(html, /slot-label">Compute</);
  assert.match(html, /tok-key">&quot;idempotency_key&quot;</);
  assert.match(html, /class="payload-grid"/);
});

test("renderBffFlowHtml escapes untrusted HTML and highlights strings containing & and URLs cleanly", () => {
  const html = renderBffFlowHtml({
    title: "<script>alert(1)</script>",
    steps: [
      {
        title: "Handoff <b>bold</b>",
        lane: "handoff",
        frontend: { view: "<img src=x onerror=1>", clientWork: "Checks <b>local</b>" },
        grpc: {
          rpc: "Svc.Call",
          request: { raw: "</script>" },
          response: { url: "https://s3.example/file?a=1&b=2" },
        },
        backend: { service: "Handler", mutations: "DB & S3" },
      },
    ],
  });

  assert.doesNotMatch(html, /<script>alert\(1\)<\/script>/);
  assert.match(html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  assert.match(html, /&lt;img src=x onerror=1&gt;/);
  assert.match(html, /&lt;\/script&gt;/);
  assert.match(html, /<span class="tok-str">&quot;https:\/\/s3\.example\/file\?a=1&amp;b=2&quot;<\/span>/);
  assert.doesNotMatch(html, /tok-comment">\/\/s3\.example/);
});

test("renderBffFlowHtml renders workflow pipelines, conditional branches, and S3 artifacts", () => {
  const html = renderBffFlowHtml({
    title: "Panos Flow",
    steps: [
      {
        title: "Run Variant Job",
        lane: "backend",
        backend: {
          service: "VariantPrimerJobWorkflow",
          pipeline: ["StartJob", "Summarize upload", "WaitForK8sJob"],
          mutations: "S3 PUT panel.json",
          compute: "Temporal primer-variant · EKS panos-primer",
        },
        branches: [
          { condition: "If DesignStatus is Processing", detail: "Create returns FailedPrecondition.", kind: "cancel" },
        ],
        artifacts: [
          { bucket: "run-artifacts", path: "jobs/panos/<tenant>.<job>/panel.json", direction: "output", via: "server" },
        ],
      },
    ],
  });

  assert.match(html, /<ol class="pipeline" aria-label="Workflow steps"><li data-n="1">StartJob<\/li>/);
  assert.match(html, /branch-cancel/);
  assert.match(html, /If DesignStatus is Processing/);
  assert.match(html, /run-artifacts/);
  assert.match(html, /panel\.json/);

  assert.throws(
    () =>
      validateFlowSpec({
        title: "Bad triggerKind",
        steps: [{ title: "S", lane: "frontend", frontend: { trigger: "go", triggerKind: "cron" as "poll" } }],
      }),
    /triggerKind must be one of/,
  );

  const trigHtml = renderBffFlowHtml({
    title: "Triggers",
    steps: [
      { title: "Click", lane: "frontend", frontend: { trigger: "Launch", triggerKind: "user" } },
      { title: "Chain", lane: "frontend", frontend: { trigger: "After upload", triggerKind: "auto" } },
      { title: "Check", lane: "frontend", frontend: { trigger: "Every 5s", triggerKind: "poll" } },
      { title: "Stream", lane: "frontend", frontend: { trigger: "On update", triggerKind: "event" } },
    ],
  });
  assert.match(trigHtml, /class="trig-badge trig-user">User</);
  assert.match(trigHtml, /class="trig-badge trig-auto">Auto</);
  assert.match(trigHtml, /class="trig-badge trig-poll">Poll</);
  assert.match(trigHtml, /class="trig-badge trig-event">Event</);

  const gapHtml = renderBffFlowHtml({
    title: "Gaps visible",
    steps: [
      {
        title: "Incomplete RPC",
        lane: "handoff",
        frontend: { trigger: "Run check" },
        grpc: { rpc: "BareMethod", mode: "unary" },
      },
    ],
  });
  assert.match(gapHtml, /class="trig-badge trig-gap"/);
  assert.match(gapHtml, /class="rpc-svc rpc-gap"[^>]*>service\?</);
  assert.match(gapHtml, /unary · 4 gaps ▾/);
  assert.match(gapHtml, /proto file missing/);
  assert.match(gapHtml, /Not documented \/ missing/);
  assert.doesNotMatch(gapHtml, /class="grpc-bridge"[^>]*disabled/);

  assert.throws(
    () =>
      validateFlowSpec({
        title: "Bad",
        steps: [
          {
            title: "S",
            lane: "backend",
            backend: { service: "ok" },
            artifacts: [{ path: "x", direction: "sideways" as "input" }],
          },
        ],
      }),
    /direction must be input or output/,
  );
});

test("renderBffFlowHtml includes reader feedback UI and toggles data-send-back", () => {
  const browserHtml = renderBffFlowHtml(sampleBffFlowSpec());
  assert.doesNotMatch(browserHtml, /<main class="canvas" data-send-back>/);
  assert.match(browserHtml, /<main class="canvas">/);
  assert.match(browserHtml, /data-step-ref="Step 2 · Submit job spec over gRPC \(JobService\.StartJob\)"/);
  assert.match(browserHtml, /data-note-step="0"/);
  assert.match(browserHtml, /id="btn-info" aria-expanded="false" aria-controls="legend-panel"/);
  assert.match(browserHtml, /id="legend-panel" aria-label="Legend and keyboard shortcuts" hidden/);
  assert.match(browserHtml, /id="step-bar" aria-label="Step navigation" hidden/);
  assert.match(browserHtml, /id="step-prev"/);
  assert.match(browserHtml, /id="step-next"/);
  assert.match(browserHtml, /id="step-count" aria-live="polite">1 \/ 5</);
  assert.match(browserHtml, /bff-flow:response/);
  assert.match(browserHtml, /Copy reply/);

  const glimpseHtml = renderBffFlowHtml(sampleBffFlowSpec(), { sendBack: true });
  assert.match(glimpseHtml, /<main class="canvas" data-send-back>/);
  assert.match(glimpseHtml, /Send to agent/);

  const escapedHtml = renderBffFlowHtml({
    title: "Escape check",
    steps: [{ title: 'Quote " <tag>', lane: "frontend", frontend: { view: "V" } }],
  });
  assert.match(escapedHtml, /data-step-ref="Step 1 · Quote &quot; &lt;tag&gt;"/);
});

test("bff_flow tool writes HTML atomically, refuses symlinks, and validates viewer/open", async () => {
  let registeredTool: { execute: (id: string, params: Record<string, unknown>) => Promise<{ content: { text: string }[]; details: Record<string, unknown> }> } | undefined;
  let shutdownHandler: (() => void) | undefined;
  const fakePi = {
    on(event: string, handler: () => void) {
      if (event === "session_shutdown") shutdownHandler = handler;
    },
    sendMessage() {},
    registerTool(tool: typeof registeredTool) {
      registeredTool = tool;
    },
    registerCommand() {},
  };
  bffFlowExtension(fakePi as never);
  assert.ok(registeredTool, "expected bff_flow tool to register");
  assert.ok(shutdownHandler, "expected session_shutdown listener");

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "bff-flow-test-"));
  const prevDir = process.env.BFF_FLOW_OUTPUT_DIR;
  process.env.BFF_FLOW_OUTPUT_DIR = tmpDir;
  try {
    const result = await registeredTool.execute("call-1", {
      filename: "sample",
      flow: sampleBffFlowSpec(),
      open: false,
    });
    const outPath = path.join(tmpDir, "sample.html");
    assert.equal(result.details.path, outPath);
    assert.equal(result.details.stepCount, 5);
    assert.equal(result.details.grpcCount, 2);
    const written = fs.readFileSync(outPath, "utf8");
    assert.match(written, /Batch Job Launch/);
    assert.doesNotMatch(written, /<main class="canvas" data-send-back>/);
    assert.match(written, /<main class="canvas">/);

    const linkPath = path.join(tmpDir, "linked.html");
    fs.symlinkSync(outPath, linkPath);
    await assert.rejects(
      () => registeredTool!.execute("call-2", { filename: "linked.html", flow: sampleBffFlowSpec(), open: false }),
      /must not be a symlink/,
    );

    await assert.rejects(
      () => registeredTool!.execute("call-3", { filename: "bad", flow: sampleBffFlowSpec(), open: false, viewer: "safari" }),
      /viewer must be browser, glimpse, or auto/,
    );
    await assert.rejects(
      () => registeredTool!.execute("call-4", { filename: "bad", flow: sampleBffFlowSpec(), open: "no" }),
      /open must be a boolean/,
    );
  } finally {
    if (prevDir === undefined) delete process.env.BFF_FLOW_OUTPUT_DIR;
    else process.env.BFF_FLOW_OUTPUT_DIR = prevDir;
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
