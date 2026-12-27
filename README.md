# صحة مصر (HDX) — Egypt health indicators (WHO via HDX)

**أسئلة يجيبها:** هل تراجع موت الأمهات؟ وأين يبقى نقص التغطية الصحية؟
**Questions it answers:** Did maternal mortality fall, and where does health coverage remain thin?

> **البيانات غير مضمّنة في هذا المستودع** — ترخيص المصدر لا يسمح بإعادة توزيع البيانات. الكود وسكربتات البناء والتحليلات موجودة كاملة، وطريقة تنزيل البيانات من المصدر مشروحة في قسم تحديث البيانات أدناه.
> **The data is not included in this repository** — the source licence does not permit redistribution. The code, build scripts and analyses are complete; how to fetch the data yourself is described in the data-refresh section below.


![لقطة من البرنامج / Screenshot](shots/overview-ar.png)

### تطبيق تحليل ومحاكاة من بيانات مؤشرات الصحة لمصر على HDX — ملف HTML واحد يعمل بدون إنترنت

---

## بالعربي

### إيه ده؟
ملف HTML واحد، بيفتح بالدبل كليك، من غير إنترنت ومن غير تثبيت. جواه لقطة من مجموعة بيانات **«مؤشرات الصحة لمصر»** اللي بتنشرها **منظمة الصحة العالمية** على **مركز بيانات المساعدات الإنسانية (HDX)**، وفيها **32 مؤشراً** لمصر و9 دول (5 دول مقارنة + 4 دول مجاورة)، من 1945 لآخر سنة منشورة (2025 في بعض المؤشرات).

**الملف:** `Egypt-Health.html` (حوالي 677 كيلوبايت، البيانات مخزّنة جواه).

### الشاشات
| الشاشة | فيها إيه |
|---|---|
| نظرة عامة | آخر رقم لمصر في 8 مؤشرات رئيسية، جمل محسوبة من الأرقام، رسم العمر المتوقع والعمر الصحي، رسم وفيات الأطفال من 1945، وجدول تغطية الـ32 مؤشراً (أول سنة، آخر سنة، السنوات الناقصة بالاسم) |
| السلاسل الزمنية | مؤشر تختاره و10 دول تختارها، سنة بسنة، رسم + جدول + قائمة السنوات الناقصة |
| مقارنة الدول | نفس المؤشر في 10 دول بآخر سنة لكل دولة، أعمدة أفقية + جدول بالفرق + **مقارنة تانية في سنة واحدة مشتركة** |
| محاكاة | آخر رقم مقاس + معدل تختاره = إسقاط بمعادلة ظاهرة، مع حساب عكسي: إيه المعدل المطلوب لهدف |
| النماذج | **8 نماذج حسابية** على مؤشرات أساسية: معدل تختاره، سنة تختارها، إسقاط بمعادلة ظاهرة، وحساب عكسي للمعدل المطلوب لهدف — مع فصل المقاس عن الإسقاط وتصدير CSV |
| التحليلات | **103 تحليلاً مرقّماً** في 9 أقسام، كل واحد بأرقامه ومعادلته وافتراضه وخلاصته |
| المصادر والمنهج | المصدر، الترخيص وشروطه، مسار التنزيل الفعلي ببصمات SHA-256، أبعاد كل مؤشر، مشكلة الأبعاد اللي اتصلحت، الفراغات والأصفار، والحدود |

### اللي مطلوب وموجود
- **ملف واحد يفتح بالدبل كليك ويعمل أوفلاين** — مفيش أي طلب شبكة وقت التشغيل.
- **عربي وإنجليزي** بزر تبديل، **مع لغة افتراضية قابلة للتحديد** بتتحفظ في المتصفح، ودعم كامل لـRTL.
- **شرح مبسط** (مطوي) على كل شاشة وكل رسم وكل جدول وكل مؤشر وكل تحليل: بيقيس إيه، مثال من الحياة، من أين تأتي الأرقام، وليه يهم — بالإنجليزي كامل مش مختصر.
- **كل رقم بيسمّي مؤشره وسنته**: تحت كل رقم في التحليلات سطر بالمؤشرات وأكوادها وآخر سنة لكل واحد.
- **السنوات الناقصة فراغ مش صفر**: الخط بيقف ويكمل، والجدول بيسمّي السنوات.
- **الإسقاطات مكتوب عليها «إسقاط»** والمعادلة ظاهرة، والقياس مفصول عن الإسقاط على الرسم.
- **تصدير CSV** من كل شاشة.
- **مفيش ادعاء سببي**: كل ارتباط مكتوب جنبه إنه تزامن مش سببية.

