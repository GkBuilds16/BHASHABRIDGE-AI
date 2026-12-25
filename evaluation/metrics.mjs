const wordTokens = text => String(text ?? "").normalize("NFC").toLocaleLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").trim().split(/\s+/u).filter(Boolean);
const charTokens = text => Array.from(String(text ?? "").normalize("NFC").replace(/\s/gu, ""));
const digitBlocks = [0x30, 0x660, 0x6f0, 0x966, 0x9e6, 0xa66, 0xae6, 0xb66, 0xbe6, 0xc66, 0xce6, 0xd66, 0xe50, 0xed0, 0xf20, 0x1040, 0x17e0, 0x1810, 0xff10];
const normalizeEntity = text => [...String(text ?? "").normalize("NFC").toLocaleLowerCase()].map(char => {
  const point = char.codePointAt(0);
  const base = digitBlocks.find(candidate => point >= candidate && point <= candidate + 9);
  return base === undefined ? char : String(point - base);
}).join("");

export function editDistance(reference, hypothesis) {
  let previous = Array.from({ length: hypothesis.length + 1 }, (_, index) => index);
  for (let i = 1; i <= reference.length; i++) {
    const current = [i];
    for (let j = 1; j <= hypothesis.length; j++) current[j] = Math.min(current[j - 1] + 1, previous[j] + 1, previous[j - 1] + (reference[i - 1] === hypothesis[j - 1] ? 0 : 1));
    previous = current;
  }
  return previous[hypothesis.length];
}

function freshGroup() {
  return { rows: 0, asrRows: 0, referenceWords: 0, wordErrors: 0, referenceCharacters: 0, characterErrors: 0, entityCount: 0, entitiesKept: 0, transcriptionFailed: 0, translationFailed: 0, transcriptionLatencyTotal: 0, transcriptionLatencyCount: 0, translationLatencyTotal: 0, translationLatencyCount: 0, endToEndLatencyTotal: 0, endToEndLatencyCount: 0, reviewed: 0, meaningPreserved: 0, criticalEntityErrors: 0, omissions: 0, additions: 0, meaningChangingErrors: 0 };
}

function addReview(group, review) {
  if (!review || typeof review.reviewedBy !== "string" || !review.reviewedBy.trim() || typeof review.meaningPreserved !== "boolean") return;
  group.reviewed++;
  if (review.meaningPreserved) group.meaningPreserved++;
  group.criticalEntityErrors += Array.isArray(review.criticalEntityErrors) ? review.criticalEntityErrors.length : 0;
  group.omissions += Array.isArray(review.omissions) ? review.omissions.length : 0;
  group.additions += Array.isArray(review.additions) ? review.additions.length : 0;
  group.meaningChangingErrors += Array.isArray(review.meaningChangingErrors) ? review.meaningChangingErrors.length : 0;
}

function addRow(group, row) {
  group.rows++;
  if (row.transcriptionStatus === "failed") group.transcriptionFailed++;
  if (row.translationStatus === "failed") group.translationFailed++;
  const reference = wordTokens(row.reference);
  const hypothesis = wordTokens(row.hypothesis);
  if (reference.length && String(row.hypothesis ?? "").trim()) {
    group.asrRows++;
    group.referenceWords += reference.length;
    group.wordErrors += editDistance(reference, hypothesis);
    const referenceChars = charTokens(row.reference);
    group.referenceCharacters += referenceChars.length;
    group.characterErrors += editDistance(referenceChars, charTokens(row.hypothesis));
  }
  const entities = row.entities ?? { name: row.names ?? [], number: row.numbers ?? [] };
  const normalizedHypothesis = normalizeEntity(row.hypothesis);
  for (const values of Object.values(entities)) for (const entity of values ?? []) {
    group.entityCount++;
    if (normalizedHypothesis.includes(normalizeEntity(entity))) group.entitiesKept++;
  }
  for (const [key, total, count] of [["transcriptionLatencyMs", "transcriptionLatencyTotal", "transcriptionLatencyCount"], ["translationLatencyMs", "translationLatencyTotal", "translationLatencyCount"], ["endToEndLatencyMs", "endToEndLatencyTotal", "endToEndLatencyCount"]]) {
    const value = row[key] ?? (key === "endToEndLatencyMs" ? row.latencyMs : undefined);
    if (Number.isFinite(value) && value >= 0) { group[total] += value; group[count]++; }
  }
  addReview(group, row.translationReview);
}

function finish(group) {
  const percent = (n, d) => d ? Number((100 * n / d).toFixed(2)) : null;
  const mean = (total, count) => count ? Math.round(total / count) : null;
  return {
    rows: group.rows,
    asrRows: group.asrRows,
    wer: percent(group.wordErrors, group.referenceWords),
    cer: percent(group.characterErrors, group.referenceCharacters),
    referenceWords: group.referenceWords,
    referenceCharacters: group.referenceCharacters,
    criticalEntityPreservationRate: percent(group.entitiesKept, group.entityCount),
    listedEntityCount: group.entityCount,
    transcriptionFailed: group.transcriptionFailed,
    translationFailed: group.translationFailed,
    meanTranscriptionLatencyMs: mean(group.transcriptionLatencyTotal, group.transcriptionLatencyCount),
    meanTranslationLatencyMs: mean(group.translationLatencyTotal, group.translationLatencyCount),
    meanEndToEndLatencyMs: mean(group.endToEndLatencyTotal, group.endToEndLatencyCount),
    translationReviewedRows: group.reviewed,
    meaningPreservedRate: percent(group.meaningPreserved, group.reviewed),
    meaningChangingErrors: group.meaningChangingErrors,
    omissions: group.omissions,
    additions: group.additions,
    criticalEntityErrors: group.criticalEntityErrors
  };
}

export function summarizeRows(rows) {
  const all = freshGroup();
  const byLanguage = new Map();
  const byCondition = new Map();
  for (const row of rows) {
    addRow(all, row);
    const language = row.sourceLanguage ?? row.language ?? "unknown";
    const condition = row.condition ?? "unknown";
    if (!byLanguage.has(language)) byLanguage.set(language, freshGroup());
    if (!byCondition.has(condition)) byCondition.set(condition, freshGroup());
    addRow(byLanguage.get(language), row);
    addRow(byCondition.get(condition), row);
  }
  return { overall: finish(all), byLanguage: Object.fromEntries([...byLanguage].map(([key, value]) => [key, finish(value)])), byCondition: Object.fromEntries([...byCondition].map(([key, value]) => [key, finish(value)])) };
}

export function formatPercent(numerator, denominator) {
  return denominator ? `${(100 * numerator / denominator).toFixed(2)}%` : "not available";
}
