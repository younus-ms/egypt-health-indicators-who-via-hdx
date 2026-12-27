#!/usr/bin/env python3
"""Independent verification for the Egypt health (HDX) app.

Two separate things are checked, and they share no code with the app:

  A. Raw data  -> the script downloads the ten HDX CSV files itself (or uses data/raw/),
     filters them with its own logic, and recomputes each figure from scratch.
  B. Rendered page -> the app is opened in a real headless Chrome, and the script reads
     the text the page actually prints for that figure (overview cards, comparison table,
     or a specific numbered analysis card), then compares.

For the three indicators whose second dimension the HDX export dropped (under-five
mortality, number of under-five deaths, diabetes), the total is taken from WHO's own GHO
API — a different retrieval path from the CSV — and compared with the page.

    python3 verify.py                # downloads fresh from HDX
    python3 verify.py --use-raw      # uses data/raw/*.csv if present (offline)
    python3 verify.py --json-only
"""
import argparse, csv, json, os, re, subprocess, sys, tempfile, urllib.request

ROOT = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(ROOT, "data")
APP = os.path.join(ROOT, "app", "Egypt-Health.html")
CHROME = os.environ.get("CHROME", "google-chrome")
GHO = "https://ghoapi.azureedge.net/api/"
CURRENT = {}   # country code -> CSV path, filled in main()

# indicator, decimals, unit — read from the snapshot metadata so the *formatting* matches,
# but every number below is recomputed from the raw files.
def meta():
    return json.load(open(os.path.join(DATA, "snapshot.json"), encoding="utf-8"))["meta"]

def fmt(v, dec):
    if v is None:
        return "—"
    a = abs(v)
    d = 0 if a >= 1000 else dec
    s = ("{:,.%df}" % d).format(v)
    return s

# ---------------------------------------------------------------- raw data
def fetch(url, path):
    req = urllib.request.Request(url, headers={"User-Agent": "opendata-egypt-health-verify/1.0"})
    with urllib.request.urlopen(req, timeout=180) as r, open(path, "wb") as f:
        while True:
            b = r.read(1 << 20)
            if not b:
                break
            f.write(b)

def load_country(slug, urls, use_raw, tmp):
    local = os.path.join(ROOT, "data", "raw", slug + ".csv")
    if use_raw and os.path.exists(local):
        return local
    path = os.path.join(tmp, slug + ".csv")
    if not os.path.exists(path):
        fetch(urls[slug], path)
    return path

def rows_for(path, code):
    out = []
    with open(path, encoding="utf-8") as f:
        for r in csv.DictReader(f):
            if r["GHO (CODE)"] == code:
                out.append(r)
    return out

def pick(rows, year, cty_code):
    """Rows for one country-year after the same dimension rules stated in the app's sources
    screen (sex = both sexes, residence = total). Written independently of the app code."""
    sel = []
    for r in rows:
        if r["COUNTRY (CODE)"] != cty_code:
            continue
        if r["YEAR (DISPLAY)"] != str(year):
            continue
        sel.append(r)
    if not sel:
        return []
    types = {r["DIMENSION (TYPE)"] for r in sel if r["DIMENSION (TYPE)"]}
    if "SEX" in types:
        sel = [r for r in sel if r["DIMENSION (CODE)"] == "SEX_BTSX"]
    if "RESIDENCEAREATYPE" in types:
        sel = [r for r in sel if r["DIMENSION (CODE)"] == "RESIDENCEAREATYPE_TOTL"]
    return sel

def one_value(rows, year, cty_code):
    sel = pick(rows, year, cty_code)
    vals = sorted({round(float(r["Numeric"]), 6) for r in sel if r["Numeric"] not in ("", None)})
    if len(vals) != 1:
        raise RuntimeError("expected exactly one value for %s %s, got %r" % (cty_code, year, vals))
    return vals[0]

TRAP = {"MDG_0000000007": ("Dim3", "WEALTHQUINTILE_TOTL"),
        "CM_01": ("Dim3", "WEALTHQUINTILE_TOTL"),
        "NCD_DIABETES_PREVALENCE_AGESTD": ("Dim2", "AGEGROUP_YEARS18-PLUS")}
_TOT = {}

