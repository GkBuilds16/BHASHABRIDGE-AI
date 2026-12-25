# FamilyBridge transformation plan

The work keeps the current React/Express/Sarvam architecture and incrementally changes its family experience. It does not claim a multi-user family account until authentication and server-side access control exist.

## Milestone 0 — Audit and plan

Completed: `docs/PROJECT_AUDIT.md`, this plan, and current Git/working-tree review. Preserve the existing server routes, model capability matrix, browser audio handling, privacy posture and benchmark format.

## Milestone 1 — Family identity and interaction

- Rename the visible product to FamilyBridge AI and use the supplied tagline.
- Put family messages and a plain-language voice-to-voice action ahead of technical language.
- Add locally stored sender/recipient preferences, relationship label and text size.
- Make the conversation route a two-way, turn-by-turn message thread that retains the source and translated text for each message.
- Add a share action through the platform share sheet when available, with copy as fallback.

Acceptance: source/target direction is visible; replies can reverse the pair; original and translated texts remain distinguishable; local-only persistence is explicit.

Status: family home, local pair preferences, turn-by-turn thread, reply-direction switch, voice message route, responsive reading-size choices, and platform sharing are implemented. They are stored only in this browser; this is not a multi-user account or synced family workspace.

## Milestone 2 — Reliable Sarvam voice message

- Preserve Saaras v4, capability-aware translation and Bulbul v4 Flash calls.
- Connect the translated text to voice generation in the voice-message action, while retaining independent play/retry controls.
- Keep provider failures distinct so a translation can still be reviewed if TTS fails.
- Leave all credentials server-side and report an unconfigured key without fake output.

Acceptance: with a valid key and supported language pair, record/upload → transcript → translation → generated voice. This cannot be claimed verified until a live key and valid audio are available.

Status: voice message flow invokes TTS after transcription and translation when the saved preference is audio. The user can request playback from an existing message. Provider success is still unverified without the key.

## Milestone 3 — MeaningGuard and recovery

- Let a user maintain important names/terms and show whether each exact term/number appears in the translated text.
- Describe this as a review aid, never as a semantic correctness score.
- [x] Implement a manual exact-term and exact-number review prompt.
- Add a retry workflow only after an actual alternate audio-processing path exists and can be compared against the original.
- Keep source recording and transcript accessible and never silently replace text.

## Milestone 4 — Family conversation and accessibility

- Add distinct locally labeled sender/recipient message bubbles and reply-direction switch.
- Offer bigger text controls and larger tap areas for the simple family view.
- Keep deployment local-first until identity and access control are designed.

## Milestone 5 — Evaluation and release

- Add automated unit/API/UI coverage around language routing, upload validation, missing credentials and failure states.
- Add human-verified dataset rows with consented/licensed audio and translations.
- Capture latency per stage and quality metrics; do not publish results before measurement.
- Configure deployment only after external credentials, CORS origins, secret storage, and provider calls are verified.

Status: unit checks for routing and upload validation are implemented and pass. No live model tests or benchmark examples exist yet.

## Out of scope until verified

True live streaming, diarization, multi-account authorization, end-to-end encryption, server-side family sync, automated ASR recovery, SNR claims, and an accuracy dashboard backed by real benchmark data.
