/* ============================================================================
   Section 1 — life and death (analyses 1–12)
   ========================================================================== */
sec("life", "الحياة والوفاة", "Life and death");

ana({
 sec: "life", inds: ["WHOSIS_000001"],
 t: ["العمر المتوقع في مصر: من أين بدأ وإلى أين وصل", "Life expectancy in Egypt: where it started and where it reached"],
 s: ["أول سنة منشورة مقابل آخر سنة منشورة، بالفرق المطلق والنسبة.", "First published year against the last, in absolute and percentage terms."],
 run: function () {
  var c = chg("WHOSIS_000001", "EGY", 1900, 9999);
  if (!c.ok) return { html: note(t("لا توجد بيانات كافية.", "Not enough data.")) };
  return {
   html: figs([[t("أول سنة", "First year"), nd(String(c.y0)), "", t("القيمة", "value") + ": " + fmt(c.a, 1)],
               [t("آخر سنة", "Last year"), nd(String(c.y1)), "", t("القيمة", "value") + ": " + fmt(c.b, 1)],
               [t("الفرق", "Change"), sgn(c.d, 1), t("سنة", "years"), nd(String(c.n)) + " " + t("سنة", "years")],
               [t("النسبة", "Percent"), sgn(c.pct, 1) + "%", "", t("من قيمة البداية", "of the starting value")]]),
   f: "Δ = value(" + c.y1 + ") − value(" + c.y0 + ") = " + fmt(c.b, 1) + " − " + fmt(c.a, 1) + " = " + fmt(c.d, 1) + " years\n% = Δ ÷ value(" + c.y0 + ") × 100 = " + fmt(c.pct, 1) + "%",
   as: t("الرقم تقدير منظمة الصحة العالمية لمتوسط السكان في مصر، مش عمر شخص. سنتين مختلفتين بنفس التعريف وطريقة التقدير.", "A WHO estimate for Egypt's population average, not one person's lifespan. Two different years under the same definition and estimation method."),
   cn: t("متوسط العمر المتوقع في مصر زاد " + fmt(c.d, 1) + " سنة بين " + c.y0 + " و" + c.y1 + "، يعني " + fmt(c.pct, 1) + "% من قيمة البداية. الزيادة دي مش خط مستقيم: فيها سنين صعود وسنين هبوط، والتحليل اللي بعده بيوضحهم.",
         "Life expectancy in Egypt rose " + fmt(c.d, 1) + " years between " + c.y0 + " and " + c.y1 + ", which is " + fmt(c.pct, 1) + "% of the starting value. The rise is not a straight line: some years go up and some go down, and the next analysis shows them.")
  };
 },
 ex: { what: ["بكم زاد أو نقص متوسط العمر المتوقع في مصر بين أول سنة وآخر سنة منشورة، وبالنسبة كمان.",
               "How much life expectancy in Egypt rose or fell between the first and last published year, in absolute and percentage terms."],
       ana: ["زي ما تقارن طول طفل في أول سنة دراسية بآخر سنة: الفرق بالسنتيمتر والفرق بالنسبة — الاتنين بيوصفوا نفس النمو بشكل مختلف.",
             "Like comparing a child's height in the first school year and the last: the difference in centimetres and in percent describe the same growth differently."],
       why: ["عشان تعرف حجم التحسن الحقيقي، مش بس إن «في تحسن».", "So you know the size of the improvement, not just that there was one."] }
});

ana({
 sec: "life", inds: ["WHOSIS_000001"],
 t: ["أفضل سنة وأسوأ سنة في السلسلة", "The best and the worst year in the series"],
 s: ["القيمة الأعلى والقيمة الأقل وسنتهما، والفرق بينهما.", "The highest and lowest value with their years, and the gap between them."],
 run: function () {
  var ys = years("WHOSIS_000001", "EGY"), best = null, worst = null;
  ys.forEach(function (y) {
   var v = val("WHOSIS_000001", "EGY", y);
   if (v === null) return;
   if (!best || v > best.v) best = { y: y, v: v };
   if (!worst || v < worst.v) worst = { y: y, v: v };
  });
  if (!best) return { html: note(t("لا توجد بيانات.", "No data.")) };
  return {
   html: figs([[t("أعلى قيمة", "Highest"), fmt(best.v, 1), t("سنة", "years"), nd(String(best.y))],
               [t("أقل قيمة", "Lowest"), fmt(worst.v, 1), t("سنة", "years"), nd(String(worst.y))],
               [t("الفرق", "Gap"), fmt(best.v - worst.v, 1), t("سنة", "years"), t("بين السنتين", "between the two")]]),
   f: "best = max(value(y)) = " + fmt(best.v, 1) + " at y = " + best.y + "\nworst = min(value(y)) = " + fmt(worst.v, 1) + " at y = " + worst.y,
   as: t("كل سنة بتقدير مستقل لنفس التعريف؛ الفرق بين سنة وسنة ممكن يعكس وباء أو أزمة أو تعديل في طريقة التقدير نفسها.", "Each year is an independent estimate under the same definition; a year-to-year gap can reflect an epidemic, a crisis, or a revision of the estimation method itself."),
   cn: t("أعلى قيمة " + fmt(best.v, 1) + " سنة في " + best.y + "، وأقل قيمة " + fmt(worst.v, 1) + " سنة في " + worst.y + "، بفرق " + fmt(best.v - worst.v, 1) + " سنة. لو أقل سنة قريبة من آخر سنة، معناها إن الصعود مش مستقر.",
         "The highest value is " + fmt(best.v, 1) + " years in " + best.y + " and the lowest " + fmt(worst.v, 1) + " in " + worst.y + ", a gap of " + fmt(best.v - worst.v, 1) + " years. If the lowest year sits close to the latest one, the rise is not settled.")
  };
 },
 ex: { what: ["أعلى رقم وأقل رقم وصلهم متوسط العمر المتوقع في مصر، وفي أي سنة كان كل واحد.",
               "The highest and lowest values Egypt's life expectancy reached, and in which year each occurred."],
       ana: ["زي أعلى وأقل درجة حرارة في السنة: الرقم المتوسط بيخفي إن في يوم صهد ويوم برد.",
             "Like the year's highest and lowest temperature: the average hides the heatwave and the cold snap."],
       why: ["عشان تشوف الاستقرار: مؤشر بيفضل يطلع وينزل مش زي مؤشر بيطلع بثبات.", "So you see stability: an indicator that keeps bouncing is not the same as one that climbs steadily."] }
});

