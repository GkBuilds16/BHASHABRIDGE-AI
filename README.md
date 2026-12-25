# BhashaBridge AI

**Every language deserves to be heard.** BhashaBridge is a voice and text translation workspace designed for Indian families speaking different languages. It separates recognition from translation, lets people inspect and edit both texts, and flags audio signal issues without inventing an accuracy score.

## What works in this build

- React + TypeScript web app with voice, text, turn-by-turn conversation, family, local history, and privacy views.
- Express backend using Sarvam’s official `sarvamai` JavaScript SDK.
- Saaras v4 short-clip transcription (`saaras:v4`) with auto language detection, code-mixed output, and a small family/place keyterm list.
- Sarvam-Translate formal routing for all 23 documented language codes; Mayura modern-colloquial routing for verified Mayura languages on Indian↔English pairs.
- Bulbul v4 Flash speech generation for languages documented as supported.
- Browser mic constraints, original audio replay, RMS/clipping/silence analysis, client-side history, upload checks, request validation, rate limiting, and server-only credentials.

The application has **not yet been connected to a live Sarvam key in this environment**. The API routes are real SDK calls, but their successful responses have not been verified here. No model outputs or quality numbers are mocked. The live screen is turn-by-turn, not streaming or diarized. See [`ARCHITECTURE.md`](ARCHITECTURE.md) and [`SARVAM_INTEGRATION.md`](SARVAM_INTEGRATION.md) for exact status.

## Run locally (Windows PowerShell)

```powershell
Copy-Item .env.example .env
# Edit .env and set SARVAM_API_KEY on the server side.
npm install
npm run dev
```

Open `http://localhost:5173`. The backend listens at `http://localhost:3001`. Without a valid key, health reports “API key needed” and protected operations return a setup message. Never add the key to `web/.env`, browser code, screenshots, or Git.

For an independent frontend/backend deployment, set `SARVAM_API_KEY` and `CLIENT_ORIGIN` on the backend. Set `VITE_API_BASE` in the web build environment to the backend origin, then rebuild. The backend is stateless and does not require MongoDB for this MVP.

## Verified capabilities and limits

- Saaras v4 REST: audio clips up to 30 seconds; short recordings only. Longer file batch processing is not implemented.
- Mayura: 11 languages, English↔Indian pairs, 1,000 characters, modern-colloquial style in this app.
- Sarvam-Translate: 23 language codes, formal mode, 2,000 characters.
- Bulbul v4 Flash: 11 languages, 2,500 characters per request.
- Audio file upload: one file, at most 12 MB, documented common formats. Audio is held in memory for the request and not written by this app.
- Browser history: local storage on the current browser/device, up to 100 entries; clear it from History.

Language-code detail: Sarvam’s REST translation, Saaras REST and Bulbul use `od-IN` for Odia. Saaras realtime uses `or-IN`; this MVP does not use realtime.

## Accuracy and limitations

There are no accuracy claims or benchmark results yet. The repeatable evaluation format and script are under `evaluation/`; the dataset intentionally ships empty until human-verified references and licensed audio are added. Browser noise suppression is optional and device-dependent. Signal level, clipping and silence are not ASR confidence. Smart enhanced-audio retries, transcript disagreement highlighting, persistent conversational context, true realtime partial transcripts, diarization, and hosted deployment remain future work.

## Hackathon

Selected track: **Call Family More**. Current checklist: [`HACKATHON_CHECKLIST.md`](HACKATHON_CHECKLIST.md). Build notes: [`docs/BUILD_LOG.md`](docs/BUILD_LOG.md). Honest social drafts: [`SOCIAL_POST_DRAFTS.md`](SOCIAL_POST_DRAFTS.md).

## More documentation

- [`DEVELOPMENT.md`](DEVELOPMENT.md)
- [`AUDIO_PIPELINE.md`](AUDIO_PIPELINE.md)
- [`LANGUAGE_SUPPORT.md`](LANGUAGE_SUPPORT.md)
- [`ACCURACY_EVALUATION.md`](ACCURACY_EVALUATION.md)
- [`PRIVACY.md`](PRIVACY.md)
