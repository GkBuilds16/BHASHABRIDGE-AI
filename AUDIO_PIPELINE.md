# Audio pipeline

## Current capture path

1. A person explicitly taps the mic button.
2. The browser requests `getUserMedia` with echo cancellation and automatic gain control when exposed by `getSupportedConstraints()`. The `Browser noise suppression` setting requests the browser’s `noiseSuppression` constraint when supported. `Standard` disables that request. The browser/device controls the actual implementation.
3. `MediaRecorder` captures a supported WebM or MP4 format. A user can stop and replay the original recording or upload a file.
4. The browser decodes audio and measures RMS level, clipped sample fraction, and near-silent sample fraction. Warnings describe these measurements, not speech probability, SNR, or word accuracy.
5. The app sends one clip to the backend. Saaras v4 REST supports at most 30 seconds. Upload requests are capped at 12 MB.
6. The original clip remains available in browser memory for replay during the current page session. BhashaBridge does not persist the audio.

## Explicit limitations

There is no sample-rate gate, SNR estimate, VAD segmentation, AudioWorklet pipeline, RNNoise, DeepFilterNet, server enhancement, or enhanced-audio retry. Strong enhancement is shown as unavailable. Competing speakers and overlap are not separated. The interface asks people to take turns.

Noise suppression can remove soft speech as well as noise. Compare Standard and Browser noise suppression on the same licensed reference clips before making quality claims. Do not interpret audio signal metrics as provider confidence.

## Next measurement step

Use the same manually verified clips and compare original capture with browser suppression on the target browsers/devices. Track WER, CER, proper-name and number preservation, failure rate, latency, and user-perceived intelligibility. Keep source audio and permission records in the evaluation workflow, not production conversation storage.
