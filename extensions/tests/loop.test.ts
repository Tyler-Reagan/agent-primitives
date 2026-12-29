import { test } from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";

// Pi supplies typebox and resolves extensionless imports; plain node does neither.
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "typebox") {
      const stub = "export const Type = new Proxy({}, { get: () => () => ({}) });";
      return { url: `data:text/javascript,${encodeURIComponent(stub)}`, shortCircuit: true };
    }
    return nextResolve(specifier === "./lib/loop-core" ? `${specifier}.ts` : specifier, context);
  },
});
const { default: loopExtension } = await import("../loop.ts");
const { activeLoopSystemPrompt, encodeLoopStartPayload } = await import("../lib/loop-core.ts");

type Sent = { customType: string; content: string; details?: { loopId: string } };

/** Drives the extension with the events pi emits, in pi's order. */
function harness({ confirm = true } = {}) {
  const handlers: Record<string, (event: unknown, ctx: unknown) => Promise<any>> = {};
  const tools: Record<string, any> = {};
  const commands: Record<string, any> = {};
  const entries: unknown[] = [];
  const sent: Sent[] = [];
  let aborts = 0;
  let editorText = "";
  let idle = true;
  const idleWaiters: Array<() => void> = [];
  const ctx = {
    hasUI: true,
    ui: {
      theme: { fg: (_color: string, text: string) => text },
      setStatus() {},
      notify() {},
      confirm: async () => confirm,
      editor: async () => editorText,
    },
    sessionManager: { getSessionId: () => "session", getBranch: () => entries },
    isIdle: () => idle,
    waitForIdle: () => new Promise<void>((resolve) => (idle ? resolve() : void idleWaiters.push(resolve))),
    hasPendingMessages: () => false,
    abort: () => void aborts++,
  };
  loopExtension({
    on: (name: string, handler: any) => void (handlers[name] = handler),
    registerTool: (tool: any) => void (tools[tool.name] = tool),
    registerCommand: (name: string, command: any) => void (commands[name] = command),
    appendEntry: (customType: string, data: unknown) => void entries.push({ type: "custom", customType, data }),
    sendMessage: (message: Sent) => void sent.push(message),
  } as never);

  const emit = async (type: string, event: object = {}) => handlers[type]?.({ type, ...event }, ctx);
  const turn = async (tokens: number, { tools: toolCount = 0, stopReason = "stop", errorMessage = "", during = async () => {} } = {}) => {
    await emit("turn_start");
    await during();
    const message = { role: "assistant", usage: { input: tokens, output: 0 }, stopReason, errorMessage };
    const outcome = stopReason === "error" || stopReason === "aborted" ? stopReason : "completed";
    await emit("turn_end", { message, outcome, toolResults: Array(toolCount).fill({ role: "toolResult" }) });
    return message;
  };
  return {
    emit,
    turn,
    create: (token_budget?: number) => tools.create_loop.execute("1", { objective: "ship it", token_budget }, undefined, undefined, ctx),
    update: (status: string) => tools.update_loop.execute("1", { status }, undefined, undefined, ctx),
    loop: async () => (await tools.get_loop.execute("1", {}, undefined, undefined, ctx)).details.loop,
    command: (args: string) => commands.loop.handler(args, ctx),
    edit: (text: string) => {
      editorText = text;
      return commands.loop.handler("edit", ctx);
    },
    continuations: () => sent.filter((message) => message.customType === "loop-continuation"),
    start: (tokenBudget?: number) => commands.loop.handler(`__start ${encodeLoopStartPayload({ objective: "ship it", tokenBudget })}`, ctx),
    setBusy: () => void (idle = false),
    becomeIdle: async () => {
      idle = true;
      for (const resolve of idleWaiters.splice(0)) resolve();
      await new Promise(setImmediate);
    },
    aborts: () => aborts,
  };
}

test("budget stops a long run after the model call that reaches it, counting each call once", async () => {
  const h = harness();
  await h.create(100);
  await h.emit("agent_start");
  const first = await h.turn(60, { tools: 1 });
  assert.equal((await h.loop()).status, "active");
  assert.equal(h.aborts(), 0);

  const second = await h.turn(50, { tools: 1 });
  assert.equal(h.aborts(), 1);
  await h.emit("agent_end", { messages: [first, second] });
  await h.emit("agent_settled", { aborted: true });
  const loop = await h.loop();
  assert.equal(loop.status, "budgetLimited");
  assert.equal(loop.tokensUsed, 110);
  assert.equal(h.continuations().length, 0);
});

test("reaching the budget on a final answer does not abort, but an error or truncated answer that pi would retry does", async () => {
  for (const [stopReason, aborts] of [["stop", 0], ["error", 1], ["length", 1]] as const) {
    const h = harness();
    await h.create(100);
    await h.turn(100, { stopReason });
    assert.equal((await h.loop()).status, "budgetLimited");
    assert.equal(h.aborts(), aborts);
  }
});

