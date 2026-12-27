# Project log — صحة مصر (HDX) / Egypt health indicators

**Date:** 26 December 2026
**Requested by:** Mohamed, via Instinct — one Open Data project per source, built in the same shape as the WHO GHO pilot already in the «Open Data» Drive folder.
**Source assigned:** HDX dataset «Egypt - Health Indicators» (publisher: World Health Organization) — https://data.humdata.org/en/dataset/who-data-for-egy
**Delivered:** `Egypt-Health.html` + source zip + README (AR/EN) + this log + `CODE-GUIDE.md` + `shots/` in the folder «صحة مصر (HDX) — Egypt health indicators (WHO via HDX)» inside «Open Data».

## 1. Source check (before building)
- HDX package API answered on 26 Dec 2026: `package_show?id=who-data-for-egy` returned 35 resources, the largest being «All Health Indicators for Egypt» (10,113,024 bytes, last modified 2026-12-15).
- Licence stated on the dataset page: `hdx-other` → *Creative Commons Attribution-NonCommercial-ShareAlike 3.0 IGO (CC BY-NC-SA 3.0 IGO)*. Recorded in the app and README with the practical meaning and the commercial-use restriction.
- The same dataset family exists for the peer set and for Egypt's neighbours (`who-data-for-sau|mar|jor|tur|zaf|lby|sdn|isr|pse`), so the comparison screen could be built from one publisher rather than mixing sources. All ten «All Health Indicators» CSVs were downloaded (94 MB total).
- WHO's GHO API (`ghoapi.azureedge.net`) was reachable and was used **only** for the second-dimension step in §3.

## 2. Indicator set (32)
Life and death: life expectancy, healthy life expectancy, under-five mortality, infant mortality, neonatal mortality, number of under-five deaths, adult mortality 15–60, probability of dying 30–70 from NCDs, suicide rate.
Risk factors: diabetes (18+, age-standardised), overweight, obesity, insufficient physical activity, recorded alcohol per capita.
System: doctors, nursing and midwifery, hospital beds, current health expenditure per capita, out-of-pocket share, government share, health spending as % of GDP.
Services: MCV1, DTP1, TB incidence, TB treatment coverage, stunting, basic water, basic sanitation, UHC index, road traffic death rate, reported measles cases, malaria incidence.

Egypt plus Saudi Arabia, Morocco, Jordan, Türkiye, South Africa (the pilot peer set) and Libya, Sudan, Israel, Palestine (neighbours). 9,640 stored values.

## 3. A real data error caught before delivery (the dimension trap)
The HDX long-format CSV carries one row per (indicator, year, dimension). For three indicators the export **dropped the second dimension**, so a single country-year arrives with several rows:

| Indicator | Rows per year (max) | Second dimension lost |
|---|---|---|
| `MDG_0000000007` under-five mortality | 6 | wealth quintile (Q1–Q5 + total) |
| `CM_01` number of under-five deaths | 6 | wealth quintile |
| `NCD_DIABETES_PREVALENCE_AGESTD` | 2 | age band (18+ / 30+) |

Concretely: Egypt's under-five mortality for 2024 appears as 32.54, 25.19, 22.22, 19.11, 14.24 and **22.37**. A naive read that takes the first or last row stores a wealth quintile as the national rate. `build_snapshot.py` therefore asks WHO's GHO API for the TOTAL row (`Dim3=WEALTHQUINTILE_TOTL`, `Dim2=AGEGROUP_YEARS18-PLUS`) for the same country-year and keeps the CSV row whose value matches exactly (|Δ| < 1e-6). 820 country-years were resolved this way; 0 were dropped; every duplicate group is recorded in `data/quality.json` and summarised on the sources screen inside the app.

## 4. Zeros and gaps
- A missing year stays missing: no interpolation, no averaging, no borrowing from a neighbouring year.
- Published zeros are shown as published. In «reported measles cases» a zero usually means no report was filed, and the app says so in the indicator's explanation.
- The build runs an impossible-zero check (an isolated zero between two values ≥ 100 in a count series). It found no case that met the condition, so no zero was removed; the 8 published zeros in the measles series are recorded in `data/quality.json` and left in place.

## 5. Build
- Single self-contained HTML (677 KB): shell + engine + content + 52 analyses + snapshot embedded as JSON.
- Reused the approved visual language and engine of the WHO GHO pilot (same CSS system, same chart helpers, same analysis framework); all content, indicators, screens' copy and analyses are this project's own.
- Bilingual AR/EN with a configurable default language (localStorage), Arabic RTL.
- Collapsed «شرح مبسط / Plain explanation» on every screen, chart, table, control, indicator and analysis.
- Simulation: additive for years-based indicators, compound for rates; formula printed; measured vs projected separated on the chart; reverse calculation for a target.
- CSV export on every screen; full snapshot export from the sources screen.
- Built-in self-test (`?selftest=1`).

