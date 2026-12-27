/* ============================================================================
   Section 6 — spread and position: where Egypt sits in the ten-country
   distribution, how wide that distribution is, and how it moved.
   ========================================================================== */
sec("spread", "التباين والموقع", "Spread and position");

ana({
 sec: "spread", inds: ["WHOSIS_000001", "MDG_0000000007", "NCD_DIABETES_PREVALENCE_AGESTD", "NCD_BMI_30A", "GHED_CHE_pc_US_SHA2011", "HWF_0001", "WSH_WATER_BASIC", "UHC_INDEX_REPORTED"],
 t: ["أي مؤشر أوسع تفاوتاً بين الدول العشر؟", "Which indicator varies most across the ten countries?"],
 s: ["معامل الاختلاف (الانحراف المعياري ÷ المتوسط) لثمانية مؤشرات في آخر سنة لكل دولة.", "The coefficient of variation (standard deviation ÷ mean) for eight indicators at each country's latest year."],
 run: function () {
  var list = ["WHOSIS_000001", "MDG_0000000007", "NCD_DIABETES_PREVALENCE_AGESTD", "NCD_BMI_30A", "GHED_CHE_pc_US_SHA2011", "HWF_0001", "WSH_WATER_BASIC", "UHC_INDEX_REPORTED"];
  var rows = [];
  list.forEach(function (c) {
   var v = latVals(c);
   if (v.length < 3) return;
   rows.push({ c: c, cv: cvp(v), m: mean(v), s: sd(v), n: v.length, med: median(v) });
  });
  if (!rows.length) return { html: note(t("لا توجد بيانات كافية.", "Not enough data.")) };
  rows.sort(function (a, b) { return b.cv - a.cv; });
  var top = rows[0], bot = rows[rows.length - 1];
  return {
   html: tbl([t("المؤشر", "Indicator"), t("دول", "n"), t("الوسيط", "Median"), t("معامل الاختلاف", "CV")], rows.map(function (r) {
    return [esc(iname(r.c)) + " · " + nd(r.c), String(r.n), fmt(r.med, IND[r.c].dec), fmt(r.cv, 1) + "%"];
   })),
   f: "CV = sd(values) ÷ mean(values) × 100\n" + top.c + ": sd = " + fmt(top.s, 2) + ", mean = " + fmt(top.m, 2) + " → CV = " + fmt(top.cv, 1) + "%\n" + bot.c + ": sd = " + fmt(bot.s, 2) + ", mean = " + fmt(bot.m, 2) + " → CV = " + fmt(bot.cv, 1) + "%",
   as: t("كل دولة بآخر سنة عندها، فالفروق ممكن تعكس سنة القياس مش بس فرق حقيقي. المؤشرات بوحدات مختلفة، وعشان كده المقارنة بمعامل الاختلاف النسبي مش بالانحراف الخام.", "Each country at its own latest year, so a gap can reflect the measurement year and not only a real difference. The indicators are in different units, which is why the comparison uses the relative coefficient of variation rather than the raw standard deviation."),
   cn: t("أوسع تفاوت بين الثمانية في " + iname(top.c) + " بمعامل اختلاف " + fmt(top.cv, 1) + "%. أضيقها " + iname(bot.c) + " بـ" + fmt(bot.cv, 1) + "%. التفاوت الكبير معناه إن الرقم القطري مش بيوصف المنطقة: نفس المؤشر بياخد قيم متباعدة جداً بين الدول العشر، فأي مقارنة برقم واحد محتاجة سنة وحدود.", "The widest spread among the eight is " + iname(top.c) + " at a coefficient of variation of " + fmt(top.cv, 1) + "%. The narrowest is " + iname(bot.c) + " at " + fmt(bot.cv, 1) + "%. A wide spread means the national figure does not describe the region: the same indicator takes very distant values across the ten countries, so any single-number comparison needs its year and its bounds."),
   ex: { what: ["قد إيه الدول العشر مختلفة عن بعضها في كل مؤشر، كنسبة من المتوسط مش كأرقام خام.", "How different the ten countries are from each other on each indicator, as a share of the mean rather than in raw units."],
         ana: ["زي ما تقارن تفاوت الأوزان في فصل بتفاوت الدرجات: الوزن بالكيلو والدرجة بالنقطة، فالمقارنة لازم تكون نسبية.", "Like comparing how spread out weights are in a class with how spread out exam marks are: kilos and marks are different units, so the comparison has to be relative."],
         why: ["عشان تعرف المؤشرات اللي فيها فرق حقيقي بين الدول، والمؤشرات اللي كلهم قريبين فيها من بعض.", "So you know which indicators carry a real difference between countries and which ones leave them all close together."] }
  };
 },
});

ana({
 sec: "spread", inds: ["WHOSIS_000001", "MDG_0000000007", "NCD_DIABETES_PREVALENCE_AGESTD", "NCD_BMI_30A", "GHED_CHE_pc_US_SHA2011", "HWF_0001", "WSH_WATER_BASIC", "UHC_INDEX_REPORTED"],
 t: ["مصر في المئين: فوق كام دولة من العشرة؟", "Egypt's percentile: how many of the ten does it beat?"],
 s: ["لكل مؤشر، عدد الدول اللي مصر أفضل منها من التسعة الباقيين، ونسبتهم.", "For each indicator, how many of the other nine countries Egypt does better than, and that share."],
 run: function () {
  var defs = [["WHOSIS_000001", 0], ["MDG_0000000007", 1], ["NCD_DIABETES_PREVALENCE_AGESTD", 1], ["NCD_BMI_30A", 1], ["GHED_CHE_pc_US_SHA2011", 0], ["HWF_0001", 0], ["WSH_WATER_BASIC", 0], ["UHC_INDEX_REPORTED", 0]];
  var rows = [];
  defs.forEach(function (d) {
   var p = pctile(d[0], "EGY", !!d[1]);
   if (p) rows.push({ c: d[0], p: p, low: d[1] });
  });
  if (!rows.length) return { html: note(t("لا توجد بيانات.", "No data.")) };
  var best = rows.slice().sort(function (a, b) { return b.p.pct - a.p.pct; });
  var worst = best[best.length - 1];
  return {
   html: tbl([t("المؤشر", "Indicator"), t("مصر", "Egypt"), t("سنة", "Year"), t("أفضل من", "Better than"), t("المئين", "Percentile")], rows.map(function (r) {
    return [esc(iname(r.c)) + " · " + nd(r.c), fmt(r.p.v, IND[r.c].dec), String(r.p.y), r.p.better + " / " + r.p.n, fmt(r.p.pct, 0) + "%"];
   })),
   f: "percentile = countries Egypt beats ÷ 9 × 100\n" + best[0].c + ": " + best[0].p.better + " ÷ 9 × 100 = " + fmt(best[0].p.pct, 0) + "%\n" + worst.c + ": " + worst.p.better + " ÷ 9 × 100 = " + fmt(worst.p.pct, 0) + "%",
   as: t("المقارنة بآخر سنة لكل دولة، والاتجاه محسوب لكل مؤشر على حدة (الأقل أحسن في الوفيات والسكري والسمنة، والأعلى أحسن في الباقي). المؤشرات مش متساوية الأهمية، فالمئين بيوصف الموقع مش الأهمية.", "The comparison uses each country's latest year, and the direction is set per indicator (lower is better for mortality, diabetes and obesity; higher for the rest). The indicators do not carry equal weight, so the percentile describes position, not importance."),
   cn: t("أحسن موقع لمصر في " + iname(best[0].c) + " (أفضل من " + best[0].p.better + " من 9، مئين " + fmt(best[0].p.pct, 0) + "%)، وأضعف موقع في " + iname(worst.c) + " (أفضل من " + worst.p.better + " فقط، مئين " + fmt(worst.p.pct, 0) + "%). يعني الصورة مش واحدة: مصر في نص التوزيع أو فوقه في مؤشرات، وقريب من القاع في مؤشرات تانية.", "Egypt's best position is on " + iname(best[0].c) + " (better than " + best[0].p.better + " of 9, percentile " + fmt(best[0].p.pct, 0) + "%), and its weakest on " + iname(worst.c) + " (better than only " + worst.p.better + ", percentile " + fmt(worst.p.pct, 0) + "%). The picture is not one thing: Egypt sits mid-pack or above on some indicators and near the bottom on others."),
   ex: { what: ["موقع مصر في كل مؤشر كنسبة: فوق كام في المئة من الدول.", "Egypt's position on each indicator as a share: above what percent of the countries."],
         ana: ["زي ترتيب فصل: كونك الخامس من عشرة مش زي كونك الأول أو التاسع، والنسبة بتوضح الفرق أحسن من كلمة «متوسط».", "Like a class ranking: being fifth of ten is not the same as first or ninth, and the share shows that better than the word average."],
         why: ["عشان تعرف فين مصر قوية فعلاً وفين متأخرة، بدل حكم عام على «الصحة في مصر».", "So you know where Egypt is actually strong and where it lags, instead of a single verdict on health in Egypt."] }
  };
 },
});

