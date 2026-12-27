#!/usr/bin/env python3
"""Build the app's snapshot from the HDX "Health Indicators" CSV files.

Source: HDX dataset "Egypt - Health Indicators" (publisher: World Health Organization)
        https://data.humdata.org/en/dataset/who-data-for-egy
        plus the same publisher's per-country datasets for the peer and neighbour countries.

What this script does, in order
  1. Downloads each country's "All Health Indicators" CSV from HDX (skips if already present
     in data/raw/ and the sha256 matches data/sources.json).
  2. Filters the long-format rows to the exact dimension the app needs: sex = Both sexes,
     residence = Total. Some indicators in the HDX export lost a second dimension
     (wealth quintile, age band), so several rows survive per country-year; those are
     resolved against WHO's own GHO API for the same country-year, by exact value match on
     the TOTAL row. Nothing is averaged or guessed: a year that cannot be matched is dropped
     and recorded in data/quality.json.
  3. Writes data/snapshot.json (embedded in the app), data/sources.json (exact download path,
     byte size, sha256, HDX last-modified) and data/quality.json (every duplicate group,
     every resolved year, every published zero treated as a gap, every dropped year).

Run:  python3 build_snapshot.py            (network needed for the GHO resolution step)
"""
import csv, hashlib, io, json, os, sys, time, urllib.request, urllib.error

ROOT = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(ROOT, "data", "raw")
DATA = os.path.join(ROOT, "data")
os.makedirs(RAW, exist_ok=True)

HDX_API = "https://data.humdata.org/api/3/action/package_show?id=who-data-for-{c}"
GHO_API = "https://ghoapi.azureedge.net/api/"

# country code -> HDX dataset slug.  EGY is the requested source; the rest are the pilot peer
# set plus Egypt's neighbours, all from the same publisher and the same HDX dataset family.
COUNTRIES = [
    ("EGY", "egy", "مصر", "Egypt", "core"),
    ("SAU", "sau", "السعودية", "Saudi Arabia", "peer"),
    ("MAR", "mar", "المغرب", "Morocco", "peer"),
    ("JOR", "jor", "الأردن", "Jordan", "peer"),
    ("TUR", "tur", "تركيا", "Türkiye", "peer"),
    ("ZAF", "zaf", "جنوب أفريقيا", "South Africa", "peer"),
    ("LBY", "lby", "ليبيا", "Libya", "neighbour"),
    ("SDN", "sdn", "السودان", "Sudan", "neighbour"),
    ("ISR", "isr", "إسرائيل", "Israel", "neighbour"),
    ("PSE", "pse", "فلسطين", "State of Palestine", "neighbour"),
]

