# Existing project audit

Audit date: 2026-12-25. This report describes the repository at commit `9d49354` before the FamilyBridge transformation. Transformation status is recorded in `docs/TRANSFORMATION_PLAN.md` and `docs/BUILD_LOG.md`.

## Repository and Git

- The checkout started as an empty worktree and received one local root commit for the BhashaBridge scaffold.
- Current branch is `main`; `origin` points to the configured GitHub repository, but remote refs and push cannot be accessed in this environment because GitHub credentials are unavailable.
- No pre-existing user changes were present when this transformation began.
- `.env`, node_modules, build output, local Sarvam skills and skill lock are ignored. No API key is in tracked files.

## Architecture

- Frontend: React 19, TypeScript, Vite, React Router, Axios and Lucide React under `web/`.
- Backend: Express 5 and TypeScript under `server/`; a single `server/src/index.ts` owns route setup, request validation, SDK client, model routing and error handling.
- Shared capability table: `server/src/languages.ts`, served by `GET /api/languages`.
- Persistence: no database or account system. Translation history is browser local storage. Audio is held in browser/backend memory for a request and not intentionally persisted.
- Deployment: Vite proxy supports local development; `VITE_API_BASE` and `CLIENT_ORIGIN` provide a split-host path. No provider/deployment configuration has been tested in a hosted environment.
- Tests: no Vitest, React Testing Library, Supertest or Playwright suite existed. `evaluation/evaluate.mjs` is a standalone benchmark calculator, not an application test suite.

## Existing workflows and reuse

- `POST /api/transcribe`: official SDK Saaras v4 REST, code-mixed mode, language choice/auto-detection, 12 keyterms. REST use is limited to 30 seconds by the app.
- `POST /api/translate`: formal Sarvam-Translate or Mayura modern-colloquial routing, guarded against documented language/length limitations.
- `POST /api/speak`: Bulbul v4 Flash and a language-to-speaker map.
- Frontend: mic capture, upload, original replay, heuristic level/clipping/silence analysis, transcript and translation editing, copy, browser history, family size mode, and turn-by-turn conversation route.
- Reusable material: official Sarvam SDK client, language matrix, API routes, audio checks, language picker, local history/privacy views, and responsive visual system.

## Gaps and risks found

- At audit time, the product still presented as BhashaBridge AI rather than a family communication brand; the current shell is now branded FamilyBridge AI.
- Voice flow transcribes and translates but does not automatically generate translated speech in the same one-step workflow.
- “Conversation” is a sequential translator view; it is not a message thread with distinct family participants.
- At audit time, there were no user-configurable family profiles, relationship labels, text-size preference, or recipient output preference. Local preferences were added in the transformation; they do not supply cross-device identity or security.
- At audit time, there was no MeaningGuard or user-maintained important-term check. The current exact-text review aid is heuristic and does not verify semantic meaning.
- `App.tsx` is a large stateful component; server routes are also colocated. Future extractions should follow feature changes instead of a blind rewrite.
- No live Sarvam key was available during initial implementation, so SDK calls compiled but successful provider responses, speaker IDs, billing, and latency remain unverified.
- No audio sample-rate validation or server-side duration decoding. Client duration is advisory; Sarvam REST enforces its endpoint limit.
- Local history can contain sensitive text. It is device-local but not encrypted or account protected. There is no multi-user family workspace or access control.
- Browser suppression behavior varies by browser/device; no enhanced-audio retry, transcription comparison, VAD, or SNR metric exists.
- Empty benchmark fixture means no quality results. No accuracy claim is supportable.

## Checks observed

- `npm install`: succeeded, 0 reported vulnerabilities at that time.
- `npm run build`: backend TypeScript and Vite production build passed.
- Local API smoke check: `/api/health` responded with `sarvamConfigured: false`; `/api/languages` reported 23 entries and Odia `od-IN`.
- Benchmark runner correctly reported that no rows were present.
- No pre-existing automated tests existed.
