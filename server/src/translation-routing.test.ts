import test from "node:test";
import assert from "node:assert/strict";
import { isSupportedTranslationPair, resolveTranslationRoute, swapLanguagePair } from "./translation-routing.js";
import { languages } from "./languages.js";

test("routes supported conversational English-to-Indic translation to Mayura", () => {
  assert.deepEqual(resolveTranslationRoute("en-IN", "te-IN", "natural", 28), { route: { model: "mayura:v1", mode: "modern-colloquial", style: "natural" } });
});

test("routes both English and Indian language directions to Sarvam-Translate formal mode", () => {
  assert.deepEqual(resolveTranslationRoute("te-IN", "en-IN", "formal", 80), { route: { model: "sarvam-translate:v1", mode: "formal", style: "formal" } });
  assert.deepEqual(resolveTranslationRoute("en-IN", "te-IN", "formal", 80), { route: { model: "sarvam-translate:v1", mode: "formal", style: "formal" } });
});

test("rejects Indian-to-Indian and same-language routing", () => {
  const decision = resolveTranslationRoute("te-IN", "hi-IN", "formal", 40);
  assert.ok("error" in decision);
  assert.equal(isSupportedTranslationPair("en-IN", "en-IN"), false);
});

test("supports capability-registered long-tail languages in formal English directions", () => {
  assert.equal(isSupportedTranslationPair("as-IN", "en-IN"), true);
  assert.equal(isSupportedTranslationPair("en-IN", "as-IN"), true);
  assert.equal(isSupportedTranslationPair("xx-IN", "en-IN"), false);
});

test("exposes independent speech, translation and speech-generation capabilities", () => {
  const assamese = languages.find(language => language.code === "as-IN")!;
  const telugu = languages.find(language => language.code === "te-IN")!;
  assert.equal(assamese.saaras, true);
  assert.equal(assamese.translate, true);
  assert.equal(assamese.bulbul, false);
  assert.equal(telugu.saaras && telugu.translate && telugu.bulbul, true);
});

test("swaps both translation directions", () => {
  assert.deepEqual(swapLanguagePair("te-IN", "en-IN"), { source: "en-IN", target: "te-IN" });
  assert.deepEqual(swapLanguagePair("en-IN", "te-IN"), { source: "te-IN", target: "en-IN" });
});

test("enforces each model's documented text length", () => {
  assert.ok("error" in resolveTranslationRoute("en-IN", "hi-IN", "natural", 1001));
  assert.ok("error" in resolveTranslationRoute("te-IN", "hi-IN", "formal", 2001));
});

test("allows source auto-detection only for conversational translation to English", () => {
  assert.ok("route" in resolveTranslationRoute("auto", "en-IN", "natural", 20));
  assert.ok("error" in resolveTranslationRoute("auto", "hi-IN", "natural", 20));
});