ana({
 sec: "life", inds: ["WHOSIS_000001"],
 t: ["موقع مصر بين الدول العشر", "Where Egypt sits among the ten countries"],
 s: ["الترتيب في آخر سنة متاحة لكل دولة، مع الأعلى والأقل.", "The rank at each country's latest available year, with the highest and the lowest."],
 run: function () {
  var rows = rankAt("WHOSIS_000001", 9999), eg = null;
  rows.forEach(function (r) { if (r.cty === "EGY") eg = r; });
  if (!eg) return { html: note(t("لا توجد بيانات.", "No data.")) };
  return {
   html: figs([[t("مصر", "Egypt"), fmt(eg.v, 1), t("سنة", "years"), t("المرتبة", "rank") + " " + eg.rank + " / " + rows.length],
               [t("الأعلى", "Highest"), fmt(rows[0].v, 1) + " · " + esc(cname(rows[0].cty)), "", nd(String(rows[0].y))],
               [t("الأقل", "Lowest"), fmt(rows[rows.length - 1].v, 1) + " · " + esc(cname(rows[rows.length - 1].cty)), "", nd(String(rows[rows.length - 1].y))],
               [t("الفرق عن الأعلى", "Gap to highest"), fmt(rows[0].v - eg.v, 1), t("سنة", "years"), t("مصر أقل", "Egypt below")]]) +
    tbl([t("الدولة", "Country"), t("القيمة", "Value"), t("السنة", "Year")], rows.map(function (r) {
     return [(r.cty === "EGY" ? "<b>" + esc(cname(r.cty)) + "</b>" : esc(cname(r.cty))), fmt(r.v, 1), String(r.y)];
    })),
   f: "rank(EGY) = 1 + count of countries with a higher latest value = " + eg.rank,
   as: t("كل دولة بآخر سنة عندها، والسنين مختلفة (2023 في الغالب). الترتيب مقارنة لحظية مش سباق على سنة واحدة.", "Each country at its own latest year, and the years differ (mostly 2023). The ranking is a snapshot, not a race over one common year."),
   cn: t("مصر في المرتبة " + eg.rank + " من " + rows.length + " بمتوسط " + fmt(eg.v, 1) + " سنة، وأقل من " + cname(rows[0].cty) + " بـ" + fmt(rows[0].v - eg.v, 1) + " سنة. الفرق عن الأعلى هو المسافة اللي محتاجة سنين تحسن بسرعة " + fmt((rows[0].v - eg.v) / Math.max(1, (2023 - 2000)), 2) + " سنة/سنة لو المشي بنفس معدل مصر.",
         "Egypt ranks " + eg.rank + " of " + rows.length + " at " + fmt(eg.v, 1) + " years, " + fmt(rows[0].v - eg.v, 1) + " years below " + cname(rows[0].cty) + ". That gap is the distance to close, which at Egypt's own 2000–2023 pace would take about " + fmt((rows[0].v - eg.v) / Math.max(1, (2023 - 2000)), 2) + " years per year of gain.")
  };
 },
 ex: { what: ["ترتيب مصر بين الدول العشر في متوسط العمر المتوقع، والمسافة بينها وبين الأعلى والأقل.",
               "Egypt's position among the ten countries in life expectancy, and the distance to the highest and the lowest."],
       ana: ["زي ترتيب فرق في بطولة: المركز بيقول حاجة، والفرق بالنقط بيقول حاجة تانية أهم.",
             "Like league positions: the place says something, and the points gap says something more useful."],
       why: ["عشان المقارنة تبقى بمسافة مش بمركز فقط: الترتيب ممكن يتغير بفرق صغير جداً.", "So the comparison is a distance rather than a place: ranks can flip on a very small gap."] }
});

