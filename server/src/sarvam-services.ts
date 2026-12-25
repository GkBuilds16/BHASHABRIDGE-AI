import type { SarvamAIClient } from "sarvamai";
import { languages } from "./languages.js";
import { resolveTranslationRoute, type TranslationStyle } from "./translation-routing.js";
import { validateKeyterms } from "./keyterms.js";

type SpeechRequest = Parameters<SarvamAIClient["speechToText"]["transcribe"]>[0];
type TranslationRequest = Parameters<SarvamAIClient["text"]["translate"]>[0];
type TtsRequest = Parameters<SarvamAIClient["textToSpeech"]["convert"]>[0];

const speakers: Record<string, string> = {
  "en-IN": "simran_en_customer", "hi-IN": "aparna_hi_customer", "bn-IN": "roopa_bn_conversational",
  "gu-IN": "bhavik_gu_conversation", "kn-IN": "chaitra_kn_conversation", "mr-IN": "ishita_mr_conversational",
  "pa-IN": "anand_pa_conversation", "ta-IN": "gokul_ta_narration", "te-IN": "kavitha_te_conversation",
  "ml-IN": "sreejith_ml_customer", "od-IN": "ipsita_or_customer"
};

export async function transcribeAudio(client: SarvamAIClient, input: { file: File; languageCode?: string; mode?: "transcribe" | "codemix"; keyterms?: unknown }) {
  const validated = validateKeyterms(input.keyterms);
  if ("error" in validated) throw Object.assign(new Error(validated.error), { statusCode: 400 });
  const response = await client.speechToText.transcribe({
    file: input.file,
    model: "saaras:v4",
    mode: input.mode ?? "transcribe",
    ...(input.languageCode ? { language_code: input.languageCode as SpeechRequest["language_code"] } : {}),
    ...(validated.keyterms.length ? { keyterms: validated.keyterms } : {})
  });
  return { transcript: response.transcript, languageCode: response.language_code ?? null, languageProbability: response.language_probability ?? null, requestId: response.request_id, model: "saaras:v4" };
}

export async function translateText(client: SarvamAIClient, input: { text: string; sourceLanguage: string; targetLanguage: string; style: TranslationStyle }) {
  const decision = resolveTranslationRoute(input.sourceLanguage, input.targetLanguage, input.style, input.text.length);
  if ("error" in decision) throw Object.assign(new Error(decision.error), { statusCode: 422 });
  const { model, mode, style } = decision.route;
  const response = await client.text.translate({ input: input.text, source_language_code: input.sourceLanguage as TranslationRequest["source_language_code"], target_language_code: input.targetLanguage as TranslationRequest["target_language_code"], model, mode });
  const translatedText = response.translated_text?.trim();
  if (!translatedText) throw Object.assign(new Error("Sarvam returned an empty translation."), { statusCode: 502 });
  return { translatedText, model, style };
}

export async function synthesizeSpeech(client: SarvamAIClient, input: { text: string; languageCode: string }) {
  const language = languages.find(item => item.code === input.languageCode);
  if (!language?.bulbul) throw Object.assign(new Error("Bulbul v4 Flash voice output is not listed for this language."), { statusCode: 422 });
  const response = await client.textToSpeech.convert({
    text: input.text,
    language_code: input.languageCode as TtsRequest["language_code"],
    model: "bulbul:v4-flash",
    speaker: (speakers[input.languageCode] ?? "simran_en_customer") as NonNullable<TtsRequest["speaker"]>,
    output_audio_codec: "wav"
  });
  const audio = response.audios?.[0];
  if (!audio) throw Object.assign(new Error("Sarvam did not return audio for this request."), { statusCode: 502 });
  return { audio, mimeType: "audio/wav", model: "bulbul:v4-flash" };
}
