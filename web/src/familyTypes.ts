export type Language = { code: string; english: string; native: string; saaras: boolean; translate: boolean; mayura: boolean; bulbul: boolean };
export type Entry = { id: string; source: string; target: string; transcript: string; recognizedTranscript?: string; translation: string; created: number; model?: string; conversationId?: string };
export type FamilyPreferences = {
  yourName: string;
  preferredLanguage: string;
  recipientName: string;
  recipientLanguage: string;
  relationship: string;
  textSize: "normal" | "large" | "extra-large";
  speechOutput: "audio" | "text";
};
export const defaultPreferences: FamilyPreferences = { yourName: "You", preferredLanguage: "te-IN", recipientName: "Other person", recipientLanguage: "en-IN", relationship: "Speaker", textSize: "large", speechOutput: "audio" };
export function readPreferences(): FamilyPreferences {
  try {
    const saved = JSON.parse(localStorage.getItem("bashabridge-preferences") || localStorage.getItem("familybridge-preferences") || "{}") as Partial<FamilyPreferences>;
    const preferredLanguage = saved.preferredLanguage || defaultPreferences.preferredLanguage;
    const recipientLanguage = preferredLanguage === "en-IN"
      ? (saved.recipientLanguage && saved.recipientLanguage !== "en-IN" ? saved.recipientLanguage : "te-IN")
      : "en-IN";
    return { ...defaultPreferences, ...saved, preferredLanguage, recipientLanguage };
  } catch { return defaultPreferences; }
}