ana({
 sec: "life", inds: ["WHOSIS_000001"],
 t: ["مين كسب أكتر سنين من 2000؟", "Who gained the most years since 2000?"],
 s: ["التغيير في متوسط العمر المتوقع لكل دولة بين 2000 وآخر سنة، مرتباً.", "The change in life expectancy for every country between 2000 and its latest year, sorted."],
 run: function () {
  var list = CTC.map(function (c) { var x = chg("WHOSIS_000001", c, 2000, 9999); return x.ok ? { c: c, d: x.d, y0: x.y0, y1: x.y1 } : null; }).filter(Boolean)
    .sort(function (a, b) { return b.d - a.d; });
  if (list.length < 3) return { html: note(t("لا توجد بيانات كافية.", "Not enough data.")) };
  var eg = null; list.forEach(function (r, i) { if (r.c === "EGY") eg = { r: r, i: i + 1 }; });
  return {
   html: tbl([t("الدولة", "Country"), t("الزيادة (سنة)", "Gain (years)"), t("من", "From"), t("إلى", "To")], list.map(function (r) {
     return [(r.c === "EGY" ? "<b>" + esc(cname(r.c)) + "</b>" : esc(cname(r.c))), sgn(r.d, 1), String(r.y0), String(r.y1)];
    })),
   f: "gain(c) = value(c, latest) − value(c, 2000)",
   as: t("السنين الأخيرة مختلفة من دولة لدولة، والفرق ممكن يعكس سنة أخيرة أقدم مش أداء أسوأ.", "The end years differ by country, so a difference can reflect an older final year rather than worse performance."),
   cn: t("أكبر زيادة " + fmt(list[0].d, 1) + " سنة في " + cname(list[0].c) + "، وأقل زيادة " + fmt(list[list.length - 1].d, 1) + " في " + cname(list[list.length - 1].c) + ". مصر " + (eg ? "زيادة " + fmt(eg.r.d, 1) + " سنة والمرتبة " + eg.i + " من " + list.length : "مش في القائمة") + ".",
         "The largest gain is " + fmt(list[0].d, 1) + " years in " + cname(list[0].c) + " and the smallest " + fmt(list[list.length - 1].d, 1) + " in " + cname(list[list.length - 1].c) + ". Egypt " + (eg ? "gained " + fmt(eg.r.d, 1) + " years, rank " + eg.i + " of " + list.length : "is not in the list") + ".")
  };
 },
 ex: { what: ["مقدار التحسن في متوسط العمر المتوقع لكل دولة من 2000 لآخر سنة عندها.",
               "How much life expectancy improved in each country from 2000 to its latest year."],
       ana: ["زي ما تقارن سرعة طلبة في سباق من نفس نقطة البداية: الترتيب النهائي مش هو اللي بيقول مين جرى أسرع.",
             "Like comparing runners from the same start line: the finishing order is not the same as who ran fastest."],
       why: ["عشان تفرّق بين المستوى والتحسن: دولة ممكن تكون عالية ومش بتتحسن، ودولة أقل وبتجري.", "So you separate level from progress: a country can be high and flat, or lower and gaining fast."] }
});

ana({
 sec: "life", inds: ["WHOSIS_000002", "WHOSIS_000001"],
 t: ["كام سنة بتعيشها في صحة جيدة؟", "How many of those years are lived in good health?"],
 s: ["العمر الصحي المتوقع مقابل العمر المتوقع، والفرق بينهما.", "Healthy life expectancy against life expectancy, and the gap."],
 run: function () {
  var h = latest("WHOSIS_000002", "EGY"), l = latest("WHOSIS_000001", "EGY");
  if (!h || !l) return { html: note(t("لا توجد بيانات.", "No data.")) };
  var gap = l.v - h.v, share = h.v / l.v * 100;
  return {
   html: figs([[t("العمر المتوقع", "Life expectancy"), fmt(l.v, 1), t("سنة", "years"), nd(String(l.y))],
               [t("العمر الصحي", "Healthy life expectancy"), fmt(h.v, 1), t("سنة", "years"), nd(String(h.y))],
               [t("سنوات في مرض أو عجز", "Years in ill health"), fmt(gap, 1), t("سنة", "years"), t("الفرق", "the gap")],
               [t("نسبة الصحة", "Healthy share"), pct(share), "", t("من العمر", "of lifespan")]]),
   f: "gap = LE(" + l.y + ") − HALE(" + h.y + ") = " + fmt(l.v, 1) + " − " + fmt(h.v, 1) + " = " + fmt(gap, 1) + " years\nshare = HALE ÷ LE × 100 = " + fmt(share, 1) + "%",
   as: t("الرقمين من نفس المصدر لكن ممكن يكونوا من سنتين مختلفتين لو واحدة منهم اتأخرت؛ HALE تقدير نموذجي مش مسح.", "Both come from the same source but may be from different years if one lagged; HALE is a model estimate, not a survey."),
   cn: t("من " + fmt(l.v, 1) + " سنة متوقعة، " + fmt(h.v, 1) + " سنة بصحة جيدة، يعني " + pct(share) + "؛ والباقي " + fmt(gap, 1) + " سنة بتعيش في مرض أو عجز. الفجوة دي هي اللي بتحدد الضغط على الرعاية طويلة الأمد.",
         "Of " + fmt(l.v, 1) + " expected years, " + fmt(h.v, 1) + " are in good health, " + pct(share) + "; the rest, " + fmt(gap, 1) + " years, are lived with illness or disability. That gap is what drives long-term care pressure.")
  };
 },
 ex: { what: ["كام سنة من العمر المتوقع بتعيشها في صحة جيدة، وكام سنة بتعيشها في مرض أو عجز.",
               "How many of the expected years are lived in good health, and how many with illness or disability."],
       ana: ["زي عمر عربية: عدد الكيلومترات اللي قطعتها مش نفس عدد الكيلومترات اللي قطعتها وهي سليمة.",
             "Like a car's age: the distance covered is not the distance covered while running well."],
       why: ["عشان تعرف إن الزيادة في العمر مش بالضرورة زيادة في الصحة — وده الفرق بين عمر أطول وحياة أفضل.", "So you know that longer life is not automatically healthier life, which is the difference between a longer life and a better one."] }
});

