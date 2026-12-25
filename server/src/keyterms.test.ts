import test from "node:test";
import assert from "node:assert/strict";
import { validateKeyterms } from "./keyterms.js";

test("validates, normalizes and deduplicates caller supplied keyterms", () => {
  assert.deepEqual(validateKeyterms('[" Ravi ","Ravi","New Delhi"]'), { keyterms: ["Ravi", "New Delhi"] });
  assert.deepEqual(validateKeyterms(undefined), { keyterms: [] });
  assert.match(JSON.stringify(validateKeyterms(["x".repeat(65)])), /64 printable/);
  assert.match(JSON.stringify(validateKeyterms("not-json")), /JSON array/);
});
