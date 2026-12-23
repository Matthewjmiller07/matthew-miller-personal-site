#!/usr/bin/env python3
"""Save prepared Bible Maps outreach emails as Gmail drafts. It never sends anything.

Reads waiting rows from the private Supabase table `bible_map_outbox` through token-gated RPCs, and appends each to
the Gmail Drafts folder over IMAP, From the site address. Saving them this way keeps links as written; drafts made
through the Gmail connector get every link rewritten to a google.com/url redirect.
The repo and its logs are public, so this prints counts only.
"""
import base64, imaplib, json, os, re, sys, time, urllib.request
from email.message import EmailMessage
from email.utils import formataddr, formatdate, make_msgid

SUPABASE = "https://qukziojymwlvmrzapgyo.supabase.co"
SITE = "theothermatthewmiller.com"
SENDER = ("Matthew Miller", f"matthew@{SITE}")


def rpc(name, **args):
    anon = os.environ["SUPABASE_ANON_KEY"]
    req = urllib.request.Request(f"{SUPABASE}/rest/v1/rpc/{name}", data=json.dumps(args).encode(),
                                 headers={"apikey": anon, "Authorization": f"Bearer {anon}", "Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=60) as r:
        body = r.read()
    return json.loads(body) if body else None


def build(row):
    msg = EmailMessage()
    msg["From"] = formataddr(SENDER)
    msg["To"] = row["to_email"]
    msg["Subject"] = row["subject"]
    msg["Date"] = formatdate(localtime=True)
    msg["Message-ID"] = make_msgid(domain=SITE)
    msg.set_content(row["body"])
    msg.add_alternative(row["html"], subtype="html")
    if row.get("image_b64"):
        msg.get_payload()[1].add_related(base64.b64decode(row["image_b64"]), "image", "jpeg", cid="<map>",
                                         filename=row["image_name"], disposition="inline")
    return msg


def drafts_folder(imap):
    """Gmail names the folder in the account's language, so find it by its \\Drafts flag."""
    for line in imap.list()[1]:
        text = line.decode()
        if "\\Drafts" in text:
            return re.search(r'"([^"]+)"$|(\S+)$', text).group(0)
    sys.exit("No Drafts folder found.")


def main():
    user, pw, token = (os.environ.get(k) for k in ("GMAIL_USER", "GMAIL_APP_PASSWORD", "NEWSLETTER_TOKEN"))
    if not (user and pw and token and os.environ.get("SUPABASE_ANON_KEY")):
        sys.exit("Missing GMAIL_USER / GMAIL_APP_PASSWORD / NEWSLETTER_TOKEN / SUPABASE_ANON_KEY.")
    rows = rpc("bible_map_outbox_pending", p_token=token) or []
    print(f"{len(rows)} waiting")
    if not rows:
        return
    saved = 0
    with imaplib.IMAP4_SSL("imap.gmail.com") as imap:
        imap.login(user, pw)
        folder = drafts_folder(imap)
        for row in rows:
            status, _ = imap.append(folder, r"(\Draft)", imaplib.Time2Internaldate(time.time()), build(row).as_bytes())
            if status != "OK":
                print("one draft was not saved; run again to retry it")
                continue
            rpc("bible_map_outbox_mark", p_token=token, p_id=row["id"])  # one at a time, so a retry never doubles a draft
            saved += 1
    print(f"saved {saved} draft(s)")


if __name__ == "__main__":
    main()
