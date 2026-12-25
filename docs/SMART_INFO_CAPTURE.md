# Smart Info Capture

Smart Info Capture is part of Traveller Mode. It suggests useful snippets from each conversation turn and requires a person to review each snippet before it enters the Saved Information collection.

## Review flow

1. Complete a conversation turn. The app checks the current original transcript and its translation for explicit text patterns.
2. Review the suggested category and exact matched text. The review card shows Saaras's machine transcript, the current editable transcript, the relevant translation, and the matched evidence.
3. Edit the value or category, then confirm and save. Rejecting a suggestion hides that suggestion for the turn.
4. Open Saved Information to filter by category, edit or copy an item, delete it, or jump back to its originating turn.

Only confirmed suggestions appear in the saved collection. Saved items retain the extracted value/category even when the user edits the confirmed value/category. They also retain the machine transcript, current transcript, machine translation, current translation, session ID and turn ID.

## Extraction behavior and limits

Extraction is deterministic local regular-expression matching. It does not call Sarvam, another model, or any external service. It scans the original transcript and the displayed translation for literal currency amounts, date/time strings, contact-labeled/country-code phone numbers, destination/address cues, transport terms, direction/landmark cues and instruction words. If no supported pattern matches, it can suggest the exact turn text as “Other useful information.”

Every suggestion is marked as needing review; no numeric confidence score is claimed. Dates and times include an explicit reminder to confirm which event they refer to. The app does not convert currencies, infer a destination from a route, label an ambiguous time as departure/arrival, fill missing details, or silently normalize values. An explicit user confirmation is required to save.

Patterns are English-oriented and can miss or misclassify text, especially in non-English transcripts. When the displayed English translation contains a clear phrase, it may be matched there; a translation mistake can still produce a bad suggestion. Addresses, destinations and directions are especially context-sensitive. Review the cited snippets and source turn before relying on anything. A user's confirmation is a local review action, not independent verification of truth.

## Local storage and deletion

Confirmed items and rejected suggestion IDs are stored in browser local storage under `bashabridge-info-capture`. They are not sent to the backend or synchronized. Individual items can be deleted; the “Delete all saved information” action asks for confirmation. Conversation and saved information remain visible to anyone with access to the same unlocked browser profile. Browser storage is not encrypted by BashaBridge.

The record is bounded to 100 saved items and 2,000 rejected IDs. Capture suggestions are skipped for turns whose transcript or translation exceeds 5,000 characters; malformed or oversized stored records are ignored when loading. No audio is stored by this feature.