# code, arabic name, english name, unit_ar, unit_en, decimals, direction, group,
# second-dimension rule used when the HDX export kept several rows per year
#   "api:Dim3=WEALTHQUINTILE_TOTL"  -> resolve against the GHO API total row
INDICATORS = [
    # --- life and death -------------------------------------------------------
    ("WHOSIS_000001", "متوسط العمر المتوقع عند الميلاد", "Life expectancy at birth", "سنة", "years", 1, "up", "life", ""),
    ("WHOSIS_000002", "متوسط العمر الصحي المتوقع عند الميلاد (HALE)", "Healthy life expectancy (HALE) at birth", "سنة", "years", 1, "up", "life", ""),
    ("MDG_0000000007", "وفيات الأطفال تحت 5 سنوات (لكل 1000 مولود حي)", "Under-five mortality rate (per 1,000 live births)", "لكل 1000", "per 1,000", 1, "down", "life", "api:Dim3=WEALTHQUINTILE_TOTL"),
    ("MDG_0000000001", "وفيات الرضّع (لكل 1000 مولود حي)", "Infant mortality rate (per 1,000 live births)", "لكل 1000", "per 1,000", 1, "down", "life", ""),
    ("WHOSIS_000003", "وفيات حديثي الولادة (لكل 1000 مولود حي)", "Neonatal mortality rate (per 1,000 live births)", "لكل 1000", "per 1,000", 1, "down", "life", ""),
    ("CM_01", "عدد وفيات الأطفال تحت 5 سنوات", "Number of under-five deaths", "حالة", "deaths", 0, "down", "life", "api:Dim3=WEALTHQUINTILE_TOTL"),
    ("WHOSIS_000004", "وفيات البالغين 15–60 سنة (لكل 1000)", "Adult mortality rate, ages 15–60 (per 1,000)", "لكل 1000", "per 1,000", 1, "down", "life", ""),
    ("NCDMORT3070", "احتمال الوفاة بين 30 و70 سنة من الأمراض غير المعدية", "Probability of dying between ages 30 and 70 from NCDs", "%", "%", 1, "down", "life", ""),
    ("MH_12", "معدل الانتحار المعيّر عمرياً (لكل 100 ألف)", "Age-standardised suicide rate (per 100,000)", "لكل 100 ألف", "per 100,000", 1, "down", "life", ""),
    # --- risk factors ---------------------------------------------------------
    ("NCD_DIABETES_PREVALENCE_AGESTD", "انتشار السكري، 18 سنة وأكثر، معيّر عمرياً", "Diabetes prevalence, age 18+, age-standardised", "%", "%", 1, "down", "risk", "api:Dim2=AGEGROUP_YEARS18-PLUS"),
    ("NCD_BMI_25A", "زيادة الوزن بين البالغين (BMI ≥ 25)، معيّر عمرياً", "Overweight among adults (BMI ≥ 25), age-standardised", "%", "%", 1, "down", "risk", ""),
    ("NCD_BMI_30A", "السمنة بين البالغين (BMI ≥ 30)، معيّر عمرياً", "Obesity among adults (BMI ≥ 30), age-standardised", "%", "%", 1, "down", "risk", ""),
    ("NCD_PAA", "قلة النشاط البدني بين البالغين، معيّر عمرياً", "Insufficient physical activity among adults, age-standardised", "%", "%", 1, "down", "risk", ""),
    ("SA_0000001688", "استهلاك الكحول للفرد (15 سنة وأكثر)، لتر كحول صافٍ", "Alcohol consumption per capita (15+), litres of pure alcohol", "لتر", "litres", 2, "down", "risk", ""),
    # --- health system and money ---------------------------------------------
    ("HWF_0001", "الأطباء لكل 10 آلاف نسمة", "Medical doctors per 10,000 population", "لكل 10 آلاف", "per 10,000", 1, "up", "system", ""),
    ("HWF_0006", "هيئة التمريض والقبالة لكل 10 آلاف نسمة", "Nursing and midwifery personnel per 10,000 population", "لكل 10 آلاف", "per 10,000", 1, "up", "system", ""),
    ("WHS6_102", "أسرّة المستشفيات لكل 10 آلاف نسمة", "Hospital beds per 10,000 population", "لكل 10 آلاف", "per 10,000", 1, "up", "system", ""),
    ("GHED_CHE_pc_US_SHA2011", "الإنفاق الصحي الجاري للفرد (دولار أمريكي)", "Current health expenditure per capita (US$)", "دولار", "US$", 1, "up", "system", ""),
    ("GHED_OOPSCHE_SHA2011", "الإنفاق من الجيب كنسبة من الإنفاق الصحي الجاري", "Out-of-pocket spending as a share of current health expenditure", "%", "%", 1, "down", "system", ""),
    ("GHED_GGHE-DCHE_SHA2011", "الإنفاق الحكومي العام على الصحة كنسبة من الإنفاق الصحي", "Domestic general government health spending as a share of current health expenditure", "%", "%", 1, "up", "system", ""),
    ("GHED_CHEGDP_SHA2011", "الإنفاق الصحي الجاري كنسبة من الناتج المحلي الإجمالي", "Current health expenditure as a share of GDP", "%", "%", 1, "up", "system", ""),
    # --- services and outcomes ----------------------------------------------
    ("WHS8_110", "تغطية الجرعة الأولى من لقاح الحصبة (MCV1)", "Measles first-dose (MCV1) immunisation coverage", "%", "%", 1, "up", "services", ""),
    ("VACCINECOVERAGE_DTP1", "تغطية الجرعة الأولى من لقاح الدفتيريا/التيتانوس/السعال الديكي (DTP1)", "DTP1 immunisation coverage", "%", "%", 1, "up", "services", ""),
    ("MDG_0000000020", "معدل حدوث السل (لكل 100 ألف نسمة في السنة)", "Tuberculosis incidence (per 100,000 population per year)", "لكل 100 ألف", "per 100,000", 1, "down", "services", ""),
    ("TB_1", "تغطية علاج السل", "Tuberculosis treatment coverage", "%", "%", 1, "up", "services", ""),
    ("NUTSTUNTINGPREV", "انتشار التقزّم بين الأطفال تحت 5 سنوات (نموذج)", "Stunting prevalence among children under 5 (model-based)", "%", "%", 1, "down", "services", ""),
    ("WSH_WATER_BASIC", "السكان الذين يستخدمون خدمة مياه شرب أساسية على الأقل", "Population using at least basic drinking-water services", "%", "%", 1, "up", "services", ""),
    ("WSH_SANITATION_BASIC", "السكان الذين يستخدمون خدمة صرف صحي أساسية على الأقل", "Population using at least basic sanitation services", "%", "%", 1, "up", "services", ""),
    ("UHC_INDEX_REPORTED", "مؤشر تغطية الخدمات الصحية (SDG 3.8.1)", "UHC service coverage index (SDG 3.8.1)", "نقطة من 100", "index 0–100", 1, "up", "services", ""),
    ("RS_198", "معدل الوفيات المرورية المقدر (لكل 100 ألف)", "Estimated road traffic death rate (per 100,000)", "لكل 100 ألف", "per 100,000", 1, "down", "services", ""),
    ("WHS3_62", "عدد حالات الحصبة المُبلَّغ عنها", "Measles – number of reported cases", "حالة", "cases", 0, "down", "services", ""),
    ("MALARIA_EST_INCIDENCE", "حدوث الملاريا المقدر (لكل 1000 من المعرضين للخطر)", "Estimated malaria incidence (per 1,000 population at risk)", "لكل 1000", "per 1,000", 2, "down", "services", ""),
]

