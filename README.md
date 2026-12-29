# Say Again
Spoken English for work. Listen, say it, remember it. Works offline, plays with the phone locked, no account.

Live: https://momenfouad93.github.io/English-/

- `content/` phrases, conversations, sound pairs, talk questions (see `content/SPEC.md`)
- `src/` the app, `tools/build.py` builds it into `dist/`
- `tools/tts.py` records the voices (Kokoro-82M, Apache 2.0) in GitHub Actions whenever `content/` changes, then checks them with speech-to-text (`audio/report.json`)
- Test: `node test/engine.test.js`, then `python3 test/fake_audio.py /tmp/fake && python3 tools/build.py --audio /tmp/fake && python3 test/e2e.py`
- Publish: `python3 tools/build.py`, then push `dist/` to the `gh-pages` branch
