export type Language = { code: string; english: string; native: string; saaras: boolean; translate: boolean; mayura: boolean; bulbul: boolean };

// Endpoint-specific values verified against Sarvam's supported-languages table.
// REST services use od-IN; realtime Saaras has a distinct or-IN code for Odia.
export const languages: Language[] = [
  { code: "as-IN", english: "Assamese", native: "অসমীয়া", saaras: true, translate: true, mayura: false, bulbul: false },
  { code: "bn-IN", english: "Bengali", native: "বাংলা", saaras: true, translate: true, mayura: true, bulbul: true },
  { code: "brx-IN", english: "Bodo", native: "बड़ो", saaras: true, translate: true, mayura: false, bulbul: false },
  { code: "doi-IN", english: "Dogri", native: "डोगरी", saaras: true, translate: true, mayura: false, bulbul: false },
  { code: "en-IN", english: "English", native: "English", saaras: true, translate: true, mayura: true, bulbul: true },
  { code: "gu-IN", english: "Gujarati", native: "ગુજરાતી", saaras: true, translate: true, mayura: true, bulbul: true },
  { code: "hi-IN", english: "Hindi", native: "हिन्दी", saaras: true, translate: true, mayura: true, bulbul: true },
  { code: "kn-IN", english: "Kannada", native: "ಕನ್ನಡ", saaras: true, translate: true, mayura: true, bulbul: true },
  { code: "ks-IN", english: "Kashmiri", native: "कॉशुर", saaras: true, translate: true, mayura: false, bulbul: false },
  { code: "kok-IN", english: "Konkani", native: "कोंकणी", saaras: true, translate: true, mayura: false, bulbul: false },
  { code: "mai-IN", english: "Maithili", native: "मैथिली", saaras: true, translate: true, mayura: false, bulbul: false },
  { code: "ml-IN", english: "Malayalam", native: "മലയാളം", saaras: true, translate: true, mayura: true, bulbul: true },
  { code: "mni-IN", english: "Manipuri", native: "মৈতৈলোন্", saaras: true, translate: true, mayura: false, bulbul: false },
  { code: "mr-IN", english: "Marathi", native: "मराठी", saaras: true, translate: true, mayura: true, bulbul: true },
  { code: "ne-IN", english: "Nepali", native: "नेपाली", saaras: true, translate: true, mayura: false, bulbul: false },
  { code: "od-IN", english: "Odia", native: "ଓଡ଼ିଆ", saaras: true, translate: true, mayura: true, bulbul: true },
  { code: "pa-IN", english: "Punjabi", native: "ਪੰਜਾਬੀ", saaras: true, translate: true, mayura: true, bulbul: true },
  { code: "sa-IN", english: "Sanskrit", native: "संस्कृतम्", saaras: true, translate: true, mayura: false, bulbul: false },
  { code: "sat-IN", english: "Santali", native: "ᱥᱟᱱᱛᱟᱲᱤ", saaras: true, translate: true, mayura: false, bulbul: false },
  { code: "sd-IN", english: "Sindhi", native: "سنڌي", saaras: true, translate: true, mayura: false, bulbul: false },
  { code: "ta-IN", english: "Tamil", native: "தமிழ்", saaras: true, translate: true, mayura: true, bulbul: true },
  { code: "te-IN", english: "Telugu", native: "తెలుగు", saaras: true, translate: true, mayura: true, bulbul: true },
  { code: "ur-IN", english: "Urdu", native: "اردو", saaras: true, translate: true, mayura: false, bulbul: false }
];

export const mayuraPair = (source: string, target: string) =>
  (source === "en-IN" || target === "en-IN") && languages.find(x => x.code === source)?.mayura && languages.find(x => x.code === target)?.mayura;
