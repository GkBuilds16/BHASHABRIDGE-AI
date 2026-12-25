import test from "node:test";
import assert from "node:assert/strict";
import { resolveTranslationRoute } from "./translation-routing.js";

test("routes supported conversational English-to-Indic translation to Mayura", () => {
  assert.deepEqual(resolveTranslationRoute("en-IN", "te-IN", "natural", 28), { route: { model: "mayura:v1", mode: "modern-colloquial", style: "natural" } });
});

test("routes formal Indic-to-Indic translation to Sarvam-Translate", () => {
  assert.deepEqual(resolveTranslationRoute("te-IN", "hi-IN", "formal", 80), { route: { model: "sarvam-translate:v1", mode: "formal", style: "formal" } });
});

test("rejects unsupported natural Indic-to-Indic routing", () => {
  const decision = resolveTranslationRoute("te-IN", "hi-IN", "natural", 40);
  assert.ok("error" in decision);
});

test("enforces each model's documented text length", () => {
  assert.ok("error" in resolveTranslationRoute("en-IN", "hi-IN", "natural", 1001));
  assert.ok("error" in resolveTranslationRoute("te-IN", "hi-IN", "formal", 2001));
});

test("allows source auto-detection only for conversational translation to English", () => {
  assert.ok("route" in resolveTranslationRoute("auto", "en-IN", "natural", 20));
  assert.ok("error" in resolveTranslationRoute("auto", "hi-IN", "natural", 20));
});
