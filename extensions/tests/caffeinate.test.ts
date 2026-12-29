import assert from "node:assert/strict";
import test from "node:test";
import { createCaffeinate } from "../lib/caffeinate-core.ts";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

test("start launches once, stop terminates, and state calls back", async () => {
  const calls: boolean[] = [];
  const caffeinate = createCaffeinate("sleep", ["30"], (active) => calls.push(active));

  caffeinate.start();
  const pid = caffeinate.pid!;
  caffeinate.start();
  assert.equal(caffeinate.active, true);
  assert.deepEqual(calls, [true]);
  assert.doesNotThrow(() => process.kill(pid, 0));

  caffeinate.stop();
  for (let i = 0; i < 20; i++) {
    try {
      process.kill(pid, 0);
      await wait(25);
    } catch {
      break;
    }
  }
  assert.throws(() => process.kill(pid, 0));
  assert.equal(caffeinate.active, false);
  assert.deepEqual(calls, [true, false]);

  caffeinate.stop();
  assert.deepEqual(calls, [true, false]);
});

test("a process that exits on its own clears active state", async () => {
  const calls: boolean[] = [];
  const caffeinate = createCaffeinate("sleep", ["0.05"], (active) => calls.push(active));

  caffeinate.start();
  assert.equal(caffeinate.active, true);
  for (let i = 0; i < 20 && caffeinate.active; i++) await wait(25);

  assert.equal(caffeinate.active, false);
  assert.deepEqual(calls, [true, false]);
});