# Count indicators where a published zero sitting between real values is a reporting
# artefact, not a measurement.  Kept deliberately narrow and named in the app.
ZERO_GAP = {"WHS3_62"}

SRC_NOTE = {
    "WHS3_62": ("حالات الحصبة المُبلَّغ عنها: صفر منشور بين أرقام حقيقية عُومل كفراغ إبلاغ، لا كقياس، وهو مذكور في صفحة المصادر.",
                "Reported measles cases: a published zero between real values is treated as a reporting gap, not a measurement, and is named on the sources screen."),
}


def sha256(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def http_json(url, tries=3):
    last = None
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "opendata-egypt-health/1.0"})
            with urllib.request.urlopen(req, timeout=90) as r:
                return json.loads(r.read().decode("utf-8"))
        except Exception as e:  # noqa: BLE001
            last = e
            time.sleep(2 + 2 * i)
    raise RuntimeError("failed: %s (%s)" % (url, last))


def fetch_resource(country_slug):
    """Return the HDX 'All Health Indicators' resource record for one country."""
    d = http_json(HDX_API.format(c=country_slug))
    if not d.get("success"):
        raise RuntimeError("HDX package_show failed for " + country_slug)
    res = d["result"]
    allres = [r for r in res["resources"] if r["name"].lower().startswith("all health")]
    if not allres:
        raise RuntimeError("no 'All Health Indicators' resource for " + country_slug)
    r = allres[0]
    return {
        "dataset_id": res["id"],
        "dataset_title": res["title"],
        "dataset_page": "https://data.humdata.org/dataset/" + res["name"],
        "resource_name": r["name"],
        "resource_url": r["url"],
        "resource_bytes": r.get("size"),
        "resource_last_modified": r.get("last_modified"),
        "licence_id": res.get("license_id"),
        "licence_title": res.get("license_title"),
        "licence_other": res.get("license_other"),
        "metadata_modified": res.get("metadata_modified"),
    }


