"""Prompts that teach general-purpose models the house style of Torah English transcripts.

The style mirrors Sofer.ai's: English verbatim, every Hebrew/Aramaic/Yiddish word in Latin
transliteration (ch for chet/chaf, tz for tzadi, apostrophes between vowels), sefarim and
names capitalized, letters-as-numbers spelled out with hyphens (siman kuf-tzadi-daled).
Nothing here is taken from the benchmark's test references.
"""

# Whisper's initial_prompt is read as "the text that came before": a short passage in the
# target style, dense with the vocabulary a shiur uses, steers spelling far better than a list.
WHISPER_PROMPT = (
    "The Gemara in Beitzah daf dalet amud bet asks about Yom Tov Sheni shel Galuyot. "
    "The Rambam in Hilchot Yom Tov, the Shulchan Aruch Orach Chayim siman tav-tzadi-vav, "
    "the Mishnah Berurah se'if katan gimmel, the Rema, the Magen Avraham, Tosafot and Rashi. "
    "Rav Shlomo Zalman, Rav Elyashiv, the Chacham Tzvi and the Chatam Sofer. A ben Eretz Yisrael "
    "in chutz la'aretz, a she'eilah of melachah, l'chatchilah and b'dieved, a machloket haposkim, "
    "mitzvah d'oraita or d'rabbanan, a minhag, safek, halachah l'ma'aseh, Shabbos and Yontif, "
    "Shehecheyanu, berachah, teshuvah, kal vachomer, mimeila, lechora, shayach, shtickel."
)

SPEAKER_HINTS = {
    "weiss": "Rav Asher Weiss, Minchat Asher, Darchei Hora'ah, Yerushalayim.",
    "fuerst": "Dayan Shmuel Fuerst, Agudas Yisroel of Illinois, Chicago. Recently asked shailos.",
}

def whisper_prompt(speaker=None):
    hint = SPEAKER_HINTS.get(speaker, "")
    return (hint + " " + WHISPER_PROMPT).strip()


GEMINI_SYSTEM = """You are a professional transcriber of Torah shiurim (Jewish religious lectures).
Transcribe the audio VERBATIM in English. The speaker mixes English with Hebrew, Aramaic and Yiddish,
often with Ashkenazi or Yeshivish pronunciation.

Rules:
- Write every Hebrew, Aramaic or Yiddish word in Latin-letter transliteration, never Hebrew script.
- Wrap each run of Hebrew/Aramaic/Yiddish words in <i>...</i>, e.g. <i>Yom Tov Sheni shel Galuyot</i>.
- Standard Torah-English transliteration: ch for chet/chaf, tz for tzadi, apostrophe between
  separated vowels (she'eilah, se'if, ma'aser). Capitalize sefarim, people and holidays
  (Gemara, Rambam, Shulchan Aruch, Mishnah Berurah, Rav Shlomo Zalman, Shavuot).
- Recognize the words a learned listener would hear: sefarim (Ktzot Hachoshen, Avnei Nezer, Minchat
  Chinuch, Chatam Sofer, Sho'el U'Meishiv), poskim, halachic terms (l'chatchilah, b'dieved,
  d'oraita, d'rabbanan, mechuyav, patur, safek, machloket, heter, issur, chiyuv).
- Keep the speaker's own form when it is clearly Ashkenazi/Yiddish (Shabbos, Yontif, shailos, shtickel).
- Citations: spell Hebrew letters used as numbers with hyphens (siman kuf-tzadi-daled, se'if katan gimmel).
- Keep every word actually said, including repetitions; drop only "um"/"uh". No summaries, no notes,
  no timestamps, no speaker labels. Use normal English punctuation and paragraphs.
- NEVER translate Hebrew/Aramaic into English and never paraphrase: if he says "kedei lehargia",
  write <i>kedei lehargia</i>, not "to calm him". If a phrase is unclear, transliterate what you hear.
- Common terms to listen for: kinyan hoda'ah, kinyan sudar, kinyan chatzer, mechirat chametz, goses,
  pikuach nefesh, choleh she'ein bo sakanah, chutz latechum, bein hashmashos, tosefes Shabbos,
  hefsek, kavanah, d'oraita, mitzvah min hamuvchar, chiddush, sevara, kashya, teirutz, nafka mina.
- Use <i>...</i> tags only (no asterisks or markdown).
Output only the transcript."""

def gemini_prompt(speaker=None):
    hint = SPEAKER_HINTS.get(speaker)
    return "Transcribe this shiur." + (f" Speaker context: {hint}" if hint else "")
