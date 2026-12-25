import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { summarizeRows, formatPercent } from "./metrics.mjs";

const file = process.argv[2] ?? fileURLToPath(new URL("./references.jsonl", import.meta.url));
const rows = fs.readFileSync(file, "utf8").split(/\r?\n/u).filter(Boolean).map((line, index) => {
  try { return JSON.parse(line); } catch { throw new Error(`Invalid JSON on line ${index + 1}`); }
});
if (!rows.length) {
  console.log("No evaluation rows found. Add manually verified JSONL rows; no metrics were calculated.");
  process.exit(0);
}
for (const row of rows) for (const key of ["id", "condition", "reference", "status"]) if (row[key] == null) throw new Error(`Row ${row.id ?? "?"} is missing ${key}`);

const metrics = summarizeRows(rows);
const overall = metrics.overall;
const failed = rows.filter(row => row.status !== "ok").length;
console.log(`Rows: ${rows.length}`);
console.log(`ASR hypotheses scored: ${overall.asrRows}`);
console.log(`WER: ${overall.wer === null ? "not available" : `${overall.wer.toFixed(2)}%`} (reference words ${overall.referenceWords})`);
console.log(`CER: ${overall.cer === null ? "not available" : `${overall.cer.toFixed(2)}%`} (reference characters ${overall.referenceCharacters})`);
console.log(`Critical entity preservation: ${overall.criticalEntityPreservationRate === null ? "not available" : `${overall.criticalEntityPreservationRate.toFixed(2)}%`} (${overall.listedEntityCount} supplied references)`);
console.log(`Pipeline failures: ${failed}/${rows.length} (${formatPercent(failed, rows.length)})`);
console.log(`Mean latency ms: transcription ${overall.meanTranscriptionLatencyMs ?? "not available"}; translation ${overall.meanTranslationLatencyMs ?? "not available"}; end-to-end ${overall.meanEndToEndLatencyMs ?? "not available"}`);
console.log(`Human-reviewed translations: ${overall.translationReviewedRows}; meaning preserved ${overall.meaningPreservedRate === null ? "not available" : `${overall.meaningPreservedRate}%`}; meaning-changing errors ${overall.meaningChangingErrors}; omissions ${overall.omissions}; additions ${overall.additions}; critical entity errors ${overall.criticalEntityErrors}`);
const printGroups = (title, groups) => {
  console.log(`${title}:`);
  for (const [name, group] of Object.entries(groups)) {
    console.log(`- ${name}: rows ${group.rows}, ASR rows ${group.asrRows}, WER ${group.wer === null ? "not available" : `${group.wer.toFixed(2)}%`}, CER ${group.cer === null ? "not available" : `${group.cer.toFixed(2)}%`}, ASR failures ${group.transcriptionFailed}, translation failures ${group.translationFailed}, reviewed translations ${group.translationReviewedRows}`);
  }
};
printGroups("By source language", metrics.byLanguage);
printGroups("By recording condition", metrics.byCondition);
console.log("WER normalization: NFC, lowercase, punctuation removed, whitespace tokenized. CER: NFC Unicode code points with whitespace removed; punctuation and case are retained.");
console.log("Translation is scored only from translationReview objects with reviewedBy and meaningPreserved fields. Machine-generated translations are never treated as references.");
