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

- Keep existing explicit capture and audio upload validation.
- Add silence/low-level/clipping feedback and retry paths where audio can be inspected.
- Normalize numbers across Unicode decimal scripts and flag meaningful mismatches.
- Add bounded, clearly labeled entity/negation heuristics and tests; do not fabricate confidence.

## Milestone 4 — Conversation and Traveller Mode

- Generalize two-person local conversation labels.
- Provide large recording controls, language pair, quick repeat, text correction and save action in Traveller Mode.
- Check mobile and keyboard interaction; no dedicated browser automation is currently installed.

## Milestone 5 — Smart Info Capture

- Add explicit save, deterministic extraction, editable fields, original/translated transcript retention, search/filter, timestamps and deletion.
- Store only in browser local storage and label extracted fields as uncertain when applicable.

## Milestone 6 — Evaluation and release readiness

- Add manually verified, consented references and report WER/CER where applicable without claiming translation truth from an unvalidated metric.
- Display empty-state when no data exists; measure latency and failure rates only from actual runs.
- Review security, docs, responsive UX and production build. Live provider verification requires server-side `SARVAM_API_KEY`.

## Deferred / explicit constraints

No account system, sync, realtime streaming, server-side audio enhancement, or automatic semantic correction is in scope until a concrete requirement and safe implementation are established. Do not push without explicit authorization.
