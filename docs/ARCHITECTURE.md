# Architecture

See the repository-root [`ARCHITECTURE.md`](../ARCHITECTURE.md) for the current module diagram and implementation status. BashaBridge runs as a React/Vite client plus an Express API. Sarvam requests are made only by the API. Conversation sessions and Smart Info Capture suggestions/saved items use browser local storage; Info Capture matching is local and does not add an API route or provider call.
