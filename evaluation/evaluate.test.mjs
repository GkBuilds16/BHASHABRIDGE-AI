import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { summarizeRows } from "./metrics.mjs";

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
  assert.match(result.stdout, /Mean latency ms: transcription not available; translation not available; end-to-end 200/);
  assert.match(result.stdout, /By source language:/);
  assert.match(result.stdout, /By recording condition:/);
  fs.rmSync(temp, { recursive: true, force: true });
});

test("aggregates ASR and human translation review by language and recording condition", () => {
  const summary = summarizeRows([
    { sourceLanguage: "te-IN", condition: "clear", reference: "No, meet at 5", hypothesis: "Meet at 5", status: "ok", transcriptionStatus: "ok", translationStatus: "ok", transcriptionLatencyMs: 100, translationLatencyMs: 200, endToEndLatencyMs: 300, entities: { time: ["5"] }, translationReview: { reviewedBy: "reviewer-a", meaningPreserved: false, meaningChangingErrors: ["negation"], omissions: [], additions: [], criticalEntityErrors: ["negation"] } },
    { sourceLanguage: "hi-IN", condition: "noise-recorded", reference: "Ravi arrives tomorrow", hypothesis: "Ravi arrives tomorrow", status: "failed", transcriptionStatus: "ok", translationStatus: "failed", transcriptionLatencyMs: 120, translationLatencyMs: 800, endToEndLatencyMs: 920 }
  ]);
  assert.equal(summary.byLanguage["te-IN"].wer, 25);
  assert.equal(summary.byLanguage["hi-IN"].wer, 0);
  assert.equal(summary.byCondition["noise-recorded"].translationFailed, 1);
  assert.equal(summary.overall.meanTranscriptionLatencyMs, 110);
  assert.equal(summary.overall.meanTranslationLatencyMs, 500);
  assert.equal(summary.overall.meaningPreservedRate, 0);
  assert.equal(summary.overall.criticalEntityErrors, 1);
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