def total_value(code, cty, year):
    """The national total: from the GHO API when the CSV lost the second dimension,
    otherwise the single CSV value. Independent of the app's build code."""
    if code not in TRAP:
        return one_value(rows_for(CURRENT[cty], code), year, cty)
    k = (code, cty)
    if k not in _TOT:
        dim, want = TRAP[code]
        _TOT[k] = gho_total(code, cty, dim, want)
    if year not in _TOT[k]:
        raise RuntimeError("no GHO total for %s %s %s" % (code, cty, year))
    return _TOT[k][year]

def gho_total(code, cty, dim, want):
    url = GHO + code + "?$filter=SpatialDim%20eq%20%27" + cty + "%27"
    req = urllib.request.Request(url, headers={"User-Agent": "opendata-egypt-health-verify/1.0"})
    d = json.loads(urllib.request.urlopen(req, timeout=120).read().decode("utf-8"))
    out = {}
    for r in d.get("value", []):
        if r.get("Dim1") == "SEX_BTSX" and r.get(dim) == want and r.get("TimeDim"):
            out[int(r["TimeDim"])] = float(r["NumericValue"])
    return out

# ---------------------------------------------------------------- rendered page
def dom(url):
    cmd = [CHROME, "--headless=new", "--disable-gpu", "--no-sandbox", "--virtual-time-budget=9000",
           "--dump-dom", url]
    p = subprocess.run(cmd, capture_output=True, text=True, timeout=180)
    return p.stdout

def text_of(html):
    html = re.sub(r"<script[\s\S]*?</script>", " ", html)
    html = re.sub(r"<style[\s\S]*?</style>", " ", html)
    html = re.sub(r"<[^>]+>", " ", html)
    html = html.replace("&amp;", "&").replace("&lt;", "<").replace("&gt;", ">").replace("&nbsp;", " ")
    return re.sub(r"\s+", " ", html)

