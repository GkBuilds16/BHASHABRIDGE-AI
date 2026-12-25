import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import multer from "multer";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import { SarvamAIClient } from "sarvamai";
import { languages } from "./languages.js";
import { isSupportedAudioMime, validateAudioUpload } from "./audio-validation.js";
import { synthesizeSpeech, transcribeAudio, translateText } from "./sarvam-services.js";
import { runIdempotent } from "./idempotency.js";

const app = express();
const port = Number(process.env.PORT ?? 3001);
const client = process.env.SARVAM_API_KEY ? new SarvamAIClient({ apiSubscriptionKey: process.env.SARVAM_API_KEY, timeoutInSeconds: 90 }) : null;
app.disable("x-powered-by");
app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_ORIGIN ?? "http://localhost:5173" }));
app.use(express.json({ limit: "64kb" }));
app.use("/api", rateLimit({ windowMs: 60_000, limit: 30, standardHeaders: "draft-8", legacyHeaders: false, handler: (_req, res) => res.status(429).json({ error: "Too many requests. Wait briefly, then retry." }) }));
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 12 * 1024 * 1024, files: 1 }, fileFilter: (_req, file, cb) => { if (isSupportedAudioMime(file.mimetype)) cb(null, true); else cb(new Error("Unsupported audio format")); } });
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
  const uploadProblem = validateAudioUpload({ mime: req.file.mimetype, size: req.file.size, durationSeconds: seconds });
  if (uploadProblem) return res.status(uploadProblem.includes("30 seconds") || uploadProblem.includes("12 MB") ? 413 : 400).json({ error: uploadProblem });
  try {
    const modeResult = z.enum(["transcribe", "codemix"]).safeParse(req.body.mode ?? "transcribe");
    if (!modeResult.success) return res.status(400).json({ error: "Choose a supported Saaras transcription mode." });
    const mode = modeResult.data;
    const languageResult = req.body.languageCode && req.body.languageCode !== "auto" ? lang.safeParse(req.body.languageCode) : null;
    if (languageResult && !languageResult.success) return res.status(400).json({ error: "Choose a supported source language or automatic detection." });
    const languageCode = languageResult?.success ? languageResult.data : undefined;
    if (languageCode && !languages.find(language => language.code === languageCode)?.saaras) return res.status(422).json({ error: "Saaras v4 transcription is not listed for this source language." });
    const bytes = new Uint8Array(req.file.buffer.byteLength);
    bytes.set(req.file.buffer);
    const file = new File([bytes], req.file.originalname || "recording.webm", { type: req.file.mimetype });
    res.json(await runIdempotent(req.get("idempotency-key"), () => transcribeAudio(client!, { file, languageCode, mode, keyterms: req.body.keyterms })));
  } catch (error) { const status = Number((error as { statusCode?: number }).statusCode); res.status(status === 400 ? 400 : 502).json({ error: status === 400 ? (error as Error).message : publicError(error) }); }
});

const translationSchema = z.object({ text: z.string().trim().min(1).max(2000), sourceLanguage: z.string().min(2), targetLanguage: lang, style: z.enum(["natural", "formal"]).default("natural") });
app.post("/api/translate", apiReady, async (req, res) => {
  const parsed = translationSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid translation request." });
  const { text, sourceLanguage, targetLanguage, style } = parsed.data;
  const source = sourceLanguage === "auto" ? "auto" : lang.safeParse(sourceLanguage).success ? sourceLanguage : null;
  if (!source) return res.status(400).json({ error: "Unsupported source language." });
  try { res.json(await runIdempotent(req.get("idempotency-key"), () => translateText(client!, { text, sourceLanguage: source, targetLanguage, style }))); }
  catch (error) { const status = Number((error as { statusCode?: number }).statusCode); res.status(status === 422 ? 422 : 502).json({ error: status === 422 ? (error as Error).message : publicError(error) }); }
});

const ttsSchema = z.object({ text: z.string().trim().min(1).max(2500), languageCode: lang });
app.post("/api/speak", apiReady, async (req, res) => {
  const parsed = ttsSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid speech request." });
  try { res.json(await runIdempotent(req.get("idempotency-key"), () => synthesizeSpeech(client!, parsed.data))); }
  catch (error) { const status = Number((error as { statusCode?: number }).statusCode); res.status(status === 422 ? 422 : 502).json({ error: status === 422 ? (error as Error).message : publicError(error) }); }
});

function publicError(error: unknown) {
  const e = error as { status?: number; message?: string };
  if (e?.status === 402) return "Sarvam account has no available credits. Check the account balance.";
  if (e?.status === 403 || e?.status === 401) return "Sarvam rejected the server API key. Check SARVAM_API_KEY.";
  if (e?.status === 429) return "Sarvam is rate limiting requests. Wait briefly and retry.";
  if (e?.status === 408 || e?.status === 504) return "Sarvam took too long to respond. Your text and recording are still available to retry.";
  return "Sarvam could not complete this request. Please retry in a moment.";
}
app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  if (error instanceof multer.MulterError) return res.status(error.code === "LIMIT_FILE_SIZE" ? 413 : 400).json({ error: error.code === "LIMIT_FILE_SIZE" ? "Audio must be 12 MB or smaller." : "Upload one audio file at a time." });
  return res.status(400).json({ error: "Audio upload was not accepted. Use WAV, MP3, AAC, FLAC, OGG, M4A, or WebM." });
});
app.listen(port, () => console.log(`BashaBridge API listening on ${port}; Sarvam ${client ? "configured" : "not configured"}`));