ana({
 sec: "spread", inds: ["MDG_0000000007", "WHOSIS_000001", "NCD_DIABETES_PREVALENCE_AGESTD"],
 t: ["المدى بين الأعلى والأقل: اتسع ولا ضاق؟", "The top-to-bottom range: wider or narrower?"],
 s: ["الفرق بين أعلى وأقل دولة في سنة 2000 وفي آخر سنة متاحة، لكل مؤشر من ثلاثة.", "The gap between the highest and lowest country in 2000 and at the latest available year, for three indicators."],
 run: function () {
  var list = ["MDG_0000000007", "WHOSIS_000001", "NCD_DIABETES_PREVALENCE_AGESTD"];
  var rows = [];
  list.forEach(function (c) {
   var a = rankAt(c, 2000), b = rankAt(c, 9999);
   if (a.length < 4 || b.length < 4) return;
   var r0 = a[0].v - a[a.length - 1].v, r1 = b[0].v - b[b.length - 1].v;
   rows.push({ c: c, r0: r0, r1: r1, d: r1 - r0, p: r0 ? (r1 - r0) / Math.abs(r0) * 100 : null, y0: 2000, n: b.length });
  });
  if (!rows.length) return { html: note(t("لا توجد بيانات كافية.", "Not enough data.")) };
  var wid = rows.slice().sort(function (x, y) { return y.p - x.p; })[0];
  return {
   html: tbl([t("المؤشر", "Indicator"), t("المدى 2000", "Range 2000"), t("المدى آخر سنة", "Range latest"), t("التغير", "Change"), t("النسبة", "Percent")], rows.map(function (r) {
    return [esc(iname(r.c)) + " · " + nd(r.c), fmt(r.r0, IND[r.c].dec), fmt(r.r1, IND[r.c].dec), sgn(r.d, IND[r.c].dec), sgn(r.p, 1) + "%"];
   })),
   f: "range(y) = max(value) − min(value) at year y\n" + wid.c + ": range(2000) = " + fmt(wid.r0, IND[wid.c].dec) + ", range(latest) = " + fmt(wid.r1, IND[wid.c].dec) + "\nΔ = " + fmt(wid.r1, IND[wid.c].dec) + " − " + fmt(wid.r0, IND[wid.c].dec) + " = " + sgn(wid.d, IND[wid.c].dec),
   as: t("المدى بيتأثر بأطراف التوزيع: دولة واحدة شاذة بتوسّعه أو تضيّقه، فهو مش مقياس لتفاوت العشرة كلهم. و«آخر سنة» مختلفة من دولة لدولة.", "The range is set by the two tails: one outlier widens or narrows it, so it is not a measure of how the whole ten are spread. And the latest year differs from country to country."),
   cn: t("أكبر تغير في المدى كان في " + iname(wid.c) + ": من " + fmt(wid.r0, IND[wid.c].dec) + " إلى " + fmt(wid.r1, IND[wid.c].dec) + " (" + sgn(wid.p, 1) + "%). " + (wid.p < 0 ? "المدى ضاق، يعني الدول قربت من بعضها على المؤشر ده." : "المدى اتسع، يعني المسافة بين أفضل دولة وأضعف دولة زادت.") + " الاتجاه ده مش حكم على مصر نفسها — تحليل الموقع بيقول فين مصر جوه المدى.", "The biggest change in the range is on " + iname(wid.c) + ": from " + fmt(wid.r0, IND[wid.c].dec) + " to " + fmt(wid.r1, IND[wid.c].dec) + " (" + sgn(wid.p, 1) + "%). " + (wid.p < 0 ? "The range narrowed, so the countries moved closer together on this indicator." : "The range widened, so the distance between the best and the weakest country grew.") + " That is not a statement about Egypt itself; the position analysis says where Egypt sits inside the range."),
   ex: { what: ["الفرق بين أعلى دولة وأقل دولة، وهل الفرق ده كبر ولا صغر مع الوقت.", "The gap between the highest and the lowest country, and whether that gap grew or shrank over time."],
         ana: ["زي الفرق بين أطول وأقصر طالب في فصل: لو الفرق كبر، الفصل بقى أقل تجانساً.", "Like the gap between the tallest and shortest student in a class: if the gap grows, the class has become less uniform."],
         why: ["عشان تعرف هل الدول بتقرب من بعضها ولا بتبعد، وده بيغير معنى «المتوسط» في أي مقارنة.", "So you know whether the countries are converging or drifting apart, which changes what an average means in any comparison."] }
  };
 },
});

