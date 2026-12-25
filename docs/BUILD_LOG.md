# Build log

## 2026-12-25 — Initial implementation

- Audited the repository: empty Git worktree and no source files. A GitHub `origin` is configured, but no remote refs could be read without credentials.
- Built React/Vite workspace and Express backend.
- Added official `sarvamai` SDK calls for Saaras v4 transcription, Mayura/Sarvam-Translate routing and Bulbul v4 Flash speech.
- Verified official language support and model limits in current Sarvam docs; installed SDK 1.1.25 and Sarvam Agent Skills.
- Added mic recording/upload, editable text surfaces, turn-by-turn voice/text/family/conversation views, client-local history, and audio signal checks.
- Added API validation, CORS, Helmet, rate limiting, upload size/type controls, privacy notes and a reproducible evaluation harness format.
- Checks run: `npm install` succeeded (0 vulnerabilities); server TypeScript and Vite production builds pass; local health endpoint responds with `sarvamConfigured: false`; language registry reports 23 languages and Odia `od-IN`; evaluation script correctly reports no results for the empty dataset.
- Bugs found: live model calls cannot be verified because `SARVAM_API_KEY` is not configured. Local Vite and API servers require elevated access in this environment due sandbox filesystem restrictions.
- Remaining: authorized API smoke test, actual benchmark, live deployment, public push, and hackathon submissions.

## 2026-12-25 — FamilyBridge transformation

- Added the audit and milestone plan before changing the application.
- Renamed the product UI and package to FamilyBridge AI; added family home and supplied tagline.
- Added device-local sender/recipient names, relationship, language pair, preferred translated audio/text behavior, and reading size.
- Added a two-way family message thread with original/translated text, timestamps, reply direction and voice playback request.
- Connected voice-message translation to Bulbul generation when the local preference requests audio; retained manual playback and share/copy controls.
- Added MeaningGuard exact-term and source-number review cues with limitations described in the UI.
- Extracted translation route and audio validation functions and added seven Node tests.
- Checks: `npm test` passed (7 tests); `npm run build` passed; local `/api/health` responds with `sarvamConfigured: false`; `/api/languages` returns 23 languages; `git diff --check` passed.
- Not verified: live Sarvam operations, microphone behavior on desktop/mobile browsers, deployment, shared-account authorization, and any speech/translation accuracy results.
- Next: visual browser review, live key smoke test, auth design if family sync is required, and benchmark dataset collection.