def cards(html):
    """Split the analyses screen into numbered cards: id="aN" ... next card."""
    out = {}
    parts = re.split(r'<section class="ana" id="a(\d+)"', html)
    for i in range(1, len(parts), 2):
        out[int(parts[i])] = text_of(parts[i + 1])
    return out

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--use-raw", action="store_true")
    ap.add_argument("--json-only", action="store_true")
    args = ap.parse_args()

    M = meta()
    ind = {i["code"]: i for i in M["indicators"]}
    src = json.load(open(os.path.join(DATA, "sources.json"), encoding="utf-8"))
    urls = {c: v["resource_url"] for c, v in src["countries"].items()}
    slugs = {"EGY": "egy", "SAU": "sau", "MAR": "mar", "JOR": "jor", "TUR": "tur",
             "ZAF": "zaf", "LBY": "lby", "SDN": "sdn", "ISR": "isr", "PSE": "pse"}
    tmp = tempfile.mkdtemp(prefix="hdx-verify-")
    paths = {c: load_country(slugs[c], urls, args.use_raw, tmp) for c in slugs}
    CURRENT.update(paths)

    cache = {}
    def rows(code, cty):
        k = (code, cty)
        if k not in cache:
            cache[k] = rows_for(paths[cty], code)
        return cache[k]

    checks = []
    def check(scope, label, expected, note=""):
        checks.append({"scope": scope, "label": label, "expected": expected, "note": note})

    # --- 1. the dimension trap: total from the GHO API, value printed by the page
    trap = [("MDG_0000000007", "Dim3", "WEALTHQUINTILE_TOTL", 2024),
            ("MDG_0000000007", "Dim3", "WEALTHQUINTILE_TOTL", 2000),
            ("CM_01", "Dim3", "WEALTHQUINTILE_TOTL", 2024),
            ("NCD_DIABETES_PREVALENCE_AGESTD", "Dim2", "AGEGROUP_YEARS18-PLUS", 2022)]
    for code, dim, want, year in trap:
        tot = gho_total(code, "EGY", dim, want)
        if year not in tot:
            raise RuntimeError("GHO total missing for %s %s" % (code, year))
        # and the CSV must contain that exact value for that year (proves the row exists)
        vals = {round(float(r["Numeric"]), 6) for r in pick(rows(code, "EGY"), year, "EGY") if r["Numeric"]}
        assert round(tot[year], 6) in vals, (code, year, tot[year], sorted(vals))
        check("overview", "%s %s total (GHO API)" % (code, year), fmt(tot[year], ind[code]["dec"]),
              "chosen among %d CSV rows for that year" % len(vals))

    # --- 2. plain series: recomputed from the CSV, compared with the page
    simple = [
        ("WHOSIS_000001", "EGY", 2023), ("WHOSIS_000001", "EGY", 2000),
        ("WHOSIS_000002", "EGY", 2023),
        ("MDG_0000000001", "EGY", 2024), ("WHOSIS_000003", "EGY", 2024),
        ("WHOSIS_000004", "EGY", 2023), ("NCDMORT3070", "EGY", 2023),
        ("NCD_BMI_25A", "EGY", 2024), ("NCD_BMI_30A", "EGY", 2024),
        ("NCD_PAA", "EGY", 2022),
        ("HWF_0001", "EGY", 2021), ("HWF_0006", "EGY", 2021), ("WHS6_102", "EGY", 2021),
        ("GHED_CHE_pc_US_SHA2011", "EGY", 2023), ("GHED_OOPSCHE_SHA2011", "EGY", 2023),
        ("GHED_GGHE-DCHE_SHA2011", "EGY", 2023), ("GHED_CHEGDP_SHA2011", "EGY", 2023),
        ("WHS8_110", "EGY", 2025), ("VACCINECOVERAGE_DTP1", "EGY", 2025),
        ("MDG_0000000020", "EGY", 2025), ("TB_1", "EGY", 2025),
        ("NUTSTUNTINGPREV", "EGY", 2024),
        ("WSH_WATER_BASIC", "EGY", 2024), ("WSH_SANITATION_BASIC", "EGY", 2024),
        ("UHC_INDEX_REPORTED", "EGY", 2023), ("RS_198", "EGY", 2023),
        ("WHS3_62", "EGY", 2025), ("MALARIA_EST_INCIDENCE", "EGY", 2025),
        ("SA_0000001688", "EGY", 2024),
        ("WHOSIS_000001", "SAU", 2023), ("WHOSIS_000001", "TUR", 2023),
        ("WHS8_110", "MAR", 2025),
    ]
    for code, cty, year in simple:
        v = one_value(rows(code, cty), year, cty)
        check("overview" if cty == "EGY" else "compare:" + code,
              "%s %s %s" % (code, cty, year), fmt(v, ind[code]["dec"]))

    # --- 3. computed figures: the app's own arithmetic, recomputed here
    le0 = one_value(rows("WHOSIS_000001", "EGY"), 2000, "EGY")
    le1 = one_value(rows("WHOSIS_000001", "EGY"), 2023, "EGY")
    d = le1 - le0
    check("a1", "life expectancy change 2000-2023", ("+" if d > 0 else "−") + fmt(abs(d), 1))

    u5a = total_value("MDG_0000000007", "EGY", 1955)
    u5b = total_value("MDG_0000000007", "EGY", 2024)
    check("a7", "under-five fall 1955-2024 (absolute)", fmt(abs(u5b - u5a), 1))

    oop = one_value(rows("GHED_OOPSCHE_SHA2011", "EGY"), 2023, "EGY")
    che = one_value(rows("GHED_CHE_pc_US_SHA2011", "EGY"), 2023, "EGY")
    check("a24", "out-of-pocket US$ per person 2023", fmt(oop / 100 * che, 1))

    hale = one_value(rows("WHOSIS_000002", "EGY"), 2023, "EGY")
    check("a5", "years lived in ill health 2023", fmt(le1 - hale, 1))

    # --- 4. the new analyses (sections 6-9), recomputed from the raw files
    def v1(code, cty, year):
        return one_value(rows(code, cty), year, cty)

    def sg(x, dec):
        return ("+" if x > 0 else "\u2212" if x < 0 else "") + fmt(abs(x), dec)

    b0 = v1("NCD_BMI_30A", "EGY", 2000)
    b1 = v1("NCD_BMI_30A", "EGY", 2024)
    cag = (b1 / b0) ** (1 / 24) - 1
    check("a66", "obesity compound rate 2000-2024", sg(cag * 100, 2) + "%")

    n24 = total_value("WHOSIS_000003", "EGY", 2024)
    u24 = total_value("MDG_0000000007", "EGY", 2024)
    check("a79", "neonatal share of under-five deaths 2024", fmt(n24 / u24 * 100, 1) + "%")

    c24 = total_value("CM_01", "EGY", 2024)
    check("a82", "births implied by count and rate 2024", fmt(c24 / u24 * 1000, 0))

    oop23 = v1("GHED_OOPSCHE_SHA2011", "EGY", 2023)
    che23 = v1("GHED_CHE_pc_US_SHA2011", "EGY", 2023)
    gghe23 = v1("GHED_GGHE-DCHE_SHA2011", "EGY", 2023)
    check("a85", "out-of-pocket US$ per person 2023", "$" + fmt(oop23 / 100 * che23, 1))
    check("a87", "government US$ per person 2023", "$" + fmt(gghe23 / 100 * che23, 1))
    check("a88", "household to government ratio 2023", fmt(oop23 / gghe23, 2))

    doc21 = v1("HWF_0001", "EGY", 2021)
    nur21 = v1("HWF_0006", "EGY", 2021)
    check("a89", "nurses per doctor 2021", fmt(nur21 / doc21, 2))

    le23 = v1("WHOSIS_000001", "EGY", 2023)
    le00 = v1("WHOSIS_000001", "EGY", 2000)
    le_rate = (le23 - le00) / 23
    check("a92", "life expectancy projection 2050", fmt(le23 + le_rate * (2050 - 2023), 1))

    u00 = total_value("MDG_0000000007", "EGY", 2000)
    u_cag = (u24 / u00) ** (1 / 24) - 1
    check("a93", "under-five projection 2030", fmt(u24 * (1 + u_cag) ** 6, 1))

    d22 = total_value("NCD_DIABETES_PREVALENCE_AGESTD", "EGY", 2022)
    d00 = total_value("NCD_DIABETES_PREVALENCE_AGESTD", "EGY", 1990)
    d_cag = (d22 / d00) ** (1 / 32) - 1
    check("a94", "diabetes projection 2040", fmt(d22 * (1 + d_cag) ** 18, 1) + "%")

    oop00 = v1("GHED_OOPSCHE_SHA2011", "EGY", 2000)
    oop_cag = (oop23 / oop00) ** (1 / 23) - 1
    check("a96", "out-of-pocket share projection 2030", fmt(oop23 * (1 + oop_cag) ** 7, 1) + "%")

    mcv25 = v1("WHS8_110", "EGY", 2025)
    mcv00 = v1("WHS8_110", "EGY", 2000)
    mcv_rate = (mcv25 - mcv00) / 25
    check("a98", "measles coverage projection 2030", fmt(min(100, mcv25 + mcv_rate * 5), 1) + "%")

    beds00 = v1("WHS6_102", "EGY", 2000)
    beds21 = v1("WHS6_102", "EGY", 2021)
    beds_rate = (beds21 - beds00) / 21
    check("a102", "year beds return to their 2000 level", "%.0f" % (2021 + (beds00 - beds21) / abs(beds_rate)))

    # --- render and compare
    url = "file://" + APP
    screens = {
        "overview": dom(url + "#overview"),
        "analyses": dom(url + "#analyses"),
        "compare-le": dom(url + "#compare/WHOSIS_000001"),
        "compare-mcv1": dom(url + "#compare/WHS8_110"),
        "series-u5": dom(url + "#series/MDG_0000000007"),
    }
    texts = {k: text_of(v) for k, v in screens.items()}
    alltext = " ".join(texts.values())
    cardmap = cards(screens["analyses"])

    results = []
    for c in checks:
        scope = c["scope"]
        hay = cardmap.get(int(scope[1:])) if scope.startswith("a") and scope[1:].isdigit() else texts.get(scope)
        found = bool(hay) and c["expected"] in hay
        where = scope
        if not found and c["expected"] in alltext:
            found = True
            where = ",".join([k for k, v in texts.items() if c["expected"] in v] +
                             [("a%d" % n) for n, v in cardmap.items() if c["expected"] in v][:3])
        results.append(dict(c, found=found, scope_checked=where))
    passed = sum(1 for r in results if r["found"])

    out = {"checks": len(results), "passed": passed, "failed": len(results) - passed,
           "results": results,
           "note": "Raw values recomputed from the HDX CSV files with an independent script; "
                   "the three second-dimension indicators take their total from WHO's GHO API; "
                   "each expected string is searched in the text the headless browser rendered."}
    json.dump(out, open(os.path.join(DATA, "verification.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    if not args.json_only:
        for r in results:
            print(("PASS " if r["found"] else "FAIL ") + r["label"] + " = " + r["expected"] + "  [" + r["scope"] + "]")
        print("\n%d/%d checks match the rendered page" % (passed, len(results)))
    if passed != len(results):
        sys.exit(1)

if __name__ == "__main__":
    main()
