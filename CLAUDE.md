# Say Again: notes for the next session
Owner: Momen (iPhone 14 Pro Max, iOS 26). Live: https://momenfouad93.github.io/English-/ (branch `gh-pages`). Continue from here, do not rebuild.

## Decisions and why
- Drive mode is recorded audio only, one long MP3 stitched in the browser, so it plays with the phone locked. Steering-wheel previous = say again, next = skip (Media Session).
- No speech recognition while driving: iOS bug WebKit 321436 (recognition hangs silently on 26.6 and later) and AAA research on voice-system distraction. Recognition is only in Speak, with a watchdog that falls back to record and compare.
- Memory: `E.grade` (checked by the user) and `E.driveMark` (drive only, never above level 3, never moves a phrase that is not due).
- Clips are CBR 48k mono 24 kHz MP3 with no bit reservoir and no Xing header. Do not change this: stitching joins frames byte by byte.
- Own phrases use the phone voice (screen on). To give them recorded voices, add them to a pack in `content/packs`.

## The course
- 8 levels x 5 lessons in `content/course/l1..l8.json` (format in `SPEC.md` there, checker `tools/course_check.py`). Engine: `lesson()` in `src/engine.js`. Learner speaks about half of the time (he asked to speak a lot).
- Exam: part one, 10 sentences from Arabic (8 needed, best kept); part two, a video of himself marked with 5 points (4 needed). Both open the next level. Videos live in IndexedDB `sa-video` on the phone only.
- Lesson sentences are items `crs-<lesson>-d<0..11>` in the memory system, with an Arabic cue.
- OPEN: the Arabic teacher has no recorded voice. Clips with voice `teacher` are skipped by `tools/tts.py`, and the app reads them with the phone's Arabic voice, so lessons need the screen on. When recordings with those clip ids are in `audio/`, `build.py` picks them up and lessons play locked without any app change. Candidate: oddadmix/tiny-voca-neural-egyptian-code-switching (Apache-2.0, synthetic voices). Fetching it needs Momen's approval; do not do it without.

## Update steps
1. Content change: edit `content/`, run `python3 tools/clips.py`, push main. GitHub Actions records only new clips and commits `audio/`.
2. Read `audio/report.json` (speech-to-text check) for clips with low `r`.
3. `node test/engine.test.js`; `python3 tools/build.py`; `python3 test/e2e.py`; `python3 test/e2e_course.py`.
4. `tools/publish.sh "message"` (pushes `dist/` to `gh-pages`). Installed copies compare `version.json` when opened and reload by themselves.

## Not verified on a real iPhone
Locked-screen playback, steering-wheel buttons, speech recognition, microphone recording.
