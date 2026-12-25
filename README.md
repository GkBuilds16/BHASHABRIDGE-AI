# BashaBridge AI

**Speak Your Language. Understand the World.** BashaBridge helps people communicate through two-way voice translation between English and supported Indian languages. It is designed for visitors to India and residents speaking across language barriers.

Built for Sarvam AI Year-End Hackathon 2026 · **Voice-first communication across languages**

## The communication experience

- Voice translator for Indian language ? English and English ? Indian language, with language swapping in place.
- Traveller Mode with larger controls; two-person conversation and local history.
- On-device language and accessibility preferences: two speaker labels, the preferred language pair, speech output and reading size. These settings are local to this browser and do not create an account.
- Voice message flow: record/upload → Saaras v4 transcript → model-routed translation → Bulbul v4 Flash voice generation. Both text sides remain editable, and the original recording can be replayed during the current page session.
- Two-way, turn-by-turn message history with original/translated text, timestamps, and reply direction.
- Smart Info Capture suggests literal destinations, transport details, prices, dates/times, contacts, directions and instructions from conversation turns. Every suggestion needs user review and confirmation before it is saved in the browser-local collection.
- Languages Around You gives optional state-level regional language suggestions from Census 2011, verified Hindi/Kannada phrase snippets, and registry-based voice/text capability labels. Manual region selection works without location permission; see [data sources and limits](docs/REGIONAL_LANGUAGE_DISCOVERY.md).
- Saaras v4 code-mixed transcription with up to 50 validated user keyterms, language-selection safeguards, and editable original/recognized transcript versions.
- Audio signal feedback for duration, silence-level signal, RMS level, peak and clipping. Browser noise suppression is optional and device dependent; uploaded audio is not denoised by BashaBridge.
- MeaningGuard: number, currency, name/term, address, direction, instruction and negation review prompts with side-by-side evidence and an explicit user-check action. This is a heuristic, not a semantic score.
- Platform share sheet with clipboard fallback, browser-local message history, and plain-language privacy information.
- No promise of perfect recognition in traffic, restaurants or heavy background speech.

## Screenshots

Screenshots will be added after the app is visually reviewed with a configured local backend. No screenshot is included yet.

## Architecture

```text
React + TypeScript + Vite (web)
   ├─ explicit microphone capture / upload / text input
   ├─ Express REST API (server only, Zod validation and rate limit)
   ├─ Sarvam Saaras v4 → transcript
   ├─ Mayura or Sarvam-Translate → translated text
   └─ Bulbul v4 Flash → translated WAV voice
```

The API key stays in the backend environment. No MongoDB or authentication is present: preferences and text history stay in browser local storage. Conversation messages are not synced between devices and are not protected by account-level authorization.

## Sarvam integration

- `saaras:v4` REST transcription, at most 30 seconds per request.
- `sarvam-translate:v1` formal translation for its documented 23 language codes.
- `mayura:v1` modern-colloquial translation for verified English↔Indian pairs, at most 1,000 characters.
- `bulbul:v4-flash` WAV synthesis for its documented 11-language set.
- Official JavaScript SDK `sarvamai` 1.1.25.

Calls compile against the SDK, but this checkout has no configured `SARVAM_API_KEY`. Successful live model responses, voice personas, quota and latency remain unverified. See [`docs/SARVAM_INTEGRATION.md`](docs/SARVAM_INTEGRATION.md) and [`docs/LANGUAGE_SUPPORT.md`](docs/LANGUAGE_SUPPORT.md).

## Local setup (Windows PowerShell)

```powershell
Copy-Item .env.example .env
# Edit .env and set SARVAM_API_KEY on the backend only.
npm install
npm run dev
```

Open `http://localhost:5173`; the API listens on `http://localhost:3001`. `GET /api/health` says whether a server key is configured. Do not put the key in `web/.env`, browser code, screenshots, or Git.

## Tests and build

```powershell
npm test
npm run build
```

`npm.cmd test` runs the mocked backend and frontend utility suites plus offline evaluation-metric tests. Coverage includes bidirectional routes, SDK request construction, keyterm validation, retry/idempotency helpers, upload and signal checks, conversation state, transcript versions, Info Capture confirmation, and MeaningGuard. It does not replace live Sarvam calls or browser microphone/e2e tests.

See [Quality evaluation](docs/QUALITY_EVALUATION.md) for dataset provenance, metric definitions, human translation review and the opt-in live smoke workflow. `npm run evaluate:live -- all` calls the locally configured API and may incur Sarvam charges; it is not part of `npm test` and does not score translation quality.

## Deployment

Deployment has not been configured or verified. Intended split: serve the Vite build on Vercel and the Express API on Render. On the API host, set `SARVAM_API_KEY`, `CLIENT_ORIGIN`, and `PORT`. On the web build, set `VITE_API_BASE` to the API origin and rebuild. No MongoDB configuration is needed for this local-first MVP. Do not advertise multi-user access until authentication and message authorization are implemented.

## Evaluation and privacy

MeaningGuard checks selected numbers, dates/times, currency, address, direction, instruction, negation, and user-saved term patterns. Smart Info Capture also uses browser-local text patterns and requires review before saving. Neither establishes semantic equivalence or factual truth. No benchmark results are claimed. `evaluation/cases.jsonl` contains ten attributed clean read-speech cases; it has no noisy or code-mixed cases, and source transcripts have not been independently verified by BashaBridge. Run `npm run evaluate:run` against a configured local API, then manually review its transcript/translation output before running `npm run evaluate`. Audio is buffered in memory for a request and not intentionally saved by this app. Text history is browser-local and can be cleared in History. Conversation and saved information can be cleared in Traveller Mode. Sarvam provider processing terms apply to audio sent for transcription.

## Project documentation

- [Smart Info Capture](docs/SMART_INFO_CAPTURE.md)

- [Audit](docs/PROJECT_AUDIT.md) · [Transformation plan](docs/TRANSFORMATION_PLAN.md)
- [Architecture](docs/ARCHITECTURE.md) · [Audio pipeline](docs/AUDIO_PIPELINE.md)
- [Sarvam integration](docs/SARVAM_INTEGRATION.md) · [Language support](docs/LANGUAGE_SUPPORT.md)
- [Evaluation](docs/ACCURACY_EVALUATION.md) · [Privacy and security](docs/PRIVACY_AND_SECURITY.md)
- [Development](docs/DEVELOPMENT.md) · [Hackathon checklist](docs/HACKATHON_CHECKLIST.md)
- [Build log](docs/BUILD_LOG.md) · [Social drafts](SOCIAL_POST_DRAFTS.md)
