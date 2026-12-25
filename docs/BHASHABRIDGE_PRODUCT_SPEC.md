# BashaBridge AI product specification

## Product

**BashaBridge AI** — **Speak Your Language. Understand the World.**

A voice-first communication tool for conversations between English and supported Indian languages. It serves visitors to India and residents speaking across language barriers. Its job is to help two people understand a spoken message, review both sides, and hear the translation when speech output is available.

## Core interaction

1. Choose a source language and target language. One side must be English and the other a language marked supported by the capability registry. Manual source selection is the default; Saaras source auto-detection is an optional input mode.
2. Record a short message or upload audio. Recording begins only after a user action and has a visible state.
3. Saaras v4 returns a transcript. The user can correct it before or after translation.
4. Sarvam Translate is the dependable formal route. Mayura modern-colloquial mode is offered only for documented English/Indian pairs and within its input limit.
5. Show source and translation together with a review warning. Generate translated speech via Bulbul only for languages marked supported; always retain a text result.
6. Swap direction in place to let the other person reply.

## Screens and supporting features

- Home: direct entry to voice translation and the latest local conversation items.
- Languages Around You: optional state-level language suggestions, manually selected or looked up once after an explicit geolocation action; labels are based on 2011 Census mother-tongue records and do not make district or individual-speaker claims. See [data sources and method](REGIONAL_LANGUAGE_DISCOVERY.md).
- Translator: language pair, record/upload, transcript and translation, playback, correction, retry and save.
- Conversation: alternating messages on this device, original and translated text, timestamps and replay.
- Traveller Mode: the same core translator with large accessible controls and short practical communication prompts; no booking, maps or chatbot features.
- Info Capture: heuristic turn suggestions, user-reviewed confirmation, editable saved fields, category filtering, source-turn links and deletion. It does not claim verified entity extraction.
- Settings/privacy: language defaults, text size, audio behavior and plain language data-handling details.
- Evaluation: developer-facing, reference-based results only; empty data must display no score.

## MeaningGuard

Flag differences in normalized numeric values, user-entered terms and supported negation patterns as deterministic review warnings. Distinguish exact mismatch from a possible text mismatch. Preserve both transcripts and allow edits. This is a review aid, not proof of translation accuracy; multilingual negation and named-entity detection remain limited unless separately validated.

## Capability and privacy rules

The server capability registry is authoritative. Saaras, Sarvam Translate, Mayura and Bulbul have different coverage and limits; never infer support for one product from another. API credentials remain server-side. Audio is explicitly captured, buffered for the request and not intentionally persisted. Text history and saved information are local to the current browser profile and can be deleted. There is no account sync or access control.

## Current acceptance boundary

The existing implementation has the backend voice pipeline, edit/playback/history and language routing. The local key is absent, so live Sarvam calls are not verified. Noise checks are basic signal measurements and browser suppression requests. They are not noise cancellation claims, accuracy scores or confidence estimates. See the audit and roadmap for remaining work.
