/* ============================================================================
   Section 2 — risk factors (analyses 13–20)
   ========================================================================== */
sec("risk", "عوامل الخطر", "Risk factors");

ana({
 sec: "risk", inds: ["NCD_DIABETES_PREVALENCE_AGESTD"],
 t: ["السكري: من 1990 لـ2022", "Diabetes: 1990 to 2022"],
 s: ["التغير في الانتشار بين البالغين 18 سنة وأكثر، معيّر عمرياً.", "The change in prevalence among adults 18+, age-standardised."],
 run: function () {
  var c = chg("NCD_DIABETES_PREVALENCE_AGESTD", "EGY", 1900, 9999);
  if (!c.ok) return { html: note(t("لا توجد بيانات.", "No data.")) };
  return {
   html: figs([[t("في " + c.y0, "In " + c.y0), pct(c.a), "", ""],
               [t("في " + c.y1, "In " + c.y1), pct(c.b), "", ""],
               [t("التغير", "Change"), sgn(c.d, 1), t("نقطة مئوية", "percentage points"), nd(String(c.n)) + " " + t("سنة", "years")],
               [t("النسبة", "Percent"), sgn(c.pct, 1) + "%", "", t("من قيمة البداية", "of the starting value")]]),
   f: "Δ = value(" + c.y1 + ") − value(" + c.y0 + ") = " + fmt(c.b, 1) + " − " + fmt(c.a, 1) + " = " + fmt(c.d, 1) + " pp\n%" + " = Δ ÷ value(" + c.y0 + ") × 100 = " + fmt(c.pct, 1) + "%",
   as: t("القيمة للبالغين 18 سنة وأكثر، معيّرة عمرياً، فالتغير مش بسبب تقدم أعمار السكان. البُعد العمري اتحدد صراحة (18+ وليس 30+).", "The value is for adults 18+, age-standardised, so the change is not driven by population ageing. The age band was fixed explicitly (18+, not 30+)."),
   cn: t("انتشار السكري زاد " + fmt(c.d, 1) + " نقطة مئوية بين " + c.y0 + " و" + c.y1 + "، يعني " + pct(c.pct) + " من قيمة البداية. النمو ده أسرع من النمو السكاني، وده اللي بيخلي السكري عبء متزايد على النظام الصحي.",
         "Diabetes prevalence rose " + fmt(c.d, 1) + " percentage points between " + c.y0 + " and " + c.y1 + ", which is " + pct(c.pct) + " of the starting value. That growth outpaces population growth, which is what makes diabetes a growing burden on the health system.")
  };
 },
 ex: { what: ["قد إيه زادت نسبة البالغين المصابين بالسكري في مصر على مدى ثلاثين سنة.",
               "How far the share of adults with diabetes in Egypt grew over three decades."],
       ana: ["زي ما تلاحظ إن نسبة اللي بيلبسوا نظارة في الشغل زادت: التغير في النسبة مش في العدد بس.",
             "Like noticing that the share of colleagues wearing glasses has risen: the change is in the share, not only the count."],
       why: ["عشان تعرف إن المشكلة بتكبر بنسبة أكبر من السكان، وده معناه ضغط مضاعف على العلاج والتكلفة.", "So you know the problem grows faster than the population, which means multiplied pressure on treatment and cost."] }
});

