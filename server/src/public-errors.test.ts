import test from "node:test";
import assert from "node:assert/strict";
import { publicErrorStatus, publicProviderMessage, publicRetryAfter } from "./public-errors.js";

test("keeps provider throttling status and a safe Retry-After header", () => {
  const error = { status: 429, headers: { "Retry-After": "3" } };
  assert.equal(publicErrorStatus(error), 429);
  assert.equal(publicRetryAfter(error), "3");
  assert.match(publicProviderMessage(error), /rate limiting/);
});

test("does not propagate invalid retry headers or expose provider error bodies", () => {
  const error = { status: 429, headers: { "Retry-After": "3\nX-Leak: value" }, message: "secret provider payload" };
  assert.equal(publicRetryAfter(error), undefined);
  assert.doesNotMatch(publicProviderMessage(error), /secret/);
});

test("maps validation statuses and preserves supported transient status codes", () => {
  assert.equal(publicErrorStatus({ statusCode: 422 }), 422);
  assert.equal(publicErrorStatus({ status: 503 }), 503);
  assert.equal(publicErrorStatus({ status: 401 }), 502);
});