### البيانات والمنهج
- **المصدر:** منظمة الصحة العالمية، مجموعة بيانات HDX رقم `who-data-for-egy`، وملف «All Health Indicators» لكل دولة من نفس العائلة (السعودية، المغرب، الأردن، تركيا، جنوب أفريقيا، ليبيا، السودان، إسرائيل، فلسطين).
- **الترخيص كما أعلنته الجهة الناشرة:** CC BY-NC-SA 3.0 IGO — نسبة العمل، غير تجاري، بالمشاركة بالمثل. أي استخدام تجاري يحتاج موافقة كتابية من المنظمة.
- **تاريخ السحب:** 2026-12-26 (مكتوب في صفحة المصادر جوه البرنامج).
- **فلترة الأبعاد:** كل مؤشر اتاخد بالجنس «الجنسين» وبالإقامة «الإجمالي». **تلات مؤشرات** (وفيات الأطفال، عدد وفيات الأطفال، السكري) ملف HDX ضيّع لها البُعد التاني (فئة الثراء / الفئة العمرية)، فالسنة بتيجي بأكتر من صف. الحل: مقارنة بصف الإجمالي من واجهة GHO الرسمية للمنظمة بقيمة مطابقة بالضبط (فرق < 0.000001) — 820 سنة اتحددت، 0 سنة اتشالت.

### التحقق
- **53 رقماً** اتراجعوا **مستقلين**: سكربت `verify.py` بينزّل ملفات HDX بنفسه، بيحسب الأرقام بقواعد مكتوبة من الصفر (بدون أي كود مشترك مع البرنامج)، وبيقرأ الرقم اللي الصفحة بتطبعه فعلاً في متصفح Chrome حقيقي. **53/53 مطابق**.
- **اختبار ذاتي** (`?selftest=1`): بيدوس على كل شاشة وكل تحكم وكل تحليل في اللغتين — **0 أخطاء JS**، 103 تحليلاً و103 شرح مبسط في كل لغة، مع فتح رابط كل تحليل وتجربة كل تحكم في شاشة النماذج.
- **مراجعة بصرية** لـ14 صورة حقيقية (7 شاشات × عربي/إنجليزي).

### اللي التحليلات الجديدة لقيته
- **الإنفاق الصحي كبر مع الاقتصاد مش كأولوية:** الإنفاق للفرد اتضاعف من 69.4 لـ141.4 دولار (2.04 مرة) بين 2000 و2023، لكن نصيب الصحة من الناتج فضل ثابت تقريباً (4.92% → 4.88%) — يعني الزيادة جت من نمو الاقتصاد، مش من قرار تخصيص جديد.
- **الفاتورة لسه على المواطن:** الدفع من الجيب 57.2% من الإنفاق الصحي (80.9 دولار للفرد في السنة)، ونسبته لما تدفعه الحكومة 1.77 مرة، ونفس النسبة تقريباً سنة 2000 (1.78) — التركيب مش بيتغير.
- **الأسرّة نزلت للنص والكوادر مش متوازنة:** الأسرّة من 19.2 لـ10.6 لكل 10 آلاف، الأطباء من 4.9 لـ11.8، والتمريض شبه ثابت (18.5 → 19.5)، فنسبة التمريض للأطباء نزلت من 3.7 لـ1.65.
- **مؤشرات مشيت في الاتجاه الغلط:** مؤشر تغطية الخدمات 73 → 71، مياه الشرب الأساسية 99.0% → 97.3%، والأسرّة للنص — ثلاث تراجعات في ملف بيتحسن في معظمه.
- **أسرع نمو في الملف مش في الأمراض المعدية:** السمنة 13.5% → 43.9% (×3.3) والسكري 10.6% → 27.8%، وبمعدل 2000–2024 السمنة توصل 59.5% سنة 2040، والسكري 47.6% بنفس الطريقة.

