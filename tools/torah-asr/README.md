# torah-asr: Torah-English transcription at about 1/11 of Sofer.ai's price

A transcription pipeline for shiurim: English mixed with Hebrew, Aramaic and Yiddish, with Ashkenazi
and Yeshivish pronunciation. It writes Sofer.ai's house style: English verbatim, every Hebrew word in
transliteration inside `<i>…</i>`, and citations spelled out (`siman tav-tzadi-vav`).

```bash
python3 transcribe.py "<audio url or file>" --speaker fuerst -o shiur.md   # --best: no speed-up, ~20% dearer
```

## How it works
Gemini 3 Flash (on Replicate) with a Torah-English house-style system prompt (`prompts.py`). The audio
is split at pauses into roughly 5-minute chunks, transcribed in parallel, and checked for omissions.
Each chunk has its long silences removed and is sped up 1.25x first, because Gemini bills by
audio-seconds. `transcribe.py` documents each step.

## Benchmark
12 five-minute clips from TorahAnytime: 6 Rav Asher Weiss and 6 Dayan Shmuel Fuerst, including
three Yom Tov Sheni shiurim. Half were used to tune the setup (dev) and half were held out (test).
The reference is **Sofer.ai v1** on the same clips (`sofer_ref.py`). The numbers are therefore
*disagreement with Sofer*, which includes Sofer's own mistakes, not error against a human transcript.

- **fWER** is word error rate after folding transliteration spelling (Shabbos = Shabbat,
  l'chatchilah = lechatchilah). Sofer itself switches between spellings, so this is the fair measure.
- **HebAcc** is the share of Sofer's Hebrew/Aramaic/Yiddish words that the candidate also got.

Held-out **test** set (`results/scores-test.json`):

| candidate | WER | fWER | HebAcc | Weiss fWER | Fuerst fWER | est. $/audio hr |
|---|---|---|---|---|---|---|
| **Gemini 3 Flash** (`--best`) | 16.0% | **10.7%** | **87.6%** | 5.8% | 14.4% | ~0.17 |
| **Gemini 3 Flash, trim + 1.25x** (default) | 17.2% | 11.8% | 84.9% | 6.5% | 15.7% | **~0.14** |
| Gemini 3.5 Flash | 17.8% | 11.6% | 83.9% | 7.0% | 15.1% | — |
| WhisperX large-v3 + Torah prompt | 34.3% | 28.3% | 46.0% | 29.6% | 27.4% | ~0.06 |
| WhisperX large-v3 | 37.7% | 33.4% | 28.3% | 34.8% | 32.3% | ~0.06 |
| Sofer.ai v1 (reference) | 0 | 0 | 100% | | | ~1.50 (charged on this account) |

The dev set (`results/scores-dev.json`) gives the same ranking. It also covers openai/whisper and
incredibly-fast-whisper (48% fWER), and audio sped up 1.5x (about 2 points worse than 1.25x).

What shows up when you read the differences against Sofer:
- Most of the remaining gap is small English function words (the/a, he/he's) and the two systems
  splitting words differently.
- Real misses are rare Hebrew phrases (`kinyan hoda'ah` heard as "odaita"), and occasionally
  Gemini translates a Hebrew phrase into English instead of transliterating it.
- Gemini can drop a passage. The omission guard re-runs any chunk whose words-per-minute is far
  below the shiur's median.
- Run-to-run noise is about ±1.5 fWER points, so prompt tweaks smaller than that aren't measurable
  on 6 clips. A "v2" prompt with an anti-paraphrase rule and a term list was not a measurable improvement.

Cost estimate: Gemini 3 Flash list price ($1/M audio-input tokens at 32 tokens per second, $3/M
output tokens). One hour of shiur is about 85k audio tokens after trimming and speed-up, plus about
17k output tokens, so about $0.14. Sending the same calls to Google's Batch API directly (50% off)
would bring it to about $0.07/hr.

## Files
- `fetch_clips.py`: builds the 12-clip benchmark from TorahAnytime.
- `sofer_ref.py`: Sofer reference transcripts. It keeps a job ledger so no clip is paid for twice.
- `bench.py`, `score.py`: run candidates on Replicate and score them.
- `transcribe.py`: the production pipeline.
- `results/sample-fuerst-291211.md`: a full 56-minute Dayan Fuerst Yom Tov Sheni shiur run through it.
