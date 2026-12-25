# Sarvam AI Year-End Hackathon checklist

Status as of 2026-12-25. Official links: [event homepage](https://sarvam-year-end-hackathon.vercel.app/), [official Sarvam event page and FAQ](https://www.sarvam.ai/year-end-hackathon), [Sarvam docs](https://docs.sarvam.ai/), [Sarvam build-with-AI instructions](https://docs.sarvam.ai/api/developer-tools/build-with-ai.md).

## Official requirements and track

- [x] Hackathon requires at least one Sarvam AI product.
- [x] Main track selected in this project: **Call Family More**. Final submission must select one main track.
- [x] Public-repository and daily-commit requirements documented. This local repo is not yet verified public and has no meaningful commit history.
- [x] Official scoring recorded: leaderboard 10%, judges’ review 90%.
- [x] Official leaderboard point categories recorded: progress up to 25; Sarvam products up to 30 (10 each, max 3); build streak up to 15 (3/day, max 5); social up to 20 (10/post, max 2); community up to 10 (5 recognition, max 2).
- [x] Official page says submissions close Dec 30; submission details are shared on Discord before the deadline. No final submission form or format is assumed here.
- [ ] Confirm participant registration / leaderboard listing and chosen track with organizer instructions.
- [ ] Check Discord for the final submission process and any announcement updates before submitting.

## Product and Sarvam evidence

- [x] Backend source includes official SDK calls for Saaras v4, Mayura, Sarvam-Translate, and Bulbul v4 Flash.
- [x] SDK version resolved from npm and installed: 1.1.25.
- [x] Sarvam Agent Skills installed; Saaras and Bulbul skills read.
- [x] Provider capability matrix and endpoint-specific Odia note documented.
- [ ] Set a valid server-side `SARVAM_API_KEY` and verify transcription, translation, TTS, response formats, and billing with authorized samples.
- [ ] Capture sanitized API evidence and short demonstration only after real calls work; never capture keys or private conversations.
- [ ] Public GitHub scan can only verify source calls after the repository is public.

## Progress update checklist

- [ ] After a working core flow, send a truthful leaderboard update using the registered email.
- [ ] Update again when the demo is deployable and when the final submission is ready.
- [ ] State only product calls and features that actually work at the time of the update.

## Daily commit checklist

- [ ] Keep the repository public.
- [ ] Make one meaningful, reviewable commit on each build day (the official build streak counts up to five days).
- [ ] Never manufacture commits or add a key, audio recording, or personal conversation to Git.
- [ ] Add a dated entry to [`docs/BUILD_LOG.md`](docs/BUILD_LOG.md).

## Social post checklist

- [ ] Review a draft in [`SOCIAL_POST_DRAFTS.md`](SOCIAL_POST_DRAFTS.md).
- [ ] Post manually on an allowed channel and tag @SarvamAI and @SarvamForDevs as required by the event site.
- [ ] Add each actual post URL through the official form using the registered email.
- [ ] Do not claim deployment, accuracy, or API success without evidence.

## Product feedback

- [ ] If real testing reveals a Sarvam product issue or useful improvement, send detailed feedback through the official feedback form.
- [ ] Community credit is organizer-recognized; do not assume feedback automatically earns it.

## Final submission checklist

- [ ] Read the latest Discord instructions; official FAQ says details will be shared there before Dec 30.
- [ ] Verify public repo and meaningful commit history.
- [ ] Verify a working demo link or demo video; the official progress-stage description names README setup plus a working link or demo video.
- [ ] README setup steps and product evidence match the deployed build.
- [ ] Select the single main track **Call Family More**.
- [ ] Disclose known limitations and measured evaluation results only.
- [ ] Submit using the official instructions before the deadline.

## Current checklist status

The FamilyBridge home, profile, two-way message, voice-to-translation flow, MeaningGuard review aid, tests, and documentation are implemented locally. No API key was available, no live Sarvam call was made, no accuracy evaluation was run, and no deployment, social post, leaderboard update, or final submission has occurred. A GitHub `origin` URL is configured, but remote refs could not be read without credentials; authenticated Git access is needed to publish.