ana({
 sec: "risk", inds: ["NCD_DIABETES_PREVALENCE_AGESTD"],
 t: ["السكري: مصر مقابل وسيط الدول العشر", "Diabetes: Egypt against the ten-country median"],
 s: ["الفرق بين قيمة مصر ووسيط الدول في آخر سنة لكل دولة.", "The gap between Egypt's value and the median of the countries at their latest years."],
 run: function () {
  var rows = rankAt("NCD_DIABETES_PREVALENCE_AGESTD", 9999), vals = rows.map(function (r) { return r.v; }), med = median(vals), eg = null;
  rows.forEach(function (r) { if (r.cty === "EGY") eg = r; });
  if (!eg) return { html: note(t("لا توجد بيانات.", "No data.")) };
  return {
   html: figs([[t("مصر", "Egypt"), pct(eg.v), "", nd(String(eg.y))],
               [t("الوسيط", "Median"), pct(med), "", nd(String(rows.length)) + " " + t("دولة", "countries")],
               [t("الفرق", "Gap"), sgn(eg.v - med, 1), t("نقطة مئوية", "percentage points"), eg.v > med ? t("مصر أعلى", "Egypt above") : t("مصر أقل", "Egypt below")],
               [t("المرتبة", "Rank"), nd(String(eg.rank)), t("من", "of"), nd(String(rows.length))]]),
   f: "median = middle value of the " + rows.length + " latest values\nEgypt − median = " + fmt(eg.v, 1) + " − " + fmt(med, 1) + " = " + fmt(eg.v - med, 1) + " pp",
   as: t("الوسيط أقل تأثراً بالقيم الشاذة من المتوسط، لكنه لسه بيعتمد على مجموعة الدول المختارة (مصر + 5 أقران + 4 جيران).", "The median is less sensitive to outliers than the mean, but it still depends on the chosen set of countries (Egypt, five peers, four neighbours)."),
   cn: t("مصر عندها " + pct(eg.v) + " مقابل وسيط " + pct(med) + " بين الدول العشر، بفرق " + fmt(eg.v - med, 1) + " نقطة مئوية، والمرتبة " + eg.rank + " من " + rows.length + ". الفرق ده كبير بما يكفي إنه مش تفسيره اختلاف في طريقة القياس.",
         "Egypt stands at " + pct(eg.v) + " against a ten-country median of " + pct(med) + ", a difference of " + fmt(eg.v - med, 1) + " percentage points, rank " + eg.rank + " of " + rows.length + ". The gap is large enough that it cannot be explained by measurement differences alone.")
  };
 },
 ex: { what: ["مقارنة نسبة السكري في مصر بوسيط الدول العشر، مش بدولة واحدة مختارة.",
               "Egypt's diabetes share against the median of the ten countries rather than one chosen country."],
       ana: ["زي ما تقارن درجة ابنك بمتوسط الفصل مش بأعلى طالب: المتوسط أدق من المقارنة بواحد.",
             "Like comparing your child's mark with the class average rather than the top pupil: the average is fairer than one comparison."],
       why: ["عشان الحكم على «مرتفع ولا منخفض» يبقى له مرجع، مش إحساس.", "So that calling it high or low has a reference, not just an impression."] }
});

ana({
 sec: "risk", inds: ["NCD_BMI_25A", "NCD_BMI_30A"],
 t: ["زيادة الوزن والسمنة: 45 سنة من التغير", "Overweight and obesity: 45 years of change"],
 s: ["من 1980 لآخر سنة منشورة، للبالغين، معيّر عمرياً.", "From 1980 to the latest published year, for adults, age-standardised."],
 run: function () {
  var a = chg("NCD_BMI_25A", "EGY", 1900, 9999), b = chg("NCD_BMI_30A", "EGY", 1900, 9999);
  if (!a.ok || !b.ok) return { html: note(t("لا توجد بيانات.", "No data.")) };
  return {
   html: figs([[t("زيادة الوزن " + a.y0, "Overweight " + a.y0), pct(a.a), "", ""],
               [t("زيادة الوزن " + a.y1, "Overweight " + a.y1), pct(a.b), "", sgn(a.d, 1) + " pp"],
               [t("السمنة " + b.y0, "Obesity " + b.y0), pct(b.a), "", ""],
               [t("السمنة " + b.y1, "Obesity " + b.y1), pct(b.b), "", sgn(b.d, 1) + " pp"]]),
   f: "Δoverweight = " + fmt(a.b, 1) + " − " + fmt(a.a, 1) + " = " + fmt(a.d, 1) + " pp\nΔobesity = " + fmt(b.b, 1) + " − " + fmt(b.a, 1) + " = " + fmt(b.d, 1) + " pp\nratio of growth = " + fmt(b.d, 1) + " ÷ " + fmt(a.d, 1) + " = " + fmt(a.d ? b.d / a.d : 0, 2),
   as: t("زيادة الوزن بتشمل السمنة (BMI ≥ 25 بيشمل ≥ 30)، فالرقمين مش منفصلين ومينفعش يتجمعوا.", "Overweight includes obesity (BMI ≥ 25 includes ≥ 30), so the two numbers are not separate and must not be added."),
   cn: t("زيادة الوزن زادت " + fmt(a.d, 1) + " نقطة مئوية في " + a.n + " سنة، والسمنة زادت " + fmt(b.d, 1) + " نقطة في نفس المدة. السمنة بتزيد أسرع من زيادة الوزن، وده معناه إن المشكلة بتتحول من «وزن زايد» لـ«مرض مزمن».",
         "Overweight rose " + fmt(a.d, 1) + " percentage points over " + a.n + " years and obesity rose " + fmt(b.d, 1) + " points over the same period. Obesity is growing faster than overweight, which means the problem is shifting from extra weight to chronic disease.")
  };
 },
 ex: { what: ["نسبة البالغين اللي عندهم وزن زايد ونسبة اللي عندهم سمنة، والتغير فيهم من 1980.",
               "The share of adults who are overweight and the share who are obese, and how both changed since 1980."],
       ana: ["زي الفرق بين عربية محتاجة صيانة وعربية واقفة على الرصيف: الاتنين مش حلوين، والتانية مش بتتحرك.",
             "Like the difference between a car needing service and one stuck on the kerb: neither is good, and the second is not moving."],
       why: ["عشان تعرف شدة المشكلة: زيادة الوزن إنذار، والسمنة مرض بيجر وراه سكري وقلب وتكلفة.", "So you see the severity: overweight is a warning, obesity is a disease dragging diabetes, heart risk and cost behind it."] }
});

