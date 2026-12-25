import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { transform } from "esbuild";

const source = fs.readFileSync(new URL("./meaning-guard.ts", import.meta.url), "utf8");
const code = (await transform(source, { loader: "ts", format: "esm" })).code;
const { checkMeaning, normalizeDigits } = await import(`data:text/javascript;base64,${Buffer.from(code).toString("base64")}`);

test("normalizes Devanagari and Telugu numerals and flags changed values", () => {
  assert.equal(normalizeDigits("₹ १५० మరియు ౪०"), "₹ 150 మరియు 40");
  const warnings = checkMeaning({ sourceText: "150 రూపాయలు", translatedText: "1,500 rupees", sourceLanguage: "te-IN", targetLanguage: "en-IN" });
  assert.equal(warnings[0]?.kind, "number");
  assert.equal(warnings[0]?.level, "mismatch");
});
test("flags possible negation changes and leaves source text untouched", () => {
  const sourceText = "ఈ బస్సు విజయవాడకు వెళ్లదు";
  const translatedText = "This bus goes to Vijayawada";
  const warnings = checkMeaning({ sourceText, translatedText, sourceLanguage: "te-IN", targetLanguage: "en-IN" });
  assert.ok(warnings.some(warning => warning.kind === "negation"));
  assert.equal(sourceText, "ఈ బస్సు విజయవాడకు వెళ్లదు");
});
test("flags user-supplied names but preserves matching numbers", () => {
  const warnings = checkMeaning({ sourceText: "Meet Ravi at platform 3", translatedText: "Meet at platform 3", sourceLanguage: "en-IN", targetLanguage: "te-IN", importantTerms: ["Ravi"] });
  assert.ok(warnings.some(warning => warning.kind === "term"));
  assert.equal(warnings.some(warning => warning.kind === "number"), false);
});
test("flags currency words, addresses and imperative instructions for manual review", () => {
  const warnings = checkMeaning({ sourceText: "Turn left at 24 Main Street and pay 40 rupees", translatedText: "Meet near number 24 and pay 40", sourceLanguage: "en-IN", targetLanguage: "te-IN" });
  assert.ok(warnings.some(warning => warning.kind === "currency"));
  assert.ok(warnings.some(warning => warning.kind === "address"));
  const instruction = checkMeaning({ sourceText: "Turn left at the station", translatedText: "Go station", sourceLanguage: "en-IN", targetLanguage: "te-IN" });
  assert.ok(instruction.some(warning => warning.kind === "instruction"));
  assert.ok(instruction.some(warning => warning.kind === "direction"));
});
