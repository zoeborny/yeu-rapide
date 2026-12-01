#!/usr/bin/env python3
"""Summarise the `ws` API calls found in a HAR export, with values redacted.

Usage: python har_analyze.py booking.har [--show-values]

By default only parameter NAMES are printed, never values, so the output is safe
to paste in a chat or an issue. Cookies and headers are never printed.
"""
import json
import sys
from urllib.parse import urlparse, parse_qs

SHOW = "--show-values" in sys.argv
paths = [a for a in sys.argv[1:] if not a.startswith("--")]
if not paths:
    sys.exit(__doc__)

with open(paths[0], encoding="utf-8") as f:
    entries = json.load(f)["log"]["entries"]

n = 0
for e in entries:
    req, res = e["request"], e["response"]
    url = urlparse(req["url"])
    if "/ws" not in url.path:
        continue
    n += 1
    qs = parse_qs(url.query)
    func = (qs.get("func") or ["?"])[0]
    print(f"{n:02d}. {req['method']} func={func} -> {res['status']}  ({url.netloc}{url.path})")
    extra = {k: v for k, v in qs.items() if k not in ("func", "_", "server_celya")}
    if extra:
        print("    query params:", extra if SHOW else sorted(extra))
    body = (req.get("postData") or {}).get("text")
    if body:
        try:
            data = json.loads(body)
            print("    body keys:", data if SHOW else (sorted(data) if isinstance(data, dict) else type(data).__name__))
        except ValueError:
            params = parse_qs(body)
            print("    body params:", params if SHOW else sorted(params))
    content = (res.get("content") or {}).get("text")
    if content:
        try:
            data = json.loads(content)
            if isinstance(data, dict):
                summary = sorted(data)
            elif isinstance(data, list):
                summary = f"list[{len(data)}]"
            else:
                summary = f"{type(data).__name__}"
            print("    response:", data if SHOW else summary)
        except ValueError:
            print(f"    response: non-JSON, {len(content)} chars")
print(f"\n{n} ws calls found.")
