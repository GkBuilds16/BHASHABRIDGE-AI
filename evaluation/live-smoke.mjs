import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const baseUrl = process.env.BHASHABRIDGE_API ?? "http://localhost:3001";
const mode = process.argv[2] ?? "all";
const validModes = new Set(["all", "saaras", "translate", "mayura", "bulbul"]);
if (!validModes.has(mode)) throw new Error(`Choose one live check: ${[...validModes].join(", ")}`);
const casesPath = path.resolve(process.argv[3] ?? path.join(root, "evaluation", "cases.jsonl"));
const outputPath = path.resolve(process.argv[4] ?? path.join(root, "evaluation", "results", `live-${new Date().toISOString().replaceAll(":", "-")}.json`));
const cases = (await fs.readFile(casesPath, "utf8")).split(/\r?\n/u).filter(Boolean).map(line => JSON.parse(line));
const checks = [];
const textOutputs = new Map();
let lastRequest = 0;
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

async function jsonRequest(url, options = {}) {
  const wait = Math.max(0, 2200 - (Date.now() - lastRequest));
  if (wait) await delay(wait);
  lastRequest = Date.now();
  const requestStarted = performance.now();
  let response;
  try { response = await fetch(url, options); }
  catch (error) {
    const failure = new Error(error instanceof Error ? error.message : "request failed");
    failure.requestLatencyMs = Math.round(performance.now() - requestStarted);
    throw failure;
  }
  let data;
  try { data = await response.json(); } catch {
    const failure = new Error(`HTTP ${response.status}: invalid JSON response`);
    failure.requestLatencyMs = Math.round(performance.now() - requestStarted);
    throw failure;
  }
  if (!response.ok) {
    const failure = new Error(`HTTP ${response.status}: ${String(data.error ?? "request failed")}`);
    failure.requestLatencyMs = Math.round(performance.now() - requestStarted);
    throw failure;
  }
  return { data, requestLatencyMs: Math.round(performance.now() - requestStarted) };
}

async function check(name, details, operation) {
  const started = performance.now();
  try {
    const result = await operation();
    const { requestLatencyMs, ...resultFields } = result && typeof result === "object" ? result : {};
    checks.push({ name, ...details, status: "passed", latencyMs: Number.isFinite(requestLatencyMs) ? requestLatencyMs : Math.round(performance.now() - started), ...resultFields });
    console.log(`PASS ${name}${details.languageCode ? ` ${details.languageCode}` : ""}`);
    return true;
  } catch (error) {
    const message = error instanceof Error ? error.message : "request failed";
    const requestLatencyMs = error && typeof error === "object" ? error.requestLatencyMs : undefined;
    checks.push({ name, ...details, status: "failed", latencyMs: Number.isFinite(requestLatencyMs) ? requestLatencyMs : Math.round(performance.now() - started), error: message });
    console.log(`FAIL ${name}${details.languageCode ? ` ${details.languageCode}` : ""}: ${message}`);
    return false;
  }
}

const health = (await jsonRequest(`${baseUrl}/api/health`)).data;
if (!health.sarvamConfigured) {
  console.error("Live check not run: the local API reports SARVAM_API_KEY is not configured. Set it only in the backend environment and restart the server.");
  process.exit(2);
}
const languages = (await jsonRequest(`${baseUrl}/api/languages`)).data;
if (!Array.isArray(languages) || !languages.length) throw new Error("The local API returned no language capability registry.");
console.log(`Live provider checks: ${mode}. Calls are paced to stay below the local API's 30 requests/minute limit.`);

if (mode === "all" || mode === "saaras") {
  const byLanguage = new Map(cases.filter(row => row.audioPath).map(row => [row.sourceLanguage, row]));
  for (const language of languages.filter(item => item.saaras)) {
    const sample = byLanguage.get(language.code);
    if (!sample) {
      checks.push({ name: "saaras-transcription", languageCode: language.code, status: "pending-consented-sample" });
      console.log(`PENDING Saaras ${language.code}: no consented/licensed sample in the manifest`);
      continue;
    }
    const audioPath = path.resolve(path.dirname(casesPath), sample.audioPath);
    const audio = await fs.readFile(audioPath);
    const extension = path.extname(audioPath).toLowerCase();
    const mime = ({ ".wav": "audio/wav", ".mp3": "audio/mpeg", ".m4a": "audio/mp4", ".aac": "audio/aac", ".flac": "audio/flac", ".ogg": "audio/ogg", ".webm": "audio/webm" })[extension];
    if (!mime) throw new Error(`Unsupported audio extension in sample ${sample.id}: ${extension}`);
    const form = new FormData();
    form.append("audio", new Blob([audio], { type: mime }), path.basename(audioPath));
    form.append("durationSeconds", String(sample.durationSeconds));
    form.append("languageCode", language.code);
    form.append("mode", language.code === "en-IN" ? "transcribe" : "codemix");
    form.append("keyterms", "[]");
    await check("saaras-transcription", { languageCode: language.code, sample: sample.id, condition: sample.condition }, async () => {
      const { data: result, requestLatencyMs } = await jsonRequest(`${baseUrl}/api/transcribe`, { method: "POST", body: form, headers: { "Idempotency-Key": `live-${crypto.randomUUID()}` } });
      const transcript = String(result.transcript ?? "").trim();
      if (!transcript) throw new Error("empty transcript");
      if (result.model !== "saaras:v4") throw new Error(`unexpected transcription model: ${String(result.model ?? "missing")}`);
      return { requestLatencyMs, model: result.model, requestId: result.requestId ?? null, detectedLanguage: result.languageCode ?? null, languageProbability: result.languageProbability ?? null, transcript };
    });
  }
}

