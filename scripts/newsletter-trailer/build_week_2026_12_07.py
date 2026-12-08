"""WhatsApp Status video for the week-of-7-December-2026 Workshop.

Run from the repo root:
  python3 scripts/newsletter-trailer/build_week_2026_12_07.py CLIPS_DIR

CLIPS_DIR holds rsg.mp4 (a 510x646 phone-sized Playwright recording of /ready-set-go: title,
traffic light, a few rounds, the IPO round) and mybrothers.mp4 (frames rendered from the /my-brothers
WebGL film, 960x540). The Vayeshev shots and the soundtrack (its chorus) come from
public/video/929-music/bereshit37-40-vayeshev.mp4; the menorah is public/newsletter/2026-12-07/chanukah.gif.

Writes public/newsletter/2026-12-07/whatsapp-status.mp4 (1080x1920, 24fps, ~26s) and whatsapp-status.jpg.
Needs only numpy, Pillow and ffmpeg. Helpers are the 23 November script's.
"""
import json, math, os, random, subprocess, sys, wave
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

CLIPS = sys.argv[1]
OUT = "public/newsletter/2026-12-07"
W, H, FPS, SR = 1080, 1920, 24, 48000
BG, GOLD, CREAM = (16, 14, 11), (232, 190, 96), (250, 243, 228)
BRAND = lambda s: ImageFont.truetype("public/fonts/brand.ttf", s)  # Marcellus
SANS = lambda s: ImageFont.truetype("/usr/share/fonts/opentype/inter/Inter-Bold.otf", s)
ease = lambda x: 1 - (1 - max(0.0, min(1.0, x))) ** 3


def frames_of(path, w, h, ss=0, t=None, vf=""):
    cmd = ["ffmpeg", "-loglevel", "error", "-i", path, "-ss", str(ss)] + (["-t", str(t)] if t else [])  # exact seek
    cmd += ["-vf", f"fps={FPS},scale={w}:{h}" + vf] + ["-f", "rawvideo", "-pix_fmt", "rgb24", "-"]
    raw = subprocess.run(cmd, capture_output=True, check=True).stdout
    n = len(raw) // (w * h * 3)
    return [Image.frombuffer("RGB", (w, h), raw[i * w * h * 3:(i + 1) * w * h * 3]) for i in range(n)]


random.seed(7)
STARS = [(random.uniform(0, W), random.uniform(0, H), random.uniform(0.8, 3), random.uniform(0, 6.3), random.uniform(0.6, 2)) for _ in range(220)]


def sky(t):
    im = Image.new("RGB", (W, H), BG)
    glow = Image.new("L", (W, H), 0)
    gd = ImageDraw.Draw(glow)
    cx = W / 2 + 220 * math.sin(t * 0.5)
    gd.ellipse((cx - 520, H * 0.42 - 520, cx + 520, H * 0.42 + 520), fill=80)
    glow = glow.filter(ImageFilter.GaussianBlur(160))
    im = Image.composite(Image.new("RGB", (W, H), (78, 56, 20)), im, glow)
    d = ImageDraw.Draw(im)
    for x, y, r, ph, sp in STARS:
        y = (y - t * 14 * sp) % H
        a = 0.45 + 0.55 * math.sin(t * sp * 2.2 + ph)
        c = tuple(int(BG[i] + (GOLD[i] - BG[i]) * a) for i in range(3))
        d.ellipse((x - r, y - r, x + r, y + r), fill=c)
    d.rectangle((0, 0, W, 10), fill=GOLD); d.rectangle((0, H - 10, W, H), fill=GOLD)
    return im


def ctext(d, y, s, font, fill, a=1.0, dy=0):
    c = tuple(int(BG[i] + (fill[i] - BG[i]) * a) for i in range(3))
    w = d.textlength(s, font=font)
    d.text(((W - w) / 2, y + dy), s, font=font, fill=c)


def card(im, pic, t, y=640):
    """Paste a picture as a rounded, gold-edged card that settles in."""
    a = ease(t / 0.35)
    s = 0.92 + 0.08 * a
    p = pic.resize((int(pic.width * s), int(pic.height * s)), Image.LANCZOS)
    x0, y0 = (W - p.width) // 2, y + int((1 - a) * 60) + (pic.height - p.height) // 2
    m = Image.new("L", p.size, 0)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, p.width - 1, p.height - 1), radius=28, fill=255)
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((x0 - 6, y0 - 6, x0 + p.width + 6, y0 + p.height + 6), radius=32, fill=GOLD)
    im.paste(p, (x0, y0), m)


def header(d, t, kicker, line1, line2):
    ctext(d, 250, kicker, SANS(34), GOLD, ease(t / 0.3))
    ctext(d, 320, line1, BRAND(86), CREAM, ease((t - 0.1) / 0.35), 30 * (1 - ease((t - 0.1) / 0.35)))
    ctext(d, 430, line2, BRAND(86), GOLD, ease((t - 0.25) / 0.35), 30 * (1 - ease((t - 0.25) / 0.35)))


def footer(d, t, s):
    ctext(d, 1330, s, SANS(44), CREAM, ease((t - 0.4) / 0.4))


# ---------- scenes ----------
VAY = "public/video/929-music/bereshit37-40-vayeshev.mp4"
rsg = frames_of(f"{CLIPS}/rsg.mp4", 510, 646)
brothers = frames_of(f"{CLIPS}/mybrothers.mp4", 960, 540)
vay = []
for s in (1.0, 17.0, 57.0, 65.0, 97.0, 133.0):  # title, the coat, the brothers, the pit, Canaan|Egypt, the light
    vay += frames_of(VAY, 960, 540, ss=s, t=1.0)
