# Architecture and implementation status

## Runtime flow

```text
Browser mic / audio upload / typed text
  ├─ browser capture options + signal checks
  ├─ POST /api/transcribe ── official sarvamai SDK ── Saaras v4
  ├─ editable recognized text
  ├─ POST /api/translate ── Mayura or Sarvam-Translate
  ├─ editable translated text
  └─ POST /api/speak ── Bulbul v4 Flash ── WAV playback/download
```

The React app is in `web/`; the Express API is in `server/`. The backend owns the Sarvam SDK client and never returns or logs the API key. `server/src/languages.ts` is the shared backend capability registry exposed by `/api/languages`; a frontend fallback keeps the selectors readable if that endpoint is unavailable.

## Service boundaries

Implemented: request validation, Sarvam transcription, model-aware translation routing, TTS generation, browser recording, audio quality analysis, and local history. The UI contains a simple turn-by-turn conversation mode. Translation context from previous turns is not sent to Sarvam.

Not yet separate production services: `AudioCaptureService`, `NoiseSuppressionService`, `VoiceActivityDetectionService`, `RecognitionRecoveryService`, and `TranscriptCorrectionService`. There is no VAD, audio enhancement model, second recognition, disagreement detection, transcript LLM correction, or realtime WebSocket integration. The browser’s native constraints can be unsupported and are not equivalent to a tested enhancement model.

## Persistence and deployment

No MongoDB is used. Audio exists in browser memory and in backend request memory only. History is stored in the browser’s local storage. Deployment is not configured or verified. The intended simple split is static Vite hosting plus one Express service, with `VITE_API_BASE` and `CLIENT_ORIGIN` configured to match.