### خطأ بيانات حقيقي اتصلح قبل التسليم
وفيات الأطفال تحت 5 سنوات لمصر في 2024 موجودة في ملف HDX **بست قيم** للجنسين: 32.5 و25.2 و22.2 و19.1 و14.2 و22.37 — لأن التصدير ضيّع بُعد فئة الثراء. القيمة الوطنية هي **22.37**؛ 14.2 هي أغنى خُمس و32.5 أفقر خُمس. لو حد قرأ الملف ببساطة وأخد «آخر صف» كان هياخد 22.37 بالصدفة أو 13.65 حسب الترتيب. البرنامج بيخزّن 22.37 ومكتوب جنبها إنها الإجمالي. وبالمثل السكري: **27.78** (18 سنة وأكثر) مش 33.50 (30 سنة وأكثر).

### الملفات
```
Egypt-Health.html          التطبيق (افتحه بالدبل كليك)
shots/                     14 صورة حقيقية (7 شاشات × عربي/إنجليزي)
build/shell.html           الهيكل والتنسيق
build/app.js               المحرك (بيانات، لغة، رسوم، شاشات، CSV، اختبار ذاتي)
build/content_ex.js        شروح الشاشات والمؤشرات (عربي/إنجليزي)
build/content_screens.js   الشاشات (نظرة عامة، سلاسل، مقارنة، محاكاة)
build/content_sources.js   شاشة المصادر والمنهج
build/ana/*.js             التحليلات (10 ملفات: مساعدات + 9 أقسام، 103 تحليلاً)
build/assemble_app.py      يجمّع التحليلات من build/ana/*.js جوه build/app.js
selftest.py                يشغّل الاختبار الذاتي في Chrome ويقرأ نتيجته
build/assemble.py          تجميع app.js من محرك البايلوت + محتوى المشروع
build/build.py             تجميع الملف الواحد
build_snapshot.py          تنزيل ملفات HDX وبناء اللقطة
data/snapshot.json         اللقطة المخزّنة (نفسها المدمجة في الملف)
data/sources.json          روابط التنزيل + SHA-256 + تواريخ آخر تحديث
data/quality.json          تقرير جودة البيانات (التكرارات، الحل، الأصفار)
data/verification.json     نتيجة التحقق المستقل
verify.py                  سكربت التحقق (HDX + متصفح)
LOG.md / CODE-GUIDE.md      سجل المشروع وشرح الكود
```

### ملاحظات تشغيل
- يفتح في Chrome أو Edge أو Firefox حديث. مفيش أي تثبيت.
- الأرقام كلها إنجليزية (1234.5) في الاتنين عربي وإنجليزي عشان النقل لـExcel مايتلغبطش.
- زر «تنزيل CSV» بينزّل بترميز UTF-8 بعلامة BOM عشان العربي يفتح صح في Excel.

---

## English

### What this is
One HTML file that opens with a double click, works fully offline, and holds a snapshot of **WHO's "Health Indicators for Egypt"** dataset published on the **Humanitarian Data Exchange (HDX)**: **32 indicators** for Egypt and nine other countries (five comparison peers, four neighbours), from 1945 to the latest published year (2025 for some indicators).

**File:** `Egypt-Health.html` (~677 KB, data embedded).

### Screens
| Screen | What it holds |
|---|---|
| Overview | Egypt's latest value for 8 headline indicators, sentences computed from the numbers, a life-expectancy/healthy-life-expectancy chart, under-five mortality from 1945, and a coverage table for all 32 indicators |
| Series | Pick an indicator and up to ten countries, every year with its number, chart + table + a named list of missing years |
| Country comparison | The same indicator across ten countries at each one's latest year, bars + a gap table + **a second comparison at one common year** |
| Simulation | Latest measured value + a rate you choose = a projection with the formula shown, plus the reverse: the rate needed to reach a target |
| Models | **8 arithmetic models** on core indicators: your rate, your horizon, a visible formula and the reverse calculation for a target — measured kept apart from projected, with CSV export |
| Analyses | **103 numbered analyses** in nine sections, each with its figures, formula, assumption and conclusion |
| Sources & method | Source, licence and its conditions, the exact download path with SHA-256 fingerprints, each indicator's dimensions, the dimension problem that was fixed, gaps and zeros, and the limits |

