#!/usr/bin/env python3
"""Assemble build/app.js: the engine and screens stay in app.js, and the
numbered analyses are regenerated from build/ana/*.js in filename order.

    python3 build/assemble_app.py
    python3 build/build.py
"""
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
B = os.path.join(ROOT, "build")
APP = os.path.join(B, "app.js")
AD = os.path.join(B, "ana")

START = "/* ============================================================================\n   Section 1"
END = "/* ---------------- sources & method ---------------- */"


def main():
    src = open(APP, encoding="utf-8").read()
    i = src.index(START)
    j = src.index(END)
    files = sorted(f for f in os.listdir(AD) if f.endswith(".js"))
    body = "\n".join(open(os.path.join(AD, f), encoding="utf-8").read() for f in files)
    out = src[:i] + body + "\n" + src[j:]
    open(APP, "w", encoding="utf-8").write(out)
    print("build/app.js:", len(out), "bytes from", len(files), "analysis files")


if __name__ == "__main__":
    main()
