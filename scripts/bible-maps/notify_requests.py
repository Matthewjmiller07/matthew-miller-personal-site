#!/usr/bin/env python3
"""Email new Bible Maps intake forms to Matthew.

Reads un-notified rows from Supabase `bible_map_requests` through token-gated RPCs (the same NEWSLETTER_TOKEN the
newsletter uses), sends one email each to GMAIL_USER with the person as Reply-To, and marks them notified.
Every subject starts [Bible Maps] and then HOT, WARM, CURIOUS or NEW, so a Gmail search or filter on
subject:"[Bible Maps] HOT" gauges interest. The repo is public, so the log prints counts only.
"""
import json, os, smtplib, sys, urllib.parse, urllib.request
from email.message import EmailMessage

SUPABASE = "https://qukziojymwlvmrzapgyo.supabase.co"
SITE = "https://theothermatthewmiller.com"
WANTS = {"order": "wants to order", "price": "asked for prices", "gift": "wants a gift", "look": "just loves it"}


def rpc(name, **args):
    anon = os.environ["SUPABASE_ANON_KEY"]
    req = urllib.request.Request(f"{SUPABASE}/rest/v1/rpc/{name}", data=json.dumps(args).encode(),
                                 headers={"apikey": anon, "Authorization": f"Bearer {anon}", "Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=30) as r:
        body = r.read()
    return json.loads(body) if body else None


def one_line(s):
    return " ".join(str(s or "").split())


def build(r, user):
    want = WANTS.get(r.get("interest"), "wrote in")
    who = ", ".join(filter(None, [one_line(r["name"]), one_line(r.get("congregation")), one_line(r.get("town"))]))
    fields = [("Interest", f"{r['tag']} ({want})"), ("Role", r.get("role")), ("Congregation", r.get("congregation")), ("Town", r.get("town")),
              ("Where it would go", ", ".join(r.get("uses") or [])), ("How many", r.get("quantity")), ("By when", r.get("timing")),
              ("Came from", r.get("src")), ("On your lead list", "yes" if r.get("lead_id") else None)]
    msg = EmailMessage()
    msg["From"] = f"Bible Maps <{user}>"
    msg["To"] = user
    msg["Reply-To"] = one_line(r["email"])
    msg["Subject"] = f"[Bible Maps] {r['tag']}: {who} {want}"[:200]
    design = urllib.parse.urlencode(r.get("design") or {})
    msg.set_content(
        f"{one_line(r['name'])} ({one_line(r['email'])}) {want}.\n\n" + "\n".join(f"{k}: {v}" for k, v in fields if v)
        + (f"\n\nNote:\n{r['note']}" if r.get("note") else "")
        + f"\n\nTheir design: {SITE}/bible-maps?{design}\nTracker: {SITE}/bible-maps/tracker\n\nReply to this email to answer them directly.\n"
    )
    return msg


def main():
    user, pw, token = (os.environ.get(k) for k in ("GMAIL_USER", "GMAIL_APP_PASSWORD", "NEWSLETTER_TOKEN"))
    if not (user and pw and token and os.environ.get("SUPABASE_ANON_KEY")):
        sys.exit("Missing GMAIL_USER / GMAIL_APP_PASSWORD / NEWSLETTER_TOKEN / SUPABASE_ANON_KEY.")
    rows = rpc("bible_map_requests_pending", p_token=token) or []
    print(f"{len(rows)} new request(s)")
    if not rows:
        return
    done = []
    with smtplib.SMTP_SSL("smtp.gmail.com", 465) as s:
        s.login(user, pw)
        for r in rows:
            try:
                s.send_message(build(r, user))
                done.append(r["id"])
            except (smtplib.SMTPException, ValueError):
                print("one send failed; it will be retried next run")
    if done:
        rpc("bible_map_requests_mark", p_token=token, p_ids=done)
    print(f"emailed {len(done)}")


if __name__ == "__main__":
    main()
