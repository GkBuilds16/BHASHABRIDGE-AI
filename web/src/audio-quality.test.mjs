import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { transform } from "esbuild";

const source = fs.readFileSync(new URL("./audio-quality.ts", import.meta.url), "utf8");
const code = (await transform(source, { loader: "ts", format: "esm" })).code;
const { analyzeAudioSamples } = await import(`data:text/javascript;base64,${Buffer.from(code).toString("base64")}`);

test("measures quiet and silence without fabricating a quality score", () => {
  const silent = analyzeAudioSamples([new Float32Array(1000)], 2);
  assert.equal(silent.status, "no-speech-level");
  const quiet = analyzeAudioSamples([Float32Array.from({ length: 1000 }, (_, i) => i % 2 ? 0.006 : -0.006)], 2);
  assert.equal(quiet.status, "quiet");
  assert.ok(quiet.rms > 0);
});

test("detects clipping, short duration and ordinary signal levels", () => {
  const clipped = new Float32Array(1000).fill(0.7); clipped.fill(1, 0, 20);
  assert.equal(analyzeAudioSamples([clipped], 2).status, "clipped");
  assert.equal(analyzeAudioSamples([clipped], 0.2).status, "too-short");
  const speechLike = Float32Array.from({ length: 1000 }, (_, i) => i % 2 ? 0.08 : -0.08);
  assert.equal(analyzeAudioSamples([speechLike], 2).status, "ready");
});

test("rejects empty or invalid decoded samples", () => {
  assert.throws(() => analyzeAudioSamples([], 2), /no samples/);
  assert.throws(() => analyzeAudioSamples([Float32Array.of(Number.NaN)], 2), /invalid samples/);
});
