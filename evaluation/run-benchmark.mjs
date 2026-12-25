import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const manifestPath = path.resolve(process.argv[2] ?? path.join(root, "evaluation", "cases.jsonl"));
const outputPath = path.resolve(process.argv[3] ?? path.join(root, "evaluation", "results", `run-${new Date().toISOString().replaceAll(":", "-")}.jsonl`));
const baseUrl = process.env.BHASHABRIDGE_API ?? "http://localhost:3001";
const lines = (await fs.readFile(manifestPath, "utf8")).split(/\r?\n/u).filter(line => line.trim());
if (!lines.length) {
  console.log("No evaluation cases found. Add licensed or consented recordings and human-verified references to cases.jsonl.");
  process.exit(0);
}
const cases = lines.map((line, index) => {
  let row;
  try { row = JSON.parse(line); } catch { throw new Error(`Invalid JSON on line ${index + 1}`); }
  for (const key of ["id", "audioPath", "durationSeconds", "condition", "sourceLanguage", "targetLanguage", "reference"]) if (row[key] == null) throw new Error(`Case on line ${index + 1} is missing ${key}`);
  if (!(row.durationSeconds > 0 && row.durationSeconds <= 30)) throw new Error(`Case ${row.id} durationSeconds must be between 0 and 30`);
  return row;
});

const results = [];
for (const row of cases) {
  const audioPath = path.resolve(path.dirname(manifestPath), row.audioPath);
  const audio = await fs.readFile(audioPath);
  const form = new FormData();
  const ext = path.extname(audioPath).toLowerCase();
  const mime = ({ ".wav": "audio/wav", ".mp3": "audio/mpeg", ".m4a": "audio/mp4", ".aac": "audio/aac", ".flac": "audio/flac", ".ogg": "audio/ogg", ".webm": "audio/webm" })[ext];
  if (!mime) throw new Error(`Case ${row.id} has unsupported audio extension ${ext}`);
  form.append("audio", new Blob([audio], { type: mime }), path.basename(audioPath));
  form.append("durationSeconds", String(row.durationSeconds));
  form.append("languageCode", row.sourceLanguage);
  form.append("mode", row.mode ?? (row.sourceLanguage === "en-IN" ? "transcribe" : "codemix"));
  form.append("keyterms", JSON.stringify(row.keyterms ?? []));

  const started = performance.now();
  let hypothesis = "", translated = "", status = "ok", error = "";
  let transcriptionStatus = "not-run", translationStatus = "not-run", failureStage = "";
  let transcriptionLatencyMs = null, translationLatencyMs = null;
  let detectedLanguage = row.sourceLanguage, languageProbability = null;
  let stageStarted = 0;
  const request = async (url, options) => {
    const response = await fetch(url, options);
    if (!response.ok) {
      let detail = "";
      try { detail = String((await response.json()).error ?? ""); } catch { /* do not copy a raw provider response into the report */ }
      throw new Error(`${url.endsWith("transcribe") ? "transcribe" : "translate"} HTTP ${response.status}${detail ? `: ${detail}` : ""}`);
    }
    return response.json();
  };
  try {
    failureStage = "transcription";
    stageStarted = performance.now();
    const transcriptData = await request(`${baseUrl}/api/transcribe`, { method: "POST", body: form, headers: { "Idempotency-Key": `eval-${crypto.randomUUID()}` } });
    transcriptionLatencyMs = Math.round(performance.now() - stageStarted);
    hypothesis = String(transcriptData.transcript ?? "").trim();
    if (row.sourceLanguage === "auto" && transcriptData.languageCode) detectedLanguage = transcriptData.languageCode;
    if (typeof transcriptData.languageProbability === "number") languageProbability = transcriptData.languageProbability;
    if (!hypothesis) throw new Error("Saaras returned an empty transcript");
    if (detectedLanguage === "auto") throw new Error("Saaras did not return a language code for auto detection");
    transcriptionStatus = "ok";

    failureStage = "translation";
    stageStarted = performance.now();
    const translationData = await request(`${baseUrl}/api/translate`, { method: "POST", headers: { "content-type": "application/json", "Idempotency-Key": `eval-${crypto.randomUUID()}` }, body: JSON.stringify({ text: hypothesis, sourceLanguage: detectedLanguage, targetLanguage: row.targetLanguage, style: "formal" }) });
    translationLatencyMs = Math.round(performance.now() - stageStarted);
    translated = String(translationData.translatedText ?? "").trim();
    if (!translated) throw new Error("Sarvam Translate returned an empty translation");
    translationStatus = "ok";
  } catch (cause) {
    status = "failed";
    error = cause instanceof Error ? cause.message : "request failed";
    if (failureStage === "transcription") { transcriptionStatus = "failed"; if (transcriptionLatencyMs === null && stageStarted) transcriptionLatencyMs = Math.round(performance.now() - stageStarted); }
    if (failureStage === "translation") { translationStatus = "failed"; if (translationLatencyMs === null && stageStarted) translationLatencyMs = Math.round(performance.now() - stageStarted); }
  }
  const endToEndLatencyMs = Math.round(performance.now() - started);
  results.push({
    id: row.id, condition: row.condition, sourceLanguage: detectedLanguage, targetLanguage: row.targetLanguage,
    reference: row.reference, hypothesis, status, transcriptionStatus, translationStatus, failureStage,
    transcriptionLatencyMs, translationLatencyMs, endToEndLatencyMs, latencyMs: endToEndLatencyMs,
    ...(languageProbability !== null ? { languageProbability } : {}),
    ...(row.entities ? { entities: row.entities } : {}),
    ...(translated ? { translationHypothesis: translated } : {}),
    ...(row.translationReference ? { translationReference: row.translationReference } : {}),
    ...(row.dataset ? { dataset: row.dataset, license: row.license } : {}),
    ...(error ? { error } : {})
  });
  console.log(`${row.id}: ${status} (ASR ${transcriptionStatus}, translation ${translationStatus}, ${endToEndLatencyMs} ms)`);
}
await fs.mkdir(path.dirname(outputPath), { recursive: true });
await fs.writeFile(outputPath, results.map(result => JSON.stringify(result)).join("\n") + "\n", "utf8");
console.log(`Saved ${results.length} rows to ${outputPath}. Review transcripts and translation meaning before reporting quality.`);
if (results.some(result => result.status !== "ok")) process.exitCode = 1;
