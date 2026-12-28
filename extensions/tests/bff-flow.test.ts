import assert from "node:assert/strict";
import test from "node:test";
import { outputFilename } from "../bff-flow.ts";
import { renderBffFlowHtml, sampleBffFlowSpec, validateFlowSpec } from "../lib/bff-flow-render.ts";

test("outputFilename appends .html and rejects path traversal or control chars", () => {
  assert.equal(outputFilename("job-flow"), "job-flow.html");
  assert.equal(outputFilename("job-flow.html"), "job-flow.html");
  assert.equal(outputFilename("@job-flow"), "job-flow.html");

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

  const spec = validateFlowSpec(sampleBffFlowSpec());
  assert.equal(spec.steps.length, 5);
  assert.equal(spec.steps[0].id, "step-1");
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

test("renderBffFlowHtml escapes untrusted HTML in titles, slots, and proto payloads", () => {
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
        },
        backend: { service: "Handler", mutations: "DB & S3" },
      },
    ],
  });

  assert.doesNotMatch(html, /<script>alert\(1\)<\/script>/);
  assert.match(html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  assert.match(html, /&lt;img src=x onerror=1&gt;/);
  assert.match(html, /&lt;\/script&gt;/);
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

  assert.match(html, /pipe-node" role="listitem">StartJob</);
  assert.match(html, /branch-cancel/);
  assert.match(html, /If DesignStatus is Processing/);
  assert.match(html, /run-artifacts/);
  assert.match(html, /panel\.json/);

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
