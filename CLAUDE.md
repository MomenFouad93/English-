# Say Again: notes for the next session
Owner: Momen (iPhone 14 Pro Max, iOS 26). Live: https://momenfouad93.github.io/English-/ (branch `gh-pages`). Continue from here, do not rebuild.

## Decisions and why
- Drive mode is recorded audio only, one long MP3 stitched in the browser, so it plays with the phone locked. Steering-wheel previous = say again, next = skip (Media Session).
- No speech recognition while driving: iOS bug WebKit 321436 (recognition hangs silently on 26.6 and later) and AAA research on voice-system distraction. Recognition is only in Speak, with a watchdog that falls back to record and compare.
- Memory: `E.grade` (checked by the user) and `E.driveMark` (drive only, never above level 3, never moves a phrase that is not due).
- Clips are CBR 48k mono 24 kHz MP3 with no bit reservoir and no Xing header. Do not change this: stitching joins frames byte by byte.
- Own phrases use the phone voice (screen on). To give them recorded voices, add them to a pack in `content/packs`.

## Update steps
1. Content change: edit `content/`, run `python3 tools/clips.py`, push main. GitHub Actions records only new clips and commits `audio/`. Pull before the next push, otherwise the next run records everything again.
2. Read `audio/report.json` (speech-to-text check) for clips with low `r`.
3. `node test/engine.test.js`; `python3 tools/build.py`; `python3 test/e2e.py`.
4. Push `dist/` to `gh-pages`. Installed copies compare `version.json` when opened and reload by themselves.

## Not verified on a real iPhone
Locked-screen playback, steering-wheel buttons, speech recognition, microphone recording.
