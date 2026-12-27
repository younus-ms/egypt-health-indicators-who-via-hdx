# دليل الكود — CODE-GUIDE
### صحة مصر (HDX) — Egypt health indicators

---

## بالعربي

### ١. شكل المشروع
```
build_snapshot.py   ←  ينزّل ملفات HDX ويبني اللقطة (بيانات)
build/assemble.py   ←  يجمّع build/app.js من محرك البايلوت + محتوى المشروع
build/build.py      ←  يحط اللقطة + app.js جوه shell.html = الملف النهائي
verify.py           ←  يتحقق من 40 رقماً مستقلاً ويقارنها بالمتصفح
```

### ٢. `build_snapshot.py` — من الملف الخام للقطة
1. `fetch_resource()` بيسأل واجهة HDX عن مجموعة بيانات كل دولة وبياخد رابط ملف «All Health Indicators» وحجمه وتاريخ آخر تحديث.
2. `download()` بينزّل الملف لـ`data/raw/` ويتحقق من بصمة SHA-256 قبل ما يستخدمه تاني.
3. `INDICATORS` جدول فيه 32 مؤشراً: الكود، الاسم عربي/إنجليزي، الوحدة، عدد الأرقام العشرية، اتجاه «الأفضل» (up/down)، المجموعة، وقاعدة البُعد التاني لو موجودة (`api:Dim3=WEALTHQUINTILE_TOTL`).
4. الفلترة: صفوف الجنس = `SEX_BTSX`، والإقامة = `RESIDENCEAREATYPE_TOTL`.
5. لو السنة فيها أكتر من صف: `gho_total_rows()` بتسأل واجهة GHO عن صف الإجمالي، والمطابقة بالقيمة (`abs(v - want) < 1e-6`). مفيش مطابق ⇒ السنة بتتشال وتتسجل في `data/quality.json`.
6. الأصفار: `ZERO_GAP` مؤشرات العدّ اللي بيتفحص فيها الصفر المستحيل (صفر محصور بين قيمتين ≥ 100). كل صفر منشور بيتسجل.
7. المخرجات: `data/snapshot.json` (meta + series + ci)، `data/sources.json` (روابط + بصمات + أحجام)، `data/quality.json` (تكرارات، حل، أصفار، محذوفات).

### ٣. بنية اللقطة
```json
{ "meta": { "app_ar": "...", "licence": "CC BY-NC-SA 3.0 IGO",
            "retrieved_utc": "2026-12-26T15:48:02Z",
            "countries": [{ "code": "EGY", "ar": "مصر", "en": "Egypt", "role": "core" }],
            "indicators": [{ "code": "MDG_0000000007", "ar": "...", "en": "...",
                             "unit_ar": "...", "dec": 1, "direction": "down",
                             "second_dim": "Dim3=WEALTHQUINTILE_TOTL", "y0": 1945, "y1": 2024 }],
            "files": [...], "quality": {...} },
  "series": { "MDG_0000000007": { "EGY": { "2024": 22.373831 } } },
  "ci":     { "MDG_0000000007": { "EGY": { "2024": [16.34, 30.63] } } } }
```
`series[كود][دولة][سنة] = قيمة`. السنة الغائبة مش موجودة أصلاً — مفيش `null` ومفيش صفر بديل.

### ٤. `build/app.js` — المحرك
الملف متجمّع من 5 أجزاء:
- **المساعدات** (`fmt`, `sgn`, `pct`, `latest`, `earliest`, `coverage`, `chg`, `rankAt`, `pearson`, `median`, `tbl`, `figs`, `csvDownload`): كلها بتقرأ من `SER` فقط.
- **الرسوم**: `svgLine()` و`svgBars()` بيرسموا SVG بالإيد، بدون أي مكتبة. النقطة الغائبة بتبقى `null` فالخط بيتقطع.
- **الشاشات**: `viewOverview`, `viewSeries`, `viewCompare`, `viewSimulate`, `viewAnalyses`, `viewSources` — كل واحدة بترجّع HTML نصي، و`render()` بتحطه في `#view`.
- **اللغة**: `t(ar, en)` بترجّع النص حسب `LANG`، و`setDefLang()` بتحفظ الافتراضي في `localStorage` (`egy.deflang`).
- **التحليلات**: `sec()` بتعمل قسم، `ana()` بتسجل تحليلاً وتديه رقم تسلسلي، و`anaBody()` بتركّب: الأرقام (`figs`) + المعادلة (`formula`) + الافتراض (`cap`) + الخلاصة (`concl`) + سطر المصدر (`provInline`).

