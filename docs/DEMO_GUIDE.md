# Demo guide

## Demonstration flow

1. Start the API and web app using `docs/LOCAL_SETUP.md`. Confirm `/api/health` reports `sarvamConfigured: true` before promising live translation.
2. Open the voice translator and confirm an English ↔ Indian language pair. Select the mic language, tap record, speak a short sentence, then stop.
3. Review the transcript and correct names or numbers. Run translation and compare the original and translated text.
4. Play translated speech when Bulbul is listed for the target language. Otherwise use the text result and explain that speech output is not available for that language.
5. Swap the language direction in place and let the other speaker reply.
6. Open Traveller Mode to show its larger, simpler controls. Open Conversation and History to show local-device records; clear history to demonstrate user deletion.

## Honest demo notes

No success should be claimed for live model calls without a configured key and a successful request. Signal checks are level, silence and clipping measurements, not word-accuracy confidence. Saved history is browser-local and not account-synced. The evaluation reference dataset is currently empty, so no quality score is available.
