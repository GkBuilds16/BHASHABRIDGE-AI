export type KeytermValidation = { keyterms: string[] } | { error: string };

/** Validate caller supplied terms before they can reach Saaras. */
export function validateKeyterms(value: unknown): KeytermValidation {
  if (value === undefined || value === null || value === "") return { keyterms: [] };
  let terms = value;
  if (typeof terms === "string") {
    try { terms = JSON.parse(terms); }
    catch { return { error: "Keyterms must be a JSON array of words or phrases." }; }
  }
  if (!Array.isArray(terms) || terms.length > 50) return { error: "Provide at most 50 transcription terms." };
  const normalized: string[] = [];
  for (const term of terms) {
    if (typeof term !== "string") return { error: "Each transcription term must be text." };
    const clean = term.normalize("NFC").trim();
    if (!clean || [...clean].length > 64 || /[\p{Cc}\p{Cf}]/u.test(clean)) return { error: "Each transcription term must contain 1–64 printable characters." };
    if (!normalized.includes(clean)) normalized.push(clean);
  }
  return { keyterms: normalized };
}
