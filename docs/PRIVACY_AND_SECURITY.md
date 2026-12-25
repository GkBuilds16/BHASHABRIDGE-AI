# Privacy and security

See [`PRIVACY.md`](../PRIVACY.md) for credential handling, audio lifecycle, local history, upload controls, rate limits and current limits. There is no account system, shared-family authorization, encryption-at-rest claim or E2E encryption claim.

Family names, language preferences, message text and MeaningGuard terms are local browser data. Anyone with access to the same unlocked browser profile may be able to view them.

Smart Info Capture suggestions are calculated in the browser from conversation text. Confirmed items and rejected suggestion IDs are stored in `bashabridge-info-capture` local storage. They are not sent to an additional service or synced. The user can delete individual saved items or confirm deletion of all saved information. Audio is not part of this store.

## Languages Around You location behavior

Location is not requested until the user selects the location button. After browser permission, the coordinates provided by the browser are sent once to the configurable reverse-geocoder (OpenStreetMap Nominatim by default) at state-level resolution. They are not sent to Sarvam and are never stored by BashaBridge. The detected state and manually entered district/place values are transient component state and are cleared on reload. There is no watch, history, or automatic retry. Manual state selection works when permission is denied or location is unavailable. See [`REGIONAL_LANGUAGE_DISCOVERY.md`](REGIONAL_LANGUAGE_DISCOVERY.md) for data, service policy and deployment limits.