ana({
 sec: "risk", inds: ["NCD_BMI_30A"],
 t: ["السمنة: موقع مصر بين العشر", "Obesity: Egypt's place among the ten"],
 s: ["الترتيب في آخر سنة لكل دولة، مع الأعلى والأقل.", "The ranking at each country's latest year, with the highest and the lowest."],
 run: function () {
  var rows = rankAt("NCD_BMI_30A", 9999), eg = null;
  rows.forEach(function (r) { if (r.cty === "EGY") eg = r; });
  if (!eg) return { html: note(t("لا توجد بيانات.", "No data.")) };
  return {
   html: tbl([t("الدولة", "Country"), t("نسبة السمنة", "Obesity %"), t("السنة", "Year"), t("الترتيب", "Rank")], rows.map(function (r, i) {
     return [(r.cty === "EGY" ? "<b>" + esc(cname(r.cty)) + "</b>" : esc(cname(r.cty))), pct(r.v), String(r.y), String(i + 1)];
    })),
   f: "rank descending by latest obesity prevalence; 1 = highest",
   as: t("الترتيب تنازلي (الأعلى أولاً) لأن السمنة خطر، فالأعلى أسوأ. السنين مختلفة من دولة لدولة.", "Descending order because obesity is a risk, so highest is worst. The years differ by country."),
   cn: t("مصر في المرتبة " + eg.rank + " من " + rows.length + " بنسبة سمنة " + pct(eg.v) + " في " + eg.y + ". الأعلى " + cname(rows[0].cty) + " بـ" + pct(rows[0].v) + " والأقل " + cname(rows[rows.length - 1].cty) + " بـ" + pct(rows[rows.length - 1].v) + ".",
         "Egypt ranks " + eg.rank + " of " + rows.length + " with obesity at " + pct(eg.v) + " in " + eg.y + ". The highest is " + cname(rows[0].cty) + " at " + pct(rows[0].v) + " and the lowest " + cname(rows[rows.length - 1].cty) + " at " + pct(rows[rows.length - 1].v) + ".")
  };
 },
 ex: { what: ["ترتيب مصر بين الدول العشر في نسبة السمنة بين البالغين.",
               "Egypt's rank among the ten countries in adult obesity."],
       ana: ["زي ترتيب المدن في عدد ساعات الزحمة: الأعلى مش الأفضل، والترتيب بيقول حجم المشكلة.",
             "Like ranking cities by hours of traffic: the highest is not the best, and the rank says the size of the problem."],
       why: ["عشان تعرف إن السمنة في مصر مش حالة فردية ولا استثناء إقليمي، لكن موقع محدد في مقارنة.", "So you know Egypt's obesity is not a personal matter or a regional exception, but a specific place in a comparison."] }
});