## 6. Checks performed
1. **Self-test in headless Chrome:** 0 JS errors; 6 screens × 2 languages; 52 analyses rendered in each language; 54 explanation blocks per language; charts and tables counted per screen.
2. **Independent figure check:** `verify.py` downloads the ten CSVs itself, recomputes 40 figures (including the three dimension-trap totals from the GHO API and four computed figures: LE change, under-five fall, out-of-pocket dollars per person, years lived in ill health) with no shared code, and compares them with the text the page prints in headless Chrome: **40/40**.
3. **Visual check:** 12 screenshots inspected (RTL/LTR layout, charts, tables, long Arabic strings, the sources tables). No overflow or truncation found after the fixes.
4. **Text check:** every figure in every analysis is computed at render time from the snapshot; conclusions interpolate those values, so no conclusion can drift from the data.

## 7. Known limits (stated in the app too)
- National figures only: no governorate breakdown.
- Many values are model estimates (child mortality, diabetes, stunting, malaria), revised backwards by WHO.
- The latest year differs by indicator: 2025 (measles, TB, malaria), 2024 (child mortality, stunting), 2023 (life expectancy, health spending), 2022 (diabetes, inactivity), 2021 (doctors, beds).
- Spending per person is in current US dollars, so it carries exchange-rate and inflation effects.
- No service quality, waiting time, patient experience or cost per case.

## 8. Files
`Egypt-Health.html`, `README.md`, `LOG.md`, `CODE-GUIDE.md`, `shots/` (12 PNG), `build/` (shell, app.js, content files, ana/*.js, assemble.py, build.py), `build_snapshot.py`, `data/` (snapshot, sources, quality, verification), `verify.py`, and the source zip.

## 9. Next
- Mohamed to open the file; if the shape is right, the same treatment for the next sources in the hundred.

## 10. v2 — 103 analyses, a models screen, re-verification (2026-12-26)

**Why:** the standard for this set was raised: at least 100 numbered analyses, more simulations, and a re-check that the page's figures match an independent recomputation.

**What changed**
- Analyses 52 -> 103; the first 52 keep their numbers. New sections: 53-65 spread and position (coefficient of variation, percentile, range 2000 vs latest, gap to the median, distance to the best in standard deviations, neighbours vs peers, the most unusual profile, rank mobility, convergence, money vs outcomes); 66-78 trends and breaks (compound rates, biggest single-year jump and drop, decade and five-year blocks, plateau runs, halving and doubling times, two-period slopes, R2 of a line, worst three-year window, measles volatility, indicators that worsened, indicators at their ceiling); 79-91 composition and decomposition (neonatal and infant shares, death-count split into rate and births, implied births, financing mix, out-of-pocket and government dollars per person, household/government ratio, beds and nurses per doctor, vaccination drop-out, TB incidence against coverage, double burden, spending growth split into economy and share); 92-103 models and projections (life expectancy to 2050, child mortality to 2030 against 25, diabetes and obesity to 2040, spending to 2035, out-of-pocket to 30%, doctors to 20 per 10,000, measles to 95%, years to catch the median, threshold-crossing years, the year beds return to 2000, three paces for 2040).
- New screen: Models (8 models). Rate, horizon and target per model; measured and projected kept apart; formula with real numbers; reverse calculation for the target; CSV export.
- Bug fixed: setLang and setDefLang were referenced but never defined, so the language toggle and the default-language selector did nothing in the delivered version (only ?lang=en worked). Both are implemented, and the self-test clicks the toggle both ways.
- anaBody accepts a plain explanation defined inside the analysis' returned object, and catches a failing analysis instead of blanking the screen (the failure goes into the error list the self-test reads).

**What the new analyses found** (arithmetic on the stored snapshot, no causal claims)
- Spending per person x2.04 (2000-2023) while health's share of output stayed flat: 4.92% -> 4.88%.
- Out-of-pocket 57.2% ($80.9 per person a year); household/government ratio 1.77 against 1.78 in 2000.
- Beds 19.2 -> 10.6 per 10,000, doctors 4.9 -> 11.8, nurses 18.5 -> 19.5: nurses per doctor 3.7 -> 1.65.
- Three regressions: service coverage index 73 -> 71, basic water 99.0% -> 97.3%, beds halved.
- Obesity 13.5% -> 43.9% (x3.3) and diabetes 10.6% -> 27.8% are the fastest-growing series; at the 2000-2024 pace obesity reaches 59.5% by 2040.

**Verification:** verify.py 53 checks, 53/53 match the rendered page (14 new, including six projections); selftest.py 618 steps, 0 JS errors, 103 analyses with 103 formulas, conclusions and explanations in each language; visual review of 14 screenshots (7 screens x Arabic/English).

**Structure change:** build/assemble.py needed a pilot file outside this project, and the part files it merged duplicated what build/app.js holds, so both were removed. build/app.js is the single source of the engine and screens, build/ana/*.js holds the analyses, build/assemble_app.py merges them, build/build.py writes the single file.
