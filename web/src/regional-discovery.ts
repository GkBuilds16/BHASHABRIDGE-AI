import type { Language } from "./familyTypes";

export type RegionRecord = { state: string; languageCode: string; languageName: string; reason: string; sourceYear: 2011 };
export type Recommendation = RegionRecord & { kind: "regional" | "additional"; capability: "full-voice" | "text-only" | "partial" | "unsupported" };

// Conservative state-level subset of Census C-16 2011. No district claims or percentages.
// Reorganized states/UTs are excluded because old Census boundaries do not match cleanly.
export const regionalRecords: RegionRecord[] = [
  { state: "Assam", languageCode: "as-IN", languageName: "Assamese", reason: "Assamese is a leading mother tongue in the state in Census 2011.", sourceYear: 2011 },
  { state: "Bihar", languageCode: "hi-IN", languageName: "Hindi", reason: "Hindi is a leading mother tongue in the state in Census 2011; the table separately lists many other languages.", sourceYear: 2011 },
  { state: "Goa", languageCode: "kok-IN", languageName: "Konkani", reason: "Konkani is a leading mother tongue in the state in Census 2011.", sourceYear: 2011 },
  { state: "Gujarat", languageCode: "gu-IN", languageName: "Gujarati", reason: "Gujarati is the leading mother tongue in the state in Census 2011.", sourceYear: 2011 },
  { state: "Haryana", languageCode: "hi-IN", languageName: "Hindi", reason: "Hindi is a leading mother tongue in the state in Census 2011.", sourceYear: 2011 },
  { state: "Himachal Pradesh", languageCode: "hi-IN", languageName: "Hindi", reason: "Hindi is the leading mother tongue in the state in Census 2011.", sourceYear: 2011 },
  { state: "Karnataka", languageCode: "kn-IN", languageName: "Kannada", reason: "Kannada is the leading mother tongue in the state in Census 2011.", sourceYear: 2011 },
  { state: "Kerala", languageCode: "ml-IN", languageName: "Malayalam", reason: "Malayalam is the leading mother tongue in the state in Census 2011.", sourceYear: 2011 },
  { state: "Madhya Pradesh", languageCode: "hi-IN", languageName: "Hindi", reason: "Hindi is the leading mother tongue in the state in Census 2011.", sourceYear: 2011 },
  { state: "Maharashtra", languageCode: "mr-IN", languageName: "Marathi", reason: "Marathi is the leading mother tongue in the state in Census 2011.", sourceYear: 2011 },
  { state: "Manipur", languageCode: "mni-IN", languageName: "Manipuri", reason: "Manipuri is a leading mother tongue in the state in Census 2011.", sourceYear: 2011 },
  { state: "Meghalaya", languageCode: "kha-IN", languageName: "Khasi", reason: "Khasi is a leading mother tongue in the state in Census 2011; this language is not in the current BashaBridge registry.", sourceYear: 2011 },
  { state: "Mizoram", languageCode: "lus-IN", languageName: "Mizo", reason: "Mizo is the leading mother tongue in the state in Census 2011; this language is not in the current BashaBridge registry.", sourceYear: 2011 },
  { state: "Nagaland", languageCode: "en-IN", languageName: "English", reason: "Additional cross-region travel option; not a claim about local prevalence.", sourceYear: 2011 },
  { state: "Punjab", languageCode: "pa-IN", languageName: "Punjabi", reason: "Punjabi is the leading mother tongue in the state in Census 2011.", sourceYear: 2011 },
  { state: "Rajasthan", languageCode: "hi-IN", languageName: "Hindi", reason: "Hindi is a leading mother tongue in the state in Census 2011.", sourceYear: 2011 },
  { state: "Sikkim", languageCode: "ne-IN", languageName: "Nepali", reason: "Nepali is a leading mother tongue in the state in Census 2011.", sourceYear: 2011 },
  { state: "Tamil Nadu", languageCode: "ta-IN", languageName: "Tamil", reason: "Tamil is the leading mother tongue in the state in Census 2011.", sourceYear: 2011 },
  { state: "Tripura", languageCode: "bn-IN", languageName: "Bengali", reason: "Bengali is a leading mother tongue in the state in Census 2011.", sourceYear: 2011 },
  { state: "Uttar Pradesh", languageCode: "hi-IN", languageName: "Hindi", reason: "Hindi is the leading mother tongue in the state in Census 2011.", sourceYear: 2011 },
  { state: "West Bengal", languageCode: "bn-IN", languageName: "Bengali", reason: "Bengali is the leading mother tongue in the state in Census 2011.", sourceYear: 2011 }
];

export const supportedStates = regionalRecords.map(row => row.state);

export function capabilityFor(languageCode: string, languages: Language[]): Recommendation["capability"] {
  const language = languages.find(item => item.code === languageCode);
  const english = languages.find(item => item.code === "en-IN");
  if (!language?.translate || !english?.translate) return "unsupported";
  if (language.saaras && english.bulbul) return "full-voice";
  if (language.bulbul && english.saaras) return "partial";
  return "text-only";
}

export function recommendationsFor(state: string, languages: Language[]): Recommendation[] {
  const regional = regionalRecords.find(row => row.state === state);
  const rows: RegionRecord[] = regional ? [regional] : [];
  if (state && regional?.languageCode !== "en-IN") rows.push({ state, languageCode: "en-IN", languageName: "English", reason: "Additional cross-region travel option; not a claim about local prevalence.", sourceYear: 2011 });
  return rows.map(row => ({ ...row, kind: row.languageCode === "en-IN" ? "additional" : "regional", capability: capabilityFor(row.languageCode, languages) }));
}

export type Phrase = { languageCode: string; category: string; text: string; english: string; source: string };
export const verifiedPhrases: Phrase[] = [
  { languageCode: "hi-IN", category: "Greetings", text: "नमस्ते / प्रणाम!", english: "Hello / greetings!", source: "NITI Aayog, Ek Bharat Shreshtha Bharat, Hindi–Kannada phrase guide (2020), p. 62" },
  { languageCode: "kn-IN", category: "Greetings", text: "ನಮಸ್ಕಾರ", english: "Hello / greetings!", source: "NITI Aayog, Ek Bharat Shreshtha Bharat, Hindi–Kannada phrase guide (2020), p. 62" },
  { languageCode: "kn-IN", category: "Directions", text: "ಕ್ಷಮಿಸಿ", english: "Excuse me!", source: "NITI Aayog, Ek Bharat Shreshtha Bharat, Hindi–Kannada phrase guide (2020), p. 62" }
];

export const situations = ["Greetings", "Directions", "Public transport", "Shopping", "Restaurants and food", "Everyday conversations", "Emergency"];

export function phrasesFor(languageCode: string, category: string): Phrase[] {
  return verifiedPhrases.filter(phrase => phrase.languageCode === languageCode && phrase.category === category);
}