def download(country_slug, meta):
    path = os.path.join(RAW, country_slug + ".csv")
    want = meta.get("sha256")
    if os.path.exists(path) and want and sha256(path) == want:
        return path
    tmp = path + ".part"
    req = urllib.request.Request(meta["resource_url"], headers={"User-Agent": "opendata-egypt-health/1.0"})
    with urllib.request.urlopen(req, timeout=180) as r, open(tmp, "wb") as f:
        while True:
            b = r.read(1 << 20)
            if not b:
                break
            f.write(b)
    os.replace(tmp, path)
    return path


def gho_total_rows(code, cty, rule):
    """Fetch WHO GHO rows for one indicator/country and keep the TOTAL row per year."""
    dim, want = rule.replace("api:", "").split("=", 1)   # e.g. Dim3=WEALTHQUINTILE_TOTL
    url = GHO_API + code + "?$filter=SpatialDim%20eq%20%27" + cty + "%27"
    d = http_json(url)
    out = {}
    for row in d.get("value", []):
        if row.get("Dim1") != "SEX_BTSX":
            continue
        if row.get(dim) != want:
            continue
        y = row.get("TimeDim")
        if y is None:
            continue
        out[int(y)] = float(row["NumericValue"])
    return out


def main():
    sources = {"retrieved_utc": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()), "hdx_api": HDX_API, "gho_api": GHO_API, "countries": {}}
    quality = {"duplicate_groups": [], "resolved": {}, "dropped": [], "zero_gaps": [], "api_unavailable": []}

    # ---- 1. resources ------------------------------------------------------
    for cty, slug, ar, en, role in COUNTRIES:
        print("HDX:", cty, slug)
        meta = fetch_resource(slug)
        path = download(slug, meta)
        meta["file"] = os.path.relpath(path, ROOT)
        meta["sha256"] = sha256(path)
        meta["bytes"] = os.path.getsize(path)
        meta["rows"] = sum(1 for _ in open(path, encoding="utf-8")) - 1
        sources["countries"][cty] = meta

    # ---- 2. resolve the indicators whose second dimension the export lost --
    rules = {code: rule for (code, _a, _e, _ua, _ue, _d, _dir, _g, rule) in INDICATORS if rule}
    total_rows = {}
    for code, rule in rules.items():
        for cty, slug, ar, en, role in COUNTRIES:
            try:
                total_rows[(code, cty)] = gho_total_rows(code, cty, rule)
                print("GHO:", code, cty, len(total_rows[(code, cty)]), "total years")
            except Exception as e:  # noqa: BLE001
                print("GHO FAILED", code, cty, e)
                quality["api_unavailable"].append({"code": code, "country": cty, "error": str(e)})
                total_rows[(code, cty)] = {}

    # ---- 3. build the series ----------------------------------------------
    series, ci = {}, {}
    for code, ar, en, ua, ue, dec, direction, group, rule in INDICATORS:
        series[code], ci[code] = {}, {}
    for cty, slug, ar, en, role in COUNTRIES:
        path = os.path.join(RAW, slug + ".csv")
        rows = list(csv.DictReader(open(path, encoding="utf-8")))
        by_code = {}
        for r in rows:
            by_code.setdefault(r["GHO (CODE)"], []).append(r)
        for code, ar, en, ua, ue, dec, direction, group, rule in INDICATORS:
            got = by_code.get(code, [])
            if not got:
                continue
            types = {r["DIMENSION (TYPE)"] for r in got if r["DIMENSION (TYPE)"]}
            sel = got
            if "SEX" in types:
                sel = [r for r in sel if r["DIMENSION (CODE)"] == "SEX_BTSX"]
            if "RESIDENCEAREATYPE" in types:
                sel = [r for r in sel if r["DIMENSION (CODE)"] == "RESIDENCEAREATYPE_TOTL"]
            per_year = {}
            for r in sel:
                try:
                    y = int(float(r["YEAR (DISPLAY)"]))
                    v = float(r["Numeric"]) if r["Numeric"] not in ("", None) else None
                except (TypeError, ValueError):
                    continue
                if v is None:
                    continue
                per_year.setdefault(y, []).append((v, r.get("Low"), r.get("High")))
            dup_years = {y: vals for y, vals in per_year.items() if len(vals) > 1}
            if dup_years:
                quality["duplicate_groups"].append({"code": code, "country": cty, "years": len(dup_years),
                                                    "max_rows_per_year": max(len(v) for v in dup_years.values())})
            totals = total_rows.get((code, cty), {}) if rule else {}
            for y, vals in sorted(per_year.items()):
                if len(vals) == 1:
                    v, lo, hi = vals[0]
                else:
                    if not rule:
                        quality["dropped"].append({"code": code, "country": cty, "year": y, "reason": "duplicate rows, no resolution rule"})
                        continue
                    want = totals.get(y)
                    hit = [x for x in vals if want is not None and abs(x[0] - want) < 1e-6]
                    if not hit:
                        quality["dropped"].append({"code": code, "country": cty, "year": y,
                                                   "reason": "no exact match to the WHO total row",
                                                   "candidates": [x[0] for x in vals], "total_row": want})
                        continue
                    v, lo, hi = hit[0]
                    quality["resolved"].setdefault(code, {"years": 0, "rule": rule})
                    quality["resolved"][code]["years"] += 1
                series[code].setdefault(cty, {})[str(y)] = round(v, 6)
                if lo not in ("", None) and hi not in ("", None):
                    try:
                        ci[code].setdefault(cty, {})[str(y)] = [round(float(lo), 4), round(float(hi), 4)]
                    except ValueError:
                        pass

    # ---- 4. published zeros that cannot be measurements -------------------
    # A zero is treated as a gap only when it is IMPOSSIBLE as a measurement:
    # an isolated zero (year-1 and year+1 both published) with both neighbours >= 100
    # in a count indicator.  Every other published zero is shown as published.
    for code in ZERO_GAP:
        for cty in series[code]:
            vals = series[code][cty]
            drop = []
            for ys in sorted(int(y) for y in vals):
                if vals[str(ys)] != 0:
                    continue
                a, b = vals.get(str(ys - 1)), vals.get(str(ys + 1))
                if a is not None and b is not None and a >= 100 and b >= 100:
                    quality["zero_gaps"].append({"code": code, "country": cty, "year": ys,
                                                 "previous_value": a, "next_value": b})
                    drop.append(str(ys))
            for ys in drop:
                del vals[ys]
    # record every published zero in a count series, for transparency
    quality["published_zeros"] = []
    for code in ZERO_GAP:
        for cty in series[code]:
            for ys, v in sorted(series[code][cty].items(), key=lambda kv: int(kv[0])):
                if v == 0:
                    quality["published_zeros"].append({"code": code, "country": cty, "year": int(ys)})

    # ---- 5. meta -----------------------------------------------------------
    inds = []
    for code, ar, en, ua, ue, dec, direction, group, rule in INDICATORS:
        ys = [int(y) for c in series[code] for y in series[code][c]]
        note_ar, note_en = SRC_NOTE.get(code, ("", ""))
        inds.append({
            "code": code, "ar": ar, "en": en, "unit_ar": ua, "unit_en": ue, "dec": dec,
            "direction": direction, "group": group, "gho_name": en,
            "y0": min(ys) if ys else None, "y1": max(ys) if ys else None,
            "second_dim": rule.replace("api:", "") if rule else "",
            "note_ar": note_ar, "note_en": note_en,
        })
    # compact source + quality record for the app's sources screen
    meta_files = []
    for cty, slug, ar, en, role in COUNTRIES:
        m = sources["countries"][cty]
        meta_files.append({"country": cty, "url": m["resource_url"], "bytes": m["bytes"],
                           "sha256": m["sha256"], "last_modified": m["resource_last_modified"],
                           "rows": m["rows"], "dataset_page": m["dataset_page"]})
    dup_by_code = {}
    for d in quality["duplicate_groups"]:
        e = dup_by_code.setdefault(d["code"], {"code": d["code"], "max_rows_per_year": 0, "egypt_years": 0, "countries": 0})
        e["max_rows_per_year"] = max(e["max_rows_per_year"], d["max_rows_per_year"])
        e["countries"] += 1
        if d["country"] == "EGY":
            e["egypt_years"] = d["years"]
    meta_quality = {
        "duplicate_indicators": sorted(dup_by_code.values(), key=lambda x: -x["max_rows_per_year"]),
        "resolved_years_total": sum(v["years"] for v in quality["resolved"].values()),
        "resolved": {k: v["years"] for k, v in quality["resolved"].items()},
        "dropped": len(quality["dropped"]),
        "zero_gaps": quality["zero_gaps"],
        "published_zeros": quality["published_zeros"],
        "api_unavailable": quality["api_unavailable"],
    }
    meta = {
        "files": meta_files,
        "quality": meta_quality,
        "app": "Egypt health (HDX)",
        "app_ar": "صحة مصر (HDX)",
        "app_en": "Egypt health (HDX)",
        "publisher_ar": "منظمة الصحة العالمية، منشورة على مركز بيانات المساعدات الإنسانية (HDX)",
        "publisher_en": "World Health Organization, published on the Humanitarian Data Exchange (HDX)",
        "dataset_ar": "مؤشرات الصحة لمصر — مجموعة بيانات HDX رقم who-data-for-egy",
        "dataset_en": "Health Indicators for Egypt — HDX dataset who-data-for-egy",
        "licence": "CC BY-NC-SA 3.0 IGO",
        "licence_url": "https://www.who.int/about/policies/publishing/copyright",
        "licence_note_ar": "نسبة العمل إلى منظمة الصحة العالمية، غير تجاري، والمشاركة بالمثل. أي استخدام تجاري يحتاج موافقة كتابية من المنظمة.",
        "licence_note_en": "Attribution to WHO, non-commercial, share-alike. Any commercial use needs written permission from WHO.",
        "retrieved_utc": sources["retrieved_utc"],
        "countries": [{"code": c, "ar": a, "en": e, "role": r} for c, s, a, e, r in COUNTRIES],
        "indicators": inds,
    }
    snap = {"meta": meta, "series": series, "ci": ci}
    os.makedirs(DATA, exist_ok=True)
    json.dump(snap, open(os.path.join(DATA, "snapshot.json"), "w", encoding="utf-8"), ensure_ascii=False, sort_keys=True)
    json.dump(sources, open(os.path.join(DATA, "sources.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1, sort_keys=True)
    json.dump(quality, open(os.path.join(DATA, "quality.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1, sort_keys=True)

    n = sum(len(v) for c in series.values() for v in c.values())
    print("indicators", len(inds), "countries", len(COUNTRIES), "values", n)
    print("resolved years", {k: v["years"] for k, v in quality["resolved"].items()})
    print("dropped", len(quality["dropped"]), "zero gaps", len(quality["zero_gaps"]))
    print("snapshot bytes", os.path.getsize(os.path.join(DATA, "snapshot.json")))


if __name__ == "__main__":
    main()
