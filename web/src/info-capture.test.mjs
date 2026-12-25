import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import ts from "typescript";

const source = fs.readFileSync(new URL("./info-capture.ts", import.meta.url), "utf8");
const compiled = ts.transpile(source, { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 });
const capture = await import(`data:text/javascript;base64,${Buffer.from(compiled).toString("base64")}`);
function fixture(transcript, translation = transcript) {
  const session = { id: "session-1", created: 100, updated: 100, state: "ended", turns: [] };
  const turn = { id: "turn-7", speaker: "other", sourceLanguage: "en-IN", targetLanguage: "te-IN", machineTranscript: transcript, transcript, machineTranslation: translation, translation, created: 110, status: "complete" };
  return { session, turn };
}
const values = (items, category) => items.filter(item => item.category === category).map(item => item.value);

test("suggests an explicitly named destination and address phrase with source context", () => {
  const { session, turn } = fixture("The bus goes to Vijayawada. The address is 22 Main Road.");
  const items = capture.extractInfoSuggestions(session, turn);
  assert.ok(values(items, "Address or destination").includes("Vijayawada"));
  assert.ok(values(items, "Address or destination").includes("22 Main Road"));
  assert.equal(items[0].sessionId, "session-1");
  assert.equal(items[0].turnId, "turn-7");
  assert.equal(items[0].machineTranscript, turn.machineTranscript);
  assert.equal(items[0].editedTranscript, turn.transcript);
  assert.equal(items[0].machineTranslation, turn.machineTranslation);
  assert.equal(items[0].translatedTranscript, turn.translation);
  assert.equal(items[0].reviewStatus, "needs-review");
});

test("suggests transport, fare and a time without labeling the time as departure", () => {
  const { session, turn } = fixture("The bus to Vijayawada costs 80 rupees and leaves at 5:30 PM.");
  const items = capture.extractInfoSuggestions(session, turn);
  assert.ok(values(items, "Public transport").some(value => value.includes("bus to Vijayawada")));
  assert.ok(values(items, "Price or payment").includes("80 rupees"));
  const time = items.find(item => item.category === "Date or time" && item.value === "5:30 PM");
  assert.ok(time);
  assert.match(time.reviewNote, /confirm what event/u);
  assert.ok(!time.value.toLowerCase().includes("departure"));
});

test("suggests dates, phone numbers, directions and explicit instructions", () => {
  const { session, turn } = fixture("The train leaves on 12/30/2026. Phone number: +91 98765 43210. Turn left at City Hall and cross the road.");
  const items = capture.extractInfoSuggestions(session, turn);
  assert.ok(values(items, "Date or time").includes("12/30/2026"));
  assert.ok(values(items, "Phone or contact").some(value => value.includes("+91 98765 43210")));
  assert.ok(values(items, "Directions or landmark").some(value => value.includes("Turn left")));
  assert.ok(values(items, "Important instruction").some(value => value.includes("cross the road")));
});

test("does not invent missing fares, phone numbers or destinations", () => {
  const { session, turn } = fixture("The bus is late.");
  const items = capture.extractInfoSuggestions(session, turn);
  assert.deepEqual(values(items, "Price or payment"), []);
  assert.deepEqual(values(items, "Phone or contact"), []);
  assert.deepEqual(values(items, "Address or destination"), []);
  assert.ok(values(items, "Public transport").includes("The bus is late."));
});

test("requires user confirmation, records manual edits, and suppresses rejected suggestions", () => {
  const { session, turn } = fixture("The fare is 80 rupees.");
  const suggestion = capture.extractInfoSuggestions(session, turn).find(item => item.category === "Price or payment");
  const edited = capture.confirmInfoSuggestion(capture.emptyInfoCapture(), suggestion, "₹80 fare", "Other useful information", 200);
  assert.equal(edited.saved.length, 1);
  assert.equal(edited.saved[0].value, "₹80 fare");
  assert.equal(edited.saved[0].category, "Other useful information");
  assert.equal(edited.saved[0].extractedValue, "80 rupees");
  assert.equal(edited.saved[0].extractedCategory, "Price or payment");
  assert.equal(edited.saved[0].reviewStatus, "confirmed");
  assert.equal(edited.saved[0].savedAt, 200);
  assert.equal(capture.confirmInfoSuggestion(edited, suggestion).saved.length, 1);
  assert.ok(capture.rejectInfoSuggestion(capture.emptyInfoCapture(), suggestion.id).rejected.includes(suggestion.id));
  assert.equal(capture.confirmInfoSuggestion(capture.emptyInfoCapture(), suggestion, "   ").saved.length, 0);
});

test("uses exact turn text for other useful information when no supported pattern matches", () => {
  const { session, turn } = fixture("The shop is open today.");
  const items = capture.extractInfoSuggestions(session, turn);
  assert.equal(items.length, 1);
  assert.equal(items[0].category, "Other useful information");
  assert.equal(items[0].value, turn.transcript);
});

test("extracts translated-turn details with target-language evidence but leaves them unconfirmed", () => {
  const { session, turn } = fixture("ಈ ಬಸ್ ಬೆಳಗ್ಗೆ ಐದು ಗಂಟೆಗೆ ಹೊರಡುತ್ತದೆ.", "The bus leaves at 5:00 AM from Vijayawada.");
  turn.sourceLanguage = "kn-IN";
  turn.targetLanguage = "en-IN";
  const items = capture.extractInfoSuggestions(session, turn);
  assert.ok(items.some(item => item.category === "Public transport" && item.evidenceLanguage === "en-IN"));
  assert.ok(items.some(item => item.category === "Date or time" && item.value === "5:00 AM" && item.reviewStatus === "needs-review"));
  assert.ok(items.every(item => item.reviewStatus === "needs-review"));
  assert.equal(capture.emptyInfoCapture().saved.length, 0);
});

test("edits and deletes saved items and safely handles malformed browser storage", () => {
  const { session, turn } = fixture("Wait at Platform 2.");
  const suggestion = capture.extractInfoSuggestions(session, turn)[0];
  let store = capture.confirmInfoSuggestion(capture.emptyInfoCapture(), suggestion);
  store = capture.editSavedInfo(store, suggestion.id, "Platform 3", "Public transport");
  assert.equal(store.saved[0].value, "Platform 3");
  assert.equal(store.saved[0].category, "Public transport");
  assert.equal(capture.deleteSavedInfo(store, suggestion.id).saved.length, 0);
  assert.deepEqual(capture.loadInfoCapture({ getItem: () => "not json" }), { saved: [], rejected: [] });
  assert.deepEqual(capture.loadInfoCapture({ getItem: () => JSON.stringify({ saved: [{ value: "invalid" }], rejected: [2, "ok"] }) }), { saved: [], rejected: ["ok"] });
});

test("persists only confirmed records in browser-local storage and clears saved items", () => {
  const { session, turn } = fixture("Wait at Platform 2.");
  const suggestion = capture.extractInfoSuggestions(session, turn)[0];
  const store = capture.confirmInfoSuggestion(capture.emptyInfoCapture(), suggestion);
  const data = new Map();
  const storage = { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) };
  capture.saveInfoCapture(storage, store);
  assert.deepEqual(capture.loadInfoCapture(storage), store);
  assert.deepEqual(capture.clearSavedInfo(store).saved, []);
});
