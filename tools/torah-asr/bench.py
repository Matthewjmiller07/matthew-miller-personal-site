"""Run transcription candidates on the benchmark clips via Replicate.

Usage: python3 bench.py WORKDIR CANDIDATE[,CANDIDATE...] [dev|test|all] [clip-substring]
Writes WORKDIR/out/<candidate>/<clip>.json with text, predict_time and cost estimate.
"""
import json, pathlib, subprocess, sys, time
from concurrent.futures import ThreadPoolExecutor

import replicate_api as R
import prompts as P

WHISPER = "openai/whisper:8099696689d249cf8b122d833c36ac3f75505c666a395ca40ef26f68e7d3d16e"
WHISPERX = "victor-upmeet/whisperx:655845d6190ef70573c669245f245892cd039df4b880a1e3a65852c09252f5cc"
IFW = "vaibhavs10/incredibly-fast-whisper:c6433aab18b7318bbae316495f1a097fc067deef7d59dc2f33e45077ae5956c7"

def whisper(url, spk, prompt):
    inp = {"audio": url, "model": "large-v3", "language": "en", "temperature": 0,
           "condition_on_previous_text": True}
    if prompt: inp["initial_prompt"] = P.whisper_prompt(spk)
    p = R.run(WHISPER, inp)
    return p, p["output"]["transcription"]

def whisperx(url, spk, prompt):
    inp = {"audio_file": url, "language": "en", "align_output": False, "batch_size": 32}
    if prompt: inp["initial_prompt"] = P.whisper_prompt(spk)
    p = R.run(WHISPERX, inp)
    return p, " ".join(s["text"].strip() for s in p["output"]["segments"])

def ifw(url, spk, prompt):
    p = R.run(IFW, {"audio": url, "language": "english", "batch_size": 24, "timestamp": "chunk"})
    return p, p["output"]["text"]

def gemini(model, thinking="low"):
    def f(url, spk, prompt):
        # Gemini models can't read Replicate file-store URLs (500), so send the clip inline.
        p = R.run(model, {"audio": R.data_url(CLIP[url]), "prompt": P.gemini_prompt(spk), "system_instruction": P.GEMINI_SYSTEM,
                          "temperature": 0, "thinking_level": thinking, "max_output_tokens": 16000})
        out = p["output"]; out = "".join(out) if isinstance(out, list) else out
        return p, out
    return f

CLIP = {}  # uploaded URL -> local path

CANDS = {
    "whisper": lambda u, s: whisper(u, s, False),
    "whisper-prompt": lambda u, s: whisper(u, s, True),
    "whisperx": lambda u, s: whisperx(u, s, False),
    "whisperx-prompt": lambda u, s: whisperx(u, s, True),
    "ifw": lambda u, s: ifw(u, s, False),
    "gemini3-flash": lambda u, s: gemini("google/gemini-3-flash")(u, s, True),
    # v2 = same model, prompt revised after reading dev-set errors (anti-paraphrase rule, term list)
    "gemini3-flash-v2": lambda u, s: gemini("google/gemini-3-flash")(u, s, True),
    "gemini35-flash": lambda u, s: gemini("google/gemini-3.5-flash")(u, s, True),
}

# Audio preprocessing variants: Gemini bills ~32 tokens per second of audio, so shorter audio = cheaper.
VARIANTS = {
    "t1.25": "atempo=1.25",
    "t1.5": "atempo=1.5",
    "trim": "silenceremove=stop_periods=-1:stop_duration=0.4:stop_threshold=-38dB",
    "trim-t1.25": "silenceremove=stop_periods=-1:stop_duration=0.4:stop_threshold=-38dB,atempo=1.25",
    "trim-t1.4": "silenceremove=stop_periods=-1:stop_duration=0.4:stop_threshold=-38dB,atempo=1.4",
}

def clip_path(work, stem, variant):
    src = work / "clips" / f"{stem}.mp3"
    if not variant: return src
    dst = work / f"clips-{variant}" / f"{stem}.mp3"
    if not dst.exists():
        dst.parent.mkdir(exist_ok=True)
        subprocess.run(["ffmpeg", "-nostdin", "-loglevel", "error", "-y", "-i", str(src), "-af", VARIANTS[variant],
                        "-ac", "1", "-ar", "16000", "-b:a", "32k", str(dst)], check=True)
    return dst

def main(work, cands, split="dev", only=""):
    work = pathlib.Path(work)
    clips = json.loads((work / "clips" / "clips.json").read_text())
    todo = []
    for lid, m in clips.items():
        if split != "all" and m["split"] != split: continue
        stem = m["clip"][:-4]
        if only and only not in stem: continue
        for c in cands.split(","):
            dst = work / "out" / c / f"{stem}.json"
            if not dst.exists(): todo.append((c, stem, m["speaker"], dst))
    def go(job):
        c, stem, spk, dst = job
        base, _, variant = c.partition("@")
        audio = clip_path(work, stem, variant)
        url = R.upload(audio, work / "uploads.json")
        CLIP[url] = audio
        t0 = time.time()
        try:
            p, text = CANDS[base](url, spk)
        except Exception as e:
            print("FAIL", c, stem, e); return
        dst.parent.mkdir(parents=True, exist_ok=True)
        secs = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0",
                                     str(audio)], capture_output=True, text=True).stdout)
        dst.write_text(json.dumps({"text": text, "audio_secs": secs, "id": p["id"], "model": p.get("model"),
                                   "metrics": p.get("metrics"), "wall": time.time() - t0}))
        print("ok", c, stem, p.get("metrics"))
    for c, stem, *_ in todo:  # make variants + upload sequentially first (cache file isn't thread-safe)
        R.upload(clip_path(work, stem, c.partition("@")[2]), work / "uploads.json")
    with ThreadPoolExecutor(6) as ex: list(ex.map(go, todo))

if __name__ == "__main__":
    main(*sys.argv[1:])