gif = Image.open("public/newsletter/2026-12-07/chanukah.gif")
menorah = []
try:
    while True:
        f = gif.convert("RGB").resize((960, 635), Image.LANCZOS)
        menorah += [f] * max(1, round(gif.info.get("duration", 100) / 1000 * FPS))
        gif.seek(gif.tell() + 1)
except EOFError:
    pass


def s_title(t, dur):
    im = sky(t); d = ImageDraw.Draw(im)
    ctext(d, 640, "THE WORKSHOP", SANS(44), GOLD, ease(t / 0.4))
    ctext(d, 740, "This week:", BRAND(130), CREAM, ease((t - 0.2) / 0.4), 40 * (1 - ease((t - 0.2) / 0.4)))
    ctext(d, 900, "Joseph,", BRAND(130), GOLD, ease((t - 0.5) / 0.4), 40 * (1 - ease((t - 0.5) / 0.4)))
    ctext(d, 1060, "twice.", BRAND(130), GOLD, ease((t - 0.8) / 0.4), 40 * (1 - ease((t - 0.8) / 0.4)))
    return im


def s_clip(frames, kicker, l1, l2, foot, start=0.0, speed=1.0, y=640):
    def f(t, dur):
        im = sky(t); d = ImageDraw.Draw(im)
        header(d, t, kicker, l1, l2)
        card(im, frames[min(len(frames) - 1, int((start + t * speed) * FPS))], t, y=y)
        footer(ImageDraw.Draw(im), t, foot)
        return im
    return f


def s_end(t, dur):
    im = sky(t); d = ImageDraw.Draw(im)
    ctext(d, 560, "THE WORKSHOP", SANS(44), GOLD, ease(t / 0.3))
    ctext(d, 650, "Out now.", BRAND(150), CREAM, ease((t - 0.1) / 0.4), 40 * (1 - ease((t - 0.1) / 0.4)))
    for k, s in enumerate(["A game made of 94 startups", "Joseph in 14,000 points of light", "Vayeshev, the music video", "+ a Maccabee on your mantel"]):
        ctext(d, 880 + k * 78, s, SANS(42), (215, 204, 180), ease((t - 0.4 - k * 0.15) / 0.3))
    a = ease((t - 1.1) / 0.4); p = 0.5 + 0.5 * math.sin(t * 6)
    bw, bh = 900, 130; x0 = (W - bw) / 2; y0 = 1330
    g = int(10 * p * a)
    d.rounded_rectangle((x0 - g, y0 - g, x0 + bw + g, y0 + bh + g), radius=80, fill=tuple(int(BG[i] + (GOLD[i] * 0.4 - BG[i]) * a) for i in range(3)))
    d.rounded_rectangle((x0, y0, x0 + bw, y0 + bh), radius=65, fill=tuple(int(BG[i] + (GOLD[i] - BG[i]) * a) for i in range(3)))
    ctext(d, y0 + 38, "theothermatthewmiller.com/newsletter", SANS(42), BG if a > 0.5 else GOLD, 1)
    ctext(d, 1520, "Chag urim sameach · sign up, it lands within the hour", SANS(32), CREAM, ease((t - 1.4) / 0.4))
    return im


SCENES = [
    (2.4, s_title),
    (5.0, s_clip(rsg, "READY, SET, GO!", "A word game where", "every word is a startup", "Hinge, Ring, Nest, ___ ?", start=5.0, speed=2.6, y=620)),
    (5.0, s_clip(brothers, "MUSIC VIDEO · NO CAMERAS", "Joseph, rendered", "from pure code", "14,000 points of light", speed=1.8, y=720)),
    (6.0, s_clip(vay, "MUSIC VIDEO · TAKE TWO", "Vayeshev, made", "with fal.ai", "Coat of Many Colors · Genesis 37", y=720)),
    (3.6, s_clip(menorah, "CHANUKAH", "Get painted", "as a Maccabee", "doppelgifter.com/chanuka", y=640)),
    (3.8, s_end),
]

# ---------- render ----------
os.makedirs(OUT, exist_ok=True)
silent = f"{OUT}/.ws-video.mp4"
ff = subprocess.Popen(["ffmpeg", "-loglevel", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
                       "-r", str(FPS), "-i", "-", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "23", "-preset", "medium", silent],
                      stdin=subprocess.PIPE)
cuts, T, prev, last = [], 0.0, None, None
for dur, fn in SCENES:
    cuts.append(T)
    n = round(dur * FPS)
    for i in range(n):
        im = fn(i / FPS, dur)
        if prev is not None and i < 5:  # quick dissolve plus a gold flash on the cut
            im = Image.blend(prev, im, (i + 1) / 6)
            if i < 2:
                im = Image.blend(im, Image.new("RGB", (W, H), GOLD), 0.25 * (2 - i) / 2)
        ff.stdin.write(im.tobytes()); last = im
    prev = last; T += n / FPS
ff.stdin.close(); ff.wait()
last.save(f"{OUT}/whatsapp-status.jpg", quality=88)

# ---------- score: the Vayeshev chorus, faded in and out ----------
SONG_AT = 140.0
subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", silent, "-ss", str(SONG_AT), "-t", f"{T:.3f}", "-i", VAY,
                "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-af", f"afade=t=in:d=0.4,afade=t=out:st={T - 1.5:.3f}:d=1.5",
                "-c:a", "aac", "-b:a", "128k", "-shortest", "-movflags", "+faststart", f"{OUT}/whatsapp-status.mp4"], check=True)
os.remove(silent)
print(f"wrote {OUT}/whatsapp-status.mp4 ({T:.1f}s)")
