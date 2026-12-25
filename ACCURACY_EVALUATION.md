# Accuracy evaluation

## Current results

**No benchmark has been run.** `evaluation/references.jsonl` is intentionally empty. No WER, CER, translation quality, latency, retry benefit, noise-improvement or failure-rate claim is made.

## Reproducible format

Each JSONL row is one manually aligned utterance and one system condition:

```json
{"id":"te-clean-001","condition":"original-saaras-v4","language":"te-IN","reference":"Manually verified reference transcript.","hypothesis":"Provider transcript.","status":"ok","latencyMs":1430,"names":["Ravi"],"numbers":["17"],"translationReference":"Human-reviewed translation.","translationHypothesis":"System translation.","translationHumanRating":4}
```

`evaluation/evaluate.mjs` calculates WER, CER, exact listed proper-name and number preservation, mean recorded end-to-end latency, failure rate, and the mean of optional human translation ratings. It does not score semantic translation automatically. Human reviewers should rate meaning, negation/question retention, relationships, cultural tone, names, places, dates, and numbers against a reviewed reference.

Run from PowerShell:

```powershell
node evaluation/evaluate.mjs evaluation/references.jsonl
```

The script reports no metrics when there are no rows. It requires the `hypothesis` to be the actual model output and `reference` to be independently reviewed.

## Data plan

Build a consented, manually verified dataset covering clean/noisy Telugu and Hindi, Tamil, Kannada, Malayalam, Bengali, Marathi, Gujarati, Punjabi, English, code-mixing, fast and low-volume speech, regional accents, and different microphones. Add cases for proper names, kinship terms, place names, dates, numbers, negation, and questions. Record language, condition, device, sample rate, duration, and reviewer. Do not place private family recordings in this repository.

## Conditions to compare

1. Original audio + Saaras v4.
2. Browser suppression + Saaras v4.
3. Any future enhancement + Saaras v4.
4. Any future conditional retry.

The current client only provides conditions 1 and 2. It does not yet automate paired runs or enhanced-audio retry. Run all conditions against the same utterances and randomize order where practical. Compare WER/CER, human-reviewed translation meaning, names and numbers, latency, failures, and device/browsers. A second recognition result is not automatically correct.
