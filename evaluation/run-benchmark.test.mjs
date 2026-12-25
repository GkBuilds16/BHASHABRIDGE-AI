import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("benchmark runner records separate stage latency and retains a successful transcript after translate failure", async () => {
  let translationCalls = 0;
  const requests = [];
  const server = http.createServer(async (request, response) => {
    const chunks = [];
    for await (const chunk of request) chunks.push(chunk);
    requests.push({ url: request.url, contentType: request.headers["content-type"], idempotencyKey: request.headers["idempotency-key"] });
    response.setHeader("content-type", "application/json");
    if (request.url === "/api/transcribe") response.end(JSON.stringify({ transcript: "Ravi arrives at 5", languageCode: "te-IN", model: "saaras:v4" }));
    else if (++translationCalls === 2) { response.statusCode = 429; response.end(JSON.stringify({ error: "rate limited" })); }
    else response.end(JSON.stringify({ translatedText: "Ravi arrives at 5", model: "sarvam-translate:v1" }));
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  const temporary = fs.mkdtempSync(path.join(os.tmpdir(), "bb-run-benchmark-"));
  try {
    const manifest = path.join(temporary, "cases.jsonl");
    const audio = path.join(temporary, "clip.wav");
    const output = path.join(temporary, "result.jsonl");
    fs.writeFileSync(audio, Buffer.from("mock licensed audio fixture"));
    fs.writeFileSync(manifest, [
      { id: "good", audioPath: "clip.wav", durationSeconds: 1, condition: "clean", sourceLanguage: "te-IN", targetLanguage: "en-IN", reference: "Ravi arrives at 5", entities: { names: ["Ravi"], numbers: ["5"] } },
      { id: "translate-rate-limited", audioPath: "clip.wav", durationSeconds: 1, condition: "clean", sourceLanguage: "te-IN", targetLanguage: "en-IN", reference: "Ravi arrives at 5" }
    ].map(row => JSON.stringify(row)).join("\n"));
    const address = server.address();
    const child = spawn(process.execPath, [path.join(root, "evaluation", "run-benchmark.mjs"), manifest, output], { env: { ...process.env, BHASHABRIDGE_API: `http://127.0.0.1:${address.port}` } });
    let stdout = "", stderr = "";
    child.stdout.setEncoding("utf8").on("data", chunk => { stdout += chunk; });
    child.stderr.setEncoding("utf8").on("data", chunk => { stderr += chunk; });
    const status = await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => { child.kill(); reject(new Error(`benchmark child process timed out\n${stdout}\n${stderr}`)); }, 10_000);
      child.once("error", error => { clearTimeout(timeout); reject(error); });
      child.once("close", code => { clearTimeout(timeout); resolve(code); });
    });
    assert.equal(status, 1, stderr);
    assert.match(stdout, /good: ok/);
    assert.match(stdout, /translate-rate-limited: failed/);
    const rows = fs.readFileSync(output, "utf8").trim().split(/\r?\n/u).map(JSON.parse);
    assert.equal(rows[0].transcriptionStatus, "ok");
    assert.equal(rows[0].translationStatus, "ok");
    assert.ok(rows[0].transcriptionLatencyMs >= 0);
    assert.ok(rows[0].translationLatencyMs >= 0);
    assert.equal(rows[1].transcriptionStatus, "ok");
    assert.equal(rows[1].translationStatus, "failed");
    assert.equal(rows[1].hypothesis, "Ravi arrives at 5");
    assert.match(rows[1].error, /translate HTTP 429/);
    assert.equal(requests.length, 4);
    assert.ok(requests[0].contentType.startsWith("multipart/form-data; boundary="));
    assert.ok(requests.every(request => request.idempotencyKey?.startsWith("eval-")));
  } finally {
    await new Promise(resolve => server.close(resolve));
    fs.rmSync(temporary, { recursive: true, force: true });
  }
});
