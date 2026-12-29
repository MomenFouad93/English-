---
license: apache-2.0
language:
  - arz
  - en
pipeline_tag: text-to-speech
library_name: pytorch
datasets:
  - oddadmix/tiny-voca-egyptian-code-switching-dataset
tags:
  - egyptian-arabic
  - code-switching
  - text-to-speech
  - tts
  - tiny-voca
  - tiny-voca-neural
  - neural-vocoder
  - multi-speaker
  - cpu
  - trained-from-scratch
---

# tiny-voca-neural-egyptian-code-switching

A **5.73M-parameter** text-to-speech model for Egyptian Arabic with English words mixed in, the way people in Egypt talk about work,
technology and daily life ("الـ meeting بتاع الـ team هيبقى على Zoom"). Two voices, **female** (`arzcs_female`) and **male** (`arzcs_male`).
It is the Egyptian model of the **tiny-voca-neural** architecture: the tiny-voca acoustic model with its hand-built source-filter
synthesizer replaced by a small **neural sound generator**, which removes most of the buzzy, robotic sound. Trained from scratch, with no
pretrained weights, on [oddadmix/tiny-voca-egyptian-code-switching-dataset](https://huggingface.co/datasets/oddadmix/tiny-voca-egyptian-code-switching-dataset) (121 h after alignment checks, synthetic speech; about 80% of the
texts mix in English). About **92× real time on one CPU thread**.

