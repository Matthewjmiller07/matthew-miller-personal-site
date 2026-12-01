"""Torah-English transcription at a small fraction of Sofer.ai's price.

    python3 transcribe.py AUDIO_URL_OR_FILE [--speaker weiss|fuerst] [--fast|--best] [-o out.md]

Pipeline (tuned on the benchmark in this folder, see README.md):
  1. Split the shiur at natural pauses into ~5-minute chunks (timestamps stay in original time).
  2. Per chunk, drop long silences and speed up 1.25x (--fast, the default): Gemini bills about
     32 tokens per second of audio, so this cuts the dominant cost by about a quarter for a
     ~1-point accuracy loss. --best skips this step.
  3. Transcribe every chunk in parallel with Gemini 3 Flash on Replicate, using the Torah-English
     house-style prompt in prompts.py.
  4. Omission guard: Gemini occasionally skips a passage. A chunk whose words-per-minute falls far
     below the shiur's median is re-run once, keeping the longer result.
Auth: REPLICATE_API_TOKEN (or the session proxy).
"""
import argparse, json, pathlib, re, statistics, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor

import replicate_api as R
import prompts as P

MODEL = "google/gemini-3-flash"
CHUNK = 300
FAST_FILTER = "silenceremove=stop_periods=-1:stop_duration=0.4:stop_threshold=-38dB,atempo=1.25"
# Cost model (USD per 1M tokens, Gemini 3 Flash list price): audio in, text out.
PRICE_AUDIO_IN, PRICE_OUT, AUDIO_TOK_PER_SEC = 1.00, 3.00, 32

def sh(*a): return subprocess.run(a, capture_output=True, text=True, check=True)

def duration(path):
    return float(sh("ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)).stdout)

def cut_points(path, total):
    """Chunk boundaries near every CHUNK seconds, snapped to the middle of a pause."""
    err = subprocess.run(["ffmpeg", "-nostdin", "-i", str(path), "-af", "silencedetect=n=-35dB:d=0.3",
                          "-f", "null", "-"], capture_output=True, text=True).stderr
    starts = [float(x) for x in re.findall(r"silence_start: ([\d.]+)", err)]
    ends = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", err)]
    mids = [(s + e) / 2 for s, e in zip(starts, ends)]
    cuts, t = [0.0], CHUNK
    while t < total - 60:
        near = [m for m in mids if abs(m - t) < 45]
        cuts.append(min(near, key=lambda m: abs(m - t)) if near else t)
        t = cuts[-1] + CHUNK
    return cuts + [total]

def gemini(path, speaker):
    p = R.run(MODEL, {"audio": R.data_url(path), "prompt": P.gemini_prompt(speaker),
                      "system_instruction": P.GEMINI_SYSTEM, "temperature": 0,
                      "thinking_level": "low", "max_output_tokens": 16000})
    out = p["output"]
    text = "".join(out) if isinstance(out, list) else out
    return re.sub(r"\*([^*\n]+)\*", r"<i>\1</i>", text).strip()   # occasional markdown italics

def fmt(t): return f"{int(t // 3600):02d}:{int(t % 3600 // 60):02d}:{int(t % 60):02d}"

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("audio"); ap.add_argument("--speaker"); ap.add_argument("-o", "--out")
    ap.add_argument("--best", action="store_true", help="no speed-up/silence trim (~20%% dearer, ~1pt better)")
    ap.add_argument("--fast", action="store_true", help="default")
    a = ap.parse_args()
    tmp = pathlib.Path(tempfile.mkdtemp(prefix="torah-asr-"))
    src = tmp / "src"
    if re.match(r"https?://", a.audio):
        sh("curl", "-sSfL", "-o", str(src), a.audio)
    else:
        src = pathlib.Path(a.audio)
    wav = tmp / "audio.mp3"
    sh("ffmpeg", "-nostdin", "-y", "-i", str(src), "-ac", "1", "-ar", "16000", "-b:a", "48k", str(wav))
    total = duration(wav)
    cuts = cut_points(wav, total)
    chunks = []
    for i, (s, e) in enumerate(zip(cuts, cuts[1:])):
        c = tmp / f"c{i:03d}.mp3"
        args = ["ffmpeg", "-nostdin", "-y", "-ss", str(s), "-t", str(e - s), "-i", str(wav)]
        if not a.best: args += ["-af", FAST_FILTER]
        sh(*args, "-ac", "1", "-ar", "16000", "-b:a", "32k", str(c))
        chunks.append({"start": s, "end": e, "path": c, "billed_secs": duration(c)})
    print(f"{fmt(total)} of audio -> {len(chunks)} chunks", file=sys.stderr)

    with ThreadPoolExecutor(8) as ex:
        for ch, text in zip(chunks, ex.map(lambda ch: gemini(ch["path"], a.speaker), chunks)):
            ch["text"] = text
    # Omission guard
    wpm = lambda ch: len(ch["text"].split()) / max(1, (ch["end"] - ch["start"]) / 60)
    med = statistics.median(wpm(ch) for ch in chunks)
    for ch in chunks:
        if ch["end"] - ch["start"] > 60 and wpm(ch) < 0.75 * med:
            retry = gemini(ch["path"], a.speaker)
            print(f"retry chunk @{fmt(ch['start'])}: {len(ch['text'].split())} -> {len(retry.split())} words", file=sys.stderr)
            if len(retry.split()) > len(ch["text"].split()): ch["text"] = retry
            ch["billed_secs"] *= 2

    audio_tok = sum(ch["billed_secs"] for ch in chunks) * AUDIO_TOK_PER_SEC
    out_tok = sum(len(ch["text"]) for ch in chunks) / 4
    cost = audio_tok / 1e6 * PRICE_AUDIO_IN + out_tok / 1e6 * PRICE_OUT
    md = "\n\n".join(f"[{fmt(ch['start'])}] {ch['text']}" for ch in chunks) + "\n"
    if a.out: pathlib.Path(a.out).write_text(md)
    else: print(md)
    print(f"est. cost ${cost:.3f} (${cost / total * 3600:.3f}/audio hour); Sofer v1 at $1.50/hr: ${total / 3600 * 1.5:.3f}",
          file=sys.stderr)

if __name__ == "__main__":
    main()
