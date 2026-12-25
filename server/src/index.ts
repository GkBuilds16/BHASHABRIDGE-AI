import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import multer from "multer";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import { SarvamAIClient } from "sarvamai";
import { languages, mayuraPair } from "./languages.js";

const app = express();
type SpeechRequest = Parameters<SarvamAIClient["speechToText"]["transcribe"]>[0];
type TranslationRequest = Parameters<SarvamAIClient["text"]["translate"]>[0];
type TtsRequest = Parameters<SarvamAIClient["textToSpeech"]["convert"]>[0];
const port = Number(process.env.PORT ?? 3001);
const client = process.env.SARVAM_API_KEY ? new SarvamAIClient({ apiSubscriptionKey: process.env.SARVAM_API_KEY }) : null;
app.disable("x-powered-by");
app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_ORIGIN ?? "http://localhost:5173" }));
app.use(express.json({ limit: "64kb" }));
app.use("/api", rateLimit({ windowMs: 60_000, limit: 30, standardHeaders: "draft-8", legacyHeaders: false }));
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 12 * 1024 * 1024, files: 1 }, fileFilter: (_req, file, cb) => cb(null, /^(audio\/(wav|mpeg|mp3|aac|flac|ogg|webm|mp4|x-m4a)|video\/webm|application\/octet-stream)$/i.test(file.mimetype)) });
const apiReady = (_req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (!client) return res.status(503).json({ error: "Sarvam is not configured. Add SARVAM_API_KEY to the server environment." });
  next();
};
const lang = z.string().refine(v => languages.some(x => x.code === v), "Unsupported language code");

app.get("/api/health", (_req, res) => res.json({ ok: true, sarvamConfigured: Boolean(client) }));
app.get("/api/languages", (_req, res) => res.json(languages));

app.post("/api/transcribe", apiReady, upload.single("audio"), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: "Choose an audio recording first." });
  const seconds = Number(req.body.durationSeconds);
  if (Number.isFinite(seconds) && seconds > 30) return res.status(413).json({ error: "Saaras REST accepts clips up to 30 seconds. Shorten this recording and retry." });
  try {
    const model = "saaras:v4";
    const mode = req.body.mode === "codemix" ? "codemix" : "transcribe";
    const languageCode = req.body.languageCode && req.body.languageCode !== "auto" ? lang.parse(req.body.languageCode) as SpeechRequest["language_code"] : undefined;
    const keyterms = ["Amma", "Appa", "Ammamma", "Tata", "Ajji", "Dadi", "Nani", "Chennai", "Hyderabad", "Bengaluru", "Kolkata", "Mumbai"];
    const bytes = new Uint8Array(req.file.buffer.byteLength);
    bytes.set(req.file.buffer);
    const file = new File([bytes], req.file.originalname || "recording.webm", { type: req.file.mimetype });
    const response = await client!.speechToText.transcribe({ file, model, mode, ...(languageCode ? { language_code: languageCode } : {}), keyterms });
    res.json({ transcript: response.transcript, languageCode: response.language_code ?? null, languageProbability: response.language_probability ?? null, requestId: response.request_id, model });
  } catch (error) { res.status(502).json({ error: publicError(error) }); }
});

const translationSchema = z.object({ text: z.string().trim().min(1).max(2000), sourceLanguage: z.string().min(2), targetLanguage: lang, style: z.enum(["natural", "formal"]).default("natural") });
app.post("/api/translate", apiReady, async (req, res) => {
  const parsed = translationSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid translation request." });
  const { text, sourceLanguage, targetLanguage, style } = parsed.data;
  const source = sourceLanguage === "auto" && targetLanguage === "en-IN" ? "auto" : lang.safeParse(sourceLanguage).success ? sourceLanguage : null;
  if (!source) return res.status(400).json({ error: "Unsupported source language." });
  if (source === "auto" && style === "formal") return res.status(422).json({ error: "Formal translation needs a selected source language. Mayura can auto-detect supported source languages for conversational translation to English." });
  const useMayura = style === "natural" && (source === "auto" ? targetLanguage === "en-IN" : Boolean(mayuraPair(source, targetLanguage)));
  if (useMayura && text.length > 1000) return res.status(422).json({ error: "Mayura accepts up to 1,000 characters. Shorten this message or choose formal translation." });
  const model = useMayura ? "mayura:v1" : "sarvam-translate:v1";
  if (style === "natural" && !useMayura && source !== "auto" && source !== "en-IN" && targetLanguage !== "en-IN") {
    return res.status(422).json({ error: "Natural conversational translation is verified for Mayura only on Indian↔English pairs. Choose formal style for this language pair." });
  }
  try {
    const response = await client!.text.translate({ input: text, source_language_code: source as TranslationRequest["source_language_code"], target_language_code: targetLanguage as TranslationRequest["target_language_code"], model, mode: useMayura ? "modern-colloquial" : "formal" });
    res.json({ translatedText: response.translated_text, model, style: useMayura ? "natural" : "formal" });
  } catch (error) { res.status(502).json({ error: publicError(error) }); }
});

const ttsSchema = z.object({ text: z.string().trim().min(1).max(2500), languageCode: lang });
app.post("/api/speak", apiReady, async (req, res) => {
  const parsed = ttsSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid speech request." });
  if (!languages.find(x => x.code === parsed.data.languageCode)?.bulbul) return res.status(422).json({ error: "Bulbul v4 Flash voice output is not listed for this language." });
  try {
    const speaker: Record<string, NonNullable<TtsRequest["speaker"]>> = { "en-IN": "simran_en_customer", "hi-IN": "aparna_hi_customer", "bn-IN": "roopa_bn_conversational", "gu-IN": "bhavik_gu_conversation", "kn-IN": "chaitra_kn_conversation", "mr-IN": "ishita_mr_conversational", "pa-IN": "anand_pa_conversation", "ta-IN": "gokul_ta_narration", "te-IN": "kavitha_te_conversation" };
    const response = await client!.textToSpeech.convert({ text: parsed.data.text, language_code: parsed.data.languageCode as TtsRequest["language_code"], model: "bulbul:v4-flash", speaker: speaker[parsed.data.languageCode] ?? "simran_en_customer", output_audio_codec: "wav" });
    res.json({ audio: response.audios[0], mimeType: "audio/wav", model: "bulbul:v4-flash" });
  } catch (error) { res.status(502).json({ error: publicError(error) }); }
});

function publicError(error: unknown) {
  const e = error as { status?: number; message?: string };
  if (e?.status === 402) return "Sarvam account has no available credits. Check the account balance.";
  if (e?.status === 403 || e?.status === 401) return "Sarvam rejected the server API key. Check SARVAM_API_KEY.";
  return "Sarvam could not complete this request. Please retry in a moment.";
}
app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  if (error instanceof multer.MulterError) return res.status(error.code === "LIMIT_FILE_SIZE" ? 413 : 400).json({ error: error.code === "LIMIT_FILE_SIZE" ? "Audio must be 12 MB or smaller." : "Upload one audio file at a time." });
  return res.status(400).json({ error: "Audio upload was not accepted. Use WAV, MP3, AAC, FLAC, OGG, M4A, or WebM." });
});
app.listen(port, () => console.log(`BhashaBridge API listening on ${port}; Sarvam ${client ? "configured" : "not configured"}`));
