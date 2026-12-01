"""Score every system against Matthew's corrected transcripts (the proofing-desk page).

Usage: python3 score_gold.py WORKDIR REVIEW.json REVIEWS_DIR
REVIEWS_DIR holds the page's saved docs (reviews/<clip>.json, e.g. from ArtifactData list with out_dir).
Only clips with every mark settled are scored. The gold text is: agreed text (with any of his edits),
plus at each mark the side he picked or the wording he typed.
"""
import json, pathlib, sys

from score import score

SYSTEMS = ["sofer", "gemini3-flash", "gemini3-flash@trim-t1.25", "gemini35-flash", "whisperx-prompt", "whisperx"]

def tagged(ts):
    return " ".join(f"<i>{w}</i>" if i else w for w, i in ts)

def gold(clip, rev):
    parts = []
    for i, g in enumerate(clip["segs"]):
        k = str(i)
        if "e" in g:
            parts.append(rev.get("w", {}).get(k) or tagged(g["e"]))
        else:
            ch = rev["c"][k]
            parts.append(tagged(g[ch]) if ch in ("a", "b") else ch["t"])
    return " ".join(p for p in parts if p)

def main(work, review_json, reviews_dir):
    work, rdir = pathlib.Path(work), pathlib.Path(reviews_dir)
    tot = {s: [0, 0, 0, 0] for s in SYSTEMS}  # fwer*n, n, heb*nheb, nheb
    for clip in json.loads(pathlib.Path(review_json).read_text()):
        f = next(rdir.rglob(f"{clip['id']}.json"), None)
        if not f: continue
        rev = json.loads(f.read_text()); rev = rev.get("data", rev)
        if len(rev.get("c", {})) < clip["n"]:
            print(f"skip {clip['id']}: {len(rev.get('c', {}))}/{clip['n']} marks settled"); continue
        ref = gold(clip, rev)
        (work / "gold").mkdir(exist_ok=True); (work / "gold" / f"{clip['id']}.txt").write_text(ref)
        line = []
        for s in SYSTEMS:
            src = work / "sofer" / f"{clip['id']}.json" if s == "sofer" else work / "out" / s / f"{clip['id']}.json"
            if not src.exists(): continue
            r = score(ref, json.loads(src.read_text())["text"])
            t = tot[s]; t[0] += r["fwer"] * r["n"]; t[1] += r["n"]; t[2] += r["heb"] * r["nheb"]; t[3] += r["nheb"]
            line.append(f"{s}={r['fwer']:.1%}")
        print(clip["id"], " ".join(line))
    print(f"\n{'system':28} {'fWER vs human':>14} {'HebAcc':>8}")
    for s, (a, n, h, nh) in sorted(tot.items(), key=lambda kv: kv[1][0] / max(1, kv[1][1])):
        if n: print(f"{s:28} {a / n:14.1%} {h / max(1, nh):8.1%}")

if __name__ == "__main__":
    main(*sys.argv[1:])
