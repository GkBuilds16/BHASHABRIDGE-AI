# Milestone 6 implementation plan

1. Reuse the home page and the API language registry; add a pure regional recommendation module with sourced, state-level evidence and capability checks.
2. Add a compact Languages Around You card with manual state selection and a one-shot, user-triggered location lookup. Keep coordinates in memory only and explain the external lookup before requesting permission.
3. Show verified phrase snippets only where a documented source exists, with capability-gated playback, copy, and an action that prefills the existing translator.
4. Add focused tests for recommendation, capability, fallback, phrase, and privacy behavior; update project and data-source documentation.
5. Run the requested tests and production build, inspect the diff, then create the requested local commit.
