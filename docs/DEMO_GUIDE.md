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

Do not claim a provider call succeeded unless this live flow succeeded with the configured key. Mocked provider responses are used in tests only. Signal checks report level, clipping and silence; they are not confidence scores or a guarantee of noise cancellation. MeaningGuard is heuristic and does not establish translation accuracy. The evaluation dataset is currently empty, so no benchmark score is available.