test("a loop started during a run never joins it, so the run cannot outlive the budget", async () => {
  for (const [tokens, status, continuations] of [[100, "budgetLimited", 0], [10, "active", 1]] as const) {
    const h = harness();
    h.setBusy();
    await h.turn(5, { tools: 1, during: () => h.start(100) });
    await h.emit("agent_end", { messages: [await h.turn(tokens)] });
    assert.equal(h.continuations().length, 0);
    await h.emit("agent_settled", { aborted: false });
    await h.becomeIdle();
    assert.equal((await h.loop()).status, status);
    assert.equal(h.continuations().length, continuations);
  }
});

test("a loop started during a manual compaction, which emits no agent_settled, starts afterwards", async () => {
  const h = harness();
  h.setBusy();
  await h.start();
  assert.equal(h.continuations().length, 0);
  await h.becomeIdle();
  assert.equal(h.continuations().length, 1);
});

test("create_loop gives the model the loop rules for the rest of the current run", async () => {
  const h = harness();
  const { content } = await h.create(100);
  const rules = activeLoopSystemPrompt(await h.loop());
  assert.ok(content.some((block: { text: string }) => block.text === rules));
});

test("a loop created or completed mid-run counts the calls made while it was active", async () => {
  const h = harness();
  await h.emit("agent_start");
  await h.turn(1000, { tools: 1, during: () => h.create(5000) });
  assert.equal((await h.loop()).tokensUsed, 0);
  await h.turn(30, { tools: 1 });
  await h.turn(20, { tools: 1, during: () => h.update("complete") });
  await h.turn(500);
  const loop = await h.loop();
  assert.equal(loop.tokensUsed, 50);
  assert.equal(loop.status, "complete");
});

test("an error that pi retries successfully keeps the loop going", async () => {
  const h = harness();
  await h.create();
  await h.emit("agent_end", { messages: [await h.turn(0, { stopReason: "error", errorMessage: "overloaded" })] });
  assert.equal((await h.loop()).status, "active");
  assert.equal(h.continuations().length, 0);

  await h.emit("agent_end", { messages: [await h.turn(10)] });
  await h.emit("agent_settled", { aborted: false });
  assert.equal((await h.loop()).status, "active");
  assert.equal(h.continuations().length, 1);
});

test("an error still standing when pi settles stops the loop", async () => {
  for (const [errorMessage, status] of [["rate_limit_error", "usageLimited"], ["bad request", "blocked"]]) {
    const h = harness();
    await h.create();
    await h.emit("agent_end", { messages: [await h.turn(0, { stopReason: "error", errorMessage })] });
    await h.emit("agent_settled", { aborted: false });
    assert.equal((await h.loop()).status, status);
    assert.equal(h.continuations().length, 0);
  }
});

test("an abort asks whether to pause, including an abort during retry backoff", async () => {
  for (const stopReason of ["aborted", "error"]) {
    for (const [confirm, status, continuations] of [[true, "paused", 0], [false, "active", 1]] as const) {
      const h = harness({ confirm });
      await h.create();
      await h.emit("agent_end", { messages: [await h.turn(0, { stopReason })] });
      await h.emit("agent_settled", { aborted: true });
      assert.equal((await h.loop()).status, status);
      assert.equal(h.continuations().length, continuations);
    }
  }
});

test("resume and edit of a budget-limited loop keep the budget and restart the count", async () => {
  for (const restart of [(h: any) => h.command("resume"), (h: any) => h.edit("ship more")]) {
    const h = harness();
    await h.create(100);
    await h.turn(120);
    await restart(h);
    const loop = await h.loop();
    assert.deepEqual([loop.status, loop.tokenBudget, loop.tokensUsed], ["active", 100, 0]);
    await h.turn(100);
    assert.equal((await h.loop()).status, "budgetLimited");
  }
});

test("resuming a paused loop with budget left keeps the used count", async () => {
  const h = harness();
  await h.create(100);
  await h.turn(40);
  await h.command("pause");
  await h.command("resume");
  assert.equal((await h.loop()).tokensUsed, 40);
});

test("model context and system prompt stay stable across continuations, and stale loops are dropped", async () => {
  const h = harness();
  await h.create(1000);
  const prompt = async () => (await h.emit("before_agent_start", { systemPrompt: "base" }))?.systemPrompt;
  const context = async () => (await h.emit("context", { messages: h.continuations() })).messages;
  const promptBefore = await prompt();
  await h.turn(10);
  await h.emit("agent_settled", { aborted: false });
  await h.turn(10);
  await h.emit("agent_settled", { aborted: false });

  assert.equal(await prompt(), promptBefore);
  assert.equal(h.continuations().length, 2);
  assert.deepEqual(await context(), h.continuations());

  await h.command("pause");
  assert.deepEqual(await context(), []);
  await h.command("clear");
  await h.create();
  assert.deepEqual(await context(), []);
  await h.emit("agent_settled", { aborted: false });
  assert.deepEqual(await context(), h.continuations().slice(-1));
});
