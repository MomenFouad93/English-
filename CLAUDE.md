# Say Again: notes for the next session
Owner: Momen (iPhone 14 Pro Max, iOS 26). Live: https://momenfouad93.github.io/English-/ (branch `gh-pages`). Continue from here, do not rebuild.

## Decisions and why
- Drive mode is recorded audio only, one long MP3 stitched in the browser, so it plays with the phone locked. Steering-wheel previous = say again, next = skip (Media Session).
- No speech recognition while driving: iOS bug WebKit 321436 (recognition hangs silently on 26.6 and later) and AAA research on voice-system distraction. Recognition is only in Speak, with a watchdog that falls back to record and compare.
- Memory: `E.grade` (checked by the user) and `E.driveMark` (drive only, never above level 3, never moves a phrase that is not due).
- Clips are CBR 48k mono 24 kHz MP3 with no bit reservoir and no Xing header. Do not change this: stitching joins frames byte by byte.
- Own phrases use the phone voice (screen on). To give them recorded voices, add them to a pack in `content/packs`.

- Security (2026-12-29): `tools/build.py` writes a policy with the hashes of the two scripts, so nothing else can run in the page. Keep it. A restored backup may hold free text only in `own` (`plain()` in `src/app.js`).
- Saved state (2026-12-30): `load()` keeps every good part of a damaged state (`mend()`), puts the raw text aside in localStorage `sa1-damaged`, and `tidy()` puts back values that would stop the app from opening. A new field in `S` that is checked by `sound()` needs nothing else.
- Speech recognition error `network` = no internet: said plainly, record and compare until the phone is online again (`srNet`). "Your voices are saved" appears only when all files are really in the cache.
- Test: `python3 test/e2e_safe.py`. Full check on 2026-12-30: all 551 screens on phone and laptop, every clip id against the files in all 8 voice pairs, update from the last published version, lock-screen handlers. No text was changed, so nothing has to be recorded again.

## The course
- 8 levels x 5 lessons in `content/course/l1..l8.json` (format in `SPEC.md` there, checker `tools/course_check.py`). Engine: `lesson()` in `src/engine.js`. Learner speaks about half of the time (he asked to speak a lot).
- Exam: part one, 10 sentences from Arabic (8 needed, best kept); part two, a video of himself marked with 5 points (4 needed). Both open the next level. Videos live in IndexedDB `sa-video` on the phone only.
- Lesson sentences are items `crs-<lesson>-d<0..11>` in the memory system, with an Arabic cue.
- The Arabic teacher is recorded by `tools/teacher.py` with oddadmix/tiny-voca-neural-egyptian-code-switching (Apache-2.0, synthetic voice, Momen approved on 2026-12-29). The package was read before use and is pinned by `tools/teacher-voice.sha256`; its job has read access only. Lessons play with the phone locked.
- All 40 lessons were reviewed by two instructor reviewers (2026-12-29).

## Time control (2026-12-29, he asked for it: 15 min, 30 min, 5 min with no mood)
- `lessonPart()` in `src/engine.js` cuts a lesson to 5/10/15/20/30/45 min, only at the start of a `teach` block. Place in `S.course.at[lesson]` = `{u block, n blocks, p share of time, s spoken turns}`, saved while playing (`keepPlace`).
- A lesson is done when its last block is reached and 60% of its turns were spoken, all pieces together (`s` is a set, so repeating does not count twice). It is marked at once, not at the end of the drive.
- `S.pend` = phrases heard in a drive that was closed; `settleHeard()` adds them at the next start.
- Left-over time after a lesson rotates by day: accent, conversation, shadowing. "Not in the mood" = `light()`, a different kind each time.
- Test: `python3 test/e2e_time.py`.

## Voices (2026-12-29, he asked to try man and woman, Egyptian and foreign)
- Teacher `tf`/`tm` (arzcs_female / arzcs_male, same pinned package). English voice he copies: `am` am_michael, `af` af_heart, `bm` bm_george, `bf` bf_emma. Settings `S.set.vt`, `S.set.ve`; defaults tf and am.
- `tools/clips.py`: `ar()` and `me()` record one clip per voice, id `<id>@<key>`, pack `<pack>.<key>` (default keeps the plain id). `build.py` puts defaults in `DATA.idx` and the others in `DATA.alt` as frame counts in the same order; `ix()` in `src/app.js` is the active map. Never read a clip from `DATA.idx` directly.
- Conversation partners, calls, ear game and talk answers keep fixed, different voices on purpose. Course partners never use one of the four voices he can choose.
- Workout a23 teaches the American r: no British recording, so British voices fall back to the American one.
- Phones download and keep only the chosen voices ("Save my voices" deletes the rest, never in the example).
- A change in the teaching text is recorded in every voice: about 6 times the clips. Same words in the same voice are recorded once (by hash).
- Test: `python3 test/e2e_voices.py`.

## Moving inside a drive, and Stories (2026-12-29)
- Drive: `cmd.seek` is the only way to jump (bar `seekBar`, the moving lane, list of parts, 10 seconds, lock screen `seekto`). A jump never counts as heard or spoken. Slower = `D.P.setRate`. `d.fin`: a lesson that was finished stays finished when he goes back.
- Stories: `content/reads/*.txt` (format in its README, checker `python3 tools/reads.py`), 7 topics x 5. Narrator and "You" use his chosen English voice; other people use fixed voices.
- Web texts: only free sources. Two are VOA's own public domain texts, shortened (work-4, fac-5); seven are US government reports retold in our own words with the link. Never copy articles from news or business sites.
- `after.read` = the text player `R` (one file, plays locked). Any other sound calls `R.halt()`, so the two never share the player.
- Phrases to keep are items `rdk-<text>-<0..4>` in the memory system (Arabic cue by the teacher). `S.read[id]` = done.
- Reviewed by one instructor reviewer and one QA reviewer (2026-12-29). Test: `python3 test/e2e_stories.py`.

## Accent and speed
- `content/accent.json`: 24 workouts for Egyptian speakers (spec `content/ACCENT-SPEC.md`, checker `tools/accent_check.py`). Rhythm and stress first, then sounds.
- `src/voice.js` (VX) measures on the phone: speed, silences, time to start, and rhythm and tune against the model (DTW on mel bands). It does not judge single sounds; never claim it does. Calibrated 2026-12-29 on two voices saying the same sentences: same sentence loudness match 0.86, other sentence 0.48.
- `S.flu` holds the history: `test` (45 s), `video`, `fast` (time to start).
- Trimming must keep quiet first sounds (F, TH, S, P): threshold 0.3% in `tools/audio_io.py`. A higher one made "fix" sound like "vix".

## Update steps
1. Content change: edit `content/`, run `python3 tools/clips.py`, push main. GitHub Actions records only new clips and commits `audio/`.
2. Read `audio/report.json` (speech-to-text check) for clips with low `r`.
3. `node test/engine.test.js`; `python3 tools/build.py`; `python3 test/e2e.py`; `python3 test/e2e_course.py`; `python3 test/e2e_accent.py [mic.wav]`; `python3 test/e2e_time.py`; `python3 test/e2e_voices.py`; `python3 test/e2e_stories.py`; `python3 test/e2e_safe.py`.
4. `tools/publish.sh "message"` (pushes `dist/` to `gh-pages`). Installed copies compare `version.json` when opened and reload by themselves.

## Not verified on a real iPhone
Locked-screen playback, steering-wheel buttons, speech recognition, microphone recording and its measurements, video.
