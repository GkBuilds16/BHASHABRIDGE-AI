import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import ts from "typescript";

const source = fs.readFileSync(new URL("./conversation.ts", import.meta.url), "utf8");
const compiled = ts.transpile(source, { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 });
const conversation = await import(`data:text/javascript;base64,${Buffer.from(compiled).toString("base64")}`);

test("creates, pauses, resumes and ends sessions", () => {
  const session = conversation.createConversation(10);
  assert.equal(session.state, "active");
  assert.equal(conversation.changeConversationState(session, "paused", 20).state, "paused");
  assert.equal(conversation.changeConversationState(session, "ended", 30).state, "ended");
  assert.equal(conversation.changeConversationState(conversation.changeConversationState(session, "ended"), "active").state, "ended");
});

test("swaps explicit Telugu and English speaker roles", () => {
  assert.deepEqual(conversation.swapConversationRoles("te-IN", "you"), { source: "te-IN", target: "en-IN", speaker: "you" });
  assert.deepEqual(conversation.swapConversationRoles("te-IN", "other"), { source: "en-IN", target: "te-IN", speaker: "other" });
});

test("adds each completed turn once and preserves machine values during edits", () => {
  let session = conversation.createConversation(1);
  const turn = { id: "turn-1", speaker: "you", sourceLanguage: "te-IN", targetLanguage: "en-IN", machineTranscript: "raw", transcript: "raw", machineTranslation: "machine", translation: "machine", created: 2, status: "complete" };
  session = conversation.addConversationTurn(session, turn);
  session = conversation.addConversationTurn(session, turn);
  session = conversation.editConversationTurn(session, turn.id, "transcript", "corrected");
  session = conversation.editConversationTurn(session, turn.id, "translation", "reviewed");
  assert.equal(session.turns.length, 1);
  assert.equal(session.turns[0].machineTranscript, "raw");
  assert.equal(session.turns[0].machineTranslation, "machine");
  assert.equal(session.turns[0].transcript, "corrected");
  assert.equal(session.turns[0].translation, "reviewed");
});

test("ignores turns when a conversation is paused or ended", () => {
  const session = conversation.changeConversationState(conversation.createConversation(), "paused");
  const result = conversation.addConversationTurn(session, { id: "x", created: 2 });
  assert.equal(result.turns.length, 0);
});

test("stores and reloads browser-local conversation history", () => {
  const values = new Map();
  const storage = { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) };
  const session = conversation.createConversation(15);
  conversation.saveConversationSessions(storage, [session]);
  assert.deepEqual(conversation.loadConversationSessions(storage), [session]);
  assert.deepEqual(conversation.loadConversationSessions({ getItem: () => "invalid" }), []);
});