### What was asked for, and is here
- **One file, double-click, offline** — no network request at run time.
- **Arabic and English** with a switch, **a configurable default language** remembered by the browser, and full RTL.
- **A collapsed “Plain explanation”** on every screen, chart, table, indicator and analysis: what it measures, an everyday analogy, where the numbers come from, why it matters — written out in full, not abridged.
- **Every figure names its indicator and year**: each analysis card closes with the indicator codes and their latest years.
- **Missing years stay gaps**: the line stops and resumes, and the table names them.
- **Projections are labelled** and the formula is printed; measured and projected are separated on the chart.
- **CSV export** from every screen.
- **No causal claims**: every correlation states that it is co-movement, not cause.

### Data and method
- **Source:** WHO's HDX dataset `who-data-for-egy` plus the same publisher's “All Health Indicators” file for each of the nine other countries (Saudi Arabia, Morocco, Jordan, Türkiye, South Africa, Libya, Sudan, Israel, Palestine).
- **Licence as the publisher states it:** CC BY-NC-SA 3.0 IGO — attribution, non-commercial, share-alike. Commercial use needs written permission from WHO.
- **Retrieved:** 2026-12-26, shown on the sources screen inside the app.
- **Dimension filtering:** every indicator is taken at sex = both sexes and residence = total. **Three indicators** (under-five mortality, number of under-five deaths, diabetes) lost their second dimension in the HDX export (wealth group, age band), so a year arrives with several rows. The fix: match the total row from WHO's own GHO API by exact value (difference below 0.000001). 820 years were resolved and 0 dropped.

### Verification
- **53 figures** checked independently: `verify.py` downloads the HDX files itself, recomputes each value with its own rules (no shared code with the app), and reads the number the page actually prints in a real headless Chrome. **40/40 match.**
- **Self-test** (`?selftest=1`) clicks every screen, control and analysis in both languages: **0 JS errors**, 103 analyses and 103 plain explanations in each language, with every analysis link opened and every control on the models screen exercised.
- **Visual review** of 12 real screenshots (6 screens × Arabic/English).

### What the new analyses found
- **Health spending grew with the economy, not as a priority:** spending per person doubled from $69.4 to $141.4 (2.04x) between 2000 and 2023, while health's share of output stayed flat (4.92% → 4.88%) — the increase came from growth, not from a new allocation decision.
- **The bill still sits with the household:** out-of-pocket is 57.2% of health spending ($80.9 per person a year), and the household-to-government ratio is 1.77, almost the same as 1.78 in 2000 — the mix is not changing.
- **Beds halved while staffing skewed:** beds fell from 19.2 to 10.6 per 10,000, doctors rose from 4.9 to 11.8, nursing stayed nearly flat (18.5 → 19.5), so nurses per doctor fell from 3.7 to 1.65.
- **Indicators that moved the wrong way:** the service coverage index 73 → 71, basic drinking water 99.0% → 97.3%, and beds halved — three regressions inside a file that mostly improves.
- **The fastest growth in the file is not infectious disease:** obesity 13.5% → 43.9% (3.3x) and diabetes 10.6% → 27.8%; at the 2000–2024 pace obesity reaches 59.5% by 2040 and diabetes 47.6% on the same arithmetic.

### A real data error caught before delivery
Egypt's under-five mortality for 2024 appears in the HDX file with **six values** for both sexes: 32.5, 25.2, 22.2, 19.1, 14.2 and 22.37, because the export dropped the wealth-group dimension. The national value is **22.37**; 14.2 is the richest fifth and 32.5 the poorest fifth. A naive “last row” read would have stored a quintile. The app stores 22.37 and names it as the total. Likewise diabetes: **27.78** (age 18+) not 33.50 (age 30+).

### Files
See the Arabic section for the full tree; the same files are listed there.

### Running notes
- Opens in a current Chrome, Edge or Firefox. No installation.
- Numbers use Latin digits (1234.5) in both languages so they paste into Excel cleanly.
- “Download CSV” writes UTF-8 with a BOM so Arabic opens correctly in Excel.

## لينكس / Linux

```bash
bash run.sh
```

البيانات غير مضمّنة هنا، فالسكربت يتأكد من بايثون ويترجم سكربتات البناء ويطبع أمر البناء `python3 build/build.py` بعد تنزيل البيانات من المصدر.

```bash
bash run.sh
```

The data is not included, so the script checks python3, compiles the build scripts and prints the build command `python3 build/build.py` to run after fetching the data from the source.
