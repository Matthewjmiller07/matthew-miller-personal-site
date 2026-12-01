"""Score candidate transcripts against Sofer.ai references.

Usage: python3 score.py WORKDIR [dev|test|all]

Three numbers per candidate (lower WER is better, higher term accuracy is better):
  WER      plain word error rate after lowercasing and stripping punctuation.
  fWER     WER after folding transliteration spelling, so Shabbos=Shabbat, l'chatchilah=lechatchilah,
           Yontif=Yontiff. Sofer itself switches between such spellings, so fWER is the fair one.
  HebAcc   share of the reference's Hebrew/Aramaic/Yiddish words (Sofer's <i>…</i>) that the
           candidate got right under folding. This is the Torah-specific accuracy.
"""
import json, pathlib, re, sys

import jiwer

def words(text):
    """[(token, is_hebrew)] from a transcript that may contain <i>…</i> tags."""
    out = []
    for heb, chunk in [(i % 2 == 1, c) for i, c in enumerate(re.split(r"</?i>", text))]:
        chunk = chunk.lower().replace("’", "'").replace("‘", "'")
        chunk = re.sub(r"(?<=\w)-(?=\w)", "", chunk)   # she-yatza = sheyatza, be-Shabbat = beShabbat
        chunk = re.sub(r"[–—/]", " ", chunk)
        chunk = re.sub(r"[^\w\s]", "", chunk)
        out += [(w, heb) for w in chunk.split()]
    return out

def fold(w):
    w = w.replace("'", "").replace("_", "")
    w = re.sub(r"(kh|ch|h)", "h", w)
    w = re.sub(r"(tz|ts|z)", "z", w)
    w = w.replace("ph", "f").replace("w", "v").replace("ck", "k").replace("q", "k").replace("c", "k")
    if len(w) > 4: w = re.sub(r"(?<=[aeiou])s$", "t", w)   # Ashkenazi sav: Shabbos/Shabbat, tekias/tekiat
    w = re.sub(r"(?<=[aeiou])h$", "", w)     # halachah/halacha, meileh/meila
    w = re.sub(r"(.)\1+", r"\1", w)          # Shabbat/Shabat, Yontiff/Yontif
    return w[:1] + re.sub(r"[aeiouy]", "", w[1:])   # vowels vary most between transliterations

def score(ref_text, hyp_text):
    ref, hyp = words(ref_text), words(hyp_text)
    r, h = " ".join(w for w, _ in ref), " ".join(w for w, _ in hyp)
    rf, hf = " ".join(fold(w) for w, _ in ref), " ".join(fold(w) for w, _ in hyp)
    wer = jiwer.wer(r, h)
    pw = jiwer.process_words(rf, hf)
    hit = [False] * len(ref)
    for ch in pw.alignments[0]:
        if ch.type == "equal":
            for i in range(ch.ref_start_idx, ch.ref_end_idx): hit[i] = True
    heb = [hit[i] for i, (_, is_h) in enumerate(ref) if is_h]
    return {"wer": wer, "fwer": pw.wer, "heb": sum(heb) / max(1, len(heb)), "n": len(ref), "nheb": len(heb)}

def main(work, split="dev"):
    work = pathlib.Path(work)
    clips = json.loads((work / "clips" / "clips.json").read_text())
    stems = {m["clip"][:-4]: m for m in clips.values() if split == "all" or m["split"] == split}
    rows = {}
    for cdir in sorted((work / "out").iterdir()):
        per = {}
        for stem in stems:
            f = cdir / f"{stem}.json"
            if f.exists():
                ref = json.loads((work / "sofer" / f"{stem}.json").read_text())["text"]
                per[stem] = score(ref, json.loads(f.read_text())["text"])
        if len(per) < len(stems): continue  # only compare candidates that ran on every clip
        N = sum(p["n"] for p in per.values()); H = sum(p["nheb"] for p in per.values())
        agg = lambda k, w: sum(p[k] * p[w] for p in per.values()) / sum(p[w] for p in per.values())
        rows[cdir.name] = {"wer": agg("wer", "n"), "fwer": agg("fwer", "n"), "heb": agg("heb", "nheb"),
                           "by_speaker": {s: {"fwer": sum(per[k]["fwer"] * per[k]["n"] for k in per if k.startswith(s)) /
                                                     sum(per[k]["n"] for k in per if k.startswith(s))}
                                          for s in ("weiss", "fuerst")}}
    print(f"{'candidate':28} {'WER':>6} {'fWER':>6} {'HebAcc':>7}   weiss  fuerst   ({split}, {len(stems)} clips)")
    for k, v in sorted(rows.items(), key=lambda kv: kv[1]["fwer"]):
        print(f"{k:28} {v['wer']:6.1%} {v['fwer']:6.1%} {v['heb']:7.1%}   {v['by_speaker']['weiss']['fwer']:5.1%}  {v['by_speaker']['fuerst']['fwer']:5.1%}")
    (work / f"scores-{split}.json").write_text(json.dumps(rows, indent=1))

if __name__ == "__main__":
    main(*sys.argv[1:])
