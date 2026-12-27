#!/usr/bin/env python3
"""Run the app's own self-test in a real headless Chrome and read the result.

    python3 selftest.py              # Arabic and English, as the app runs them
    python3 selftest.py --keep       # keep the dumped DOM for inspection

The self-test inside the app clicks every screen, every indicator in the
selects, every control on the simulation and models screens, every analysis
card (its explanation and its link button) in both languages, and reports the
JavaScript errors it collected. Exit code 0 means zero errors.
"""
import argparse, json, os, re, subprocess, sys, tempfile

ROOT = os.path.dirname(os.path.abspath(__file__))
APP = os.path.join(ROOT, "app", "Egypt-Health.html")
CHROME = os.environ.get("CHROME", "google-chrome")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--keep", action="store_true")
    args = ap.parse_args()
    out = tempfile.mktemp(suffix=".html")
    cmd = [CHROME, "--headless=new", "--disable-gpu", "--no-sandbox",
           "--virtual-time-budget=60000", "--dump-dom", "file://" + APP + "?selftest=1"]
    p = subprocess.run(cmd, capture_output=True, text=True, timeout=300)
    open(out, "w", encoding="utf-8").write(p.stdout)
    m = re.search(r"SELFTEST (\{.*?\})</pre>", p.stdout, re.S)
    if not m:
        print("self-test did not finish; DOM kept at", out)
        return 2
    rep = json.loads(m.group(1))
    print("steps:", rep.get("steps"))
    print("counts:", rep.get("counts"))
    for lg, r in rep.get("langs", {}).items():
        print(lg, "analyses:", r.get("analyses"), "explanations:", r.get("details"),
              "formulas:", r.get("withFormula"), "conclusions:", r.get("withConcl"),
              "screens:", {k: v.get("chars") for k, v in r.get("screens", {}).items()})
    if rep.get("fail"):
        print("stopped early:", rep["fail"])
    print("JS errors:", len(rep.get("errors", [])))
    for e in rep.get("errors", [])[:10]:
        print("  -", e)
    if not args.keep:
        os.remove(out)
    else:
        print("DOM kept at", out)
    return 0 if not rep.get("errors") and not rep.get("fail") else 1


if __name__ == "__main__":
    sys.exit(main())