ana({
 sec: "life", inds: ["WHOSIS_000002", "WHOSIS_000001"],
 t: ["الفجوة الصحية بتكبر ولا بتصغر؟", "Is the health gap widening or narrowing?"],
 s: ["الفرق بين العمر المتوقع والعمر الصحي في أول سنة وآخر سنة.", "The gap between life expectancy and healthy life expectancy in the first and last year."],
 run: function () {
  var y0 = Math.max(IND.WHOSIS_000001.y0, IND.WHOSIS_000002.y0), y1 = Math.min(IND.WHOSIS_000001.y1, IND.WHOSIS_000002.y1);
  var a = { l: val("WHOSIS_000001", "EGY", y0), h: val("WHOSIS_000002", "EGY", y0) };
  var b = { l: val("WHOSIS_000001", "EGY", y1), h: val("WHOSIS_000002", "EGY", y1) };
  if (a.l === null || a.h === null || b.l === null || b.h === null) return { html: note(t("لا توجد بيانات.", "No data.")) };
  var g0 = a.l - a.h, g1 = b.l - b.h;
  return {
   html: figs([[t("الفجوة " + y0, "Gap " + y0), fmt(g0, 1), t("سنة", "years"), nd(y0 + ": " + fmt(a.l, 1) + " − " + fmt(a.h, 1))],
               [t("الفجوة " + y1, "Gap " + y1), fmt(g1, 1), t("سنة", "years"), nd(y1 + ": " + fmt(b.l, 1) + " − " + fmt(b.h, 1))],
               [t("التغير", "Change"), sgn(g1 - g0, 1), t("سنة", "years"), g1 > g0 ? t("الفجوة اتسعت", "gap widened") : t("الفجوة ضاقت", "gap narrowed")]]),
   f: "gap(y) = LE(y) − HALE(y)\nΔgap = " + fmt(g1, 1) + " − " + fmt(g0, 1) + " = " + fmt(g1 - g0, 1),
   as: t("الفرق بين تقديرين نماذجيين، فالتغير الصغير (أقل من سنة) ممكن يكون داخل هامش التقدير نفسه.", "The difference of two model estimates, so a small change (under a year) can sit inside the estimation margin itself."),
   cn: t("الفجوة " + (g1 > g0 ? "اتسعت" : "ضاقت") + " من " + fmt(g0, 1) + " لـ" + fmt(g1, 1) + " سنة بين " + y0 + " و" + y1 + ". " + (g1 > g0 ? "ده معناه إن الزيادة في العمر بقت أكبر من الزيادة في السنوات الصحية." : "ده معناه إن السنوات الصحية بتزيد أسرع من العمر الكلي."),
         "The gap " + (g1 > g0 ? "widened" : "narrowed") + " from " + fmt(g0, 1) + " to " + fmt(g1, 1) + " years between " + y0 + " and " + y1 + ". " + (g1 > g0 ? "That means the gain in years is outpacing the gain in healthy years." : "That means healthy years are growing faster than total years."))
  };
 },
 ex: { what: ["هل الفرق بين العمر الكلي والعمر الصحي بيزيد مع الوقت ولا بيقل.",
               "Whether the distance between total life expectancy and healthy life expectancy is growing or shrinking."],
       ana: ["زي ما تقيس كام يوم في السنة كنت مريض: لو الأيام المريضة بتزيد، مش مهم إن السنة بقت 366 يوم.",
             "Like counting the days you were ill in a year: if the ill days grow, it matters little that the year had 366."],
       why: ["عشان تعرف هل الزيادة في العمر بتروح لصحة ولا لمرض.", "So you know whether the extra years go to health or to illness."] }
});

