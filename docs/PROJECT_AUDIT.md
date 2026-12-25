# BashaBridge AI: repository audit

Audit date: 2026-12-25. Audited commit `06baf07` and its parent `9d49354`. The worktree was clean at the start of this audit.

## Repository and change history

The repository is a React 19, TypeScript, Vite, Express 5 application. Commit `06baf07` changed the original BhashaBridge translator into FamilyBridge: it added family preferences and home/profile/conversation screens, recipient-oriented copy, large-message mode, local history and MeaningGuard term review. It also extended language/audio preferences and privacy copy. The translation backend and Sarvam language routing remained reusable. This product direction is now being changed back to a general two-way Indian-language/English communication tool.

## Existing implementation

- `web/`: React app with microphone recording/upload, editable transcript and translation, text input, playback, share/copy, local history, language selection, browser signal checks and conversation components.
- `server/`: Express routes for health, language capabilities, Saaras transcription, translation routing and Bulbul speech. Zod request validation, Helmet, CORS, rate limiting and in-memory upload buffering are present.
- `server/src/languages.ts`: centralized capability registry. Sarvam Translate is marked for the supported 23 language codes; Mayura and Bulbul have narrower capability flags. Preserve these per-product distinctions.
- `evaluation/`: reference-driven evaluation script and currently empty reference data. No quality score is claimed.
- Tests: Node test runner covers audio validation and model routing. No frontend or browser end-to-end test harness is configured.

## Reusable functionality and limits

The Saaras v4, Sarvam Translate/Mayura and Bulbul v4 Flash integrations use the official `sarvamai` SDK from the backend. API keys are not sent to the browser. Audio upload is limited to 12 MB and client-reported duration to 30 seconds; MIME and size are validated. Browser checks report RMS, clipping and silence, and browser capture requests standard suppression constraints. These checks do not establish recognition confidence or guarantee noise removal.

Family-specific screens and local preferences can be adapted into general conversation, traveller and language settings experiences. Local history is not synced, encrypted, or access controlled. MeaningGuard currently performs exact number and user-entered term checks only; it is not semantic verification. There is no server persistence, account system, automated audio enhancement, VAD/SNR, or live/realtime streaming.

## Provider verification status

Capability flags and model routing were previously aligned to Sarvam's official documentation and SDK. This implementation turn has not performed a live provider call. `SARVAM_API_KEY` is not configured in the local environment, so successful live recognition, translation, and speech generation remain unverified. See `docs/SARVAM_INTEGRATION.md` and `docs/LANGUAGE_SUPPORT.md` for product-level limitations.

## Migration plan

1. Establish BashaBridge branding and replace family-only navigation/copy with Translator, Conversation, Traveller Mode, Info Capture, History and Settings.
2. Make English and an explicitly selected Indian language the default pair; support both directions and swap without changing pages. Preserve provider capability validation and make TTS optional where unsupported.
3. Keep conversation history local and user controlled; expose clear review warnings and transcript editing.
4. Add honest traveller-focused large controls and explicit local save-to-info cards, with deterministic extraction and visible uncertainty.
5. Improve MeaningGuard number, entity and negation checks only with clear heuristic labels; do not claim semantic correctness.
6. Maintain the empty-by-default evaluation system and add coverage without inventing metrics.

## Security and technical debt

The API currently has a single route module and the frontend `App.tsx` is large. The server uses process memory for upload data and does not intentionally retain audio. Local browser storage can expose conversation text to other users of the same browser profile. CORS defaults to localhost and should be configured for deployment. User-provided audio duration is advisory. There is no authentication, account authorization, or secure cross-device storage. No live Sarvam credentials are available for integration verification.