### ٥. التحليلات (`build/ana/*.js`) — 52 تحليلاً
كل تحليل كائن واحد:
```js
ana({
  sec: "life", inds: ["MDG_0000000007"],
  t: ["عنوان عربي", "English title"],
  s: ["سطر فرعي", "Subtitle"],
  run: function () {
    var c = chg("MDG_0000000007", "EGY", 1900, 9999);
    return { html: figs([...]), f: "المعادلة بالأرقام", as: "الافتراض", cn: "الخلاصة" };
  },
  ex: { what: [ar, en], ana: [ar, en], why: [ar, en] }
});
```
`run()` بيشتغل وقت العرض، فكل رقم في التحليل محسوب من اللقطة ومستحيل يقدم أو يتأخر عن البيانات.

### ٦. `build/build.py`
بيقرأ `data/snapshot.json` + `build/shell.html` + `build/app.js`، وبيستبدل `/*__DATA__*/` و`/*__APPJS__*/`، ويطلع `app/Egypt-Health.html`.

### ٧. `verify.py`
- بينزّل الملفات بنفسه (أو `--use-raw` لو موجودة).
- `pick()`/`one_value()` بيفلتروا بمنطقهم الخاص، و`total_value()` بياخد الإجمالي من GHO API للمؤشرات التلاتة الحرجة.
- `dom()` بيفتح Chrome headless و`--dump-dom`، و`text_of()` بيشيل الوسوم.
- `cards()` بيقسّم شاشة التحليلات لكروت مرقّمة، فالمقارنة بتحصل مع النص اللي الكارت بيطبعه فعلاً.
- النتيجة في `data/verification.json`، والكود بيرجع 1 لو أي رقم مش مطابق.

### ٨. إزاي تضيف مؤشراً جديداً
1. ضيفه في `INDICATORS` في `build_snapshot.py` (كود GHO + الوحدة + العشرية + الاتجاه).
2. شغّل `python3 build_snapshot.py` (بينزّل ويبني).
3. ضيف شرحه في `IDX` في `build/content_ex.js` (what/ana/why عربي وإنجليزي).
4. ضيف تحليلاً جديداً في `build/ana/` بنفس الشكل.
5. `python3 build/assemble.py && python3 build/build.py` ثم `python3 verify.py`.

### ٩. إزاي تضيف تحليلاً
انسخ أي `ana({...})` في `build/ana/`، غيّر `sec` و`inds` والنصوص، واستخدم المساعدات المتاحة (`latest`, `chg`, `rankAt`, `pearson`, `median`, `figs`, `tbl`). الرقم بيتحدد تلقائياً بحسب ترتيب الملفات.

---

## English

### 1. Project shape
```
build_snapshot.py   -> downloads the HDX files and builds the snapshot (data)
build/assemble.py   -> assembles build/app.js from the pilot engine + this project's content
build/build.py      -> embeds snapshot + app.js into shell.html = the single file
verify.py           -> independent check of 40 figures against a real browser
```

### 2. `build_snapshot.py` — raw file to snapshot
1. `fetch_resource()` asks the HDX API for each country's dataset and takes the «All Health Indicators» resource URL, size and last-modified date.
2. `download()` fetches it into `data/raw/` and re-verifies the SHA-256 before reuse.
3. `INDICATORS` lists 32 indicators: code, AR/EN name, unit, decimals, direction (up/down), group, and the second-dimension rule where one exists (`api:Dim3=WEALTHQUINTILE_TOTL`).
4. Filtering: sex = `SEX_BTSX`, residence = `RESIDENCEAREATYPE_TOTL`.
5. If a year has more than one row, `gho_total_rows()` asks the GHO API for the total and matches by value (`abs(v - want) < 1e-6`). No match ⇒ the year is dropped and recorded in `data/quality.json`.
6. Zeros: `ZERO_GAP` names the count indicators checked for an impossible zero (an isolated zero between two values ≥ 100). Every published zero is recorded.
7. Outputs: `data/snapshot.json`, `data/sources.json` (URLs, fingerprints, sizes), `data/quality.json`.

