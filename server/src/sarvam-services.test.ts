import test from "node:test";
import assert from "node:assert/strict";
import type { SarvamAIClient } from "sarvamai";
import { synthesizeSpeech, transcribeAudio, translateText } from "./sarvam-services.js";

function mockClient(overrides: Record<string, unknown> = {}) {
  const calls: Array<{ name: string; input: unknown }> = [];
  const client = {
    speechToText: { transcribe: async (input: unknown) => { calls.push({ name: "transcribe", input }); return { transcript: "నాకు నీళ్లు కావాలి", language_code: "te-IN", language_probability: 0.98, request_id: "mock" }; } },
    text: { translate: async (input: unknown) => { calls.push({ name: "translate", input }); return { translated_text: "I need water." }; } },
    textToSpeech: { convert: async (input: unknown) => { calls.push({ name: "speak", input }); return { audios: ["bW9jaw=="] }; } },
    ...overrides
  } as unknown as SarvamAIClient;
  return { client, calls };
}

test("builds Saaras v4 transcription requests and returns source text", async () => {
  const { client, calls } = mockClient();
  const result = await transcribeAudio(client, { file: new File(["audio"], "clip.webm", { type: "audio/webm" }), languageCode: "te-IN", mode: "codemix", keyterms: ["Ravi", "New Delhi"] });
  assert.equal(result.model, "saaras:v4");
  assert.equal(result.languageCode, "te-IN");
  assert.equal(calls[0].name, "transcribe");
  assert.equal((calls[0].input as { model: string }).model, "saaras:v4");
  assert.deepEqual((calls[0].input as { keyterms: string[] }).keyterms, ["Ravi", "New Delhi"]);
});

test("rejects malformed, unsafe or oversized Saaras keyterm prompts", async () => {
  const { client, calls } = mockClient();
  const file = new File(["audio"], "clip.webm", { type: "audio/webm" });
  await assert.rejects(() => transcribeAudio(client, { file, keyterms: ["\u0000bad"] }), /printable characters/);
  await assert.rejects(() => transcribeAudio(client, { file, keyterms: Array.from({ length: 51 }, (_, index) => `term-${index}`) }), /at most 50/);
  assert.equal(calls.length, 0);
});

test("returns Saaras v4 code-mixed wording without rewriting the transcript", async () => {
  const { client, calls } = mockClient({ speechToText: { transcribe: async (input: unknown) => { calls.push({ name: "transcribe", input }); return { transcript: "రేపు meeting ఉంది at 5", language_code: "te-IN" }; } } });
  const result = await transcribeAudio(client, { file: new File(["audio"], "clip.webm", { type: "audio/webm" }), languageCode: "te-IN", mode: "codemix" });
  assert.equal(result.transcript, "రేపు meeting ఉంది at 5");
  assert.equal((calls[0].input as { mode: string }).mode, "codemix");
});

test("routes both Indian-to-English and English-to-Indian through Sarvam Translate", async () => {
  const { client, calls } = mockClient();
  await translateText(client, { text: "నాకు నీళ్లు కావాలి", sourceLanguage: "te-IN", targetLanguage: "en-IN", style: "formal" });
  await translateText(client, { text: "I need water", sourceLanguage: "en-IN", targetLanguage: "te-IN", style: "formal" });
  const requests = calls.map(call => call.input as { source_language_code: string; target_language_code: string; model: string });
  assert.deepEqual(requests.map(request => [request.source_language_code, request.target_language_code]), [["te-IN", "en-IN"], ["en-IN", "te-IN"]]);
  assert.ok(requests.every(request => request.model === "sarvam-translate:v1"));
});

test("rejects unsupported translation pairs before calling Sarvam", async () => {
  const { client, calls } = mockClient();
  await assert.rejects(() => translateText(client, { text: "hello", sourceLanguage: "te-IN", targetLanguage: "hi-IN", style: "formal" }), /Choose English/);
  assert.equal(calls.length, 0);
});

test("requests Bulbul in the selected target language and rejects unsupported voices", async () => {
  const { client, calls } = mockClient();
  const output = await synthesizeSpeech(client, { text: "Hello", languageCode: "en-IN" });
  assert.equal(output.audio, "bW9jaw==");
  const request = calls[0].input as { model: string; language_code: string; speaker: string };
  assert.deepEqual([request.model, request.language_code, request.speaker], ["bulbul:v4-flash", "en-IN", "simran_en_customer"]);
  await synthesizeSpeech(client, { text: "നമസ്കാരം", languageCode: "ml-IN" });
  const malayalamRequest = calls[1].input as { language_code: string; speaker: string };
  assert.deepEqual([malayalamRequest.language_code, malayalamRequest.speaker], ["ml-IN", "sreejith_ml_customer"]);
  await synthesizeSpeech(client, { text: "ନମସ୍କାର", languageCode: "od-IN" });
  const odiaRequest = calls[2].input as { language_code: string; speaker: string };
  assert.deepEqual([odiaRequest.language_code, odiaRequest.speaker], ["od-IN", "ipsita_or_customer"]);
  await assert.rejects(() => synthesizeSpeech(client, { text: "Hello", languageCode: "as-IN" }), /not listed/);
});

test("surfaces mocked provider failures instead of fabricating success", async () => {
  const broken = mockClient({ text: { translate: async () => { throw Object.assign(new Error("provider failed"), { status: 503 }); } } });
  await assert.rejects(() => translateText(broken.client, { text: "hello", sourceLanguage: "en-IN", targetLanguage: "te-IN", style: "formal" }), /provider failed/);
  const brokenSpeech = mockClient({ speechToText: { transcribe: async () => { throw Object.assign(new Error("ASR timeout"), { status: 504 }); } } });
  await assert.rejects(() => transcribeAudio(brokenSpeech.client, { file: new File(["audio"], "clip.webm", { type: "audio/webm" }) }), /ASR timeout/);
  const brokenTts = mockClient({ textToSpeech: { convert: async () => { throw Object.assign(new Error("TTS unavailable"), { status: 503 }); } } });
  await assert.rejects(() => synthesizeSpeech(brokenTts.client, { text: "Hello", languageCode: "en-IN" }), /TTS unavailable/);
});
