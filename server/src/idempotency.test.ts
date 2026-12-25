import test from "node:test";
import assert from "node:assert/strict";
import { runIdempotent } from "./idempotency.js";

test("coalesces requests with the same retry key and lets different keys run", async () => {
  let calls = 0;
  const key = `translation-${crypto.randomUUID()}`;
  const operation = async () => { calls++; await Promise.resolve(); return "done"; };
  const [first, retry] = await Promise.all([runIdempotent(key, operation), runIdempotent(key, operation)]);
  assert.deepEqual([first, retry, calls], ["done", "done", 1]);
  await runIdempotent(`another-${crypto.randomUUID()}`, operation);
  assert.equal(calls, 2);
});

test("drops rejected work so a later explicit retry can execute", async () => {
  const key = `failure-${crypto.randomUUID()}`;
  await assert.rejects(() => runIdempotent(key, async () => { throw new Error("temporary"); }), /temporary/);
  assert.equal(await runIdempotent(key, async () => "recovered"), "recovered");
});
