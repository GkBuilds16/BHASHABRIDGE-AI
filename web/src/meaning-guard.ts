export type MeaningWarning = { kind: "number" | "date-time" | "currency" | "term" | "negation" | "direction" | "instruction" | "address"; level: "mismatch" | "review"; message: string; fragment?: string; sourceEvidence?: string; translationEvidence?: string };

const digitBlocks = [0x30, 0x660, 0x6f0, 0x966, 0x9e6, 0xa66, 0xae6, 0xb66, 0xbe6, 0xc66, 0xce6, 0xd66, 0xe50, 0xed0, 0xf20, 0x1040, 0x17e0, 0x1810, 0xff10];
function asciiDigit(char: string) {
  const point = char.codePointAt(0)!;
  const base = digitBlocks.find(candidate => point >= candidate && point <= candidate + 9);
  return base === undefined ? char : String(point - base);
}

export function normalizeDigits(text: string) { return [...text].map(asciiDigit).join(""); }
function numbers(text: string) { return normalizeDigits(text).match(/\d+(?:[.,:/-]\d+)*/g) ?? []; }
function dateTimes(text: string) { return normalizeDigits(text).match(/\b\d{4}[-/.]\d{1,2}[-/.]\d{1,2}\b|\b\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4}\b|\b\d{1,2}:\d{2}(?:\s?(?:am|pm))?\b|\b\d{1,2}\s?(?:am|pm)\b/gi) ?? []; }

