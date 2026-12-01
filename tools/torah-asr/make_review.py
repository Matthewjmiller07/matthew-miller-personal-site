"""Build the blind A/B review data for the correction page.

Usage: python3 make_review.py WORKDIR CANDIDATE OUT.json
Aligns Sofer's transcript with CANDIDATE's per clip (transliteration-folded, as in score.py). Where they
agree the text is shown once; where they differ both versions appear as A/B in random order, with
Sofer's word timestamp so the page can jump the audio there.
"""
import json, pathlib, random, re, sys

import jiwer
from score import fold

ORDER = ["fuerst-300926", "weiss-138392", "fuerst-152003", "weiss-108843", "fuerst-241268", "weiss-128694"]

def tokens(text, times=None):
    out, heb = [], False
    for i, raw in enumerate(text.split()):
        opens, closes = "<i>" in raw, "</i>" in raw
        surface = re.sub(r"</?i>", "", raw).replace("*", "")
        ital = heb or opens
        heb = (heb or opens) and not closes
        key = fold(re.sub(r"[^\w]", "", surface.lower().replace("’", "'")))
        t = times[i]["start"] if times else None
        if not key and out:
            out[-1]["w"] += " " + surface
            continue
        if key: out.append({"w": surface, "i": ital, "k": key, "t": t})
    return out

def main(work, cand, dst):
    work = pathlib.Path(work)
    clips = {m["clip"][:-4]: m for m in json.loads((work / "clips" / "clips.json").read_text()).values()}
    rnd = random.Random(7)
    out = []
    for stem in ORDER:
        sofer = json.loads((work / "sofer" / f"{stem}.json").read_text())
        hyp = json.loads((work / "out" / cand / f"{stem}.json").read_text())["text"]
        A, B = tokens(sofer["text"], sofer["timestamps"]), tokens(hyp)
        pw = jiwer.process_words(" ".join(t["k"] for t in A), " ".join(t["k"] for t in B))
        segs, ndiff = [], 0
        pack = lambda ts: [[t["w"], int(t["i"])] for t in ts]
        for ch in pw.alignments[0]:
            a, b = A[ch.ref_start_idx:ch.ref_end_idx], B[ch.hyp_start_idx:ch.hyp_end_idx]
            if ch.type == "equal":
                segs.append({"e": pack(a)})
            else:
                t = a[0]["t"] if a else (A[ch.ref_start_idx - 1]["t"] if ch.ref_start_idx else 0)
                swap = rnd.random() < 0.5
                x, y = (pack(b), pack(a)) if swap else (pack(a), pack(b))
                segs.append({"a": x, "b": y, "t": t, "s": 0 if swap else 1})   # s=1: A is Sofer
                ndiff += 1
        m = clips[stem]
        out.append({"id": stem, "title": m["title"], "speaker": m["speaker"], "audio": "", "segs": segs, "n": ndiff})
        print(stem, ndiff, "differences")
    pathlib.Path(dst).write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")))

if __name__ == "__main__":
    main(*sys.argv[1:])
