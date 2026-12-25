# Sarvam integration

## SDK and credentials

- Official npm SDK: `sarvamai` 1.1.25, installed from npm on 2026-12-25.
- Sarvam Agent Skills installed with `npx skills add sarvamai/skills`; the Saaras and Bulbul skills were read before integration.
- The SDK client is initialized only in `server/src/index.ts` from `SARVAM_API_KEY`.
- The local environment has no configured key, so live response verification and a real sample audio call are pending.

## Calls in source

| Route | SDK call | Model | Verified request behavior |
|---|---|---|---|
| `POST /api/transcribe` | `client.speechToText.transcribe` | `saaras:v4` | Multipart file, `transcribe`/`codemix`, optional selected language, validated user keyterms (up to 50, 64 characters each), mode, and REST max 30 seconds. |
| `POST /api/translate` | `client.text.translate` | `mayura:v1` or `sarvam-translate:v1` | Mayura modern-colloquial for supported English↔Indian pair, 1,000 chars; Sarvam-Translate formal, 2,000 chars. |
| `POST /api/speak` | `client.textToSpeech.convert` | `bulbul:v4-flash` | WAV response, up to 2,500 chars; limited to documented 11-language TTS set. |

The app keeps `saaras:v4`, `sarvam-translate:v1`, `mayura:v1`, and `bulbul:v4-flash` explicit. No Sarvam 105B or Dictate calls are present. No request is claimed to have succeeded until tested with a key.

## Endpoint-specific codes

The REST language registry uses the codes in Sarvam’s supported-languages table. Odia is `od-IN` for Saaras REST, translation and Bulbul. The Realtime speech endpoint documents `or-IN`; realtime is not implemented here.

## Errors, costs and quotas

The server gives actionable but non-sensitive errors for missing/invalid credentials and empty credits. Speech and translation API calls are rate-limited by this app to 30 total API requests per minute per process/IP. Sarvam account limits still apply.

As checked on 2026-12-25, Sarvam’s public pay-as-you-go page lists speech-to-text at ₹0.49/minute (billed by second), translation at ₹2 per 1,000 characters, and Bulbul v4 Flash at ₹2 per 1,000 characters, before GST. Rates vary by plan and may change; check the [current pricing page](https://docs.sarvam.ai/api/getting-started/pricing) before estimating production costs. A retried ASR request would incur another call; automatic retries are not enabled.

## Current official documentation check

Capability flags and limits were checked against Sarvam's official documentation on 2026-12-25. Saaras v4 REST is capped at 30 seconds and supports the 23-language set. Sarvam-Translate covers English plus 22 Indian languages in formal mode with a 2,000-character input cap. Mayura covers English plus 10 Indian languages with a 1,000-character cap. Bulbul v4 Flash covers English plus 10 Indian languages with a 2,500-character cap. The registry is per product; a language marked supported for translation is not necessarily supported for synthesis.

- [Sarvam supported languages](https://docs.sarvam.ai/api/getting-started/supported-languages)
- [Saaras REST API](https://docs.sarvam.ai/api/api-guides-tutorials/speech-to-text/rest-api)
- [Mayura](https://docs.sarvam.ai/api/api-guides-tutorials/models/mayura)
- [Sarvam-Translate](https://docs.sarvam.ai/api/api-guides-tutorials/models/sarvam-translate)
- [Bulbul](https://docs.sarvam.ai/api/api-guides-tutorials/models/bulbul)

These documentation checks do not substitute for a successful live API request; this checkout has no configured API key.


Sarvam's 2026-12-23 changelog added Bulbul v4 Flash dedicated voices for Odia and Malayalam. This integration uses sreejith_ml_customer with ml-IN and ipsita_or_customer with od-IN. Capability documentation and the roster were checked against the [Bulbul best practices](https://docs.sarvam.ai/api/api-guides-tutorials/text-to-speech/best-practices) and [2026-12-23 changelog](https://docs.sarvam.ai/changelog/2026/12/23).

## Milestone 3: Saaras v4 request behavior

The installed `sarvamai` 1.1.25 request declaration was inspected. REST transcription accepts `keyterms?: string[]`; the SDK serializes this as a JSON array in one multipart field. Saaras v4 supports up to 50 terms, each no longer than 64 characters. BashaBridge validates type, count, Unicode printable characters and length server-side, normalizes NFC, trims and deduplicates, and sends only the user-saved terms. These may contain personal names and are sent to Sarvam as part of the requested transcription; they are never logged by BashaBridge. The browser currently caps its list at 50.

The voice flow selects `transcribe` for selected English and `codemix` for selected Indian languages or auto-detection, so English words in Indic speech remain in Latin script. It does one Saaras request, not a speculative second pass. An explicit source selection is retained even when Saaras reports another predominant language; auto mode uses a valid returned language code or asks the user to choose one. Saaras language-detection probability is shown only when returned for auto mode and is labeled separately from word accuracy. Empty transcripts stop before translation.

The browser retries selected transient network/HTTP failures once with the same generated idempotency key. It retries HTTP 429 only when the response includes a valid `Retry-After` value, bounded to two minutes; otherwise it leaves retry to the user. The Express process coalesces requests with the same key for two minutes (up to 256 active/recent keys); this protects retries handled by the same process, not retries across process restarts or multiple server replicas. Provider 429 status and a validated retry header are forwarded. Provider API errors and request IDs are not logged with raw audio or transcripts.

## Milestone 3: audio guidance and limitations

Decoded clips are inspected client-side across all channels for RMS, peak amplitude, the proportion of samples below the quiet threshold and the proportion near full scale. The UI reports too short, no speech-level signal, quiet, clipped or ready. These are signal measurements, not a speech detector, SNR estimate, quality score or recognition confidence. The original uploaded file remains the payload. Browser microphone noise suppression is an optional capture constraint and may depend on browser/device support; no BashaBridge denoising is performed and no noise-removal improvement is claimed.

The recording prompt recommends an uncovered nearby microphone and one speaker at a time. Very noisy, clipped or low-level recordings can still fail or lose words; users should review and re-record. Saaras v4 `codemix` is used for Indic or auto-detected speech and `transcribe` for selected English, with a single request per attempt.

## Milestone 3: accuracy evaluation

`evaluation/run-benchmark.mjs` consumes a JSONL manifest of local audio paths, durations, language pairs, conditions and source-provided reference transcripts (review before reporting). It calls the local API once per case, records end-to-end latency and actual transcript/translation outputs, and stores no audio in the output file. Failed calls are recorded as failures. `evaluation/evaluate.mjs` calculates WER, CER, listed critical-entity preservation (with Unicode decimal digits normalized), latency, failure rate and an optional human translation rating. Translation meaning remains a human-review measure; there is no automatic correctness score.

The repository now contains ten licensed clean/read-speech cases, but has no live API key and no benchmark result rows. No WER, CER, noise comparison, translation score, latency, or failure result is available. See `docs/QUALITY_EVALUATION.md` for source references, current coverage and the separate live smoke command. As checked on 2026-12-25, Sarvam limits are per account and API; consult the [current rate-limits documentation](https://docs.sarvam.ai/api/getting-started/rate-limits) and the account dashboard before a live sweep.


Official Saaras references checked for this milestone: [Saaras model and v4 keyterm/mode contract](https://docs.sarvam.ai/api/api-guides-tutorials/models/saaras), [speech-to-text overview](https://docs.sarvam.ai/api/api-guides-tutorials/speech-to-text/overview), and [speech-to-text best practices](https://docs.sarvam.ai/api/api-guides-tutorials/speech-to-text/best-practices).
