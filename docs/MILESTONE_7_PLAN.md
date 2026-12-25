# Milestone 7 implementation plan

1. Audit the server routes, registry, audio path, retries, conversation state, MeaningGuard, Info Capture, regional discovery and existing corpus/tests. Preserve stable production behavior unless an evaluation finding demonstrates a defect.
2. Extend the offline report with WER/CER grouped by language and condition, separate stage latency/failure accounting, and aggregation of explicit human translation-review annotations.
3. Add an opt-in live smoke command that uses the local server's credential, checks only registry-advertised routes, marks missing licensed audio samples pending, and remains outside `npm test`.
4. Add focused tests for metrics and translated-turn information capture. Document data provenance, reproducible commands, what has not been measured, and live API setup.
5. Run unit tests and build, inspect changes, then make the requested local commit.
