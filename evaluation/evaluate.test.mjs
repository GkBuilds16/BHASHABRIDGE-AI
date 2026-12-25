import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
test("reports corpus metrics from actual rows and normalizes Indic decimal digits for entities", () => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), "bb-eval-"));
  const input = path.join(temp, "result.jsonl");
  fs.writeFileSync(input, JSON.stringify({ id: "mock-row", condition: "clean", reference: "Ravi 150", hypothesis: "Ravi ౧౫౦", status: "ok", latencyMs: 200, entities: { amount: ["150"] }, translationHumanRating: 4 }) + "\n");
  const result = spawnSync(process.execPath, [path.join(root, "evaluation", "evaluate.mjs"), input], { encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /WER: 50\.00%/);
  assert.match(result.stdout, /CER: 42\.86%/);
  assert.match(result.stdout, /Critical entity preservation.*100\.00%/);
  assert.match(result.stdout, /Mean end-to-end latency: 200 ms/);
  fs.rmSync(temp, { recursive: true, force: true });
});

test("empty evaluation data prints no fabricated metrics", () => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), "bb-eval-empty-"));
  const input = path.join(temp, "empty.jsonl"); fs.writeFileSync(input, "");
  const result = spawnSync(process.execPath, [path.join(root, "evaluation", "evaluate.mjs"), input], { encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /No evaluation rows found/);
  assert.doesNotMatch(result.stdout, /WER:/);
  fs.rmSync(temp, { recursive: true, force: true });
});
