# Architecture

See the repository-root [`ARCHITECTURE.md`](../ARCHITECTURE.md) for the current module diagram and implementation status. BashaBridge runs as a React/Vite client plus an Express API. Sarvam requests are made only by the API. Conversation sessions and Smart Info Capture suggestions/saved items use browser local storage; Info Capture matching is local and does not add an API route or provider call.

The home-page Languages Around You card is implemented in `web/src/RegionalDiscovery.tsx` and uses `web/src/regional-discovery.ts` for sourced state-level records, reviewed phrase snippets and capability checks. It reads the existing language registry and opens the existing translator. Geolocation is one-shot after a user click and permission; coordinates are sent to the configured reverse-geocoder but are not stored or sent to Sarvam. Manual selection remains available. See [`REGIONAL_LANGUAGE_DISCOVERY.md`](REGIONAL_LANGUAGE_DISCOVERY.md).
