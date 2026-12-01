"""Minimal Replicate client (auth comes from REPLICATE_API_TOKEN, or the session proxy)."""
import base64, json, os, pathlib, time

import requests

API = "https://api.replicate.com/v1"
HDR = {"Authorization": f"Bearer {os.environ['REPLICATE_API_TOKEN']}"} if os.environ.get("REPLICATE_API_TOKEN") else {}


def upload(path, cache_file):
    """Upload a local file to Replicate's file store once; return its URL."""
    cache = json.loads(pathlib.Path(cache_file).read_text()) if pathlib.Path(cache_file).exists() else {}
    key = str(path)
    if key not in cache:
        with open(path, "rb") as f:
            r = requests.post(f"{API}/files", headers=HDR,
                              files={"content": (pathlib.Path(path).name, f, "audio/mpeg")})
        r.raise_for_status()
        cache[key] = r.json()["urls"]["get"]
        pathlib.Path(cache_file).write_text(json.dumps(cache, indent=1))
    return cache[key]


def run(model, inp, timeout=1800):
    """Run a prediction. `model` is 'owner/name' (official) or 'owner/name:version'."""
    if ":" in model:
        body = {"version": model.split(":", 1)[1], "input": inp}
        url = f"{API}/predictions"
    else:
        body = {"input": inp}
        url = f"{API}/models/{model}/predictions"
    for wait in (0, 10, 30, 60):
        time.sleep(wait)
        r = requests.post(url, headers={**HDR, "Prefer": "wait=60"}, json=body)
        if r.status_code != 429: break
    r.raise_for_status()
    p = r.json()
    t0 = time.time()
    while p["status"] not in ("succeeded", "failed", "canceled"):
        if time.time() - t0 > timeout: raise TimeoutError(p["id"])
        time.sleep(4)
        p = requests.get(f"{API}/predictions/{p['id']}", headers=HDR).json()
    if p["status"] != "succeeded":
        raise RuntimeError(f"{model} {p['id']}: {p.get('error')}")
    return p


def data_url(path, mime="audio/mpeg"):
    return f"data:{mime};base64," + base64.b64encode(pathlib.Path(path).read_bytes()).decode()
