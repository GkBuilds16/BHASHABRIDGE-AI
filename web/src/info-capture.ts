import type { ConversationSession, ConversationTurn } from "./conversation";

export const infoCategories = [
  "Address or destination", "Directions or landmark", "Public transport", "Price or payment",
  "Date or time", "Phone or contact", "Important instruction", "Other useful information"
] as const;
export type InfoCategory = typeof infoCategories[number];
export type InfoSuggestion = {
  id: string; sessionId: string; turnId: string; category: InfoCategory; value: string;
  evidence: string; evidenceLanguage: string; machineTranscript: string; editedTranscript: string;
  machineTranslation: string; translatedTranscript: string; reviewStatus: "needs-review"; reviewNote: string;
};
export type SavedInfo = Omit<InfoSuggestion, "reviewStatus"> & { extractedValue: string; extractedCategory: InfoCategory; savedAt: number; reviewStatus: "confirmed" };
export type InfoCaptureStore = { saved: SavedInfo[]; rejected: string[] };
const STORAGE_KEY = "bashabridge-info-capture";
function stableId(text: string) {
  const mask = (1n << 64n) - 1n;
  let hash = 14695981039346656037n;
  for (const char of text) hash = ((hash ^ BigInt(char.codePointAt(0)!)) * 1099511628211n) & mask;
  return hash.toString(36);
}

function uniqueMatches(text: string, regex: RegExp) {
  const results: string[] = [];
  for (const match of text.matchAll(new RegExp(regex.source, regex.flags.includes("g") ? regex.flags : `${regex.flags}g`))) {
    const value = (match[1] ?? match[0]).trim().replace(/[.,;:!?]+$/u, "");
    if (value && !results.includes(value)) results.push(value);
  }
  return results;
}
function sentenceFor(text: string, index: number) {
  const start = Math.max(text.lastIndexOf(".", index - 1), text.lastIndexOf("!", index - 1), text.lastIndexOf("?", index - 1)) + 1;
  const ends = [text.indexOf(".", index), text.indexOf("!", index), text.indexOf("?", index)].filter(position => position >= 0);
  const end = ends.length ? Math.min(...ends) + 1 : text.length;
  return text.slice(start, end).trim();
}
function buildSuggestion(session: ConversationSession, turn: ConversationTurn, category: InfoCategory, value: string, evidence: string, evidenceLanguage: string): InfoSuggestion {
  const ambiguity = category === "Date or time" ? "Time/date wording can be ambiguous; confirm what event it refers to." : "Confirm this exact value and its context before saving.";
  return {
    id: `${session.id}:${turn.id}:${stableId(`${category}\n${value}`)}`,
    sessionId: session.id, turnId: turn.id, category, value, evidence, evidenceLanguage,
    machineTranscript: turn.machineTranscript, editedTranscript: turn.transcript, machineTranslation: turn.machineTranslation,
    translatedTranscript: turn.translation, reviewStatus: "needs-review", reviewNote: `Heuristic suggestion. ${ambiguity}`
  };
}

/** Conservative text matching only. It never calls a model or normalizes inferred facts. */
export function extractInfoSuggestions(session: ConversationSession, turn: ConversationTurn): InfoSuggestion[] {
  const textFields: unknown[] = [turn.machineTranscript, turn.transcript, turn.machineTranslation, turn.translation];
  if (typeof session.id !== "string" || session.id.length > 200 || typeof turn.id !== "string" || turn.id.length > 200 || textFields.some(text => typeof text !== "string" || text.length > 5000)) return [];
  const suggestions: InfoSuggestion[] = [];
  const seen = new Set<string>();
  const add = (category: InfoCategory, value: string, evidence: string, language: string) => {
    const key = `${category}\n${value}`;
    if (!seen.has(key)) { seen.add(key); suggestions.push(buildSuggestion(session, turn, category, value, evidence, language)); }
  };
  const sources = [
    { text: turn.transcript, language: turn.sourceLanguage },
    ...(turn.translation === turn.transcript ? [] : [{ text: turn.translation, language: turn.targetLanguage }])
  ];
  for (const source of sources) {
    const text = source.text;
    const currency = /(?:₹\s?\d[\d,]*(?:\.\d{1,2})?|(?:Rs\.?|INR|USD|EUR|GBP|\$|€|£)\s?\d[\d,]*(?:\.\d{1,2})?|\b\d[\d,]*(?:\.\d{1,2})?\s?(?:rupees?|INR|dollars?|USD|euros?|EUR|pounds?|GBP)\b)/giu;
    for (const value of uniqueMatches(text, currency)) add("Price or payment", value, value, source.language);

    const phone = /(?:\b(?:phone|mobile|telephone|call|whatsapp|contact)\s*(?:number|at|is)?\s*:?\s*([+]?\d[\d\s().-]{6,}\d)|\b(\+\d{1,3}[\s-]?(?:\d[\s-]?){7,13}\d)\b)/giu;
    for (const value of uniqueMatches(text, phone)) add("Phone or contact", value, value, source.language);

    const dateTime = /\b(?:\d{4}[-/.]\d{1,2}[-/.]\d{1,2}|\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4}|\d{1,2}:\d{2}(?:\s?(?:a\.?m\.?|p\.?m\.?))?|\d{1,2}\s?(?:a\.?m\.?|p\.?m\.?))\b|\b(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+\d{1,2}(?:,?\s+\d{4})?\b/giu;
    for (const value of uniqueMatches(text, dateTime)) add("Date or time", value, value, source.language);

    const destination = /\b(?:destination\s*(?:is|:)?|to|towards?|near|opposite|beside|next\s+to|at)\s+([\p{Lu}][\p{L}\p{M}'’-]*(?:\s+[\p{Lu}][\p{L}\p{M}'’-]*){0,3})/gu;
    for (const value of uniqueMatches(text, destination)) add("Address or destination", value, value, source.language);
    const address = /\b(?:address|street|road|lane|flat|house|building|pin\s*code|postal\s*code)\s*(?:is|:)?\s*([^,.;!?]{3,80})/giu;
    for (const value of uniqueMatches(text, address)) add("Address or destination", value, value, source.language);

    const transportWords = /\b(?:bus|train|metro|subway|platform|route|stop|station|departs?|leaves?|arrives?|ticket|fare)\b/giu;
    for (const match of text.matchAll(transportWords)) add("Public transport", sentenceFor(text, match.index ?? 0), sentenceFor(text, match.index ?? 0), source.language);

    const directionWords = /\b(?:turn\s+(?:left|right)|go\s+straight|keep\s+(?:left|right)|left|right|north|south|east|west|landmark|roundabout|traffic\s+light|opposite|next\s+to|near)\b/giu;
    for (const match of text.matchAll(directionWords)) add("Directions or landmark", sentenceFor(text, match.index ?? 0), sentenceFor(text, match.index ?? 0), source.language);

    const instructionWords = /\b(?:please\s+)?(?:take|turn|go|stop|call|bring|pay|wait|cross|avoid|follow|enter|exit|show|tell|do\s+not|don't|must|should)\b/giu;
    for (const match of text.matchAll(instructionWords)) add("Important instruction", sentenceFor(text, match.index ?? 0), sentenceFor(text, match.index ?? 0), source.language);
  }
  if (!suggestions.length) {
    const source = turn.transcript.trim() ? { text: turn.transcript, language: turn.sourceLanguage } : { text: turn.translation, language: turn.targetLanguage };
    if (source.text.trim() && source.text.trim().length <= 500) add("Other useful information", source.text.trim(), source.text.trim(), source.language);
  }
  return suggestions;
}

