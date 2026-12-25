export type AudioMetadata = { type: string; size: number; durationSeconds: number };
export type KeyValueStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

const supportedAudioTypes = new Set(["audio/wav", "audio/x-wav", "audio/mpeg", "audio/mp3", "audio/aac", "audio/flac", "audio/ogg", "audio/webm", "audio/mp4", "audio/x-m4a", "video/webm"]);
export function validateClientAudio(input: AudioMetadata) {
  const mime = input.type.split(";")[0].toLowerCase();
  if (!supportedAudioTypes.has(mime)) return "Choose WAV, MP3, AAC, FLAC, OGG, M4A, or WebM audio.";
  if (input.size <= 0) return "This recording is empty. Record again or choose another file.";
  if (input.size > 12 * 1024 * 1024) return "Audio must be 12 MB or smaller.";
  if (!Number.isFinite(input.durationSeconds) || input.durationSeconds < 0.5) return "The recording is too short or its duration could not be read.";
  if (input.durationSeconds > 30) return "Saaras accepts clips up to 30 seconds. Shorten this recording and retry.";
  return null;
}

export function swapLanguageDirection(source: string, target: string) { return { source: target, target: source }; }
export function transcriptVersions(recognizedTranscript: string, correctedTranscript: string) {
  return { recognizedTranscript, transcript: correctedTranscript };
}

export function loadHistory<T>(storage: KeyValueStorage, currentKey: string, legacyKeys: string[] = []): T[] {
  for (const key of [currentKey, ...legacyKeys]) {
    try { const value = storage.getItem(key); if (value) { const parsed = JSON.parse(value); if (Array.isArray(parsed)) return parsed as T[]; } }
    catch { /* Try the next key; corrupted local data must not break the translator. */ }
  }
  return [];
}

export function storeHistory<T>(storage: KeyValueStorage, key: string, entries: T[]) {
  storage.setItem(key, JSON.stringify(entries.slice(0, 100)));
}

function retryAfterMilliseconds(value: unknown, now = Date.now()) {
  if (typeof value !== "string" && typeof value !== "number") return null;
  const raw = String(value).trim();
  let delay: number;
  if (/^\d+(?:\.\d+)?$/u.test(raw)) delay = Number(raw) * 1000;
  else { const date = Date.parse(raw); if (!Number.isFinite(date)) return null; delay = Math.max(0, date - now); }
  return Number.isFinite(delay) && delay <= 120_000 ? delay : null;
}

export function retryDelayForRequest(error: unknown, now = Date.now()) {
  const value = error as { response?: { status?: number; headers?: Record<string, unknown> & { get?: (name: string) => unknown } }; code?: string };
  if (!value?.response) return ["ERR_NETWORK", "ECONNABORTED", "ETIMEDOUT", "ECONNRESET"].includes(value?.code ?? "") ? 700 : null;
  const status = value.response.status ?? 0;
  const headers = value.response.headers;
  const retryAfter = headers?.get?.("retry-after") ?? headers?.["retry-after"] ?? headers?.["Retry-After"];
  if (status === 429) return retryAfterMilliseconds(retryAfter, now);
  if (![408, 425, 502, 503, 504].includes(status)) return null;
  return retryAfterMilliseconds(retryAfter, now) ?? 700;
}

export function isTransientRequestError(error: unknown) {
  return retryDelayForRequest(error) !== null;
}

export async function retryTransientRequest<T>(operation: () => Promise<T>, wait: (ms: number) => Promise<void> = ms => new Promise(resolve => setTimeout(resolve, ms))) {
  try { return await operation(); }
  catch (error) {
    const delay = retryDelayForRequest(error);
    if (delay === null) throw error;
    await wait(delay);
    return operation();
  }
}
