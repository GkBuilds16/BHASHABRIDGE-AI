# Privacy and security

See [`PRIVACY.md`](../PRIVACY.md) for credential handling, audio lifecycle, local history, upload controls, rate limits and current limits. There is no account system, shared-family authorization, encryption-at-rest claim or E2E encryption claim.

Family names, language preferences, message text and MeaningGuard terms are local browser data. Anyone with access to the same unlocked browser profile may be able to view them.

Smart Info Capture suggestions are calculated in the browser from conversation text. Confirmed items and rejected suggestion IDs are stored in `bashabridge-info-capture` local storage. They are not sent to an additional service or synced. The user can delete individual saved items or confirm deletion of all saved information. Audio is not part of this store.
