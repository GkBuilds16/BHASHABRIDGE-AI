# Local setup

## Requirements

- Node.js 20 or later and npm.
- A Sarvam AI API key for live transcription, translation and supported speech output. Keep it on the server only.

## Windows PowerShell

```powershell
Copy-Item .env.example .env
# Edit .env and add SARVAM_API_KEY.
npm install
npm run dev
```

Open `http://localhost:5173`; the API runs on `http://localhost:3001`. The Vite development server proxies `/api` to the backend. For a split deployment, set backend `CLIENT_ORIGIN` and frontend `VITE_API_BASE` to the respective origins.

## Checks

```powershell
npm test
npm run build
```

The test suite covers backend audio validation and provider model routing. It does not test a live Sarvam request or browser microphone behavior.