ana({
 sec: "spread", inds: ["WHOSIS_000001", "MDG_0000000007", "NCD_DIABETES_PREVALENCE_AGESTD", "NCD_BMI_30A", "GHED_CHE_pc_US_SHA2011", "HWF_0001", "WSH_WATER_BASIC", "UHC_INDEX_REPORTED"],
 t: ["مصر مقابل وسيط العشر: الفرق النسبي في ثمانية مؤشرات", "Egypt against the ten-country median: the relative gap on eight indicators"],
 s: ["قيمة مصر، ووسيط التسعة الباقيين، والفرق بوحدات المؤشر وبالنسبة.", "Egypt's value, the median of the other nine, and the gap in the indicator's units and in percent."],
 run: function () {
  var list = ["WHOSIS_000001", "MDG_0000000007", "NCD_DIABETES_PREVALENCE_AGESTD", "NCD_BMI_30A", "GHED_CHE_pc_US_SHA2011", "HWF_0001", "WSH_WATER_BASIC", "UHC_INDEX_REPORTED"];
  var rows = [];
  list.forEach(function (c) {
   var rowsAll = latAll(c), eg = latOf(c, "EGY");
   if (!eg) return;
   var others = rowsAll.filter(function (r) { return r.cty !== "EGY"; }).map(function (r) { return r.v; });
   if (others.length < 3) return;
   var md = median(others);
   rows.push({ c: c, eg: eg.v, y: eg.y, md: md, d: eg.v - md, p: md ? (eg.v - md) / Math.abs(md) * 100 : null });
  });
  if (!rows.length) return { html: note(t("لا توجد بيانات.", "No data.")) };
  var big = rows.slice().sort(function (a, b) { return Math.abs(b.p) - Math.abs(a.p); })[0];
  return {
   html: tbl([t("المؤشر", "Indicator"), t("مصر", "Egypt"), t("وسيط التسعة", "Median of nine"), t("الفرق", "Gap"), t("النسبة", "Percent")], rows.map(function (r) {
    return [esc(iname(r.c)) + " · " + nd(r.c), fmt(r.eg, IND[r.c].dec), fmt(r.md, IND[r.c].dec), sgn(r.d, IND[r.c].dec), sgn(r.p, 1) + "%"];
   })),
   f: "gap = Egypt − median(other nine)\n" + big.c + ": " + fmt(big.eg, IND[big.c].dec) + " − " + fmt(big.md, IND[big.c].dec) + " = " + sgn(big.d, IND[big.c].dec) + "\n% = " + sgn(big.d, IND[big.c].dec) + " ÷ " + fmt(big.md, IND[big.c].dec) + " × 100 = " + sgn(big.p, 1) + "%",
   as: t("الوسيط لسهولة الحساب ومقاومته للقيم الشاذة، ومحسوب على التسعة من غير مصر عشان ميقودهاش الرقم اللي بنقيسه. السنين مختلفة بين الدول.", "The median is used for its resistance to outliers, and it is computed over the nine without Egypt so the figure being measured does not move the benchmark. The years differ between countries."),
   cn: t("أكبر فرق نسبي عن وسيط التسعة في " + iname(big.c) + " (" + sgn(big.p, 1) + "%). الفرق ده بيقول إن مصر مش في نص المجموعة على المؤشر ده، لكنه مش بيقول إن الفرق مشكلة أو ميزة: التقييم بيتوقف على اتجاه المؤشر — الفرق في الوفيات حاجة والفرق في التطعيم حاجة تانية.", "The largest relative gap to the median of the nine is on " + iname(big.c) + " (" + sgn(big.p, 1) + "%). That gap says Egypt is not at the middle of the group on this indicator, but it does not say whether the gap is a problem or an advantage: that depends on the indicator's direction, where a gap in mortality and a gap in vaccination are two different things."),
   ex: { what: ["الفرق بين رقم مصر ورقم الدولة الوسطانية في كل مؤشر، بالنسب المئوية.", "The difference between Egypt's number and the middle country's number on each indicator, in percent."],
         ana: ["زي ما تقارن مرتبك بمرتب زميل في نص الشركة: الفرق بالجنيه مهم، بس الفرق بالنسبة أهم لما المرتبات تختلف في الحجم.", "Like comparing your salary to a colleague in the middle of the company: the difference in pounds matters, but the percentage matters more when the salaries differ in size."],
         why: ["عشان تشوف فين مصر بعيدة عن النص بفرق كبير، وفين هي قريبة منه حتى لو الرقم نفسه مبهر.", "So you see where Egypt is far from the middle by a large margin, and where it is close even if the raw number looks impressive."] }
  };
 },
});

ana({
 sec: "spread", inds: ["WHOSIS_000001", "MDG_0000000007", "NCD_DIABETES_PREVALENCE_AGESTD", "GHED_CHE_pc_US_SHA2011", "HWF_0001"],
 t: ["المسافة لأفضل دولة بعدد الانحرافات المعيارية", "The distance to the best country in standard deviations"],
 s: ["كم انحراف معياري يفصل مصر عن أفضل دولة في خمسة مؤشرات، بدل الفرق بالوحدات.", "How many standard deviations separate Egypt from the best country on five indicators, instead of a gap in units."],
 run: function () {
  var list = ["WHOSIS_000001", "MDG_0000000007", "NCD_DIABETES_PREVALENCE_AGESTD", "GHED_CHE_pc_US_SHA2011", "HWF_0001"];
  var low = { MDG_0000000007: 1, NCD_DIABETES_PREVALENCE_AGESTD: 1 };
  var rows = [];
  list.forEach(function (c) {
   var all = latAll(c), eg = latOf(c, "EGY"), v = all.map(function (r) { return r.v; }), s = sd(v);
   if (!eg || !s) return;
   var best = low[c] ? all[all.length - 1] : all[0];
   rows.push({ c: c, eg: eg.v, best: best, z: (eg.v - best.v) / s, s: s });
  });
  if (!rows.length) return { html: note(t("لا توجد بيانات.", "No data.")) };
  var far = rows.slice().sort(function (a, b) { return Math.abs(b.z) - Math.abs(a.z); })[0];
  return {
   html: tbl([t("المؤشر", "Indicator"), t("مصر", "Egypt"), t("الأفضل", "Best"), t("الفرق", "Gap"), t("بالانحراف المعياري", "In SDs")], rows.map(function (r) {
    return [esc(iname(r.c)) + " · " + nd(r.c), fmt(r.eg, IND[r.c].dec), esc(cname(r.best.cty)) + " " + fmt(r.best.v, IND[r.c].dec), sgn(r.eg - r.best.v, IND[r.c].dec), sgn(r.z, 2)];
   })),
   f: "z = (Egypt − best) ÷ sd(ten latest values)\n" + far.c + ": (" + fmt(far.eg, IND[far.c].dec) + " − " + fmt(far.best.v, IND[far.c].dec) + ") ÷ " + fmt(far.s, 2) + " = " + sgn(far.z, 2),
   as: t("الانحراف المعياري محسوب على العشر قيم كلها، فهو مقياس لتفاوت المجموعة نفسها. لما التفاوت صغير، فرق بسيط بيطلع بعدد انحرافات كبير والعكس.", "The standard deviation is computed over all ten values, so it measures how spread the group itself is. Where the group is tight, a small gap becomes a large number of standard deviations, and the reverse."),
   cn: t("أكبر مسافة نسبية عن الأفضل في " + iname(far.c) + " (" + sgn(far.z, 2) + " انحراف معياري). الرقم ده بيقارن مصر بالمجموعة اللي هي جزء منها، مش بمعيار خارجي: لو العشرة كلهم متقاربين، الانحرافات بتكبر بسرعة، ولو متباعدين بتبان أصغر.", "The largest relative distance from the best is on " + iname(far.c) + " (" + sgn(far.z, 2) + " standard deviations). That number compares Egypt with a group it belongs to, not with an outside standard: where the ten are close together, deviations grow quickly, and where they are far apart they look smaller."),
   ex: { what: ["المسافة بين مصر وأفضل دولة، مقاسة بتفاوت المجموعة نفسها مش بالوحدات.", "The distance between Egypt and the best country, measured in the group's own spread rather than in units."],
         ana: ["زي ما تقول «فلان أطول من المتوسط بنص انحراف» بدل «بـ4 سنتيمتر»: الوصف بيبقى مفهوم حتى لو الفصل بيتقاس بالسنتيمتر أو بالشبر.", "Like saying someone is half a standard deviation above average instead of four centimetres taller: the description still works whether the class is measured in centimetres or in inches."],
         why: ["عشان تقارن حجم الفجوة بين مؤشرات بوحدات مختلفة، وتعرف الفجوة اللي هي كبيرة بالنسبة لمجموعتها.", "So you can compare gap sizes across indicators with different units, and spot the gap that is large relative to its own group."] }
  };
 },
});

