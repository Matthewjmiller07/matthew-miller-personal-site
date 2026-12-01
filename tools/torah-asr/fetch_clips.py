"""Download benchmark shiurim from TorahAnytime and cut fixed clips.

Usage: python3 fetch_clips.py OUTDIR
Clips: 5 minutes starting at 6:00 (past the TorahAnytime intro), 16 kHz mono mp3.
"""
import json, subprocess, sys, pathlib

SET = {  # lecture_id: (speaker, split)
    # Rav Asher Weiss
    "138392": ("weiss", "test"), "303317": ("weiss", "dev"), "128694": ("weiss", "test"),
    "175221": ("weiss", "dev"), "108843": ("weiss", "test"), "91937": ("weiss", "dev"),
    # Dayan Fuerst
    "300926": ("fuerst", "test"), "291211": ("fuerst", "dev"), "152003": ("fuerst", "test"),
    "142879": ("fuerst", "dev"), "241268": ("fuerst", "test"), "121186": ("fuerst", "dev"),
}
START, DUR = 360, 300

def main(out):
    out = pathlib.Path(out); out.mkdir(parents=True, exist_ok=True)
    meta = {}
    for lid, (spk, split) in SET.items():
        dst = out / f"{spk}-{lid}.mp3"
        info = json.loads(subprocess.run(["curl", "-sSf", f"https://api.torahanytime.com/lectures/{lid}"], capture_output=True, check=True).stdout)
        meta[lid] = {"speaker": spk, "split": split, "title": info.get("title"), "clip": dst.name}
        if dst.exists(): continue
        full = out / f"_{lid}.full"
        subprocess.run(["curl", "-sSfL", "-o", str(full), info["audio_url"]], check=True)  # ffmpeg ignores the proxy
        subprocess.run(["ffmpeg", "-nostdin", "-loglevel", "error", "-y", "-ss", str(START), "-t", str(DUR),
                        "-i", str(full), "-ac", "1", "-ar", "16000", "-b:a", "48k", str(dst)], check=True)
        full.unlink()
        print("ok", dst.name, info.get("title"))
    (out / "clips.json").write_text(json.dumps(meta, indent=1))

if __name__ == "__main__":
    main(sys.argv[1])
