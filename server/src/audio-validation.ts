export const MAX_AUDIO_BYTES = 12 * 1024 * 1024;
export const MAX_REST_DURATION_SECONDS = 30;
const audioMime = /^(audio\/(wav|x-wav|mpeg|mp3|aac|flac|ogg|webm|mp4|x-m4a)|video\/webm)$/i;

export function isSupportedAudioMime(mime: string) { return audioMime.test(mime); }
export function validateAudioUpload(input: { mime: string; size: number; durationSeconds: number }) {
  if (!isSupportedAudioMime(input.mime)) return "Use a supported audio format such as WAV, MP3, AAC, FLAC, OGG, M4A, or WebM.";
  if (input.size <= 0) return "The audio file is empty. Record again or choose another file.";
  if (input.size > MAX_AUDIO_BYTES) return "Audio must be 12 MB or smaller.";
  if (!Number.isFinite(input.durationSeconds) || input.durationSeconds < 0.5) return "Audio is too short or its duration could not be read. Choose another recording.";
  if (input.durationSeconds > MAX_REST_DURATION_SECONDS) return "Saaras REST accepts clips up to 30 seconds. Shorten this recording and retry.";
  return null;
}