ana({
 sec: "spread", inds: ["WHOSIS_000001", "MDG_0000000007"],
 t: ["مصر مقابل الجيران الأربعة ومقابل أقرانها الخمسة", "Egypt against its four neighbours and against its five peers"],
 s: ["متوسط العمر المتوقع ووفيات الأطفال لكل مجموعة، ومكان مصر بينهم.", "Average life expectancy and child mortality for each group, and where Egypt stands between them."],
 run: function () {
  var NEI = ["LBY", "SDN", "ISR", "PSE"], PEER = ["SAU", "MAR", "JOR", "TUR", "ZAF"];
  function avg(code, group) {
   var v = [];
   group.forEach(function (c) { var L = latest(code, c); if (L && L.v !== null) v.push(L.v); });
   return v.length ? mean(v) : null;
  }
  var codes = ["WHOSIS_000001", "MDG_0000000007"], rows = [];
  codes.forEach(function (c) {
   var eg = latest(c, "EGY");
   if (!eg) return;
   rows.push({ c: c, eg: eg.v, nei: avg(c, NEI), peer: avg(c, PEER) });
  });
  if (!rows.length) return { html: note(t("لا توجد بيانات.", "No data.")) };
  var r = rows[0];
  return {
   html: tbl([t("المؤشر", "Indicator"), t("مصر", "Egypt"), t("الجيران (4)", "Neighbours (4)"), t("الأقران (5)", "Peers (5)")], rows.map(function (x) {
    return [esc(iname(x.c)) + " · " + nd(x.c), fmt(x.eg, IND[x.c].dec), fmt(x.nei, IND[x.c].dec), fmt(x.peer, IND[x.c].dec)];
   })),
   f: "group mean = sum of available latest values ÷ number of countries with a value\n" + r.c + ": Egypt = " + fmt(r.eg, IND[r.c].dec) + ", neighbours = " + fmt(r.nei, IND[r.c].dec) + ", peers = " + fmt(r.peer, IND[r.c].dec),
   as: t("الجيران (ليبيا، السودان، إسرائيل، فلسطين) والأقران (السعودية، المغرب، الأردن، تركيا، جنوب أفريقيا) تقسيم اختاره البرنامج، مش تصنيف رسمي من منظمة الصحة العالمية. المتوسط بيتأثر بالدول اللي عندها بيانات بس.", "The neighbours (Libya, Sudan, Israel, Palestine) and the peers (Saudi Arabia, Morocco, Jordan, Türkiye, South Africa) are the app's own grouping, not an official WHO classification. Each mean is pulled by whichever countries have a value."),
   cn: t("على العمر المتوقع مصر " + fmt(r.eg, IND[r.c].dec) + "، والجيران " + fmt(r.nei, IND[r.c].dec) + "، والأقران " + fmt(r.peer, IND[r.c].dec) + ". " + (r.eg > r.nei ? "مصر فوق متوسط جيرانها" : "مصر تحت متوسط جيرانها") + " و" + (r.eg > r.peer ? "فوق متوسط أقرانها." : "تحت متوسط أقرانها.") + " المجموعتين مش متساويتين في الدخل ولا في الحجم، فالفرق هنا وصف للوضع مش تفسير له.", "On life expectancy Egypt is at " + fmt(r.eg, IND[r.c].dec) + ", the neighbours at " + fmt(r.nei, IND[r.c].dec) + " and the peers at " + fmt(r.peer, IND[r.c].dec) + ". Egypt is " + (r.eg > r.nei ? "above" : "below") + " its neighbours' average and " + (r.eg > r.peer ? "above" : "below") + " its peers' average. The two groups differ in income and size, so the gap describes the position rather than explaining it."),
   ex: { what: ["مقارنة مصر بمجموعتين: الدول اللي حوالينها جغرافياً، والدول اللي بتتشابه معاها في الحجم أو الاقتصاد.", "Egypt compared with two groups: the countries around it geographically, and the countries similar to it in size or economy."],
         ana: ["زي ما تقارن مدرسة بجارتها في نفس الحي، وبمدارس تانية في نفس المستوى: كل مقارنة بتقول حاجة مختلفة.", "Like comparing a school with the one next door and with schools of the same standing: each comparison says something different."],
         why: ["عشان تعرف هل مصر متأخرة عن جيرانها، ولا عن أقرانها في المستوى، ولا عن الاتنين.", "So you know whether Egypt lags its neighbours, its peers at a similar level, or both."] }
  };
 },
});

