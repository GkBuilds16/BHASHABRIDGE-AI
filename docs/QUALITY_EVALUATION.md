# Translation quality evaluation

**Status: live provider results pending.** The local backend environment did not have `SARVAM_API_KEY` configured during this audit. No Saaras, Sarvam-Translate, Mayura or Bulbul live request was performed. There is no measured WER, CER, translation-quality score, live latency or provider failure rate to report. Passing tests below are mocked or local utility tests and are not evidence of live provider quality.

## Audit findings

- The production flow is `MediaRecorder`/upload → `POST /api/transcribe` → editable transcript → `POST /api/translate` → optional `POST /api/speak`. Saaras v4 uses the selected language or `auto`; selected English uses `transcribe`, selected Indic speech uses `codemix`. Translation routes are validated against the centralized registry and exactly one side must be English. Formal mode uses Sarvam Translate; natural mode uses Mayura only for registered pairs. Bulbul is independently capability-gated.
- The server keeps its Sarvam key in `SARVAM_API_KEY`; it exposes only `sarvamConfigured` in health output. It validates codes, text lengths, audio MIME/size and client-reported duration, handles empty service responses, and maps common auth/credit/rate/timeout failures to non-sensitive messages. A hidden provider error is otherwise surfaced as a generic retry message.
- The client retries network failures, timeouts, HTTP 408/425/502/503/504 once after 700 ms with the same idempotency key. HTTP 429 is retried only when the response includes a valid `Retry-After` value (up to 120 seconds); otherwise it is surfaced for a user-initiated retry. The API preserves upstream 429 and its safe retry header. The server coalesces a retry key in one process for two minutes; this is not cross-process deduplication. App-level traffic is limited to 30 API calls per minute per process/IP. No provider rate-limit stress test was run.
- Sarvam rate limits are account- and API-specific and must be checked on the account dashboard and [current provider documentation](https://docs.sarvam.ai/api/getting-started/rate-limits); the smoke workflow is paced to the app's local ceiling and does not establish the account's provider quota.
- Conversation turns are appended only after transcription and translation complete. A repeated turn ID is ignored; the machine transcript/translation are preserved when editable values change. Info Capture scans the current source and translated text, but all extracted items remain `needs-review` until an explicit user confirmation. Ambiguous date/time text is not interpreted into a timestamp.
- MeaningGuard is a deterministic review prompt, not a translation validator. Existing focused tests cover numeric differences, selected negation patterns, user terms, currency, addresses, directions, instructions, and numeric dates/times. Pattern coverage is uneven across languages; results do not prove correctness or detect all omissions/additions.
- Audio checks measure duration, amplitude, low-level samples and clipping. They do not measure recognition confidence, SNR or noise reduction. Browser noise suppression is a requested browser/device capture constraint; uploads are not denoised. No matched noisy-audio study has been run.
- Regional discovery is sourced and state-level. It is not a translation benchmark and contributes no quality measurement.

## Dataset and licensing

`evaluation/cases.jsonl` contains ten short clean/read-speech clips: nine Google FLEURS validation clips at pinned revision `70bb2e84b976b7e960aa89f1c648e09c59f894dd` (CC BY 4.0) and one Malayalam sample from `ArjunJ/malayalam_speech` test split at revision `0815324ba34135e24305f77d7a76bcec971466b2` (CC BY-SA 4.0). Exact IDs and notices are in [`evaluation/data/ATTRIBUTION.md`](../evaluation/data/ATTRIBUTION.md). There are eight Indian-language-to-English audio cases, one English-to-Telugu case, and the Malayalam-to-English case; no matched reverse audio sample set exists for each language. Coverage is only ten clips, one per case, in clean read speech. It contains no background-noise, fast-speech, accent-stratified, spontaneous conversation, or code-mixed conditions. No private user recording is included.

References are dataset-provided, not independently verified by BashaBridge. They are usable as source-labeled ASR references with that caveat; they are not ground-truth translations. No human-reviewed translation reference is checked in. The separate live smoke workflow intentionally makes no semantic-quality claim.

## Reproducible ASR + translation run

1. Keep `SARVAM_API_KEY` in the server environment only. Start the server with `npm run dev:server` and confirm `http://localhost:3001/api/health` reports `sarvamConfigured: true`.
2. Run `npm run evaluate:run -- evaluation/cases.jsonl evaluation/results/quality-run.jsonl`.
3. Run `npm run evaluate -- evaluation/results/quality-run.jsonl`.

The runner calls Saaras once, then formal translation once per case. It records source/target, hypothesis, stage status, transcription/translation/end-to-end wall-clock time, and error status. It stores no audio. Output files can contain transcripts and translations; `evaluation/results/` is gitignored and should be handled as potentially sensitive.

### Metrics and normalization

- **WER**: corpus edit distance over reference/hypothesis word tokens. Text is NFC-normalized, lowercased, punctuation replaced with spaces, then split on whitespace. It can exceed 100%.
- **CER**: corpus edit distance over NFC Unicode code points with whitespace removed. Case and punctuation are retained. CER is a script-sensitive ASR measure and should only compare text in the same language/script.
- Scores are aggregated by total errors and reference units, then separately grouped by source language and recording condition. They are not unweighted means of case percentages.
- WER/CER include rows with a non-empty reference and returned transcript. Failed transcription rows are counted in stage failure totals, not scored as an empty hypothesis. A partial non-empty transcript can be scored even when translation later fails.
- Critical entity preservation counts only entities manually supplied in each result row's `entities`/`names`/`numbers` arrays. Unicode decimal digits are normalized to ASCII and matching is substring-based. This is a narrow check, not entity extraction or semantic accuracy.
- Latency is local client-observed wall time for each stage, including the local API and network/provider wait. It is not provider-internal latency. Reports include failed attempt durations when available.
- Failure rate is calculated from actual run rows. With no result file, no rate is reported.

## Human translation review

Do not compare machine output to another machine translation and call that ground truth. Have a fluent reviewer compare source, machine transcript, machine translation, and a human-produced meaning reference when available. For consequential pairs, use an independent second reviewer. Record details without changing the model output.

An optional `translationReview` object can be added to a result JSONL row only after human review:

```json
{"reviewedBy":"reviewer-code","meaningPreserved":false,"meaningChangingErrors":["negation"],"omissions":[],"additions":[],"criticalEntityErrors":["negation"]}
```

`reviewedBy` must identify a human reviewer code; rows without it and a boolean `meaningPreserved` are ignored. The report counts reviewed rows, the share marked meaning-preserving, and annotated meaning-changing errors, omissions, additions and critical entity errors. Add concise `notes` if useful, but do not put a person's real name or private data in a shared report. These aggregates reflect the reviewed sample only.

Review names/locations, prices/quantities, dates/times, directions, negation, questions/instructions, omissions and additions. Report reviewer count, pair, sample count and disagreement resolution. Until such rows exist, translation metrics must say **not available**.

## Live integration smoke workflow

The opt-in workflow is separate from `npm test` and uses the locally running API, whose server alone reads the key:

```powershell
npm run dev:server
npm run evaluate:live -- all
```

Choose `saaras`, `translate`, `mayura` or `bulbul` instead of `all` for an individual service. `BHASHABRIDGE_API` can point at a different BashaBridge API. The runner reads `/api/languages`, tests both directions for registered translation pairs, natural mode for registered Mayura pairs, TTS for registered Bulbul languages, and ASR only where a licensed/consented sample is present in the manifest. Missing ASR samples are marked pending rather than fabricated. Requests are paced below the local API's configured request ceiling. The script writes a JSON report under ignored `evaluation/results/` and never records the API key.

Reverse-direction smoke inputs are the same-run machine output of the forward direction. These checks establish that a route returned a non-empty, expected-shape response only. They do not establish translation accuracy, validate pronunciation or audio intelligibility, test all languages' recognition without samples, measure steady-state performance, or replace human review. The run can incur provider charges and account limits.

## Current result table

| Measurement | Result |
| --- | --- |
| Live Saaras / Translate / Mayura / Bulbul checks | Not run; backend key unavailable |
| ASR WER / CER | Not available; no live hypotheses |
| Human translation review | Not available; no reviewed translations |
| Critical entity preservation | Not available; no evaluated run rows |
| Live stage latency and failure rate | Not available |
| Offline tests | `npm.cmd test` required; mocked/local tests only |

## Remaining limitations

- No live provider integration or quality result exists in this checkout.
- The seed is small and source references are not independently checked.
- The seed has no real-world noise, speaker-speed, accent, code-mix or matched bidirectional coverage.
- No independent human translation references or annotated error set is available.
- The live smoke workflow validates route availability and response shape, not semantic correctness or speech intelligibility.
- Browser microphone behavior, actual rate-limit response, multi-process idempotency, and browser end-to-end flows have not been integration-tested.
