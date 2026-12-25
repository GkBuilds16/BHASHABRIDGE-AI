# Demo guide

## Prerequisites

Start the app using [Local setup](LOCAL_SETUP.md). Confirm `/api/health` reports `sarvamConfigured: true` before presenting any live provider result. If no key is configured, show the UI and automated mocked tests only; the browser app does not provide fake translations.

## Two-way Traveller Mode demo

1. Open Traveller Mode and choose Telugu as the Indian language.
2. Start a conversation. Confirm “I speak Telugu” is selected.
3. Record a short Telugu directions question, stop recording, and translate the turn. Show the original Telugu transcript and English translation. Play the English output when Bulbul is available.
4. Select “Other person speaks English.” Record a short English reply and translate it. Show and play the Telugu translation when Bulbul is available.
5. Edit one transcript or translation. The edited value changes while its machine-generated reference remains available.
6. Review any MeaningGuard warning and compare its original and translated evidence. Mark it reviewed only after checking it.
7. Pause and resume, then end the conversation. Open Conversation history to revisit the complete turns, and clear saved conversations to demonstrate deletion.
8. Expand a turn's Smart Info Capture suggestions. Show the matched evidence and machine transcript, edited transcript and translation context.
9. Edit a suggestion, change its category and confirm it. Reject another suggestion, then open Saved Information to filter, copy, edit or view the originating turn.
10. Use “Delete all saved information” and confirm the browser-local collection is cleared.

Only claim live provider output when the server has a configured Sarvam key and the current request succeeded. If showing automated tests or another mocked environment, label those responses as mocked; the app does not substitute fake provider results.

Info Capture suggestions use local English-oriented text patterns, not a verified extraction model. Call them suggestions, show their exact matched evidence, and do not present them as verified facts until a user confirms them.

## Honest demo notes

## Quality evaluation demo

Use [`QUALITY_EVALUATION.md`](QUALITY_EVALUATION.md) for exact setup. `npm.cmd test` shows mocked/local verification only. A live response can be demonstrated only after the backend health route confirms a server-side key and the requested route actually succeeds. `npm run evaluate:live -- translate` exercises registered formal translation in both directions; `saaras`, `mayura`, `bulbul`, or `all` exercise the other routes. These are response-shape smoke checks, not quality scores. The full mode is rate-paced and may incur provider charges.

If you run the local corpus with `evaluate:run`, label its ten clips as clean read speech and identify their source references as not independently verified. Do not describe them as noisy, spontaneous, code-mixed, accent-balanced, human-translation-reference or representative data. Report WER/CER only from actual hypotheses and do not call a machine translation a reference. Report semantic quality only from documented human reviews.

## Languages Around You demo

1. On Home, read the optional location disclosure. Skip it and choose a state manually to show that permission is not required.
2. Choose Karnataka and note that Kannada is identified from historical Census 2011 mother-tongue data; the district field is user-entered and does not change the state-level recommendation.
3. Open Greetings. Show the NITI Aayog sourced Kannada greeting, then use it in the existing translator. Playback is available only if the current registry lists Bulbul for Kannada.
4. Pick Emergency to show that no phrase is displayed when reviewed source data is absent.
5. If testing location lookup, use the button once and accept or deny the browser prompt. A single request sends browser-provided coordinates to OpenStreetMap Nominatim; they are not sent to Sarvam or stored by BashaBridge.

Do not describe 2011 counts as current prevalence, scheduled-language status as state official-language status, or a state suggestion as universal. Full location, boundary and phrase-source limits are in [`REGIONAL_LANGUAGE_DISCOVERY.md`](REGIONAL_LANGUAGE_DISCOVERY.md).

Do not claim a provider call succeeded unless this live flow succeeded with the configured key. Mocked provider responses are used in tests only. Signal checks report level, clipping and silence; they are not confidence scores or a guarantee of noise cancellation. MeaningGuard is heuristic and does not establish translation accuracy. The starter evaluation set contains licensed clean read speech only; references have not been independently reviewed and no benchmark score is available.

## Three-condition accuracy demo (no results claimed)

For a reproducible demo, prepare a local `evaluation/cases.jsonl` with consented or properly attributed audio and human-verified references. Pair clean, moderately noisy and natural code-mixed cases by speaker and intended sentence; note the actual noise source/setup, language and license/consent. Do not create noisy/code-mixed reference rows by guessing. Include Telugu, Hindi, Tamil, Kannada and Malayalam, then broaden to other Saaras-supported languages. Review names, numbers, currency, dates, times, addresses, negations, directions and instructions.

Start the local backend with its server-side key and run `npm run evaluate:run -- evaluation/cases.jsonl evaluation/results/demo.jsonl`; inspect each transcript and machine translation. Run `npm run evaluate -- evaluation/results/demo.jsonl` for WER, CER, listed entities, latency and failure rate. Have a fluent reviewer rate translation meaning and add notes; the script cannot score meaning automatically. The checked-in ten-case seed is clean/read speech only; it has no noisy or code-mixed comparisons. No results are available because no SARVAM_API_KEY is configured.