ana({
 sec: "spread", inds: ["WHOSIS_000001", "MDG_0000000007", "NCD_DIABETES_PREVALENCE_AGESTD", "NCD_BMI_30A", "GHED_CHE_pc_US_SHA2011", "HWF_0001", "WSH_WATER_BASIC", "UHC_INDEX_REPORTED"],
 t: ["أنهي دولة أشد شذوذاً في الملف؟", "Which country has the most unusual profile?"],
 s: ["مجموع الانحرافات المعيارية المطلقة لثمانية مؤشرات، لكل دولة من العشر.", "The sum of absolute standard deviations across eight indicators, for each of the ten countries."],
 run: function () {
  var list = ["WHOSIS_000001", "MDG_0000000007", "NCD_DIABETES_PREVALENCE_AGESTD", "NCD_BMI_30A", "GHED_CHE_pc_US_SHA2011", "HWF_0001", "WSH_WATER_BASIC", "UHC_INDEX_REPORTED"];
  var zs = {};
  CTC.forEach(function (c) { zs[c] = { sum: 0, n: 0 }; });
  list.forEach(function (code) {
   var all = latAll(code), v = all.map(function (r) { return r.v; }), m = mean(v), s = sd(v);
   if (!s) return;
   all.forEach(function (r) { zs[r.cty].sum += Math.abs((r.v - m) / s); zs[r.cty].n++; });
  });
  var rows = CTC.filter(function (c) { return zs[c].n >= 5; }).map(function (c) { return { cty: c, sum: zs[c].sum, n: zs[c].n }; });
  if (rows.length < 3) return { html: note(t("لا توجد بيانات كافية.", "Not enough data.")) };
  rows.sort(function (a, b) { return b.sum - a.sum; });
  var eg = rowOf(rows, "EGY");
  return {
   html: tbl([t("الدولة", "Country"), t("مؤشرات", "Indicators"), t("مجموع |z|", "Sum |z|")], rows.map(function (r) {
    return [r.cty === "EGY" ? "<b>" + esc(cname(r.cty)) + "</b>" : esc(cname(r.cty)), String(r.n), fmt(r.sum, 2)];
   })),
   f: "sum|z|(country) = Σ |value − mean| ÷ sd, over the indicators that country has\n" + rows[0].cty + " = " + fmt(rows[0].sum, 2) + " over " + rows[0].n + " indicators",
   as: t("المجموع بيتأثر بعدد المؤشرات المتاحة لكل دولة، وده مش متساوي بين العشر. الرقم بيوصف بُعد الملف عن المتوسط، مش جودة الصحة.", "The sum depends on how many indicators each country has, and that is not equal across the ten. The number describes how far a profile sits from the average, not how good the health is."),
   cn: t("أشد ملف شذوذاً " + cname(rows[0].cty) + " بمجموع " + fmt(rows[0].sum, 2) + " عبر " + rows[0].n + " مؤشراً، ومصر في المرتبة " + (rows.indexOf(eg) + 1) + " بـ" + fmt(eg.sum, 2) + ". الملفات الشاذة هي اللي بتختلف عن العشرة في اتجاه واحد كتير، وده مفيد في معرفة أي مقارنة مع مصر مش مقارنة مع دولة «عادية».", "The most unusual profile is " + cname(rows[0].cty) + " with a sum of " + fmt(rows[0].sum, 2) + " across " + rows[0].n + " indicators; Egypt ranks " + (rows.indexOf(eg) + 1) + " at " + fmt(eg.sum, 2) + ". Unusual profiles are the ones that depart from the ten in one direction repeatedly, which is useful for knowing when a comparison with Egypt is not a comparison with a typical country."),
   ex: { what: ["أي دولة مختلفة عن باقي المجموعة في أكبر عدد من المؤشرات، مش في مؤشر واحد.", "Which country departs from the rest of the group on the most indicators, not just one."],
         ana: ["زي طالب عنده أعلى درجة في الرياضة وأقل درجة في الرسم: ملفه شاذ، حتى لو مجموعه متوسط.", "Like a student with the top mark in sport and the lowest in art: the profile is unusual even if the total is average."],
         why: ["عشان تعرف إن المتوسط بيتأثر بدول معينة، وإن فيه دول بتقود المقارنة في اتجاه واحد.", "So you know the average is pulled by particular countries, and that some countries lead the comparison in one direction."] }
  };
 },
});

ana({
 sec: "spread", inds: ["WHOSIS_000001", "MDG_0000000007", "NCD_DIABETES_PREVALENCE_AGESTD", "GHED_CHE_pc_US_SHA2011", "HWF_0001", "UHC_INDEX_REPORTED"],
 t: ["حركة الترتيب: مرتبة مصر سنة 2000 مقابل آخر سنة", "Rank mobility: Egypt's place in 2000 against its latest year"],
 s: ["مرتبة مصر بين الدول اللي عندها بيانات في 2000 وآخر سنة، والفرق بين المرتبتين، لستة مؤشرات.", "Egypt's rank among the countries with data in 2000 and at the latest year, and the change in rank, for six indicators."],
 run: function () {
  var list = ["WHOSIS_000001", "MDG_0000000007", "NCD_DIABETES_PREVALENCE_AGESTD", "GHED_CHE_pc_US_SHA2011", "HWF_0001", "UHC_INDEX_REPORTED"];
  var low = { MDG_0000000007: 1, NCD_DIABETES_PREVALENCE_AGESTD: 1 };
  var rows = [];
  list.forEach(function (c) {
   var r0 = rankOf(c, "EGY", 2000, low[c] ? "asc" : "desc"), r1 = rankOf(c, "EGY", 9999, low[c] ? "asc" : "desc");
   if (!r0 || !r1) return;
   rows.push({ c: c, r0: r0.rank, r1: r1.rank, n0: rankAt(c, 2000).length, n1: rankAt(c, 9999).length });
  });
  if (!rows.length) return { html: note(t("لا توجد بيانات كافية.", "No enough data.")) };
  var up = rows.slice().sort(function (a, b) { return (a.r0 - a.r1) - (b.r0 - b.r1); })[0];
  var dn = rows.slice().sort(function (a, b) { return (b.r1 - b.r0) - (a.r1 - a.r0); })[0];
  return {
   html: tbl([t("المؤشر", "Indicator"), t("2000", "2000"), t("آخر سنة", "Latest"), t("تحسن (+)", "Gain (+)")], rows.map(function (r) {
    return [esc(iname(r.c)) + " · " + nd(r.c), r.r0 + " / " + r.n0, r.r1 + " / " + r.n1, sgn(r.r0 - r.r1, 0)];
   })),
   f: "rank = position when countries are sorted best first (direction set per indicator)\ngain = rank(2000) − rank(latest)\n" + up.c + ": " + up.r0 + " → " + up.r1 + " = +" + (up.r0 - up.r1),
   as: t("عدد الدول المتاحة في 2000 أقل من آخر سنة في بعض المؤشرات، فالمقام مختلف. المرتبة نفسها مش متصلة: ممكن مصر تتحسن في الرقم وتنزل في الترتيب لو غيرها اتحسن أسرع.", "Fewer countries have data in 2000 than at the latest year for some indicators, so the denominator differs. Rank is relative: Egypt can improve its value and still fall in the ranking if others improved faster."),
   cn: t("أكبر تحسن في الترتيب على " + iname(up.c) + " (" + up.r0 + " → " + up.r1 + ")، وأكبر تراجع على " + iname(dn.c) + " (" + dn.r0 + " → " + dn.r1 + "). الفرق بين الاتنين بيوضح إن صحة مصر مش بتتحرك في اتجاه واحد على كل المؤشرات، وإن الترتيب بيتوقف على سرعة الجيران مش على مصر وحدها.", "The biggest rank gain is on " + iname(up.c) + " (" + up.r0 + " → " + up.r1 + ") and the biggest fall on " + iname(dn.c) + " (" + dn.r0 + " → " + dn.r1 + "). Together they show that Egypt's health is not moving in one direction on every indicator, and that rank depends on how fast the neighbours move, not on Egypt alone."),
   ex: { what: ["هل مصر طلعت ولا نزلت في الترتيب بين الدول العشر من 2000 لآخر سنة.", "Whether Egypt climbed or fell in the ten-country ranking between 2000 and its latest year."],
         ana: ["زي ترتيب فريق في الدوري: ممكن تكسب نقاط أكتر وتنزل مركز لو الفرق التانية كسبت أكتر.", "Like a league table: you can earn more points and still drop a place if the other teams earned more."],
         why: ["عشان تفرّق بين تحسن الرقم وتحسن الموقع، والاتنين مش دايماً بيمشوا مع بعض.", "So you can tell an improved number from an improved position, which do not always move together."] }
  };
 },
});

