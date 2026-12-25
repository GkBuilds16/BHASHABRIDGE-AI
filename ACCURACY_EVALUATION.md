# Accuracy evaluation

The current methodology, corpus provenance, metric definitions, live verification status and result limitations are documented in [`docs/QUALITY_EVALUATION.md`](docs/QUALITY_EVALUATION.md).

The offline runner uses licensed local audio and source-provided ASR references. It does not treat machine translation as ground truth. The credentialed live smoke workflow is opt-in and separate from `npm test`.
