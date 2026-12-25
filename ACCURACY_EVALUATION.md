# Accuracy evaluation

## Status

No benchmark has been run. `evaluation/cases.jsonl` contains ten licensed read-speech seed cases; `evaluation/references.jsonl` is empty until actual API outputs are reviewed. This checkout has no SARVAM_API_KEY. There are no measured WER, CER, entity, translation, latency or failure results. Tests use mocked Sarvam responses only.

## Data provenance and limits

The initial seed has nine Google FLEURS validation clips (Telugu, Hindi, Tamil, Kannada, Gujarati, Punjabi, Odia, Nepali and English) under CC BY 4.0, plus one Malayalam test clip from `ArjunJ/malayalam_speech` under CC BY-SA 4.0. Exact row IDs, licenses and attributions are in `evaluation/data/ATTRIBUTION.md` and `evaluation/cases.jsonl`. The dataset-provided references have not been independently verified by BashaBridge. FLEURS is read speech in a relatively consistent setup; none of these ten cases represent traffic, restaurant noise or Telugu-English conversation.

The first attempt to read a Telugu FLEURS test row returned HTTP 422 on 2026-12-25 because the viewer tried scanning 334,166,401 bytes, over its 300 MB limit. The smaller validation split supplied nine language clips. FLEURS Malayalam validation also exceeded the limit, so one separately licensed Malayalam sample was added. No private user audio is included. This is a small read-speech seed, not the requested noise/code-mix coverage.

## Input and reproducible run

Each JSONL case in `evaluation/cases.jsonl` must contain:

```json
{"id":"te-clean-001","audioPath":"audio/te-clean-001.wav","durationSeconds":4.2,"condition":"clean","sourceLanguage":"te-IN","targetLanguage":"en-IN","reference":"Source-provided transcript; document independent review.","entities":{"names":["Ravi"],"amounts":["₹150"]},"dataset":"google/fleurs validation row ID","license":"CC BY 4.0","keyterms":["Ravi"]}
```

Keep the referenced recording locally and do not commit private audio. Start the API with its server-only key, then run:

```powershell
npm run evaluate:run -- evaluation/cases.jsonl evaluation/results/run.jsonl
npm run evaluate -- evaluation/results/run.jsonl
```

The runner uploads each local case to the configured BashaBridge API, calls transcription once and translation once, records end-to-end wall-clock latency, actual hypotheses and failures, and stores no audio in its JSONL result. It does not retry, so measured failure and latency correspond to a single attempt. Result files can contain transcripts; `evaluation/results/` is ignored by Git. Inspect the transcript and translation, then add a human translation rating (1–5) and reviewer notes before reporting meaning quality.

The evaluator reports:

- WER and CER against the dataset-provided ASR reference; independently verify the reference before describing results as human-reviewed.
- Preservation of listed names, numbers, amounts, dates, times, addresses and other critical entities (Unicode decimal digits are normalized across scripts).
- Mean end-to-end latency for successful and failed cases with a latency measurement.
- Failure rate, including non-2xx responses and empty outputs.
- Mean human translation rating when ratings are supplied. It does not infer semantic correctness.

WER/CER are corpus-level edit-distance rates and can exceed 100%. Report row counts, language and condition breakdowns, corpus license/provenance, and human-review sample size with all results.

## Three-condition demo protocol

Use consented speakers or licensed clips with an independently checked reference. For each language/sentence, preserve the same words and speaker where possible:

1. **Clean:** record in a quiet room with an uncovered microphone at a comfortable, consistent distance.
2. **Moderately noisy:** repeat the same sentence with a documented real ambient-noise source or a documented playback setup. Do not label the case “moderate” without documenting how it was produced and its measured level.
3. **Code-mixed:** have a fluent speaker naturally mix English with the selected Indian language; preserve the intended transcript and spell names before recording.

Include Telugu, Hindi, Tamil, Kannada and Malayalam first, then other supported Saaras languages. Cover short and long utterances, fast/slow delivery, regional accents, names, phone numbers, amounts/currencies, dates/times, addresses, directions, negations and instructions. Use paired IDs so conditions can be compared. Do not fabricate a clean/noisy or code-mixed pair by editing text alone.

Current results table (intentionally empty until actual runs):

| Condition | Cases | WER | CER | Critical entities | Human translation review | Mean latency | Failures |
|---|---:|---:|---:|---:|---:|---:|---:|
| Clean | — | — | — | — | — | — | — |
| Moderate noise | — | — | — | — | — | — | — |
| Code-mixed | — | — | — | — | — | — | — |

## Limitations

No acoustic denoising is performed by BashaBridge. Browser microphone noise suppression is an optional browser/device capture constraint and is not applied to uploaded files. Signal feedback is based on decoded sample amplitude; it is not VAD, SNR, a quality score or a word-error predictor. FLEURS clean read speech alone cannot support claims about real noisy conversations. Live Sarvam behavior and actual quality remain unverified until the evaluation runner is used with a configured API and a properly sourced corpus.
