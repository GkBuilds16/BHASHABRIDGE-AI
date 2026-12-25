import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { transform } from "esbuild";

const source = fs.readFileSync(new URL("./translation-utils.ts", import.meta.url), "utf8");
const code = (await transform(source, { loader: "ts", format: "esm" })).code;
const { isTransientRequestError, loadHistory, retryDelayForRequest, retryTransientRequest, storeHistory, swapLanguageDirection, transcriptVersions, validateClientAudio } = await import(`data:text/javascript;base64,${Buffer.from(code).toString("base64")}`);

test("swaps English and Indian directions in place", () => {
  assert.deepEqual(swapLanguageDirection("te-IN", "en-IN"), { source: "en-IN", target: "te-IN" });
  assert.deepEqual(swapLanguageDirection("en-IN", "te-IN"), { source: "te-IN", target: "en-IN" });
});
test("keeps the machine transcript when a user corrects text", () => {
  assert.deepEqual(transcriptVersions("recognized word", "corrected word"), { recognizedTranscript: "recognized word", transcript: "corrected word" });
});
test("validates audio MIME, size, emptiness and duration before upload", () => {
  const valid = { type: "audio/webm;codecs=opus", size: 4000, durationSeconds: 4 };
  assert.equal(validateClientAudio(valid), null);
  assert.match(validateClientAudio({ ...valid, size: 0 }), /empty/i);
  assert.match(validateClientAudio({ ...valid, durationSeconds: 0.1 }), /short/i);
  assert.match(validateClientAudio({ ...valid, durationSeconds: 31 }), /30 seconds/i);
  assert.match(validateClientAudio({ ...valid, size: 13 * 1024 * 1024 }), /12 MB/i);
  assert.match(validateClientAudio({ ...valid, type: "application/pdf" }), /audio/i);
});
test("retries transient failures once but not validation errors", async () => {
  assert.equal(isTransientRequestError({ response: { status: 503 } }), true);
  assert.equal(isTransientRequestError({ response: { status: 422 } }), false);
  assert.equal(isTransientRequestError({ response: { status: 429 } }), false);
  assert.equal(retryDelayForRequest({ response: { status: 429, headers: { "retry-after": "2" } } }), 2000);
  assert.equal(retryDelayForRequest({ response: { status: 503, headers: { "retry-after": "3" } } }), 3000);
  assert.equal(isTransientRequestError({ code: "ERR_NETWORK" }), true);
  assert.equal(isTransientRequestError(new Error("local programming error")), false);
  let calls = 0;
  assert.equal(await retryTransientRequest(async () => { if (++calls === 1) throw { response: { status: 503 } }; return "done"; }, async () => {}), "done");
  assert.equal(calls, 2);
  let rateLimitedCalls = 0; let waited = 0;
  assert.equal(await retryTransientRequest(async () => { if (++rateLimitedCalls === 1) throw { response: { status: 429, headers: { "retry-after": "2" } } }; return "ready"; }, async ms => { waited = ms; }), "ready");
  assert.equal(waited, 2000);
  assert.equal(rateLimitedCalls, 2);
  rateLimitedCalls = 0;
  await assert.rejects(() => retryTransientRequest(async () => { rateLimitedCalls++; throw { response: { status: 429 } }; }, async () => {}));
  assert.equal(rateLimitedCalls, 1);
  await assert.rejects(() => retryTransientRequest(async () => { throw { response: { status: 400 } }; }, async () => {}));
});
test("loads legacy history and bounds saved browser history", () => {
  const data = new Map([["old", JSON.stringify([{ id: "1" }])]]);
  const storage = { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value), removeItem: key => data.delete(key) };
  assert.deepEqual(loadHistory(storage, "new", ["old"]), [{ id: "1" }]);
  storeHistory(storage, "new", Array.from({ length: 105 }, (_, id) => ({ id })));
  assert.equal(JSON.parse(data.get("new")).length, 100);
});
