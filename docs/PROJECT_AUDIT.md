# BashaBridge AI: repository audit

Audit date: 2026-12-25. Audited commit `06baf07` and its parent `9d49354`. The worktree was clean at the start of this audit.

## Repository and change history

The repository is a React 19, TypeScript, Vite, Express 5 application. Commit `06baf07` changed the original BhashaBridge translator into FamilyBridge: it added family preferences and home/profile/conversation screens, recipient-oriented copy, large-message mode, local history and MeaningGuard term review. It also extended language/audio preferences and privacy copy. The translation backend and Sarvam language routing remained reusable. This product direction is now being changed back to a general two-way Indian-language/English communication tool.

## Existing implementation

- `web/`: React app with microphone recording/upload, editable transcript and translation, text input, playback, share/copy, browser-local conversation history, Smart Info Capture and category filtering, language selection and browser signal checks.
- `web/`: the home page also contains Languages Around You, a state-level discovery card with manual region selection, optional one-shot reverse geocoding, verified phrase snippets, and existing-registry capability labels.
- `server/`: Express routes for health, language capabilities, Saaras transcription, translation routing and Bulbul speech. Zod request validation, Helmet, CORS, rate limiting and in-memory upload buffering are present.
- `server/src/languages.ts`: centralized capability registry. Sarvam Translate is marked for the supported 23 language codes; Mayura and Bulbul have narrower capability flags. Preserve these per-product distinctions.
- `evaluation/`: reproducible reference-driven harness and 10 licensed clean read-speech seed cases. The references have not been independently reviewed; no quality score is claimed.
- Tests: Node test runner covers audio validation and model routing. No frontend or browser end-to-end test harness is configured.

## Reusable functionality and limits

The Saaras v4, Sarvam Translate/Mayura and Bulbul v4 Flash integrations use the official `sarvamai` SDK from the backend. API keys are not sent to the browser. Audio upload is limited to 12 MB and client-reported duration to 30 seconds; MIME and size are validated. Browser checks report RMS, clipping and silence, and browser capture requests standard suppression constraints. These checks do not establish recognition confidence or guarantee noise removal.

Conversation, Traveller Mode and language settings are implemented in the existing React app. Local history and Info Capture are not synced, encrypted, or access controlled. MeaningGuard and Info Capture use transparent text-pattern heuristics; neither establishes semantic correctness or truth. There is no server persistence, account system, automated audio enhancement, VAD/SNR, or live/realtime streaming.

## Provider verification status

Capability flags and model routing were previously aligned to Sarvam's official documentation and SDK. This implementation turn has not performed a live provider call. `SARVAM_API_KEY` is not configured in the local environment, so successful live recognition, translation, and speech generation remain unverified. See `docs/SARVAM_INTEGRATION.md` and `docs/LANGUAGE_SUPPORT.md` for product-level limitations.

## Migration plan

1. Establish BashaBridge branding and replace family-only navigation/copy with Translator, Conversation, Traveller Mode, Info Capture, History and Settings.
2. Make English and an explicitly selected Indian language the default pair; support both directions and swap without changing pages. Preserve provider capability validation and make TTS optional where unsupported.
3. Keep conversation history local and user controlled; expose clear review warnings and transcript editing.
4. Completed traveller-focused controls and explicit local save-to-info cards, with deterministic extraction and visible uncertainty.
5. Improve MeaningGuard number, entity and negation checks only with clear heuristic labels; do not claim semantic correctness.
6. Maintain the evaluation system and expand coverage with reviewed references without inventing metrics.

## Security and technical debt

The API currently has a single route module and the frontend `App.tsx` is large. The server uses process memory for upload data and does not intentionally retain audio. Local browser storage can expose conversation text to other users of the same browser profile. CORS defaults to localhost and should be configured for deployment. User-provided audio duration is advisory. There is no authentication, account authorization, or secure cross-device storage. No live Sarvam credentials are available for integration verification.

## Milestone 2: pipeline audit and implementation

The frontend records with MediaRecorder or accepts a local audio file. It inspects audio metadata, rejects unsupported types, empty or very short clips, files over 12 MB, and clips over Saaras REST's 30-second limit before submission. The backend repeats MIME, size and client-reported-duration checks, buffers one upload in memory, then calls Saaras v4. Duration is still client supplied; the backend does not decode media to prove its duration. Signal checks are RMS, clipping and silence measurements, not noise removal or recognition confidence.

The translator submits the transcript to /api/translate. The backend capability registry verifies that exactly one side is English and both language stages are supported. Formal mode uses sarvam-translate:v1 (23 languages); natural mode uses mayura:v1 only for its documented English pairs and length limit. The UI preserves the ASR transcript separately from corrected text, keeps stale translations visibly marked until retried, and stores both transcript versions with local history. MeaningGuard compares normalized digit sequences and applies explicit pattern checks for currency, addresses, names the user adds, negation, directions, and imperative wording. Its output is a review aid and never rewrites text.

