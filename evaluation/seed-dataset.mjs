import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dataDir = path.join(root, "evaluation", "data");
const casePath = path.join(root, "evaluation", "cases.jsonl");
const fleursRevision = "70bb2e84b976b7e960aa89f1c648e09c59f894dd";
const malayalamRevision = "0815324ba34135e24305f77d7a76bcec971466b2";
await fs.mkdir(dataDir, { recursive: true });

// One short public validation clip per available language configuration. Only read speech is seeded here.
const fleurs = [["te_in", "te-IN", "en-IN"], ["hi_in", "hi-IN", "en-IN"], ["ta_in", "ta-IN", "en-IN"], ["kn_in", "kn-IN", "en-IN"], ["gu_in", "gu-IN", "en-IN"], ["pa_in", "pa-IN", "en-IN"], ["or_in", "od-IN", "en-IN"], ["ne_np", "ne-IN", "en-IN"], ["en_us", "en-IN", "te-IN"]];
const cases = [];
async function fetchWithRetry(url, label) {
  let response;
  for (let attempt = 0; attempt < 3; attempt++) {
    response = await fetch(url);
    if (response.ok) return response;
    if (response.status !== 503 || attempt === 2) throw new Error(`${label} returned HTTP ${response.status}.`);
    await new Promise(resolve => setTimeout(resolve, 1000 * (attempt + 1)));
  }
  throw new Error(`${label} failed.`);
}
for (const [config, sourceLanguage, targetLanguage] of fleurs) {
  const endpoint = `https://datasets-server.huggingface.co/rows?dataset=google%2Ffleurs&config=${config}&split=validation&offset=0&length=1&revision=${fleursRevision}`;
  const response = await fetchWithRetry(endpoint, `FLEURS ${config} row lookup`);
  const row = (await response.json()).rows?.[0]?.row;
  const asset = row?.audio?.[0]?.src;
  if (!row || !asset || !(row.num_samples > 0) || !(row.raw_transcription || row.transcription)) throw new Error(`FLEURS ${config} row is incomplete.`);
  const audioResponse = await fetchWithRetry(asset, `FLEURS ${config} audio download`);
  const filename = `fleurs-${config}-${row.id}.wav`;
  await fs.writeFile(path.join(dataDir, filename), Buffer.from(await audioResponse.arrayBuffer()));
  cases.push({ id: `fleurs-${config}-${row.id}`, audioPath: `data/${filename}`, durationSeconds: Number((row.num_samples / 16000).toFixed(3)), condition: "clean-read-speech", sourceLanguage, targetLanguage, reference: row.raw_transcription || row.transcription, dataset: `google/fleurs@${fleursRevision} validation row ${row.id}`, license: "CC BY 4.0" });
}

// Malayalam source data has an independent license and is attributed separately.
const stem = "female_mlf_01130_00280741297";
const malayalamBase = `https://huggingface.co/datasets/ArjunJ/malayalam_speech/resolve/${malayalamRevision}/test/${stem}`;
const [audioResponse, transcriptResponse] = await Promise.all([fetchWithRetry(`${malayalamBase}.wav`, "Malayalam audio download"), fetchWithRetry(`${malayalamBase}.json`, "Malayalam reference download")]);
const transcriptData = await transcriptResponse.json();
const malayalamFile = `malayalam-${stem}.wav`;
await fs.writeFile(path.join(dataDir, malayalamFile), Buffer.from(await audioResponse.arrayBuffer()));
cases.push({ id: `malayalam-asr-test-${stem}`, audioPath: `data/${malayalamFile}`, durationSeconds: transcriptData.audio_duration, condition: "clean-read-speech", sourceLanguage: "ml-IN", targetLanguage: "en-IN", reference: transcriptData.segments.map(segment => segment.text).join(" "), dataset: `ArjunJ/malayalam_speech@${malayalamRevision} test ${stem}`, license: "CC BY-SA 4.0" });

await fs.writeFile(casePath, cases.map(row => JSON.stringify(row)).join("\n") + "\n", "utf8");
console.log(`Wrote ${cases.length} clean read-speech cases. This seed does not contain noisy or code-mixed conditions.`);
