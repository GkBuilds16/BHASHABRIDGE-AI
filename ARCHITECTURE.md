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

The React app is in `web/`; family home, preferences, and conversation components are in `web/src/FamilyPages.tsx`, with shared local preference/message types in `web/src/familyTypes.ts`. The Express API is in `server/`. The backend owns the Sarvam SDK client and never returns or logs the API key. `server/src/languages.ts` is the shared backend capability registry exposed by `/api/languages`; a frontend fallback keeps the selectors readable if that endpoint is unavailable. `server/src/translation-routing.ts` and `server/src/audio-validation.ts` hold separately tested provider routing and upload validation rules.

The home page embeds `RegionalDiscovery.tsx`. Its state-level recommendation and reviewed phrase data live in `web/src/regional-discovery.ts`; provider capability decisions use the existing `/api/languages` registry. Geolocation is called only from an explicit user action and performs one state-level reverse-geocode request; exact coordinates remain transient in the browser callback and are not persisted or sent to the Sarvam API. Manual state, district and nearby-place fields work without geolocation. Source dates, excluded boundaries and the external lookup policy are documented in [`docs/REGIONAL_LANGUAGE_DISCOVERY.md`](docs/REGIONAL_LANGUAGE_DISCOVERY.md).

## Service boundaries

Implemented: request validation, Sarvam transcription, model-aware translation routing, TTS generation, browser recording, audio quality analysis, and local history. The UI contains a family home, local preference form, two-way turn-by-turn message thread, voice-message flow, text translation mode, and a heuristic MeaningGuard review panel. Translation context from previous turns is not sent to Sarvam.

Not yet separate production services: `AudioCaptureService`, `NoiseSuppressionService`, `VoiceActivityDetectionService`, `RecognitionRecoveryService`, and `TranscriptCorrectionService`. There is no VAD, audio enhancement model, second recognition, disagreement detection, transcript LLM correction, realtime WebSocket integration, authentication, or family message authorization. The browser’s native constraints can be unsupported and are not equivalent to a tested enhancement model.

## Persistence and deployment

No MongoDB is used. Audio exists in browser memory and in backend request memory only. History is stored in the browser’s local storage. Deployment is not configured or verified. The intended simple split is static Vite hosting plus one Express service, with `VITE_API_BASE` and `CLIENT_ORIGIN` configured to match.
