#!/usr/bin/env python3
"""Assemble the single-file app: shell + snapshot + app.js.

    python3 build/build.py
"""
import json, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def main():
    snap = open(os.path.join(ROOT, "data", "snapshot.json"), encoding="utf-8").read()
    shell = open(os.path.join(ROOT, "build", "shell.html"), encoding="utf-8").read()
    appjs = open(os.path.join(ROOT, "build", "app.js"), encoding="utf-8").read()
    html = shell.replace("/*__DATA__*/", snap).replace("/*__APPJS__*/", appjs)
    out = os.path.join(ROOT, "app", "Egypt-Health.html")
    os.makedirs(os.path.dirname(out), exist_ok=True)
    open(out, "w", encoding="utf-8").write(html)
    print("app/Egypt-Health.html:", os.path.getsize(out), "bytes")

if __name__ == "__main__":
    main()