ana({
 sec: "life", inds: ["MDG_0000000007"],
 t: ["وفيات الأطفال: من " + IND.MDG_0000000007.y0 + " لـ" + IND.MDG_0000000007.y1, "Child mortality: from " + IND.MDG_0000000007.y0 + " to " + IND.MDG_0000000007.y1],
 s: ["النزول الكلي، ومتوسط النزول في السنة.", "The total fall, and the average fall per year."],
 run: function () {
  var c = chg("MDG_0000000007", "EGY", 1900, 9999);
  if (!c.ok) return { html: note(t("لا توجد بيانات.", "No data.")) };
  var per = c.d / c.n;
  return {
   html: figs([[t("في " + c.y0, "In " + c.y0), fmt(c.a, 1), t("لكل 1000", "per 1,000"), ""],
               [t("في " + c.y1, "In " + c.y1), fmt(c.b, 1), t("لكل 1000", "per 1,000"), ""],
               [t("النزول", "Fall"), fmt(Math.abs(c.d), 1), t("لكل 1000", "per 1,000"), pct(c.pct)],
               [t("في السنة", "Per year"), fmt(per, 2), t("لكل 1000", "per 1,000"), t("متوسط", "average")]]),
   f: "fall = value(" + c.y0 + ") − value(" + c.y1 + ") = " + fmt(c.a, 1) + " − " + fmt(c.b, 1) + " = " + fmt(Math.abs(c.d), 1) + " per 1,000\nper year = fall ÷ " + c.n + " = " + fmt(per, 2) + " per 1,000 per year",
   as: t("القيم تقديرات مشتركة بين المنظمة واليونيسف ومجموعة الأمم المتحدة، وبتتعدّل رجعياً مع كل نسخة جديدة.", "Values are joint WHO, UNICEF and UN estimates, revised backwards with each new release."),
   cn: t("وفيات الأطفال نزلت " + fmt(Math.abs(c.d), 1) + " نقطة لكل 1000 مولود حي بين " + c.y0 + " و" + c.y1 + "، يعني " + pct(c.pct) + ". متوسط النزول " + fmt(per, 2) + " نقطة في السنة، والنزول مش بنفس السرعة في كل عقد.",
         "Child mortality fell " + fmt(Math.abs(c.d), 1) + " points per 1,000 live births between " + c.y0 + " and " + c.y1 + ", or " + pct(c.pct) + ". The average fall is " + fmt(per, 2) + " points a year, and the pace differs by decade.")
  };
 },
 ex: { what: ["بكم نزلت وفيات الأطفال تحت 5 سنوات في مصر من أول سنة منشورة لآخر سنة.",
               "How far under-five mortality in Egypt fell from the first published year to the last."],
       ana: ["زي ما تقيس نزول الوزن على 20 سنة: المهم النزول الكلي، ومفيد كمان تعرف متوسط النزول في السنة.",
             "Like tracking weight loss over 20 years: the total loss matters, and the average per year helps too."],
       why: ["عشان تعرف حجم التحقق التاريخي، وتقارنه بسرعة التقدم في الدول التانية.", "So you know the historical achievement and can compare it with the pace elsewhere."] }
});