ana({
 sec: "spread", inds: ["WHOSIS_000001", "MDG_0000000007", "NCD_DIABETES_PREVALENCE_AGESTD", "GHED_CHE_pc_US_SHA2011"],
 t: ["تقارب أم تباعد: الفارق بين مصر والوسيط من 2000 لآخر سنة", "Convergence or divergence: Egypt's gap to the median from 2000 to the latest year"],
 s: ["الفارق المطلق بين مصر ووسيط التسعة في 2000 وآخر سنة، وهل الفارق ضاق ولا اتسع.", "The absolute gap between Egypt and the median of the nine in 2000 and at the latest year, and whether it narrowed or widened."],
 run: function () {
  var list = ["WHOSIS_000001", "MDG_0000000007", "NCD_DIABETES_PREVALENCE_AGESTD", "GHED_CHE_pc_US_SHA2011"];
  var rows = [];
  list.forEach(function (c) {
   function gapAt(yMax) {
    var all = rankAt(c, yMax), eg = rowOf(all, "EGY");
    if (!eg) return null;
    var others = all.filter(function (r) { return r.cty !== "EGY"; }).map(function (r) { return r.v; });
    if (others.length < 3) return null;
    var md = median(others);
    return { gap: eg.v - md, eg: eg.v, md: md };
   }
   var g0 = gapAt(2000), g1 = gapAt(9999);
   if (!g0 || !g1) return;
   rows.push({ c: c, g0: g0.gap, g1: g1.gap, d: Math.abs(g1.gap) - Math.abs(g0.gap) });
  });
  if (!rows.length) return { html: note(t("لا توجد بيانات كافية.", "Not enough data.")) };
  var wid = rows.slice().sort(function (a, b) { return b.d - a.d; })[0];
  return {
   html: tbl([t("المؤشر", "Indicator"), t("فارق 2000", "Gap 2000"), t("فارق آخر سنة", "Gap latest"), t("تغير الفارق", "Change in gap")], rows.map(function (r) {
    return [esc(iname(r.c)) + " · " + nd(r.c), sgn(r.g0, IND[r.c].dec), sgn(r.g1, IND[r.c].dec), sgn(r.d, IND[r.c].dec)];
   })),
   f: "gap(y) = Egypt(y) − median(other nine at y)\nchange = |gap(latest)| − |gap(2000)|\n" + wid.c + ": |" + fmt(wid.g1, IND[wid.c].dec) + "| − |" + fmt(wid.g0, IND[wid.c].dec) + "| = " + sgn(wid.d, IND[wid.c].dec),
   as: t("الفارق بيتقاس بالقيمة المطلقة عشان الاتجاه مش مهم في التقارب: المهم المسافة. الوسيط بيتحسب على التسعة اللي عندهم قيمة في نفس السنة.", "The gap is measured in absolute value because direction does not matter for convergence: the distance does. The median is computed over the nine with a value in the same year."),
   cn: t("أكبر توسع في الفارق كان في " + iname(wid.c) + " (" + sgn(wid.d, IND[wid.c].dec) + "). " + (wid.d > 0 ? "يعني مصر ابتعدت عن الوسيط على المؤشر ده، مش قربت منه." : "يعني مصر قربت من الوسيط على المؤشر ده.") + " الفارق المطلق مش معناه إن الوضع ساء: في وفيات الأطفال الفارق الموجب معناه إن مصر أعلى من الوسيط، وده أسوأ؛ وفي العمر المتوقع نفس الإشارة معناها أحسن.", "The largest widening is on " + iname(wid.c) + " (" + sgn(wid.d, IND[wid.c].dec) + "). " + (wid.d > 0 ? "Egypt moved away from the median on this indicator rather than closer to it." : "Egypt moved closer to the median on this indicator.") + " An absolute gap does not say the situation worsened: for child mortality a positive gap means Egypt is above the median, which is worse; for life expectancy the same sign means better."),
   ex: { what: ["هل المسافة بين مصر والدولة الوسطانية بقت أصغر ولا أكبر مع الوقت.", "Whether the distance between Egypt and the middle country has grown smaller or larger over time."],
         ana: ["زي ما تقيس المسافة بين عربيتين على الطريق: لو الاتنين بيسرعوا بنفس المعدل، المسافة ثابتة حتى لو السرعة زادت.", "Like measuring the distance between two cars on a road: if both speed up at the same rate, the distance stays the same even though the speed rose."],
         why: ["عشان تعرف هل مصر بتلحق المجموعة ولا بتتأخر عنها، وده مش زي إن رقمها اتحسن.", "So you know whether Egypt is catching the group or falling behind it, which is not the same as its own number improving."] }
  };
 },
});

ana({
 sec: "spread", inds: ["MDG_0000000007"],
 t: ["كام دولة بقت تحت مصر في وفيات الأطفال؟", "How many countries now sit below Egypt on child mortality?"],
 s: ["عدد الدول اللي وفيات الأطفال فيها أعلى من مصر سنة 2000 وسنة 2024، وأسماؤها.", "How many countries had higher child mortality than Egypt in 2000 and in 2024, and which they are."],
 run: function () {
  function worse(y) {
   var rows = rankAt("MDG_0000000007", y), eg = rowOf(rows, "EGY");
   if (!eg) return null;
   return rows.filter(function (r) { return r.cty !== "EGY" && r.v > eg.v; });
  }
  var a = worse(2000), b = worse(2024);
  if (!a || !b) return { html: note(t("لا توجد بيانات كافية.", "Not enough data.")) };
  var eg0 = rowOf(rankAt("MDG_0000000007", 2000), "EGY"), eg1 = rowOf(rankAt("MDG_0000000007", 2024), "EGY");
  return {
   html: figs([[t("أعلى من مصر 2000", "Worse than Egypt 2000"), String(a.length), t("دولة", "countries"), fmt(eg0.v, 1) + " " + t("لكل 1000", "per 1,000")],
               [t("أعلى من مصر 2024", "Worse than Egypt 2024"), String(b.length), t("دولة", "countries"), fmt(eg1.v, 1) + " " + t("لكل 1000", "per 1,000")],
               [t("التغير", "Change"), sgn(b.length - a.length, 0), t("دولة", "countries"), t("في عدد الدول", "in country count")]]) +
    tbl([t("الدولة", "Country"), t("2000", "2000"), t("2024", "2024")], b.map(function (r) {
     var was = rowOf(a, r.cty);
     return [esc(cname(r.cty)), was ? fmt(was.v, 1) : "—", fmt(r.v, 1)];
    })),
   f: "count(2000) = countries with U5MR > Egypt(2000) = " + a.length + "\ncount(2024) = countries with U5MR > Egypt(2024) = " + b.length,
   as: t("المقارنة بوفيات الأطفال تحت 5 سنوات لكل 1000 مولود حي، وكل دولة بقيمتها في السنة المذكورة. الدول اللي مالهاش قيمة في 2024 مستبعدة من العدّ.", "The comparison uses under-five mortality per 1,000 live births, each country at the value it has in the stated year. Countries without a 2024 value are left out of the count."),
   cn: t("سنة 2000 كان فيه " + a.length + " دولة أعلى من مصر، وسنة 2024 بقى فيه " + b.length + ". " + (b.length > a.length ? "عدد الدول اللي تحت مصر زاد، يعني مصر بقت في نص أعلى من التوزيع." : b.length < a.length ? "عدد الدول اللي تحت مصر قل، يعني دول تانية سبقتها." : "العدد ثابت، يعني مصر حافظت على موقعها النسبي.") + " أسماء الدول في الجدول أهم من العدد: التغير في مجموعة المقارنة بيغير معنى الترتيب.", "In 2000 there were " + a.length + " countries above Egypt on child mortality; in 2024 there are " + b.length + ". " + (b.length > a.length ? "More countries now sit below Egypt, so Egypt moved up within the distribution." : b.length < a.length ? "Fewer countries sit below Egypt, so others overtook it." : "The number held steady, so Egypt kept its relative position.") + " The names in the table matter more than the count: a change in the comparison set changes what the ranking means."),
   ex: { what: ["عدد الدول اللي وفيات أطفالها أعلى من مصر، وأي دول هي.", "The number of countries with higher child mortality than Egypt, and which ones."],
         ana: ["زي ما تعرف ترتيبك في طابور: المهم مين واقف وراك، مش بس عددهم.", "Like knowing your place in a queue: who is behind you matters, not just how many."],
         why: ["عشان تشوف هل تحسن مصر جاي من تحسنها هي ولا من تراجع غيرها.", "So you can see whether Egypt's improvement comes from its own progress or from others slipping."] }
  };
 },
});