export function emptyInfoCapture(): InfoCaptureStore { return { saved: [], rejected: [] }; }
export function loadInfoCapture(storage: Pick<Storage, "getItem">): InfoCaptureStore {
  try {
    const raw: unknown = JSON.parse(storage.getItem(STORAGE_KEY) || "{}");
    if (!raw || typeof raw !== "object") return emptyInfoCapture();
    const object = raw as { saved?: unknown; rejected?: unknown };
    const saved = Array.isArray(object.saved) ? object.saved.filter((item): item is SavedInfo => {
      if (!item || typeof item !== "object") return false;
      const value = item as Partial<SavedInfo>;
      return typeof value.id === "string" && value.id.length <= 1000 && typeof value.sessionId === "string" && value.sessionId.length <= 200 && typeof value.turnId === "string" && value.turnId.length <= 200 && typeof value.value === "string" && value.value.length > 0 && value.value.length <= 500 && typeof value.extractedValue === "string" && value.extractedValue.length <= 500 && infoCategories.includes(value.category as InfoCategory) && infoCategories.includes(value.extractedCategory as InfoCategory) && value.reviewStatus === "confirmed" && typeof value.machineTranscript === "string" && value.machineTranscript.length <= 5000 && typeof value.editedTranscript === "string" && value.editedTranscript.length <= 5000 && typeof value.machineTranslation === "string" && value.machineTranslation.length <= 5000 && typeof value.translatedTranscript === "string" && value.translatedTranscript.length <= 5000 && typeof value.savedAt === "number";
    }).slice(-100) : [];
    const rejected = Array.isArray(object.rejected) ? object.rejected.filter((id): id is string => typeof id === "string").slice(-2000) : [];
    return { saved, rejected };
  } catch { return emptyInfoCapture(); }
}
export function saveInfoCapture(storage: Pick<Storage, "setItem">, store: InfoCaptureStore) {
  storage.setItem(STORAGE_KEY, JSON.stringify({ saved: store.saved.slice(-100), rejected: store.rejected.slice(-2000) }));
}
export function confirmInfoSuggestion(store: InfoCaptureStore, suggestion: InfoSuggestion, value = suggestion.value, category = suggestion.category, now = Date.now()): InfoCaptureStore {
  const editedValue = value.trim();
  if (!editedValue || editedValue.length > 500 || !infoCategories.includes(category) || store.saved.some(item => item.id === suggestion.id)) return store;
  const saved: SavedInfo = { ...suggestion, extractedValue: suggestion.value, extractedCategory: suggestion.category, category, value: editedValue, reviewStatus: "confirmed", savedAt: now };
  return { ...store, rejected: store.rejected.filter(id => id !== suggestion.id), saved: [...store.saved, saved].slice(-100) };
}
export function rejectInfoSuggestion(store: InfoCaptureStore, suggestionId: string): InfoCaptureStore {
  return store.saved.some(item => item.id === suggestionId) || store.rejected.includes(suggestionId) ? store : { ...store, rejected: [...store.rejected, suggestionId].slice(-2000) };
}
export function editSavedInfo(store: InfoCaptureStore, id: string, value: string, category: InfoCategory): InfoCaptureStore {
  const editedValue = value.trim();
  if (!editedValue || editedValue.length > 500 || !infoCategories.includes(category)) return store;
  return { ...store, saved: store.saved.map(item => item.id === id ? { ...item, value: editedValue, category } : item) };
}
export function deleteSavedInfo(store: InfoCaptureStore, id: string): InfoCaptureStore {
  return { ...store, saved: store.saved.filter(item => item.id !== id) };
}
export function clearSavedInfo(store: InfoCaptureStore): InfoCaptureStore { return { ...store, saved: [] }; }