ana({
 sec: "life", inds: ["MDG_0000000007"],
 t: ["كام سنة احتاجت وفيات الأطفال عشان تنزل للنص؟", "How many years did child mortality take to halve?"],
 s: ["من أول سنة فيها رقم، لغاية أول سنة وصلت فيها لنص القيمة.", "From the first year with a value to the first year at half that value."],
 run: function () {
  var ys = years("MDG_0000000007", "EGY"), first = ys[0], v0 = val("MDG_0000000007", "EGY", first), hit = null;
  ys.forEach(function (y) { if (hit === null && val("MDG_0000000007", "EGY", y) <= v0 / 2) hit = { y: y, v: val("MDG_0000000007", "EGY", y) }; });
  if (hit === null) return { html: note(t("السلسلة لم تصل للنص بعد.", "The series has not reached half yet.")) };
  var yrs = hit.y - first;
  return {
   html: figs([[t("البداية", "Start"), fmt(v0, 1), t("لكل 1000", "per 1,000"), nd(String(first))],
               [t("النص", "Half"), fmt(v0 / 2, 1), t("لكل 1000", "per 1,000"), t("الهدف", "target")],
               [t("وصلت للنص في", "Reached half in"), nd(String(hit.y)), "", t("القيمة", "value") + " " + fmt(hit.v, 1)],
               [t("المدة", "Duration"), nd(String(yrs)), t("سنة", "years"), t("من " + first, "from " + first)]]),
   f: "target = value(" + first + ") ÷ 2 = " + fmt(v0 / 2, 1) + "\nfirst year with value ≤ target: " + hit.y + " (value " + fmt(hit.v, 1) + ")\nduration = " + hit.y + " − " + first + " = " + yrs + " years",
   as: t("النص مقياس تقريبي للسرعة، مش هدف رسمي. الحساب من القيم المنشورة فقط، بدون استيفاء.", "Halving is a rough speed measure, not an official target. The arithmetic uses published values only, with no interpolation."),
   cn: t("وفيات الأطفال في مصر احتاجت " + yrs + " سنة عشان تنزل من " + fmt(v0, 1) + " لـ" + fmt(hit.v, 1) + " لكل 1000، يعني النص في " + yrs + " سنة. للوصول للنص تاني بنفس السرعة محتاجة " + yrs + " سنة كمان.",
         "It took " + yrs + " years for child mortality in Egypt to fall from " + fmt(v0, 1) + " to " + fmt(hit.v, 1) + " per 1,000, so halving took " + yrs + " years. Halving again at the same pace would take another " + yrs + " years.")
  };
 },
 ex: { what: ["عدد السنين اللي احتاجتها وفيات الأطفال عشان تنزل لنص قيمتها الأولى.",
               "The number of years child mortality needed to fall to half its first value."],
       ana: ["زي ما تقيس كام سنة احتاج مشروع عشان يخلص نص الشغل: بيقول سرعة الإنجاز مش حجمه.",
             "Like asking how many years a project needed to finish half the work: it says the pace, not the size."],
       why: ["عشان تقارن سرعة التحسن بين فترات وبين دول بشكل عادل مهما كانت نقطة البداية.", "So you compare the pace of improvement fairly across periods and countries, whatever the starting point."] }
});

ana({
 sec: "life", inds: ["MDG_0000000007"],
 t: ["ترتيب وفيات الأطفال بين الدول العشر", "Child mortality rank among the ten"],
 s: ["الترتيب من الأقل (الأفضل) للأعلى، وآخر سنة لكل دولة.", "Ranked from lowest (best) to highest, at each country's latest year."],
 run: function () {
  var rows = rankAt("MDG_0000000007", 9999, "asc"), eg = null;
  rows.forEach(function (r) { if (r.cty === "EGY") eg = r; });
  if (!eg) return { html: note(t("لا توجد بيانات.", "No data.")) };
  return {
   html: tbl([t("الدولة", "Country"), t("القيمة", "Value"), t("السنة", "Year"), t("الترتيب", "Rank")], rows.map(function (r, i) {
     return [(r.cty === "EGY" ? "<b>" + esc(cname(r.cty)) + "</b>" : esc(cname(r.cty))), fmt(r.v, 1), String(r.y), String(i + 1)];
    })),
   f: "rank ascending by latest value: 1 = lowest child mortality",
   as: t("السنين مختلفة من دولة لدولة؛ وفيات الأطفال تنزل بسرعة، فدولة بسنة أقدم بتبان أسوأ من حقيقتها الحالية.", "Years differ by country; child mortality falls fast, so a country on an older year looks worse than its current position."),
   cn: t("مصر في المرتبة " + eg.rank + " من " + rows.length + " بـ" + fmt(eg.v, 1) + " لكل 1000 في " + eg.y + "، وأقل دولة " + fmt(rows[0].v, 1) + " (" + cname(rows[0].cty) + "). المسافة بين مصر وأفضل دولة " + fmt(eg.v - rows[0].v, 1) + " نقطة.",
         "Egypt ranks " + eg.rank + " of " + rows.length + " at " + fmt(eg.v, 1) + " per 1,000 in " + eg.y + "; the lowest is " + fmt(rows[0].v, 1) + " (" + cname(rows[0].cty) + "). The distance between Egypt and the best is " + fmt(eg.v - rows[0].v, 1) + " points.")
  };
 },
 ex: { what: ["ترتيب مصر بين الدول العشر في وفيات الأطفال، من الأقل للأعلى.",
               "Egypt's place among the ten countries in child mortality, from lowest to highest."],
       ana: ["زي ترتيب المدارس في نسبة الرسوب: الأقل هو الأفضل، والترتيب لوحده مش بيقول كام الفرق.",
             "Like ranking schools by failure rate: lower is better, and the rank alone does not say the size of the gap."],
       why: ["عشان تعرف موقع مصر على أهم مؤشر تنموي، ومسافتها عن أفضل دولة.", "So you know Egypt's position on the headline development indicator, and its distance from the best."] }
});