[Demo](https://huggingface.co/spaces/oddadmix/tiny-voca-neural-egyptian-code-switching) · Same acoustic model with the original synthesizer: [oddadmix/tiny-voca-egyptian-code-switching](https://huggingface.co/oddadmix/tiny-voca-egyptian-code-switching) ·
English model of the same architecture: [oddadmix/tiny-voca-neural-english](https://huggingface.co/oddadmix/tiny-voca-neural-english)

> **Based on [tiny-voca](https://huggingface.co/n4ze3m/tiny-voca) by Muhammed Nazeem ([@n4ze3m](https://huggingface.co/n4ze3m)).**
> The acoustic model, training code ([github.com/n4ze3m/tiny-voca](https://github.com/n4ze3m/tiny-voca)) and English phonemizer
> ([dizione](https://github.com/n4ze3m/dizione)) are tiny-voca's, Apache-2.0. No tiny-voca weights were reused.

## Samples

| Text | female | male |
|---|---|---|
| أهلا بيك! الـ order بتاعك اتأكد، وهتوصلك رسالة على WhatsApp فيها الـ tracking number. | [▶](samples/arzcs_female_1.wav) | [▶](samples/arzcs_male_1.wav) |
| الـ meeting بتاع الـ team هيبقى بكرة الساعة عشرة على Zoom، فمتنساش تراجع الـ slides قبله. | [▶](samples/arzcs_female_2.wav) | [▶](samples/arzcs_male_2.wav) |
| دربنا الـ model على GPU واحد، والنتايج على الـ validation set كانت ممتازة. | [▶](samples/arzcs_female_3.wav) | [▶](samples/arzcs_male_3.wav) |
| صباح الخير يا جماعة، الجو النهارده حر شوية، والحرارة هتنزل بالليل مع شوية هوا خفيف. | [▶](samples/arzcs_female_4.wav) | [▶](samples/arzcs_male_4.wav) |

## The tiny-voca-neural architecture

```
text ─ arz_frontend + espeak-ng (arz) / dizione ─▶ encoder ─▶ durations ─▶ prosody (pitch, voicing, energy) ─▶ acoustic decoder ─┐
                                                                                                                                │
  tiny-voca (before):     pulse train at the predicted pitch + noise ─▶ cepstral filter ─▶ wave  (26k params)
  tiny-voca-neural (new): mel head (80 bands) ─▶ 4 ConvNeXt blocks ─▶ magnitude + phase ─▶ inverse STFT ─▶ wave  (1.2M params)
```

| | Parameters | Share |
|---|---|---|
| Encoder, durations, prosody, acoustic decoder | 4,512,965 | 78.7% |
| Mel head | 15,440 | 0.3% |
| Neural generator | 1,202,754 | 21.0% |
| **Total** | **5,731,159 (23 MB)** | |

Training: the acoustic model is the one in [oddadmix/tiny-voca-egyptian-code-switching](https://huggingface.co/oddadmix/tiny-voca-egyptian-code-switching) (200k steps, durations calibrated on the validation set),
with its auxiliary mel head kept. The generator (a small Vocos-style network) started from the English tiny-voca-neural generator, trained
100k steps on the real mel spectrograms of the Egyptian data with multi-period and multi-resolution spectrogram discriminators, then 50k
steps on the acoustic model's own mel-head output (recorded durations and prosody, so it lines up with the real audio).

## Input

- Egyptian Arabic in Arabic script without vowel marks, English in Latin script, in the same sentence.
- The Arabic article on an English word is written `الـ` with a tatweel: `الـ meeting`, `بالـ email`, `للـ team`, `والـ app`, `عالـ laptop`.
  It is pronounced the Egyptian way (il-), including assimilation before English sun sounds (`الـ team` → it-team).
- Numbers are read in Egyptian Arabic, except right after an English word (`iPhone 15`, `GPT 4`).

## Front end

- **Egyptian Arabic runs:** `arz_frontend` (text normalization, Egyptian lexicon, homographs, masculine/feminine address) driving a fork of
  espeak-ng with a Cairene voice `arz`. It adds the vowels, gemination and stress.
- **English runs:** [dizione](https://github.com/n4ze3m/dizione) (Apache-2.0), the tiny-voca English phonemizer.
- One 84-symbol inventory: Egyptian phonemes plus English phonemes, shared IPA symbols counted once.

## Evaluation

Speech from the model was transcribed with [Jais-ASR](https://huggingface.co/IFM/Jais-ASR) (Egyptian dialect setting, code-switching
mode so English words come back in Latin script) and compared with the text. The held-out texts were never seen in training.
"Source-filter" is the same acoustic model with the original synthesizer ([oddadmix/tiny-voca-egyptian-code-switching](https://huggingface.co/oddadmix/tiny-voca-egyptian-code-switching)); "recordings" is the
training-voice audio of the same texts, transcribed the same way. **Phone error** compares transcript and text after both are turned into
phonemes and folded into accent-neutral classes, so a correctly spoken word in a different spelling is not counted as wrong.
**English words heard** is the share of the text's English words that the transcript contains.

| | voice | word error | source-filter | recordings | phone error | source-filter | recordings | English words heard | source-filter | recordings |
|---|---|---|---|---|---|---|---|---|---|---|
| test (50 per voice) | male | **11.8%** | 10.9% | 11.3% | **0.047** | 0.044 | 0.045 | **82.6%** | 89.7% | 82.1% |
| test (50 per voice) | female | **11.8%** | 12.2% | 12.2% | **0.040** | 0.045 | 0.045 | **79.4%** | 82.9% | 77.7% |
| validation (50 per voice) | male | **12.2%** | 12.8% | 11.7% | **0.041** | 0.043 | 0.040 | **72.8%** | 71.0% | 75.8% |
| validation (50 per voice) | female | **11.3%** | 11.3% | 10.9% | **0.038** | 0.038 | 0.039 | **78.5%** | 81.4% | 76.4% |

8 new code-switched sentences written for the evaluation, dense with English: male: word error 15.4% (source-filter 15.4%), English words heard 80.0% (80.0%); female: word error 10.8% (source-filter 13.2%), English words heard 75.2% (75.2%).

## Files

- `tiny-voca-neural-egyptian-code-switching.pt`: the checkpoint (weights, config, front-end fingerprint, duration calibration, generator config).
- `code/tiny_voca_neural.py`: the neural generator and the loader. `code/tiny_voca/`: tiny-voca inference code and front end.
  `code/arz_frontend/`: Egyptian text normalization and G2P. `code/dizione/` and `phonemizer/`: the English phonemizer and its data
  (CMUdict license in `phonemizer/LICENSE.cmudict`).
- `espeak-ng-arz.tar.gz`: source of the espeak-ng fork with the Cairene voice `arz` (GPL-3.0, like espeak-ng). A stock espeak-ng will not work.
- `samples/`: the texts above in both voices (`texts.txt`).

## Use

Build the Egyptian phonemizer once:

```bash
hf download oddadmix/tiny-voca-neural-egyptian-code-switching --local-dir tiny-voca-neural-egyptian-code-switching && cd tiny-voca-neural-egyptian-code-switching
mkdir espeak-arz && tar xzf espeak-ng-arz.tar.gz -C espeak-arz && cd espeak-arz
cmake -B build -DCMAKE_BUILD_TYPE=Release -DUSE_LIBPCAUDIO=OFF -DUSE_LIBSONIC=OFF -DUSE_MBROLA=OFF && cmake --build build -j8
export ARZ_ESPEAK_ROOT=$PWD/build && cd ..
pip install torch numpy soundfile
```

```python
import os, sys, soundfile as sf
os.environ["DIZIONE_DATA"] = "phonemizer"   # before importing
sys.path.insert(0, "code")
import tiny_voca_neural as tvn

model = tvn.load("tiny-voca-neural-egyptian-code-switching.pt")
audio = tvn.speak(model, "الـ meeting بتاع الـ team هيبقى بكرة على Zoom، فمتنساش تراجع الـ slides.", "arzcs_female")  # or "arzcs_male"
sf.write("out.wav", audio, 24000)
```

`tvn.speak` reads text of any length sentence by sentence and takes `speed` (1.0 = normal). For more control use
`tiny_voca.infer.speak_text(model, text, voice, speed=..., pitch_range=...)`; pitch shifting is not supported by the neural generator
(it takes pitch from the predicted mel spectrogram). An ONNX export is not included yet.

## Limitations

- English is spoken with an Egyptian accent, as in the training voices; long all-English sentences are outside what it was trained on.
- Short English words right after the article (for example `الـ app`) are sometimes heard as an Arabic word.
- Pauses run long on some texts: on the validation set 1.17× the recordings for the male voice and
  1.33× for the female voice.
- The Egyptian front end resolves most, not all, ambiguous undiacritized words (for example مية: water or hundred).
- PyTorch only for now (no ONNX).
- All voices are synthetic; please tell listeners when audio they hear was generated.

## License

Apache-2.0 for the weights and the Python code. The bundled espeak-ng fork source is GPL-3.0.

## Credits

- **Architecture, training code and English phonemizer:** [tiny-voca](https://huggingface.co/n4ze3m/tiny-voca) and
  [dizione](https://github.com/n4ze3m/dizione) by Muhammed Nazeem ([@n4ze3m](https://huggingface.co/n4ze3m)), Apache-2.0.
- **Generator design:** after [Vocos](https://github.com/gemelo-ai/vocos) (ConvNeXt backbone + inverse-STFT head); our own small implementation and weights.
- **Egyptian phonemizer:** a fork of [espeak-ng](https://github.com/espeak-ng/espeak-ng) (GPL-3.0) with a Cairene voice.
- **Evaluation ASR:** [Jais-ASR](https://huggingface.co/IFM/Jais-ASR).