ana({
 sec: "spread", inds: ["GHED_CHE_pc_US_SHA2011", "WHOSIS_000001", "MDG_0000000007"],
 t: ["الفلوس أوسع انتشاراً من النتائج", "Money spreads wider than outcomes"],
 s: ["نسبة أعلى قيمة لأقل قيمة بين الدول العشر في الإنفاق الصحي للفرد، مقابل نفس النسبة في العمر المتوقع ووفيات الأطفال.", "The ratio of the highest to the lowest value across the ten countries for health spending per person, against the same ratio for life expectancy and child mortality."],
 run: function () {
  var list = ["GHED_CHE_pc_US_SHA2011", "WHOSIS_000001", "MDG_0000000007"], rows = [];
  list.forEach(function (c) {
   var v = latVals(c);
   if (v.length < 3) return;
   var mn = Math.min.apply(null, v), mx = Math.max.apply(null, v);
   rows.push({ c: c, mn: mn, mx: mx, ratio: mn ? mx / mn : null, cv: cvp(v) });
  });
  if (rows.length < 2) return { html: note(t("لا توجد بيانات كافية.", "Not enough data.")) };
  var money = rowOf(rows, "GHED_CHE_pc_US_SHA2011"), le = rowOf(rows, "WHOSIS_000001");
  return {
   html: tbl([t("المؤشر", "Indicator"), t("الأقل", "Lowest"), t("الأعلى", "Highest"), t("الأعلى ÷ الأقل", "High ÷ low"), t("معامل الاختلاف", "CV")], rows.map(function (r) {
    return [esc(iname(r.c)) + " · " + nd(r.c), fmt(r.mn, IND[r.c].dec), fmt(r.mx, IND[r.c].dec), fmt(r.ratio, 2), fmt(r.cv, 1) + "%"];
   })),
   f: "ratio = max(values) ÷ min(values)\n" + (money ? money.c + ": " + fmt(money.mx, 1) + " ÷ " + fmt(money.mn, 1) + " = " + fmt(money.ratio, 2) : "") + (le ? "\n" + le.c + ": " + fmt(le.mx, 1) + " ÷ " + fmt(le.mn, 1) + " = " + fmt(le.ratio, 3) : ""),
   as: t("النسبة بين الأعلى والأقل حساسة للأطراف، وبتتأثر بالدولة الأغلى والدولة الأرخص. الفروق في الأسعار المحلية وسعر الصرف بتأثر على الإنفاق بالدولار.", "The high-to-low ratio is sensitive to the tails and is driven by the most and least expensive country. Differences in local prices and exchange rates affect dollar spending."),
   cn: t("أعلى دولة بتصرف على الصحة للفرد " + (money ? fmt(money.ratio, 2) + " مرة" : "—") + " أقل دولة، بينما أعلى عمر متوقع بيفرق عن أقله " + (le ? fmt(le.ratio, 3) + " مرة" : "—") + " فقط. الفلوس متوزعة بين العشر بتفاوت أوسع بكتير من النتائج الصحية، وده معناه إن نفس المبلغ بيشتري نتائج مختلفة حسب البلد — مش إن الفلوس مش بتفرق.", "The highest-spending country spends " + (money ? fmt(money.ratio, 2) + " times" : "—") + " what the lowest spends per person, while the highest life expectancy is only " + (le ? fmt(le.ratio, 3) + " times" : "—") + " the lowest. Money is spread far more unevenly across the ten than health outcomes are, which means the same amount buys different results depending on the country, not that money does not matter."),
   ex: { what: ["مقارنة اتساع الفرق بين الدول في الفلوس اللي بتتصرف على الصحة، والفرق في النتيجة الصحية نفسها.", "A comparison of how wide the gap between countries is in the money spent on health and in the health outcome itself."],
         ana: ["زي فصلين: واحد فيهم مصاريفه عشرة أضعاف التاني، ودرجاتهم متقاربة. الفلوس مختلفة أكتر من النتايج.", "Like two classes where one spends ten times what the other does while their marks stay close: the money differs more than the results."],
         why: ["عشان تعرف إن المقارنة بالفلوس لوحدها مش كافية، وإن نفس الإنفاق ممكن يوصل لنتايج مختلفة.", "So you know that comparing money alone is not enough, and that the same spending can reach different results."] }
  };
 },
});