Bulbul v4 Flash is requested only for registry-listed target languages. Explicit language personas are used for the supported target set, including the recently added dedicated Malayalam (sreejith_ml_customer) and Odia (ipsita_or_customer) v4 voices. Speech output can fail independently without discarding translation text. Duplicate playback requests for the current translated text reuse its cached audio.

The browser makes at most one retry for network failures, timeouts, 408/425/429 and selected 5xx responses. It does not retry validation errors or cancelled requests. Provider request timeouts are 90 seconds. No API key or transcript is logged. Tests mock Saaras, Sarvam Translate and Bulbul. Live provider responses remain unverified because no local SARVAM_API_KEY is configured.

## Milestone 3 audit

The current audio analyzer decodes the clip in the browser and measures all-channel RMS, peak, near-full-scale clipping sample fraction, and low-amplitude sample fraction. It surfaces too-short, no-speech-level, quiet, clipped and ready messages. “No speech-level signal” is an amplitude heuristic, not VAD. Optional browser microphone noise suppression depends on device/browser support; no server-side or upload denoising runs. A matched-clip noise benchmark has not been run.

Saaras requests now use validated user-added terms (maximum 50, 64 Unicode code points each), explicit source language or auto mode, `transcribe` for selected English, and `codemix` for Indian/auto speech. Translation checks and user editing remain in the existing flow. MeaningGuard renders the original and machine translation side by side for potential issues and lets the user mark individual details checked after review. It does not rewrite text or establish correctness.

A process-local idempotency cache coalesces requests carrying the same client retry key for up to two minutes. It is bounded to 256 entries; it does not deduplicate across processes or restarts. Frontend submit locks remain in place.

Audio quality tests, keyterm validation, mocked Saaras request tests, idempotency tests and existing route/MeaningGuard tests run under `npm test`. The seed has ten licensed read-speech clips across Telugu, Hindi, Tamil, Kannada, Malayalam, Gujarati, Punjabi, Odia, Nepali and English. Source-provided transcript references are not independently verified, and the seed has no noisy/code-mixed cases. A large FLEURS test parquet exceeded the dataset viewer scan cap; smaller validation clips were available for nine languages. There is no API key for live evaluation. These are open coverage tasks, not measured failures or performance results.

## Milestone 5 audit

Smart Info Capture uses a client-side deterministic pattern matcher over each turn's current transcript and displayed translation. It preserves matched text and the exact source turn, plus machine transcript, edited transcript and translation context. Every suggestion remains `needs-review`; a user can edit category/value, confirm, or reject. Only confirmed suggestions enter the browser-local Saved Information collection. Saved items retain the original extracted value and category after subsequent edits. No information-extraction request or extra external service is used. Matching is English-oriented and may miss or misclassify translated text; it is not a verified entity extraction model. See [`SMART_INFO_CAPTURE.md`](SMART_INFO_CAPTURE.md).

## Milestone 6 audit

Languages Around You uses a conservative state-level subset of Census C-16 (2011), with no district ranking, percentages or current-population claims. It separately labels constitutional Eighth Schedule status and does not infer state official-language status. The phrase set contains only source-backed Hindi/Kannada examples from NITI Aayog's 2020 guide; missing categories, including emergency wording, remain empty. Model labels use `/api/languages`; complete voice support is checked for the regional-to-English direction. Location is optional and user-triggered, one request at a time; browser-provided coordinates go to the configured geocoder only, are not persisted, and are not sent to Sarvam. Nominatim policy, state-boundary gaps and data sources are documented in [`REGIONAL_LANGUAGE_DISCOVERY.md`](REGIONAL_LANGUAGE_DISCOVERY.md).

## Milestone 7 quality evaluation audit

No live Sarvam requests were made because the backend environment had no `SARVAM_API_KEY`. Service construction, route rules, upload validation, retry/idempotency helpers, MeaningGuard, conversation storage and Info Capture have offline tests, but there is no HTTP-to-provider integration test result or browser end-to-end run. The check-in dataset has ten licensed clean/read samples and source-provided ASR labels that have not been independently checked. It has no noisy or code-mixed recordings, no broad accent/speed coverage, no matched reverse-language audio set, and no human translation references. Consequently no WER/CER or translation/latency/failure results are available. The optional live smoke script reports real route responses and pending sample coverage, but it is not a quality benchmark. See [`QUALITY_EVALUATION.md`](QUALITY_EVALUATION.md).
