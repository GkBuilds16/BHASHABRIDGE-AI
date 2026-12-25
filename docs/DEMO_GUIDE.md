# Demo guide

## Prerequisites

Start the app using [Local setup](LOCAL_SETUP.md). Confirm `/api/health` reports `sarvamConfigured: true` before presenting any live provider result. If no key is configured, show the UI and automated mocked tests only; the browser app does not provide fake translations.

## Bidirectional live demo

1. Open BashaBridge and select Telugu -> English.
2. Tap the microphone, speak a short Telugu sentence, and tap stop. The recording duration and playback controls remain visible.
3. Show the Saaras transcript and compare it with the recording. Edit the transcript if needed; the machine transcript remains visible as an unchanged reference.
4. Run or retry translation. Show the English text and the MeaningGuard review, including any flagged numbers, currency, name, address, direction, negation, or instruction detail.
5. Play the English voice output when Bulbul is listed for English.
6. Swap the pair in place to English -> Telugu.
7. Record a short English sentence and show the recognized English text.
8. Show the Telugu translation and play it when supported by Bulbul.
9. Correct a transcript and run translation again. Point out the stale-result label until the new translation completes.
10. Open Conversation or History to show saved local items and their original/translated text; clear history to demonstrate deletion.

## Honest demo notes

Do not claim a provider call succeeded unless this live flow succeeded with the configured key. Mocked provider responses are used in tests only. Signal checks report level, clipping and silence; they are not confidence scores or a guarantee of noise cancellation. MeaningGuard is heuristic and does not establish translation accuracy. The starter evaluation set contains licensed clean read speech only; references have not been independently reviewed and no benchmark score is available.

## Three-condition accuracy demo (no results claimed)

For a reproducible demo, prepare a local `evaluation/cases.jsonl` with consented or properly attributed audio and human-verified references. Pair clean, moderately noisy and natural code-mixed cases by speaker and intended sentence; note the actual noise source/setup, language and license/consent. Do not create noisy/code-mixed reference rows by guessing. Include Telugu, Hindi, Tamil, Kannada and Malayalam, then broaden to other Saaras-supported languages. Review names, numbers, currency, dates, times, addresses, negations, directions and instructions.

Start the local backend with its server-side key and run `npm run evaluate:run -- evaluation/cases.jsonl evaluation/results/demo.jsonl`; inspect each transcript and machine translation. Run `npm run evaluate -- evaluation/results/demo.jsonl` for WER, CER, listed entities, latency and failure rate. Have a fluent reviewer rate translation meaning and add notes; the script cannot score meaning automatically. The checked-in ten-case seed is clean/read speech only; it has no noisy or code-mixed comparisons. No results are available because no SARVAM_API_KEY is configured.
