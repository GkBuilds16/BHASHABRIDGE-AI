# Evaluation audio attribution

The ten short WAV clips in this directory are included solely as an initial ASR evaluation seed. Preserve these attributions and license terms when redistributing.

- **Nine Google FLEURS validation clips:** dataset `google/fleurs` revision `70bb2e84b976b7e960aa89f1c648e09c59f894dd`, validation split, row IDs are in [`../cases.jsonl`](../cases.jsonl). Language configurations: Telugu, Hindi, Tamil, Kannada, Gujarati, Punjabi, Oriya (mapped to Sarvam REST `od-IN`), Nepali and English. Source: [Google FLEURS dataset card](https://huggingface.co/datasets/google/fleurs), licensed CC BY 4.0. The row-provided transcript is used as the reference.
- **One Malayalam clip:** `female_mlf_01130_00280741297.wav`, test split from [Malayalam Speech Dataset (VibeVoice)](https://huggingface.co/datasets/ArjunJ/malayalam_speech) revision `0815324ba34135e24305f77d7a76bcec971466b2`, by the dataset publisher ArjunJ, licensed CC BY-SA 4.0. Its source metadata says it was processed from OpenSLR IDs 63 and 64. The dataset-provided segment text is used as the reference.

The accompanying transcripts are source-provided references. BashaBridge has not independently verified each clip against its label. These are read-speech examples and do not cover traffic/restaurant noise, code switching, accents, long utterances, or all safety-critical entities. Do not describe this seed as a representative conversation benchmark.
