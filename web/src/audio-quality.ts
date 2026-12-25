export type AudioQuality = { rms: number; peak: number; clipping: number; silence: number; status: "too-short" | "no-speech-level" | "quiet" | "clipped" | "ready" };

/** Signal-level observations only; this is not voice activity detection or a speech quality score. */
export function analyzeAudioSamples(channels: readonly Float32Array[], durationSeconds: number): AudioQuality {
  const sampleCount = channels.reduce((count, channel) => count + channel.length, 0);
  if (!sampleCount) throw new Error("Audio contains no samples.");
  let squared = 0, peak = 0, clipped = 0, quiet = 0;
  for (const channel of channels) for (const sample of channel) {
    if (!Number.isFinite(sample)) throw new Error("Audio contains invalid samples.");
    const value = Math.abs(sample);
    squared += sample * sample;
    peak = Math.max(peak, value);
    if (value >= 0.985) clipped++;
    if (value < 0.008) quiet++;
  }
  const result = { rms: Math.sqrt(squared / sampleCount), peak, clipping: clipped / sampleCount, silence: quiet / sampleCount };
  const status: AudioQuality["status"] = durationSeconds < 0.5 ? "too-short" : result.rms < 0.002 ? "no-speech-level" : result.rms < 0.012 ? "quiet" : result.clipping > 0.015 ? "clipped" : "ready";
  return { ...result, status };
}

export async function inspectAudioBlob(blob: Blob): Promise<AudioQuality> {
  const context = new AudioContext();
  try {
    const decoded = await context.decodeAudioData(await blob.arrayBuffer());
    const channels = Array.from({ length: decoded.numberOfChannels }, (_, index) => decoded.getChannelData(index));
    return analyzeAudioSamples(channels, decoded.duration);
  } finally { await context.close(); }
}
