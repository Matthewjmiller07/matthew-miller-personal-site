"""Get Sofer.ai v1 reference transcripts for every clip (the 'teacher' we benchmark against).

Usage: python3 sofer_ref.py CLIPDIR OUTDIR
Auth: the session proxy injects the Sofer key; outside it, set SOFER_AI_API_KEY.
Costs $1.20 per audio hour. Skips clips that already have a reference.
"""
import base64, json, os, pathlib, sys, time

import requests

API = "https://api.sofer.ai/v1"
HDR = {"Content-Type": "application/json"}
if os.environ.get("SOFER_AI_API_KEY"):
    HDR["Authorization"] = f"Bearer {os.environ['SOFER_AI_API_KEY']}"

def call(path, body=None):
    for wait in (0, 30, 60, 120, 240):
        time.sleep(wait)
        r = requests.post(API + path, json=body, headers=HDR) if body else requests.get(API + path, headers=HDR)
        if r.status_code != 429: break
    r.raise_for_status()
    return r.json()

def main(clipdir, outdir):
    clipdir, outdir = pathlib.Path(clipdir), pathlib.Path(outdir); outdir.mkdir(parents=True, exist_ok=True)
    ledger = outdir / "_jobs.json"  # never pay twice for a clip
    jobs = json.loads(ledger.read_text()) if ledger.exists() else {}
    for mp3 in sorted(clipdir.glob("*.mp3")):
        if (outdir / f"{mp3.stem}.json").exists() or mp3.stem in jobs: continue
        jobs[mp3.stem] = call("/transcriptions/", {
            "audio_file": base64.b64encode(mp3.read_bytes()).decode(),
            "info": {"model": "v1", "title": f"bench {mp3.stem}", "primary_language": "en",
                     "hebrew_word_format": ["en"], "num_speakers": 1}})
        ledger.write_text(json.dumps(jobs, indent=1))
        print("submitted", mp3.stem, jobs[mp3.stem])
    while jobs:
        time.sleep(20)
        for stem, tid in list(jobs.items()):
            st = call(f"/transcriptions/{tid}/status")
            s = st.get("status") if isinstance(st, dict) else st
            if s == "COMPLETED":
                (outdir / f"{stem}.json").write_text(json.dumps(call(f"/transcriptions/{tid}?filter_hebrew_word_format=en")))
                print("done", stem); del jobs[stem]; ledger.write_text(json.dumps(jobs, indent=1))
            elif s in ("FAILED", "CANCELLED", "INSUFFICIENT_FUNDS"):
                print("!!", stem, s); del jobs[stem]

if __name__ == "__main__":
    main(*sys.argv[1:3])