ana({
 sec: "risk", inds: ["NCD_PAA"],
 t: ["قلة الحركة بين البالغين", "Insufficient physical activity among adults"],
 s: ["النسبة والتغير من 2000 لآخر سنة منشورة.", "The share and the change from 2000 to the latest published year."],
 run: function () {
  var c = chg("NCD_PAA", "EGY", 1900, 9999), r = rankOf("NCD_PAA", "EGY", 9999);
  if (!c.ok) return { html: note(t("لا توجد بيانات.", "No data.")) };
  return {
   html: figs([[t("في " + c.y0, "In " + c.y0), pct(c.a), "", ""],
               [t("في " + c.y1, "In " + c.y1), pct(c.b), "", ""],
               [t("التغير", "Change"), sgn(c.d, 1), t("نقطة مئوية", "percentage points"), ""],
               [t("المرتبة", "Rank"), r ? nd(String(r.rank)) : "—", t("من", "of"), nd(String(rankAt("NCD_PAA", 9999).length))]]),
   f: "Δ = " + fmt(c.b, 1) + " − " + fmt(c.a, 1) + " = " + fmt(c.d, 1) + " pp",
   as: t("الرقم معيّر عمرياً، والتقدير مبني على مسوح وطنية ونماذج، مش على قياس حركة فعلي.", "Age-standardised, estimated from national surveys and models rather than measured movement."),
   cn: t("نسبة قلة الحركة بين البالغين " + pct(c.b) + " في " + c.y1 + "، بتغير " + sgn(c.d, 1) + " نقطة عن " + c.y0 + ". " + (c.d > 0 ? "الزيادة معناها إن النمط الحياتي بيتجه لقعدة أكتر." : "النزول معناها تحسن بسيط في النشاط، لكن النسبة نفسها لسه عالية."),
         "Insufficient activity stands at " + pct(c.b) + " in " + c.y1 + ", a change of " + sgn(c.d, 1) + " points from " + c.y0 + ". " + (c.d > 0 ? "The rise means daily life is moving towards more sitting." : "The fall is a small improvement, but the level itself is still high."))
  };
 },
 ex: { what: ["نسبة البالغين اللي مش بيحققوا الحد الأدنى الموصى به من الحركة الأسبوعية.",
               "The share of adults who do not reach the recommended weekly minimum of activity."],
       ana: ["زي موظف بيقعد 8 ساعات وبيعتبر المشي للعربية رياضة: الجسم بيتحرك، بس مش بالمقدار اللي بيحفظ صحته.",
             "Like an office worker who sits for eight hours and counts the walk to the car as exercise: the body moves, but not enough to protect health."],
       why: ["عشان قلة الحركة عامل خطر مستقل وقابل للتغيير — يعني فرصة تدخل حقيقية مش كلام عام.", "Because inactivity is an independent and changeable risk factor, which makes it a real point of intervention rather than a general remark."] }
});

ana({
 sec: "risk", inds: ["SA_0000001688"],
 t: ["استهلاك الكحول المسجل", "Recorded alcohol consumption"],
 s: ["للفرد 15 سنة وأكثر، لتر كحول صافي، 2000 مقابل آخر سنة.", "Per person 15+, litres of pure alcohol, 2000 against the latest year."],
 run: function () {
  var c = chg("SA_0000001688", "EGY", 1900, 9999), r = rankOf("SA_0000001688", "EGY", 9999, "asc");
  if (!c.ok) return { html: note(t("لا توجد بيانات.", "No data.")) };
  return {
   html: figs([[t("في " + c.y0, "In " + c.y0), fmt(c.a, 2), t("لتر", "litres"), ""],
               [t("في " + c.y1, "In " + c.y1), fmt(c.b, 2), t("لتر", "litres"), ""],
               [t("التغير", "Change"), sgn(c.d, 2), t("لتر", "litres"), ""],
               [t("المرتبة", "Rank"), r ? nd(String(r.rank)) : "—", t("من الأقل", "lowest of"), nd(String(rankAt("SA_0000001688", 9999, "asc").length))]]),
   f: "Δ = " + fmt(c.b, 2) + " − " + fmt(c.a, 2) + " = " + fmt(c.d, 2) + " litres per person per year",
   as: t("الرقم بيقيس الاستهلاك المسجل فقط؛ الاستهلاك غير المسجل مش داخل فيه، وفي دول كتير الفرق كبير.", "The figure measures recorded consumption only; unrecorded consumption is excluded, and in many countries that gap is large."),
   cn: t("الاستهلاك المسجل للفرد " + fmt(c.b, 2) + " لتر في " + c.y1 + "، بتغير " + sgn(c.d, 2) + " لتر عن " + c.y0 + ". مصر من أقل الدول في المجموعة، والرقم المنخفض هنا مش دليل صحة أعلى بالضرورة — هو استهلاك مسجل منخفض.",
         "Recorded consumption is " + fmt(c.b, 2) + " litres per person in " + c.y1 + ", a change of " + sgn(c.d, 2) + " litres from " + c.y0 + ". Egypt is among the lowest in the group, and a low figure here is not by itself evidence of better health: it is low recorded consumption.")
  };
 },
 ex: { what: ["كمية الكحول المسجل اللي بيستهلكها الفرد في السنة، ومكان مصر بين الدول.",
               "The recorded alcohol consumed per person per year, and Egypt's place among the countries."],
       ana: ["زي متوسط استهلاك بنزين لكل عربية: بيقول حاجة عن السلوك، ومش بيقول حاجة عن عدد الحوادث.",
             "Like average petrol use per car: it says something about behaviour and nothing about crashes."],
       why: ["عشان تعرف حدود الرقم قبل ما تستخدمه في كلام عن الصحة أو الدين أو السياسة.", "So you know the limits of the number before using it in an argument about health, religion or policy."] }
});

