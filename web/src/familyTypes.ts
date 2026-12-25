export type Language = { code: string; english: string; native: string; saaras: boolean; translate: boolean; mayura: boolean; bulbul: boolean };
export type Entry = { id: string; source: string; target: string; transcript: string; translation: string; created: number; model?: string };
export type FamilyPreferences = {
  yourName: string;
  preferredLanguage: string;
  recipientName: string;
  recipientLanguage: string;
  relationship: string;
  textSize: "normal" | "large" | "extra-large";
  speechOutput: "audio" | "text";
};
export const defaultPreferences: FamilyPreferences = { yourName: "You", preferredLanguage: "te-IN", recipientName: "Family", recipientLanguage: "hi-IN", relationship: "Family member", textSize: "large", speechOutput: "audio" };
export function readPreferences(): FamilyPreferences {
  try { return { ...defaultPreferences, ...JSON.parse(localStorage.getItem("familybridge-preferences") || "{}") }; }
  catch { return defaultPreferences; }
}