ana({
 sec: "spread", inds: ["WHOSIS_000001", "WHOSIS_000002"],
 t: ["تفاوت العمر الكامل مقابل تفاوت العمر الصحي", "The spread in lifespan against the spread in healthy lifespan"],
 s: ["المدى والانحراف المعياري للعمر المتوقع والعمر الصحي المتوقع بين الدول العشر.", "The range and standard deviation of life expectancy and healthy life expectancy across the ten countries."],
 run: function () {
  var a = latVals("WHOSIS_000001"), b = latVals("WHOSIS_000002");
  if (a.length < 3 || b.length < 3) return { html: note(t("لا توجد بيانات كافية.", "Not enough data.")) };
  var ra = Math.max.apply(null, a) - Math.min.apply(null, a), rb = Math.max.apply(null, b) - Math.min.apply(null, b);
  var egA = latest("WHOSIS_000001", "EGY"), egB = latest("WHOSIS_000002", "EGY");
  var gapA = egA ? egA.v - egB.v : null;
  return {
   html: tbl([t("المقياس", "Measure"), t("العمر المتوقع", "Life expectancy"), t("العمر الصحي", "Healthy life expectancy")], [
     [t("المدى بين الأعلى والأقل", "High-to-low range"), fmt(ra, 1), fmt(rb, 1)],
     [t("الانحراف المعياري", "Standard deviation"), fmt(sd(a), 2), fmt(sd(b), 2)],
     [t("أقل قيمة", "Lowest"), fmt(Math.min.apply(null, a), 1), fmt(Math.min.apply(null, b), 1)],
     [t("أعلى قيمة", "Highest"), fmt(Math.max.apply(null, a), 1), fmt(Math.max.apply(null, b), 1)]
    ]),
   f: "range = max − min\nLE: " + fmt(Math.max.apply(null, a), 1) + " − " + fmt(Math.min.apply(null, a), 1) + " = " + fmt(ra, 1) + " years\nHALE: " + fmt(Math.max.apply(null, b), 1) + " − " + fmt(Math.min.apply(null, b), 1) + " = " + fmt(rb, 1) + " years",
   as: t("العمر الصحي دايماً أقل من العمر الكامل لأنه بيستبعد سنين العيش مع مرض أو إعاقة. الفرق بين تفاوت الاتنين بيوصف انتشار سنوات المرض بين الدول، مش مستوى الخدمة.", "Healthy life expectancy is always below total life expectancy because it excludes years lived with illness or disability. The difference in how the two are spread describes how unevenly those years fall across countries, not the level of care."),
   cn: t("مدى العمر المتوقع " + fmt(ra, 1) + " سنة، ومدى العمر الصحي " + fmt(rb, 1) + " سنة. " + (rb > ra ? "العمر الصحي أوسع تفاوتاً، يعني الدول بتختلف أكتر في السنين الصحية منها في مجموع السنين." : "العمر الصحي أضيق تفاوتاً، يعني الدول أقرب لبعضها في السنين الصحية منها في مجموع السنين.") + " مصر في آخر سنة عندها: عمر متوقع " + fmt(egA ? egA.v : null, 1) + " وعمر صحي " + fmt(egB ? egB.v : null, 1) + "، أي " + fmt(gapA, 1) + " سنة فرق.", "The lifespan range is " + fmt(ra, 1) + " years and the healthy-lifespan range is " + fmt(rb, 1) + " years. " + (rb > ra ? "Healthy lifespan is more dispersed, so countries differ more in healthy years than in total years." : "Healthy lifespan is less dispersed, so countries are closer to each other in healthy years than in total years.") + " Egypt at its latest year: life expectancy " + fmt(egA ? egA.v : null, 1) + " and healthy life expectancy " + fmt(egB ? egB.v : null, 1) + ", a gap of " + fmt(gapA, 1) + " years."),
   ex: { what: ["هل الدول العشر مختلفة عن بعضها أكتر في طول العمر ولا في طول العمر بصحة.", "Whether the ten countries differ more in how long people live or in how long they live in good health."],
         ana: ["زي ما تقارن طول العمر بطول العمر بدون مرض: دولة ممكن تعيش طويل بس مع سنوات مرض أطول.", "Like comparing lifespan with healthy lifespan: a country can live long while carrying more years of illness."],
         why: ["عشان تعرف هل الفرق بين الدول في «كام سنة» ولا في «كام سنة بصحة».", "So you know whether the difference between countries is in how many years or in how many healthy years."] }
  };
 },
});

ana({
 sec: "spread", inds: ["GHED_CHE_pc_US_SHA2011", "WHOSIS_000001", "UHC_INDEX_REPORTED"],
 t: ["موقع مصر في الفلوس مقابل موقعها في النتيجة", "Egypt's position in money against its position in outcomes"],
 s: ["مئين مصر في الإنفاق الصحي للفرد مقابل مئينها في العمر المتوقع ومؤشر تغطية الخدمات.", "Egypt's percentile in health spending per person against its percentile in life expectancy and the service coverage index."],
 run: function () {
  var rows = [["GHED_CHE_pc_US_SHA2011", 0], ["WHOSIS_000001", 0], ["UHC_INDEX_REPORTED", 0]].map(function (d) {
   var p = pctile(d[0], "EGY", false);
   return p ? { c: d[0], p: p } : null;
  }).filter(function (x) { return x; });
  if (rows.length < 2) return { html: note(t("لا توجد بيانات كافية.", "Not enough data.")) };
  var money = rowOf(rows, "GHED_CHE_pc_US_SHA2011"), le = rowOf(rows, "WHOSIS_000001"), uhc = rowOf(rows, "UHC_INDEX_REPORTED");
  var outcomeAhead = !!(le && money && le.p.pct > money.p.pct + 11);
  return {
   html: figs([[t("مئين الإنفاق", "Spending percentile"), fmt(money ? money.p.pct : null, 0) + "%", "", t("أفضل من", "better than") + " " + (money ? money.p.better : "—") + " / 9"],
               [t("مئين العمر المتوقع", "Life expectancy percentile"), fmt(le ? le.p.pct : null, 0) + "%", "", t("أفضل من", "better than") + " " + (le ? le.p.better : "—") + " / 9"],
               [t("مئين التغطية", "Coverage percentile"), fmt(uhc ? uhc.p.pct : null, 0) + "%", "", t("أفضل من", "better than") + " " + (uhc ? uhc.p.better : "—") + " / 9"]]) +
    tbl([t("المؤشر", "Indicator"), t("مصر", "Egypt"), t("المرتبة", "Rank"), t("المئين", "Percentile")], rows.map(function (r) {
     return [esc(iname(r.c)) + " · " + nd(r.c), fmt(r.p.v, IND[r.c].dec), r.p.rank + " / " + r.p.total, fmt(r.p.pct, 0) + "%"];
    })),
   f: "percentile = countries below Egypt ÷ 9 × 100\n" + (money ? money.c + " = " + money.p.better + " ÷ 9 = " + fmt(money.p.pct, 0) + "%" : "") + (le ? "\n" + le.c + " = " + le.p.better + " ÷ 9 = " + fmt(le.p.pct, 0) + "%" : ""),
   as: t("المئين على عشرة بلاد بس، فالفرق بين مئين ومئين تاني هو دولة واحدة. الأرقام بتوصف الموقع النسبي جوه المجموعة دي، مش مستوى عالمي.", "With only ten countries a percentile step is one country, so the difference between two percentiles can be a single country. The figures describe relative position inside this group, not a global standard."),
   cn: t("مصر في مئين " + fmt(money ? money.p.pct : null, 0) + "% على الإنفاق، و" + fmt(le ? le.p.pct : null, 0) + "% على العمر المتوقع، و" + fmt(uhc ? uhc.p.pct : null, 0) + "% على التغطية. " + (outcomeAhead ? "موقعها في النتيجة أحسن من موقعها في الفلوس، وده بيقول إن النتيجة مش بتتحرك مع الإنفاق بنفس السرعة في المجموعة دي." : "الموقعين متقاربين، فمش ممكن نفصل النتيجة عن الفلوس في المجموعة دي."),
         "Egypt sits at the " + fmt(money ? money.p.pct : null, 0) + "th percentile on spending, the " + fmt(le ? le.p.pct : null, 0) + "th on life expectancy and the " + fmt(uhc ? uhc.p.pct : null, 0) + "th on coverage. " + (outcomeAhead ? "Its position on the outcome is better than its position on money, which says the outcome does not move with spending at the same pace in this group." : "The two positions are close, so spending and outcome cannot be separated in this group.")),
   ex: { what: ["مقارنة مكانة مصر في الفلوس المخصصة للصحة بمكانتها في النتيجة الصحية.", "A comparison of Egypt's standing in the money allocated to health with its standing in the health outcome."],
         ana: ["زي مدرسة بتصرف أقل من غيرها وبتجيب درجات أحسن: الترتيب في المصاريف مش هو الترتيب في النتايج.", "Like a school that spends less than others and still gets better marks: the spending rank is not the results rank."],
         why: ["عشان متحكمش على قوة النظام الصحي من حجم الإنفاق لوحده.", "So you do not judge the strength of the health system from the size of its spending alone."] }
  };
 },
});
