# Implementation roadmap

## Milestone 1 — Product transformation (active)

- Audit the FamilyBridge commit and preserve the Sarvam/audio implementation.
- Rebrand user-visible identity, navigation and documentation to BashaBridge AI.
- Make English ↔ Indian language communication the default information architecture.
- Introduce a dedicated Traveller Mode entry while reusing the translator.
- Build and run the existing focused test suite and production build; commit the milestone.

## Milestone 2 — Core bidirectional translator (highest product priority)

- Default to Telugu ↔ English and allow any registry-supported Indian language ↔ English pair.
- Swap source/target in place; validate pairs on the backend.
- Keep Saaras v4 → Sarvam Translate/Mayura → optional Bulbul v4 Flash orchestration.
- Show unsupported TTS as text-only and preserve transcript correction/retry.
- Live-verify with a configured key before claiming provider success.

## Milestone 3 — Noise resilience and MeaningGuard

- Added Saaras v4 keyterm prompting from user-provided important terms, with the documented limits of 50 terms and 64 characters per term.
- Added explicit `transcribe` versus `codemix` routing, empty-transcript handling, and clear selected/detected-language feedback.
- Added measured duration and amplitude checks for silence, quiet input, clipping, and invalid audio. These checks do not claim speech recognition, SNR, or denoising.
- Added side-by-side source/translation evidence for MeaningGuard warnings and a user review confirmation.
- Added retry idempotency and a reproducible evaluation harness. The starter set contains licensed clean read speech; no noisy or code-mixed results are claimed.
- Verified with the repository test suite and production build. No live Sarvam benchmark was run because an API key was not available.
## Milestone 4 — Conversation and Traveller Mode

- Generalize two-person local conversation labels.
- Provide large recording controls, language pair, quick repeat, text correction and save action in Traveller Mode.
- Check mobile and keyboard interaction; no dedicated browser automation is currently installed.

## Milestone 5 — Smart Info Capture

- Added local heuristic suggestions for literal addresses/destinations, directions/landmarks, transit, prices, dates/times, labeled phone numbers, instructions and other turn text.
- Added an evidence review card, edit/category controls, confirm/reject actions and saved-item category filtering, editing, copying, source-turn navigation and deletion.
- Persist confirmed items and rejected suggestion IDs in browser local storage. Patterns remain English-oriented and every proposed value requires user review.

## Milestone 6 — Smart Regional Language Discovery

- Added Languages Around You to the home page with manual state/district/place fields and an optional one-shot region lookup.
- Used documented state-level Census 2011 mother-tongue evidence, explicit boundary limitations, and no district or current-population claims.
- Added conservative reviewed Hindi/Kannada phrase snippets, registry-derived capability labels, and actions into the existing translator.
- Added privacy and accuracy tests plus the data-source document. Exact browser coordinates are not persisted or sent to Sarvam; see [`REGIONAL_LANGUAGE_DISCOVERY.md`](REGIONAL_LANGUAGE_DISCOVERY.md).

## Milestone 7 — Real-world translation quality evaluation

- Added language/condition WER and CER reporting, separate transcription/translation/end-to-end latency and stage failure counts, and explicit human-review annotations. The report has no fabricated empty-data metrics.
- Added an opt-in live smoke workflow for registry-listed Saaras samples, both formal translation directions, registered Mayura directions, and Bulbul output. Missing licensed/consented ASR samples remain pending.
- Added a quality methodology and data-provenance report. The ten-case seed is clean read speech only; references are source-provided and not independently verified. There are no human-reviewed translation references or live provider results.
- Found and fixed backend `.env` loading so root `.env` works from npm workspace scripts. `SARVAM_API_KEY` remains backend-only.
- Automated tests and production build are required before commit. Live verification still requires an authorized server-side key; the smoke workflow tests response shape, not translation quality.

## Deferred / explicit constraints

No account system, sync, realtime streaming, server-side audio enhancement, or automatic semantic correction is in scope until a concrete requirement and safe implementation are established. Do not push without explicit authorization.

### Milestone 3 — Noise resilience and translation accuracy

- Add client-side signal observations and clear retry/re-record guidance without claiming denoising or speech recognition confidence.
- Send bounded, validated saved keyterms to Saaras v4; keep selected language stable and use a single correct output mode per request.
- Preserve machine transcript and editable correction; expose MeaningGuard evidence side by side and user review state.
- Keep request retry keys idempotent within one API process.
- Provide a repeatable local corpus runner and honest WER/CER/entity/latency/failure calculations. A ten-clip licensed read-speech seed is checked in with attribution; noisy/code-mixed cases and independent transcript review remain open. Live measurements need a configured API key.