async function translate(sourceLanguage, targetLanguage, style) {
  const sourceText = sourceLanguage === "en-IN" ? "Please confirm the meeting time and location." : textOutputs.get(sourceLanguage);
  if (!sourceText) throw new Error(`No output from the English-to-${sourceLanguage} smoke request is available for reverse-direction check.`);
  const { data: result, requestLatencyMs } = await jsonRequest(`${baseUrl}/api/translate`, {
    method: "POST", headers: { "content-type": "application/json", "Idempotency-Key": `live-${crypto.randomUUID()}` },
    body: JSON.stringify({ text: sourceText, sourceLanguage, targetLanguage, style })
  });
  const translatedText = String(result.translatedText ?? "").trim();
  if (!translatedText) throw new Error("empty translation");
  const expectedModel = style === "natural" ? "mayura:v1" : "sarvam-translate:v1";
  if (result.model !== expectedModel) throw new Error(`expected ${expectedModel}, received ${String(result.model ?? "missing")}`);
  return { model: result.model ?? null, translatedCharacters: [...translatedText].length, translatedText, requestLatencyMs };
}

if (mode === "all" || mode === "translate") {
  for (const language of languages.filter(item => item.code !== "en-IN" && item.translate)) {
    let firstOutput = "";
    const forwardOk = await check("sarvam-translate-formal", { languageCode: language.code, direction: "en-IN-to-language" }, async () => {
      const result = await translate("en-IN", language.code, "formal"); firstOutput = result.translatedText; textOutputs.set(language.code, firstOutput); return result;
    });
    if (forwardOk) await check("sarvam-translate-formal", { languageCode: language.code, direction: "language-to-en-IN", inputOrigin: "same-run machine output; smoke test only" }, () => translate(language.code, "en-IN", "formal"));
    else checks.push({ name: "sarvam-translate-formal", languageCode: language.code, direction: "language-to-en-IN", status: "not-run-forward-failed" });
  }
}

if (mode === "all" || mode === "mayura") {
  for (const language of languages.filter(item => item.code !== "en-IN" && item.mayura)) {
    const forwardOk = await check("mayura-natural", { languageCode: language.code, direction: "en-IN-to-language" }, async () => {
      const result = await translate("en-IN", language.code, "natural"); textOutputs.set(language.code, result.translatedText); return result;
    });
    if (forwardOk) await check("mayura-natural", { languageCode: language.code, direction: "language-to-en-IN", inputOrigin: "same-run machine output; smoke test only" }, () => translate(language.code, "en-IN", "natural"));
    else checks.push({ name: "mayura-natural", languageCode: language.code, direction: "language-to-en-IN", status: "not-run-forward-failed" });
  }
}

if (mode === "all" || mode === "bulbul") {
  for (const language of languages.filter(item => item.bulbul)) {
    let languageText = "Please confirm the meeting time and location.";
    if (language.code !== "en-IN") {
      const translationOk = await check("bulbul-input-translation", { languageCode: language.code, direction: "en-IN-to-language", purpose: "non-personal smoke text for speech generation" }, async () => {
        const result = await translate("en-IN", language.code, "formal"); languageText = result.translatedText; return { model: result.model, translatedCharacters: result.translatedCharacters };
      });
      if (!translationOk) { checks.push({ name: "bulbul-speech", languageCode: language.code, status: "not-run-translation-failed" }); continue; }
    }
    await check("bulbul-speech", { languageCode: language.code, textOrigin: language.code === "en-IN" ? "fixed English prompt" : "same-run translation smoke output" }, async () => {
      const { data: result, requestLatencyMs } = await jsonRequest(`${baseUrl}/api/speak`, {
        method: "POST", headers: { "content-type": "application/json", "Idempotency-Key": `live-${crypto.randomUUID()}` },
        body: JSON.stringify({ text: languageText, languageCode: language.code })
      });
      const audio = Buffer.from(String(result.audio ?? ""), "base64");
      if (!audio.length || !String(result.mimeType ?? "").startsWith("audio/")) throw new Error("missing or invalid audio response");
      if (result.model !== "bulbul:v4-flash") throw new Error(`unexpected speech model: ${String(result.model ?? "missing")}`);
      return { model: result.model, mimeType: result.mimeType, audioBytes: audio.length, requestLatencyMs };
    });
  }
}

const report = { createdAt: new Date().toISOString(), mode, providerKeyReadBy: "backend only", checks };
await fs.mkdir(path.dirname(outputPath), { recursive: true });
await fs.writeFile(outputPath, `${JSON.stringify(report, null, 2)}\n`, "utf8");
const passed = checks.filter(item => item.status === "passed").length;
const failed = checks.filter(item => item.status === "failed").length;
const pending = checks.filter(item => item.status.startsWith("pending") || item.status.startsWith("not-run")).length;
console.log(`Live smoke summary: ${passed} passed, ${failed} failed, ${pending} pending/not run. This checks service availability and response shape, not translation correctness. Report: ${outputPath}`);
if (failed) process.exitCode = 1;
