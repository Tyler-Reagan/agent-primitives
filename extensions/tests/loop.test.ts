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

/** Lets work the extension scheduled for when pi is idle run, including work that schedules more. */
const flush = async () => {
  for (let i = 0; i < 3; i++) await new Promise(setImmediate);
};

type Sent = { customType: string; content: string; details?: { loopId: string } };

/** Drives the extension with the events pi emits, in pi's order, and models when pi starts runs and reports idle. */
function harness({ confirm = true, hasUI = true } = {}) {
  const handlers: Record<string, (event: unknown, ctx: unknown) => Promise<any>> = {};
  const tools: Record<string, any> = {};
  const commands: Record<string, any> = {};
  const entries: unknown[] = [];
  const sent: Sent[] = [];
  let runs = 0;
  let emittingSettled = false;
  const deferred: Array<() => Promise<void> | void> = [];
  let aborts = 0;
  let editorText = "";
  let idle = true;
  const idleWaiters: Array<() => void> = [];
  const resolveIdle = () => {
    if (idle) for (const resolve of idleWaiters.splice(0)) resolve();
  };
  // Pi runs what agent_settled handlers send after the event, but before it reports idle.
  const sendMessage = (message: Sent, options?: { triggerTurn?: boolean }): void => {
    if (options?.triggerTurn && emittingSettled) return void deferred.push(() => sendMessage(message, options));
    sent.push(message);
    if (!options?.triggerTurn) return;
    assert.ok(idle, "a continuation joined a busy run");
    idle = false;
    runs++;
  };
  const sendUserMessage = (text: string): Promise<void> | void => {
    if (emittingSettled) return void deferred.push(() => sendUserMessage(text));
    return commands.loop.handler(text.replace("/loop ", ""), ctx);
  };
  const ctx = {
    hasUI,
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
    abort: () => void aborts++,
  };
  loopExtension({
    on: (name: string, handler: any) => void (handlers[name] = handler),
    registerTool: (tool: any) => void (tools[tool.name] = tool),
    registerCommand: (name: string, command: any) => void (commands[name] = command),
    appendEntry: (customType: string, data: unknown) => void entries.push({ type: "custom", customType, data }),
    sendMessage,
    sendUserMessage,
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
  /** Ends the run after its last message, as pi does. Returns whether the run went on instead of settling. */
  const endRun = async (message: { stopReason: string }, { aborted = false, whileSettling = async () => {} } = {}): Promise<boolean> => {
    idle = false;
    await emit("agent_end", { messages: [message] });
    if (!aborted) {
      const outcome = message.stopReason === "error" ? "error" : "completed";
      const result = await emit("agent_before_settle", { outcome, entries: [], continue: false });
      sent.push(...(result?.entries ?? []));
      if (result?.continue) return true;
    }
    idle = true;
    emittingSettled = true;
    await emit("agent_settled", { aborted });
    await whileSettling();
    emittingSettled = false;
    for (const action of deferred.splice(0)) await action();
    resolveIdle();
    return false;
  };
  return {
    emit,
    turn,
    endRun,
    ctx,
    runs: () => runs,
    create: (token_budget?: number) => tools.create_loop.execute("1", { objective: "ship it", token_budget }, undefined, undefined, ctx),
    update: (status: string) => tools.update_loop.execute("1", { status }, undefined, undefined, ctx),
    todo: (tasks: Array<{ id: number; subject: string; status: string }>) =>
      entries.push({
        type: "message",
        message: { role: "toolResult", toolName: "todo", details: { tasks, nextId: 10 } },
      }),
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
      resolveIdle();
      await flush();
    },
    aborts: () => aborts,
  };
}

test("budget stops a long run after the model call that reaches it, counting each call once", async () => {
  const h = harness();
  await h.create(100);
  await h.emit("agent_start");
  await h.turn(60, { tools: 1 });
  assert.equal((await h.loop()).status, "active");
  assert.equal(h.aborts(), 0);

  const second = await h.turn(50, { tools: 1 });
  assert.equal(h.aborts(), 1);
  assert.equal(await h.endRun(second, { aborted: true }), false);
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

test("a loop started during a run continues in it with the loop rules, and stops at the budget", async () => {
  for (const [tokens, status, continuations] of [[100, "budgetLimited", 0], [10, "active", 1]] as const) {
    const h = harness();
    h.setBusy();
    await h.emit("before_agent_start", { systemPrompt: "base" });
    await h.turn(5, { tools: 1, during: () => h.start(100) });
    assert.equal(h.continuations().length, 0);
    assert.equal(await h.endRun(await h.turn(tokens)), continuations === 1);
    await flush();
    assert.equal((await h.loop()).status, status);
    assert.equal(h.continuations().length, continuations);
    const rules = activeLoopSystemPrompt(await h.loop());
    assert.ok(h.continuations().every((message) => message.content.includes(rules)));
    assert.equal(h.runs(), 0);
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

test("declining to pause lets the /compact that aborted the run go first, then continues once", async () => {
  const h = harness({ confirm: false });
  await h.start();
  await flush();
  assert.equal(h.runs(), 1);
  const compacting = h.ctx.waitForIdle().then(() => {
    assert.equal(h.runs(), 1);
    h.setBusy();
  });
  await h.endRun(await h.turn(10, { stopReason: "aborted" }), { aborted: true });
  await compacting;
  await flush();
  assert.equal(h.runs(), 1);

  // Something else, such as another compaction, takes over as soon as pi is idle.
  const next = h.ctx.waitForIdle().then(h.setBusy);
  await h.becomeIdle();
  await next;
  assert.equal(h.runs(), 1);
  await h.becomeIdle();
  assert.equal(h.runs(), 2);
});

test("a loop started and resumed while a run is settling starts one run", async () => {
  const h = harness();
  const whileSettling = async () => {
    await h.start();
    await h.command("resume");
  };
  await h.endRun(await h.turn(10), { whileSettling });
  await flush();
  assert.equal(h.runs(), 1);
});

test("a session being replaced starts no further run", async () => {
  const h = harness({ confirm: false });
  await h.create();
  await h.endRun(await h.turn(10, { stopReason: "aborted" }), { aborted: true });
  await h.emit("session_shutdown");
  await flush();
  assert.equal(h.runs(), 0);
});

test("without a UI the loop continues inside the run, and an abort pauses it", async () => {
  const h = harness({ hasUI: false });
  await h.create();
  assert.equal(await h.endRun(await h.turn(10)), true);
  assert.equal(await h.endRun(await h.turn(10, { stopReason: "aborted" }), { aborted: true }), false);
  assert.equal((await h.loop()).status, "paused");
  assert.equal(h.continuations().length, 1);
});

test("update_loop refuses to complete with open todo tasks until the list is updated", async () => {
  const h = harness();
  await h.create();
  h.todo([
    { id: 1, subject: "ship it", status: "in_progress" },
    { id: 2, subject: "cleanup", status: "pending" },
  ]);
  await assert.rejects(() => h.update("complete"), /cannot complete the loop while the todo list has open tasks[\s\S]*#1 \[in_progress\] ship it/);
  assert.equal((await h.loop()).status, "active");

  h.todo([
    { id: 1, subject: "ship it", status: "completed" },
    { id: 2, subject: "cleanup", status: "deleted" },
  ]);
  await h.update("complete");
  assert.equal((await h.loop()).status, "complete");
});

test("update_loop still allows completion without a todo list and blocking with open tasks", async () => {
  const noTodos = harness();
  await noTodos.create();
  await noTodos.update("complete");
  assert.equal((await noTodos.loop()).status, "complete");

  const blocked = harness();
  await blocked.create();
  blocked.todo([{ id: 1, subject: "needs input", status: "pending" }]);
  await blocked.update("blocked");
  assert.equal((await blocked.loop()).status, "blocked");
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

  assert.equal(await h.endRun(await h.turn(10)), true);
  assert.equal((await h.loop()).status, "active");
  assert.equal(h.continuations().length, 1);
});

test("an error still standing when pi settles stops the loop", async () => {
  for (const [errorMessage, status] of [["rate_limit_error", "usageLimited"], ["bad request", "blocked"]]) {
    const h = harness();
    await h.create();
    await h.endRun(await h.turn(0, { stopReason: "error", errorMessage }));
    assert.equal((await h.loop()).status, status);
    assert.equal(h.continuations().length, 0);
  }
});

test("an abort asks whether to pause, including an abort during retry backoff", async () => {
  for (const stopReason of ["aborted", "error"]) {
    for (const [confirm, status, continuations] of [[true, "paused", 0], [false, "active", 1]] as const) {
      const h = harness({ confirm });
      await h.create();
      await h.endRun(await h.turn(0, { stopReason }), { aborted: true });
      await flush();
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
  await h.endRun(await h.turn(10));
  await h.endRun(await h.turn(10));

  assert.equal(await prompt(), promptBefore);
  assert.equal(h.continuations().length, 2);
  assert.deepEqual(await context(), h.continuations());

  await h.command("pause");
  assert.deepEqual(await context(), []);
  await h.command("clear");
  await h.create();
  assert.deepEqual(await context(), []);
  await h.endRun(await h.turn(10));
  assert.deepEqual(await context(), h.continuations().slice(-1));
});