const negationPatterns: Record<string, RegExp> = {
  en: /\b(?:no|not|never|without|cannot|can't|don't|doesn't|didn't|isn't|won't|wasn't|aren't|shouldn't)\b/i,
  hi: /(?:नहीं|मत|बिना)/,
  te: /(?:కాదు|లేదు|వద్దు|చేయకండి|వెళ్లదు)/,
  ta: /(?:இல்லை|வேண்டாம்|மாட்டேன்)/,
  kn: /(?:ಇಲ್ಲ|ಬೇಡ|ಮಾಡಬೇಡಿ)/,
  ml: /(?:ഇല്ല|വേണ്ട|അരുത്)/,
  bn: /(?:না|নয়|নেই)/,
  gu: /(?:નહીં|નથી|ના)/,
  mr: /(?:नाही|नको|नसता)/,
  pa: /(?:ਨਹੀਂ|ਨਾ|ਮਤ)/,
  od: /(?:ନାହିଁ|ନୁହେଁ|ନା)/
};
const directionPatterns: Record<string, RegExp> = {
  en: /\b(?:left|right|north|south|east|west|straight|turn)\b/i,
  hi: /(?:बाएँ|बाएं|दाएँ|दाएं|उत्तर|दक्षिण|पूर्व|पश्चिम|सीधे|मुड़)/,
  te: /(?:ఎడమ|కుడి|ఉత్తరం|దక్షిణం|తూర్పు|పడమర|నేరుగా|తిరుగు)/,
  ta: /(?:இடது|வலது|வடக்கு|தெற்கு|கிழக்கு|மேற்கு|நேராக|திரும்ப)/,
  kn: /(?:ಎಡ|ಬಲ|ಉತ್ತರ|ದಕ್ಷಿಣ|ಪೂರ್ವ|ಪಶ್ಚಿಮ|ನೇರ|ತಿರುಗಿ)/
};
const currencySymbols = /[₹$€£¥]/g;
const currencyWords: Record<string, RegExp> = {
  en: /\b(?:rupees?|inr|dollars?|usd|euros?|pounds?)\b/i,
  hi: /(?:रुपये|रुपया|डॉलर|यूरो)/,
  te: /(?:రూపాయలు|రూపాయి|డాలర్లు|యూరోలు)/,
  ta: /(?:ரூபாய்|ரூபாய்கள்|டாலர்)/,
  kn: /(?:ರೂಪಾಯಿ|ರೂಪಾಯಿಗಳು|ಡಾಲರ್)/,
  ml: /(?:രൂപ|രൂപകൾ|ഡോളർ)/,
  bn: /(?:টাকা|রুপি|ডলার)/,
  gu: /(?:રૂપિયા|રૂપિયો|ડોલર)/,
  mr: /(?:रुपये|रुपया|डॉलर)/,
  pa: /(?:ਰੁਪਏ|ਰੁਪਇਆ|ਡਾਲਰ)/,
  od: /(?:ଟଙ୍କା|ରୁପିଆ|ଡଲାର)/
};
const instructionPatterns: Record<string, RegExp> = {
  en: /\b(?:take|go|turn|stop|call|bring|pay|wait|cross|avoid|follow|enter|exit|show|tell)\b/i,
  hi: /(?:जाइए|जाएँ|मुड़िए|रुकिए|फोन|भुगतान|पार करें|ले जाएँ)/,
  te: /(?:వెళ్ళండి|వెళ్లండి|తిరగండి|ఆగండి|చెల్లించండి|తీసుకోండి|దాటండి)/,
  ta: /(?:செல்லுங்கள்|திரும்புங்கள்|நிறுத்துங்கள்|கடக்கவும்|செலுத்தவும்)/,
  kn: /(?:ಹೋಗಿ|ತಿರುಗಿ|ನಿಲ್ಲಿಸಿ|ದಾಟಿ|ಪಾವತಿಸಿ)/
};
const addressPatterns: Record<string, RegExp> = {
  en: /\b(?:address|street|road|lane|house|flat|building|pin\s*code|postal\s*code)\b/i,
  hi: /(?:पता|सड़क|गली|मकान|फ्लैट|पिन कोड)/,
  te: /(?:చిరునామా|వీధి|రోడ్డు|ఇల్లు|పిన్ కోడ్)/,
  ta: /(?:முகவரி|தெரு|சாலை|வீடு|அஞ்சல் குறியீடு)/,
  kn: /(?:ವಿಳಾಸ|ಬೀದಿ|ರಸ್ತೆ|ಮನೆ|ಪಿನ್ ಕೋಡ್)/,
  ml: /(?:വിലാസം|തെരുവ്|റോഡ്|വീട്|പിൻ കോഡ്)/,
  bn: /(?:ঠিকানা|রাস্তা|বাড়ি|পিন কোড)/,
  gu: /(?:સરનામું|શેરી|રસ્તો|ઘર|પિન કોડ)/,
  mr: /(?:पत्ता|रस्ता|गल्ली|घर|पिन कोड)/,
  pa: /(?:ਪਤਾ|ਸੜਕ|ਗਲੀ|ਘਰ|ਪਿੰਨ ਕੋਡ)/,
  od: /(?:ଠିକଣା|ରାସ୍ତା|ଗଳି|ଘର|ପିନ କୋଡ୍)/
};

export function checkMeaning(input: { sourceText: string; translatedText: string; sourceLanguage: string; targetLanguage: string; importantTerms?: string[] }): MeaningWarning[] {
  if (!input.sourceText.trim() || !input.translatedText.trim()) return [];
  const warnings: MeaningWarning[] = [];
  const sourceNumbers = numbers(input.sourceText);
  const targetNumbers = numbers(input.translatedText);
  if (JSON.stringify([...sourceNumbers].sort()) !== JSON.stringify([...targetNumbers].sort())) {
    warnings.push({ kind: "number", level: "mismatch", message: `Numeric details differ. Source: ${sourceNumbers.join(", ") || "none"}; translation: ${targetNumbers.join(", ") || "none"}.`, fragment: sourceNumbers.join(", ") });
  }
  const sourceDateTimes = dateTimes(input.sourceText);
  const targetDateTimes = dateTimes(input.translatedText);
  if (sourceDateTimes.length && JSON.stringify(sourceDateTimes.map(x => x.toLowerCase())) !== JSON.stringify(targetDateTimes.map(x => x.toLowerCase()))) warnings.push({ kind: "date-time", level: "mismatch", message: "A numeric date or time may have changed. Confirm it before acting.", fragment: sourceDateTimes.join(", ") });
  const sourceCurrency = [...input.sourceText.matchAll(currencySymbols)].map(match => match[0]).sort();
  const targetCurrency = [...input.translatedText.matchAll(currencySymbols)].map(match => match[0]).sort();
  if (sourceCurrency.length && JSON.stringify(sourceCurrency) !== JSON.stringify(targetCurrency)) {
    warnings.push({ kind: "currency", level: "review", message: "A currency symbol may have changed or been omitted. Compare the amount manually.", fragment: sourceCurrency.join(" ") });
  }
  const sourceCurrencyWord = currencyWords[input.sourceLanguage.slice(0, 2)]?.test(input.sourceText) ?? false;
  const targetCurrencyWord = currencyWords[input.targetLanguage.slice(0, 2)]?.test(input.translatedText) ?? false;
  if (sourceCurrencyWord && !targetCurrencyWord && !sourceCurrency.length) warnings.push({ kind: "currency", level: "review", message: "A currency word appears in the source but not in the translation. Confirm the currency explicitly.", fragment: input.sourceText.match(currencyWords[input.sourceLanguage.slice(0, 2)]!)?.[0] });
  for (const term of input.importantTerms ?? []) {
    if (term.trim() && input.sourceText.toLocaleLowerCase().includes(term.toLocaleLowerCase()) && !input.translatedText.toLocaleLowerCase().includes(term.toLocaleLowerCase())) {
      warnings.push({ kind: "term", level: "review", message: `Check whether “${term}” is preserved in the translation.`, fragment: term });
    }
  }
  const sourceNegation = negationPatterns[input.sourceLanguage.slice(0, 2)]?.test(input.sourceText) ?? false;
  const targetNegation = negationPatterns[input.targetLanguage.slice(0, 2)]?.test(input.translatedText) ?? false;
  if (sourceNegation !== targetNegation) warnings.push({ kind: "negation", level: "review", message: "Possible negation difference. Confirm whether the instruction or statement is positive or negative.", fragment: input.sourceText.match(negationPatterns[input.sourceLanguage.slice(0, 2)]!)?.[0] });
  const sourceDirection = directionPatterns[input.sourceLanguage.slice(0, 2)]?.test(input.sourceText) ?? false;
  const targetDirection = directionPatterns[input.targetLanguage.slice(0, 2)]?.test(input.translatedText) ?? false;
  if (sourceDirection && !targetDirection) warnings.push({ kind: "direction", level: "review", message: "Direction wording may need review. Compare the original instruction before acting.", fragment: input.sourceText.match(directionPatterns[input.sourceLanguage.slice(0, 2)]!)?.[0] });
  const sourceAddress = addressPatterns[input.sourceLanguage.slice(0, 2)]?.test(input.sourceText) ?? false;
  const targetAddress = addressPatterns[input.targetLanguage.slice(0, 2)]?.test(input.translatedText) ?? false;
  if (sourceAddress && !targetAddress) warnings.push({ kind: "address", level: "review", message: "Address wording appears in the source but not the translation. Verify the full address and numbers manually.", fragment: input.sourceText.match(addressPatterns[input.sourceLanguage.slice(0, 2)]!)?.[0] });
  if (instructionPatterns[input.sourceLanguage.slice(0, 2)]?.test(input.sourceText)) warnings.push({ kind: "instruction", level: "review", message: "This source looks like an instruction. Compare both versions before acting; this heuristic cannot verify its meaning.", fragment: input.sourceText.match(instructionPatterns[input.sourceLanguage.slice(0, 2)]!)?.[0] });
  return warnings.map(warning => ({ ...warning, sourceEvidence: warning.sourceEvidence ?? input.sourceText.trim(), translationEvidence: warning.translationEvidence ?? input.translatedText.trim() }));
}

export function meaningWarningKey(warning: MeaningWarning) { return `${warning.kind}\u0000${warning.sourceEvidence ?? ""}\u0000${warning.translationEvidence ?? ""}`; }
