import fs from "node:fs";
import { fileURLToPath } from "node:url";

const file = process.argv[2] ?? fileURLToPath(new URL("./references.jsonl", import.meta.url));
const rows = fs.readFileSync(file, "utf8").split(/\r?\n/).filter(Boolean).map((line, i) => {
  try { return JSON.parse(line); } catch { throw new Error(`Invalid JSON on line ${i + 1}`); }
});
if (!rows.length) {
  console.log("No evaluation rows found. Add manually verified JSONL rows; no metrics were calculated.");
  process.exit(0);
}
const norm = text => String(text ?? "").normalize("NFC").toLocaleLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").trim().split(/\s+/u).filter(Boolean);
const digitBlocks = [0x30, 0x660, 0x6f0, 0x966, 0x9e6, 0xa66, 0xae6, 0xb66, 0xbe6, 0xc66, 0xce6, 0xd66, 0xe50, 0xed0, 0xf20, 0x1040, 0x17e0, 0x1810, 0xff10];
const normalizeEntity = value => [...String(value ?? "").normalize("NFC").toLocaleLowerCase()].map(char => { const point = char.codePointAt(0); const base = digitBlocks.find(candidate => point >= candidate && point <= candidate + 9); return base === undefined ? char : String(point - base); }).join("");
function edits(a, b) {
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const curr = [i];
    for (let j = 1; j <= b.length; j++) curr[j] = Math.min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    for (let j = 0; j <= b.length; j++) prev[j] = curr[j];
  }
  return prev[b.length];
}
const sum = { words: 0, wordErrors: 0, chars: 0, charErrors: 0, entityCount: 0, entitiesKept: 0, latency: 0, latencyCount: 0, failures: 0, translationRatings: [], conditions: {} };
for (const row of rows) {
  for (const key of ["id", "condition", "reference", "hypothesis", "status"]) if (row[key] == null) throw new Error(`Row ${row.id ?? "?"} is missing ${key}`);
  const ref = norm(row.reference), hyp = norm(row.hypothesis);
  sum.words += ref.length; sum.wordErrors += edits(ref, hyp);
  const refChars = Array.from(String(row.reference).normalize("NFC").replace(/\s/gu, ""));
  const hypChars = Array.from(String(row.hypothesis).normalize("NFC").replace(/\s/gu, ""));
  sum.chars += refChars.length; sum.charErrors += edits(refChars, hypChars);
  const entities = row.entities ?? { name: row.names ?? [], number: row.numbers ?? [] };
  const normalizedHypothesis = normalizeEntity(row.hypothesis);
  for (const values of Object.values(entities)) for (const entity of values ?? []) { sum.entityCount++; if (normalizedHypothesis.includes(normalizeEntity(entity))) sum.entitiesKept++; }
  if (Number.isFinite(row.latencyMs)) { sum.latency += row.latencyMs; sum.latencyCount++; }
  if (row.status !== "ok") sum.failures++;
  sum.conditions[row.condition] ??= { rows: 0, latencyMs: 0, latencyCount: 0 };
  const condition = sum.conditions[row.condition]; condition.rows++;
  if (Number.isFinite(row.latencyMs)) { condition.latencyMs += row.latencyMs; condition.latencyCount++; }
  if (Number.isFinite(row.translationHumanRating)) sum.translationRatings.push(row.translationHumanRating);
}
const pct = (n, d) => d ? `${(100 * n / d).toFixed(2)}%` : "not available";
console.log(`Rows: ${rows.length}`);
console.log(`WER: ${pct(sum.wordErrors, sum.words)} (reference words ${sum.words})`);
console.log(`CER: ${pct(sum.charErrors, sum.chars)} (reference characters ${sum.chars})`);
console.log(`Critical entity preservation (listed entities; script-insensitive digits): ${pct(sum.entitiesKept, sum.entityCount)}`);
console.log(`Mean end-to-end latency: ${sum.latencyCount ? `${(sum.latency / sum.latencyCount).toFixed(0)} ms` : "not available"}`);
console.log(`Failure rate: ${pct(sum.failures, rows.length)}`);
console.log(`Human translation ratings: ${sum.translationRatings.length ? `${(sum.translationRatings.reduce((a,b)=>a+b,0)/sum.translationRatings.length).toFixed(2)}/5 (${sum.translationRatings.length} rated)` : "not available"}`);
console.log("Conditions:");
for (const [name, data] of Object.entries(sum.conditions)) console.log(`- ${name}: ${data.rows} rows, mean latency ${data.latencyCount ? `${(data.latencyMs / data.latencyCount).toFixed(0)} ms` : "not available"}`);
