# Sarvam integration

## SDK and credentials

- Official npm SDK: `sarvamai` 1.1.25, installed from npm on 2026-12-25.
- Sarvam Agent Skills installed with `npx skills add sarvamai/skills`; the Saaras and Bulbul skills were read before integration.
- The SDK client is initialized only in `server/src/index.ts` from `SARVAM_API_KEY`.
- The local environment has no configured key, so live response verification and a real sample audio call are pending.

## Calls in source

| Route | SDK call | Model | Verified request behavior |
|---|---|---|---|
| `POST /api/transcribe` | `client.speechToText.transcribe` | `saaras:v4` | Multipart file, `transcribe`/`codemix`, optional detected language, up to 12 family/place keyterms. REST max 30 seconds. |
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