### 3. Snapshot shape
`series[code][country][year] = value`. A missing year is simply absent: no null, no zero substitute. `meta` carries the licence, retrieval time, indicator metadata, the download record and the quality summary the sources screen renders.

### 4. `build/app.js` — the engine
Five parts: helpers (`fmt`, `latest`, `chg`, `coverage`, `rankAt`, `pearson`, `median`, `tbl`, `figs`, `csvDownload`) that read only from `SER`; hand-written SVG charts (`svgLine`, `svgBars`) where a missing point is `null` so the line breaks; the screens (`viewOverview` … `viewSources`), each returning an HTML string that `render()` puts into `#view`; the language layer (`t(ar,en)`, `setDefLang()` storing `egy.deflang`); and the analysis framework (`sec()`, `ana()`, `anaBody()` composing figures + formula + assumption + conclusion + provenance).

### 5. Analyses (`build/ana/*.js`) — 52 of them
Each is one object with a section, the indicators it uses, bilingual title and subtitle, a `run()` that computes everything at render time and returns `{html, f, as, cn}`, and a bilingual explanation `{what, ana, why}`.

### 6. `build/build.py`
Reads the snapshot, shell and app.js, replaces `/*__DATA__*/` and `/*__APPJS__*/`, writes `app/Egypt-Health.html`.

### 7. `verify.py`
Downloads the files itself (or `--use-raw`), filters with its own logic (`pick`, `one_value`), takes the total from the GHO API for the three trap indicators (`total_value`), renders the page in headless Chrome (`dom`, `text_of`), splits the analyses screen into numbered cards (`cards`), and compares each expected string with the text the card actually prints. Writes `data/verification.json` and exits 1 on any mismatch.

### 8. Adding an indicator
Add it to `INDICATORS`, run `build_snapshot.py`, add its explanation to `IDX` in `build/content_ex.js`, add an analysis in `build/ana/`, then `assemble.py` + `build.py` + `verify.py`.

### 9. Adding an analysis
Copy any `ana({...})` block, change `sec`, `inds` and the text, and use the available helpers. Numbering follows the file order.

---

## إضافة تحليل جديد / Adding a new analysis

1. ضيف `ana({...})` في نهاية الملف المناسب في `build/ana/`. لو القسم جديد، ابدأ الملف بـ`sec("id","اسم عربي","English")`.
2. `run` بترجع `{ html, f, as, cn, ex }`: `html` الأرقام (بـ`figs` و`tbl`)، `f` المعادلة بأرقام حقيقية، `as` الافتراض، `cn` الخلاصة، و`ex` الشرح المبسط (what / ana / why). كل رقم يتحسب من `SER` وقت العرض.
3. `python3 build/assemble_app.py && python3 build/build.py`، وبعدها `python3 selftest.py` (لازم 0 أخطاء) و`python3 verify.py --use-raw`.
4. المساعدات المشتركة في `build/ana/05-helpers.js`: `latAll`, `latVals`, `zAt`, `pctile`, `fitLine`, `yoy`, `projAt`, `reqRate`, `yearsTo`, `impliedBirths`.

## شاشة النماذج / The models screen

`MODELS` في `build/app.js` (قبل `var ERRORS`): مفتاح، كود مؤشر، السنين المتاحة، سنة افتراضية، وهدف افتراضي. `modelCard` بتبني الكارت: رسم مقاس/إسقاط، جدول كل خمس سنين، المعادلة، الحساب العكسي، والافتراضات. الحالة في `state.models[key]`، والأحداث على `data-mrate` / `data-mhz` / `data-mtarget` / `data-mhist` / `data-mreset`، والتصدير عبر `csvRows("model-<key>")`.

Adding a model: append to `MODELS` with a key, an indicator code, the horizons to offer, a default horizon and a default target; the card, chart, reverse calculation and CSV follow from that.

**Engine rules that bite:** `isAdditive(code)` is true only for the two life-expectancy indicators (they move in years, not percent). Percentages with a ceiling (coverage) are projected in points, not with a compound rate. Every projection is labelled as the app's arithmetic, never as a WHO figure.