ana({
 sec: "life", inds: ["WHOSIS_000003", "MDG_0000000007"],
 t: ["وفيات حديثي الولادة: النصيب الأصعب", "Neonatal deaths: the hardest share"],
 s: ["نسبة وفيات أول 28 يوم من وفيات الأطفال تحت 5 سنوات، أول سنة وآخر سنة.", "The neonatal share of under-five mortality, first and last year."],
 run: function () {
  var y0 = Math.max(IND.WHOSIS_000003.y0, IND.MDG_0000000007.y0), y1 = Math.min(IND.WHOSIS_000003.y1, IND.MDG_0000000007.y1);
  var n0 = val("WHOSIS_000003", "EGY", y0), u0 = val("MDG_0000000007", "EGY", y0);
  var n1 = val("WHOSIS_000003", "EGY", y1), u1 = val("MDG_0000000007", "EGY", y1);
  if (n1 === null || u1 === null) return { html: note(t("لا توجد بيانات.", "No data.")) };
  var s0 = n0 !== null && u0 ? n0 / u0 * 100 : null, s1 = n1 / u1 * 100;
  return {
   html: figs([[t("حديثو الولادة " + y1, "Neonatal " + y1), fmt(n1, 1), t("لكل 1000", "per 1,000"), ""],
               [t("تحت 5 سنوات " + y1, "Under-five " + y1), fmt(u1, 1), t("لكل 1000", "per 1,000"), ""],
               [t("النصيب " + y1, "Share " + y1), pct(s1), "", t("من وفيات الأطفال", "of child deaths")],
               [t("النصيب " + y0, "Share " + y0), s0 === null ? "—" : pct(s0), "", nd(String(y0))]]),
   f: "share(y) = neonatal(y) ÷ under5(y) × 100\n" + y1 + ": " + fmt(n1, 1) + " ÷ " + fmt(u1, 1) + " × 100 = " + fmt(s1, 1) + "%",
   as: t("النسبة دي مقارنة معدلين، مش عدد الوفيات الفعلي: لو عدد المواليد زاد، النسبة تفضل زي ما هي والعدد يزيد.", "This ratio compares two rates, not actual death counts: if births rise, the ratio stays while the count grows."),
   cn: t("وفيات حديثي الولادة بتمثل " + pct(s1) + " من وفيات الأطفال تحت 5 سنوات في " + y1 + (s0 !== null ? "، مقابل " + pct(s0) + " في " + y0 : "") + ". لما النصيب ده يزيد مع نزول المعدل الكلي، معناها إن التحسن مركز في الفترة بعد الشهر الأول، وإن رعاية الولادة هي العقبة الجاية.",
         "Neonatal deaths are " + pct(s1) + " of under-five deaths in " + y1 + (s0 !== null ? ", against " + pct(s0) + " in " + y0 : "") + ". When that share rises while the overall rate falls, the improvement is concentrated after the first month, and care at birth becomes the next obstacle.")
  };
 },
 ex: { what: ["قد إيه من وفيات الأطفال بتحصل في أول 28 يوم، وقد إيه بعد كده.",
               "How much of child mortality happens in the first 28 days and how much later."],
       ana: ["زي ما تعرف إن معظم خسارة محصول بتحصل في أول أسبوع من الزرع: لو عايز تكسب، لازم تعالج أول أسبوع.",
             "Like finding that most of a crop loss happens in the first week after planting: to win, you treat the first week."],
       why: ["عشان تعرف فين الجزء الصعب: تحسين الرعاية بعد الولادة أسهل من تحسين رعاية الولادة نفسها، والنتيجة مختلفة.", "So you see where the hard part is: improving post-natal care is easier than improving care at birth, and the result is different."] }
});

ana({
 sec: "life", inds: ["CM_01", "MDG_0000000007"],
 t: ["العدد مش النسبة: كام طفل بيموت فعلاً؟", "The count, not the rate: how many children actually die?"],
 s: ["عدد وفيات الأطفال تحت 5 سنوات، ومقارنته بنزول المعدل.", "The number of under-five deaths, against the fall in the rate."],
 run: function () {
  var n = chg("CM_01", "EGY", 1900, 9999), r = chg("MDG_0000000007", "EGY", 1900, 9999);
  if (!n.ok || !r.ok) return { html: note(t("لا توجد بيانات.", "No data.")) };
  return {
   html: figs([[t("العدد في " + n.y0, "Count in " + n.y0), nd(fmt(n.a, 0)), t("حالة", "deaths"), ""],
               [t("العدد في " + n.y1, "Count in " + n.y1), nd(fmt(n.b, 0)), t("حالة", "deaths"), pct(n.pct)],
               [t("نزول المعدل", "Rate fall"), pct(r.pct), "", nd(r.y0 + "→" + r.y1)],
               [t("الفرق", "Difference"), pct(n.pct - r.pct), "", t("بين نزول العدد ونزول المعدل", "count fall minus rate fall")]]),
   f: "count fall % = " + fmt(n.pct, 1) + "%\nrate fall % = " + fmt(r.pct, 1) + "%\ndifference = " + fmt(n.pct - r.pct, 1) + " points",
   as: t("العدد بيعتمد على عدد المواليد كمان، واللي مش في البيانات دي. الفرق بين النسبة والعدد مش تفسير لعدد المواليد، هو بس إشارة.", "The count also depends on the number of births, which is not in these data. The gap between rate and count is a signal, not an explanation of births."),
   cn: t("عدد وفيات الأطفال نزل " + pct(n.pct) + " بين " + n.y0 + " و" + n.y1 + "، والمعدل نزل " + pct(r.pct) + " في نفس الفترة. " + (n.pct < r.pct ? "العدد نزل أقل من المعدل، وده متوقع لما عدد المواليد يزيد: نفس الخطر على عدد أكبر من الأطفال." : "العدد نزل أكتر من المعدل، وده يشير لعدد مواليد أقل في نفس الفترة."),
         "The number of under-five deaths fell " + pct(n.pct) + " between " + n.y0 + " and " + n.y1 + " while the rate fell " + pct(r.pct) + " over the same period. " + (n.pct < r.pct ? "The count fell less than the rate, which is expected when births grow: the same risk over more children." : "The count fell more than the rate, which points to fewer births over the same period."))
  };
 },
 ex: { what: ["عدد وفيات الأطفال الفعلي، ومقارنته بنزول المعدل — الاتنين بيرووا قصتين مختلفين.",
               "The actual number of child deaths compared with the fall in the rate: two different stories."],
       ana: ["زي عدد الحوادث في طريق: ممكن المعدل ينزل والناس تزيد، فعدد الحوادث يفضل زي ما هو.",
             "Like accidents on a road: the rate can fall while traffic grows, so the number of accidents stays the same."],
       why: ["عشان التخطيط: المستشفيات بتتحمل الأعداد، والسياسات بتتكلم بالمعدلات. لو بصت لواحد بس هتغلط.", "Because planning needs counts while policy speaks in rates: looking at only one gets it wrong."] }
});

