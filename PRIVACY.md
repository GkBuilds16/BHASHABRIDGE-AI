# Privacy

- The mic starts only after an explicit user action.
- Browser mic capture is retained in page memory for local replay. Uploaded audio is buffered in backend memory and is not saved by this application.
- Audio is sent to Sarvam for transcription. Sarvam’s service terms and retention practices apply to their processing; this project does not make claims on Sarvam’s behalf.
- Typed/transcribed text and translated text are stored in local browser storage as history, up to 100 records. They are not synced by this app. The History view can clear one record or all records.
- Family display names, language choices, relationship label, audio/text preference, text size, and MeaningGuard terms are also stored in local browser storage. They are not synced or access-controlled as a private family account.
- The backend does not log request bodies or conversation text. API credentials stay in server environment variables.
- Express uses Helmet, a configured CORS origin, per-route Zod validation, a 12 MB upload cap, MIME filtering and a 30 requests/minute/IP process-local rate limit.
- The current upload duration check is client-provided plus Sarvam’s endpoint enforcement; the server does not independently decode duration. This should be strengthened before a public production deployment.
- No user account, MongoDB history, deletion endpoint, or persistent audio store exists.

## User controls

Replay the original audio in the current session; edit recognized and translated text; replay/pause/download generated voice; delete local history in the History view; revoke mic permission in the browser. Clearing browser storage also removes all local history.