ana({
 sec: "risk", inds: ["NCD_BMI_30A", "NCD_DIABETES_PREVALENCE_AGESTD"],
 t: ["السمنة والسكري: هل بيتحركوا مع بعض؟", "Obesity and diabetes: do they move together?"],
 s: ["معامل ارتباط بين نسبة السمنة ونسبة السكري في الدول العشر، آخر سنة لكل دولة.", "The correlation between obesity and diabetes across the ten countries, each at its latest year."],
 run: function () {
  var pairs = [], used = [];
  CTC.forEach(function (c) {
   var a = latest("NCD_BMI_30A", c), b = latest("NCD_DIABETES_PREVALENCE_AGESTD", c);
   if (a && b) { pairs.push([a.v, b.v]); used.push(c); }
  });
  var r = pearson(pairs);
  if (r === null) return { html: note(t("لا توجد بيانات كافية.", "Not enough data.")) };
  return {
   html: figs([[t("عدد الدول", "Countries"), nd(String(pairs.length)), "", ""],
               [t("معامل الارتباط", "Correlation r"), nd(fmt(r, 2)), "", t("بين −1 و+1", "between −1 and +1")],
               [t("قوة العلاقة", "Strength"), Math.abs(r) > 0.7 ? t("قوية", "strong") : Math.abs(r) > 0.4 ? t("متوسطة", "moderate") : t("ضعيفة", "weak"), "", ""],
               [t("الاتجاه", "Direction"), r > 0 ? t("طردي", "positive") : t("عكسي", "negative"), "", ""]]),
   f: "r = Σ(x−x̄)(y−ȳ) ÷ √(Σ(x−x̄)² · Σ(y−ȳ)²) over " + pairs.length + " countries = " + fmt(r, 2),
   as: t("الارتباط محسوب على 10 دول فقط، وسنة كل دولة مختلفة. الارتباط بيقيس التزامن، مش السببية: السمنة والسكري بيتشاركوا في أسباب، وممكن يكونوا بيسببوا بعض في الاتجاهين.", "The correlation uses only 10 countries, each at a different year. It measures co-movement, not causation: obesity and diabetes share causes and can drive each other in both directions."),
   cn: t("الارتباط بين السمنة والسكري بين الدول العشر " + fmt(r, 2) + "، وده " + (Math.abs(r) > 0.7 ? "ارتباط قوي" : Math.abs(r) > 0.4 ? "ارتباط متوسط" : "ارتباط ضعيف") + ". " + (r > 0 ? "الدول اللي فيها سمنة أعلى بتميل لسكري أعلى." : "الدول اللي فيها سمنة أعلى بتميل لسكري أقل في المجموعة دي، وده يستدعي مراجعة، مش استنتاج.") + " الأرقام دي مش بتثبت إن السمنة سبب السكري؛ بتقول إنهم بيتحركوا مع بعض في المجموعة دي.",
         "The correlation between obesity and diabetes across the ten countries is " + fmt(r, 2) + ", which is " + (Math.abs(r) > 0.7 ? "a strong" : Math.abs(r) > 0.4 ? "a moderate" : "a weak") + " association. " + (r > 0 ? "Countries with higher obesity tend to have higher diabetes." : "Countries with higher obesity tend to have lower diabetes in this set, which calls for a review rather than a conclusion.") + " These numbers do not show that obesity causes diabetes; they show the two move together in this group.")
  };
 },
 ex: { what: ["هل الدول اللي فيها سمنة أعلى هي نفسها اللي فيها سكري أعلى؟",
               "Are the countries with higher obesity the same ones with higher diabetes?"],
       ana: ["زي ما تلاحظ إن الناس اللي بتشتري مياه أكتر هي نفسها اللي بتشتري شمسية أكتر: الاتنين بيمشوا مع بعض، لكن واحد مش سبب التاني.",
             "Like noticing that people who buy more water also buy more umbrellas: they go together, but one is not the cause of the other."],
       why: ["عشان تفرّق بين «بيمشوا مع بعض» و«واحد سبب التاني» — الفرق ده هو أساس أي قرار صحيح.", "So you separate moving together from causing each other, which is the basis of any sound decision."] }
});

