# Sarvam integration

See [`SARVAM_INTEGRATION.md`](../SARVAM_INTEGRATION.md) for the official SDK version, actual code paths, verified model IDs, language rules, current rate/price references, and live-key verification status.

Milestone 3 implementation details and current evaluation limits are documented in [`../SARVAM_INTEGRATION.md`](../SARVAM_INTEGRATION.md) and [`ACCURACY_EVALUATION.md`](ACCURACY_EVALUATION.md). Saaras v4 accepts up to 50 keyterms of up to 64 characters; BashaBridge validates terms before sending them. Code-mixed Indic speech uses one `codemix` request. No live call or accuracy score is claimed.