ana({
 sec: "life", inds: ["WHOSIS_000004", "NCDMORT3070"],
 t: ["الوفاة في سن العمل وخطر الأمراض المزمنة", "Death in working age and chronic-disease risk"],
 s: ["وفيات البالغين 15–60، واحتمال الوفاة 30–70 من الأمراض غير المعدية، آخر سنة.", "Adult mortality 15–60 and the 30–70 probability of dying from NCDs, latest year."],
 run: function () {
  var a = latest("WHOSIS_000004", "EGY"), b = latest("NCDMORT3070", "EGY");
  var ra = rankOf("WHOSIS_000004", "EGY", 9999, "asc"), rb = rankOf("NCDMORT3070", "EGY", 9999, "asc");
  if (!a || !b) return { html: note(t("لا توجد بيانات.", "No data.")) };
  return {
   html: figs([[t("وفيات البالغين", "Adult mortality"), fmt(a.v, 1), t("لكل 1000", "per 1,000"), nd(String(a.y))],
               [t("خطر 30–70", "Risk 30–70"), pct(b.v), "", nd(String(b.y))],
               [t("ترتيب وفيات البالغين", "Adult mortality rank"), ra ? nd(String(ra.rank)) : "—", t("من", "of"), nd(String(rankAt("WHOSIS_000004", 9999).length))],
               [t("ترتيب خطر الأمراض المزمنة", "NCD risk rank"), rb ? nd(String(rb.rank)) : "—", t("من", "of"), nd(String(rankAt("NCDMORT3070", 9999).length))]]),
   f: "adult mortality = probability of dying between 15 and 60, per 1,000\nNCD risk = probability of dying between 30 and 70 from CVD, cancer, diabetes or CRD, %",
   as: t("المؤشران بيقيسوا خطرين مختلفين على فترتين مختلفتين، ومينفعش يتجمعوا أو يتحولوا لبعض.", "The two measure different risks over different windows and cannot be added or converted into each other."),
   cn: t("احتمال إن شخص 15 سنة يموت قبل 60 هو " + fmt(a.v, 1) + " لكل 1000 (" + a.y + ")، واحتمال إن شخص 30 سنة يموت قبل 70 من مرض مزمن " + pct(b.v) + " (" + b.y + "). الرقمين بيقولوا إن جزء كبير من الوفاة المبكرة في مصر مصدره الأمراض غير المعدية.",
         "The chance that a 15-year-old dies before 60 is " + fmt(a.v, 1) + " per 1,000 (" + a.y + "), and the chance that a 30-year-old dies before 70 from a chronic disease is " + pct(b.v) + " (" + b.y + "). Together they say that a large part of premature death in Egypt comes from non-communicable disease.")
  };
 },
 ex: { what: ["خطر الوفاة في سن العمل، وخطر الوفاة المبكرة من أمراض القلب والسرطان والسكري والتنفس المزمن.",
               "The risk of dying in working age, and the risk of premature death from heart disease, cancer, diabetes and chronic respiratory disease."],
       ana: ["زي ما تقيس خطر عطل العربية في أول 5 سنين وخطر عطلها في أول 20 سنة: رقمين مختلفين لسؤالين مختلفين.",
             "Like measuring a car's failure risk in its first 5 years and in its first 20: two numbers for two questions."],
       why: ["عشان تعرف من فين جاي أكبر جزء من الوفاة المبكرة، وبالتالي فين التدخل المفيد.", "So you know where most premature death comes from, and therefore where intervention pays."] }
});