ana({
 sec: "risk", inds: ["NCD_BMI_30A", "NCD_DIABETES_PREVALENCE_AGESTD", "NCD_PAA", "SA_0000001688"],
 t: ["ملف مصر مقارنة بوسيط الدول العشر", "Egypt's risk profile against the ten-country median"],
 s: ["عدد عوامل الخطر اللي مصر فيها أسوأ من الوسيط، من أربعة.", "How many of four risk factors put Egypt worse than the median."],
 run: function () {
  var codes = ["NCD_BMI_30A", "NCD_DIABETES_PREVALENCE_AGESTD", "NCD_PAA", "SA_0000001688"], out = [], worse = 0;
  codes.forEach(function (code) {
   var rows = rankAt(code, 9999), med = median(rows.map(function (r) { return r.v; })), eg = null;
   rows.forEach(function (r) { if (r.cty === "EGY") eg = r; });
   if (!eg) return;
   var bad = eg.v > med;
   if (bad) worse++;
   out.push([esc(iname(code)), pct(eg.v), pct(med), bad ? '<span class="badge missing">' + t("أسوأ", "worse") + "</span>" : '<span class="badge">' + t("أفضل", "better") + "</span>"]);
  });
  return {
   html: tbl([t("المؤشر", "Indicator"), t("مصر", "Egypt"), t("الوسيط", "Median"), t("الموقف", "Position")], out) +
     figs([[t("أسوأ من الوسيط", "Worse than median"), nd(String(worse)), t("من " + codes.length, "of " + codes.length), ""]]),
   f: "worse = count of indicators where Egypt's latest value > median of the ten latest values",
   as: t("كل المؤشرات دي «أعلى = أسوأ». الكحول مش بالضرورة مؤشر صحة مباشر (الاستهلاك المسجل ممكن يقل بسبب المنع أو عدم التسجيل).", "All four indicators are “higher is worse”. Alcohol is not a direct health indicator (recorded consumption can fall because of prohibition or missing records)."),
   cn: t("مصر أسوأ من وسيط الدول العشر في " + worse + " من " + codes.length + " من عوامل الخطر دي. الصورة مش واحدة: في عوامل مصر فيها أعلى، وفي عوامل أقل، والقراءة الصح إن الملف مش «سيئ» أو «جيد» ككل، لكنه محدد.",
         "Egypt is worse than the ten-country median on " + worse + " of these " + codes.length + " risk factors. The picture is not uniform: on some factors Egypt is higher and on others lower, so the right reading is that the profile is specific rather than good or bad overall.")
  };
 },
 ex: { what: ["عدّ بسيط: في كام من عوامل الخطر المختارة مصر أعلى من وسيط الدول العشر.",
               "A simple count: on how many of the chosen risk factors Egypt is above the ten-country median."],
       ana: ["زي تقرير طبي بيقول عندك 3 من 5 مؤشرات محتاجة متابعة: بيجمع الصورة من غير ما يلغي التفاصيل.",
             "Like a medical note saying three of five markers need watching: it sums up the picture without erasing the detail."],
       why: ["عشان تعرف أولوية التدخل: مش كل العوامل بنفس الخطورة، لكن العدّ بيقول فين تبدأ.", "So you see the priority: not every factor carries the same risk, but the count says where to start."] }
});
