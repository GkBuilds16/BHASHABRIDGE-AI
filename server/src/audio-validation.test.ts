import test from "node:test";
import assert from "node:assert/strict";
import { validateAudioUpload, isSupportedAudioMime } from "./audio-validation.js";

test("accepts supported audio MIME types and rejects non-audio uploads", () => {
  assert.equal(isSupportedAudioMime("audio/webm"), true);
  assert.equal(isSupportedAudioMime("audio/wav"), true);
  assert.equal(isSupportedAudioMime("application/pdf"), false);
  assert.equal(isSupportedAudioMime("application/octet-stream"), false);
});

test("rejects empty, oversized, unknown-duration, and over-30-second files", () => {
  const base = { mime: "audio/webm", size: 1000, durationSeconds: 12 };
  assert.match(validateAudioUpload({ ...base, size: 0 }) ?? "", /empty/i);
  assert.match(validateAudioUpload({ ...base, size: 12 * 1024 * 1024 + 1 }) ?? "", /12 MB/i);
  assert.match(validateAudioUpload({ ...base, durationSeconds: 0 }) ?? "", /duration/i);
  assert.match(validateAudioUpload({ ...base, durationSeconds: 0.1 }) ?? "", /short/i);
  assert.match(validateAudioUpload({ ...base, durationSeconds: 31 }) ?? "", /30 seconds/i);
  assert.equal(validateAudioUpload(base), null);
});
