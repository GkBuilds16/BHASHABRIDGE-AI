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

export function isTransientRequestError(error: unknown) {
  const value = error as { response?: { status?: number }; code?: string };
  if (!value?.response) return ["ERR_NETWORK", "ECONNABORTED", "ETIMEDOUT", "ECONNRESET"].includes(value?.code ?? "");
  return [408, 425, 429, 502, 503, 504].includes(value.response.status ?? 0);
}

export async function retryTransientRequest<T>(operation: () => Promise<T>, wait: (ms: number) => Promise<void> = ms => new Promise(resolve => setTimeout(resolve, ms))) {
  try { return await operation(); }
  catch (error) {
    if (!isTransientRequestError(error)) throw error;
    await wait(700);
    return operation();
  }
}
