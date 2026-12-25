# Development

## Requirements

- Node.js 20 or later (the workspace was initialized with Node 22.20.0).
- npm.
- A Sarvam API key for live model calls.

## Commands (PowerShell)

```powershell
Copy-Item .env.example .env
npm install
npm run dev
npm run build
```

Set `SARVAM_API_KEY` in the root `.env` for local backend use. For deployment, set the same variable in the backend service’s secret environment. Do not commit `.env`.

Local services: Vite at `http://localhost:5173`, Express at `http://localhost:3001`. Vite proxies `/api` locally. Production web builds can set `VITE_API_BASE=https://your-api-host` before the build. Backend `CLIENT_ORIGIN` must match the web origin.

## API surface

- `GET /api/health`
- `GET /api/languages`
- `POST /api/transcribe` multipart: `audio`, `durationSeconds`, `languageCode`, `mode`
- `POST /api/translate` JSON: `text`, `sourceLanguage`, `targetLanguage`, `style`
- `POST /api/speak` JSON: `text`, `languageCode`

There is no MongoDB dependency in the MVP. Run `npm.cmd test` and `npm.cmd run build` for the offline suites. To smoke-test live Sarvam routes, keep `SARVAM_API_KEY` in the root `.env` for the backend only, start the server, and follow [`docs/QUALITY_EVALUATION.md`](docs/QUALITY_EVALUATION.md). Live checks are opt-in, can incur charges, and do not establish translation quality.
