/* ============================================================================
   Section 9 — models and projections: arithmetic forward, the rate needed
   for a stated target, and the year a threshold is crossed.
   ========================================================================== */
sec("forward", "النماذج والإسقاطات", "Models and projections");

ana({
 sec: "forward", inds: ["WHOSIS_000001"],
 t: ["العمر المتوقع سنة 2050 بالوتيرة الحالية", "Life expectancy in 2050 at the current pace"],
 s: ["إسقاط خطي من آخر رقم مقاس بمعدل 2000–2023، والمعدل المطلوب للوصول إلى 78 سنة في 2050.", "A linear projection from the latest measured value at the 2000–2023 pace, and the rate needed to reach 78 years in 2050."],
 run: function () {
  var L = latest("WHOSIS_000001", "EGY"), k = chg("WHOSIS_000001", "EGY", 2000, 9999);
  if (!L || !k.ok) return { html: note(t("لا توجد بيانات كافية.", "Not enough data.")) };
  var rate = k.d / k.n, hz = 2050, proj = L.v + rate * (hz - L.y);
  var need = (78 - L.v) / (hz - L.y);
  var yearsTo78 = rate > 0 ? (78 - L.v) / rate : null;
  return {
   html: figs([[t("آخر قيمة مقاسة", "Latest measured"), fmt(L.v, 1), t("سنة", "years"), nd(String(L.y))],
               [t("المعدل التاريخي", "Historical pace"), fmt(rate, 3), t("سنة/سنة", "years/year"), t("من 2000", "since 2000")],
               [t("إسقاط 2050", "Projection 2050"), fmt(proj, 1), t("سنة", "years"), t("حساب", "computed")],
               [t("المطلوب لـ78", "Needed for 78"), fmt(need, 3), t("سنة/سنة", "years/year"), t("محسوب", "computed")]]) +
    tbl([t("السنة", "Year"), t("مقاس", "Measured"), t("إسقاط", "Projection")], [2023, 2030, 2040, 2050].map(function (y) {
     var m = val("WHOSIS_000001", "EGY", y);
     return [String(y), m === null ? "—" : fmt(m, 1), fmt(L.v + rate * (y - L.y), 1)];
    })),
   f: "rate = (" + fmt(k.b, 1) + " − " + fmt(k.a, 1) + ") ÷ " + k.n + " = " + fmt(rate, 3) + " years per year\nprojection(2050) = " + fmt(L.v, 1) + " + " + fmt(rate, 3) + " × (2050 − " + L.y + ") = " + fmt(proj, 1) + "\nneeded for 78 = (78 − " + fmt(L.v, 1) + ") ÷ (2050 − " + L.y + ") = " + fmt(need, 3),
   as: t("الإسقاط خطي بزيادة ثابتة في السنوات، مش نسبة مئوية، لأن العمر المتوقع بيتحرك بالسنوات. الافتراض إن الوتيرة الحالية تكمل 27 سنة كمان من غير أوبئة أو أزمات أو تغير في طريقة التقدير.", "The projection is linear in years, not a percentage, because life expectancy moves in years. It assumes the current pace continues for another 27 years with no epidemics, crises or changes in estimation."),
   cn: t("بوتيرة 2000–2023، العمر المتوقع يوصل " + fmt(proj, 1) + " سنة في 2050. الوصول لـ78 محتاج " + fmt(need, 3) + " سنة لكل سنة، أي " + fmt(need / rate, 1) + " ضعف الوتيرة الحالية. " + (yearsTo78 ? "بالوتيرة الحالية، 78 سنة بتتحقق حوالي " + Math.round(yearsTo78 + L.y) + " لو استمرت." : "") + " الفرق بين الرقمين هو حجم التغيير المطلوب مش توقع.", "At the 2000–2023 pace, life expectancy reaches " + fmt(proj, 1) + " years in 2050. Reaching 78 needs " + fmt(need, 3) + " years per year, which is " + fmt(need / rate, 1) + " times the current pace. " + (yearsTo78 ? "At the current pace, 78 would arrive around " + Math.round(yearsTo78 + L.y) + " if it held." : "") + " The gap between the two numbers is the size of the change required, not a forecast."),
   ex: { what: ["العمر المتوقع في 2050 لو الوتيرة الحالية كملت، والوتيرة المطلوبة لهدف 78.", "Life expectancy in 2050 if the current pace continues, and the pace needed for a target of 78."],
         ana: ["زي ما تحسب متى تلحق ميعاد لو مشيت بنفس سرعتك الحالية، وكام محتاج تسرع عشان تلحق ميعاد أقرب.", "Like working out when you would arrive at the current speed, and how much faster you would need to go to make an earlier one."],
         why: ["عشان تعرف حجم الفرق بين المسار الحالي والهدف، مش بس إن الهدف بعيد.", "So you know the size of the gap between the current path and the target, not just that the target is far."] }
  };
 },
});

ana({
 sec: "forward", inds: ["MDG_0000000007"],
 t: ["وفيات الأطفال سنة 2030: هدف 25 مقابل الوتيرة", "Child mortality in 2030: the 25 target against the pace"],
 s: ["إسقاط بمعدل الانخفاض المركب الحالي، والمعدل السنوي المطلوب للوصول إلى 25 لكل 1000 في 2030.", "A projection at the current compound decline rate, and the annual rate needed to reach 25 per 1,000 in 2030."],
 run: function () {
  var L = latest("MDG_0000000007", "EGY"), k = chg("MDG_0000000007", "EGY", 2000, 9999);
  if (!L || !k.ok || k.cagr === null) return { html: note(t("لا توجد بيانات كافية.", "Not enough data.")) };
  var hz = 2030, proj = L.v * Math.pow(1 + k.cagr, hz - L.y);
  var need = Math.pow(25 / L.v, 1 / (hz - L.y)) - 1;
  var yearAtPace = Math.log(25 / L.v) / Math.log(1 + k.cagr) + L.y;
  return {
   html: figs([[t("آخر قيمة مقاسة", "Latest measured"), fmt(L.v, 1), t("لكل 1000", "per 1,000"), nd(String(L.y))],
               [t("المعدل السنوي", "Annual rate"), sgn(k.cagr * 100, 2) + "%", "", t("مركب 2000–" + L.y, "compound 2000–" + L.y)],
               [t("إسقاط 2030", "Projection 2030"), fmt(proj, 1), t("لكل 1000", "per 1,000"), t("حساب", "computed")],
               [t("المطلوب لـ25", "Needed for 25"), sgn(need * 100, 2) + "%", "", t("في السنة", "per year")]]) +
    tbl([t("السنة", "Year"), t("مقاس", "Measured"), t("إسقاط", "Projection")], [2024, 2026, 2028, 2030].map(function (y) {
     var m = val("MDG_0000000007", "EGY", y);
     return [String(y), m === null ? "—" : fmt(m, 1), fmt(L.v * Math.pow(1 + k.cagr, y - L.y), 1)];
    })),
   f: "projection(2030) = " + fmt(L.v, 1) + " × (1 + (" + sgn(k.cagr * 100, 2) + "%))^" + (hz - L.y) + " = " + fmt(proj, 1) + "\nneeded = (25 ÷ " + fmt(L.v, 1) + ")^(1 ÷ " + (hz - L.y) + ") − 1 = " + sgn(need * 100, 2) + "% per year",
   as: t("المعدل المركب بيتطبق على رقم بيقرب من الصفر، فكل سنة بيبقى أصعب: النزول من 25 لـ20 مش زي النزول من 200 لـ195. الهدف 25 رقم اختاره البرنامج كنقطة مرجعية، مش التزام رسمي.", "The compound rate applies to a number approaching zero, so each year is harder: falling from 25 to 20 is not like falling from 200 to 195. The 25 target is the app's own reference point, not an official commitment."),
   cn: t("بالوتيرة الحالية، وفيات الأطفال توصل " + fmt(proj, 1) + " في 2030، وهدف 25 محتاج " + sgn(need * 100, 2) + "% في السنة مقابل " + sgn(k.cagr * 100, 2) + "% حالياً. بالوتيرة الحالية الرقم 25 بيتحقق حوالي " + Math.round(yearAtPace) + ". الفرق بين السنتين هو المسافة الزمنية اللي بيدفعها البطء، مش حكم على إمكانية التحقيق.", "At the current pace, child mortality reaches " + fmt(proj, 1) + " in 2030, and a target of 25 needs " + sgn(need * 100, 2) + "% a year against " + sgn(k.cagr * 100, 2) + "% now. At the current pace the number 25 arrives around " + Math.round(yearAtPace) + ". The gap between the two years is the delay the slower pace buys, not a verdict on whether the target is reachable."),
   ex: { what: ["الرقم المتوقع في 2030 لو استمر نفس الانخفاض، والانخفاض المطلوب لهدف 25.", "The number expected in 2030 if the same decline continues, and the decline needed for a target of 25."],
         ana: ["زي ما تحسب موعد وصولك للبيت بسرعتك الحالية، وتشوف لازم تسرع كام عشان توصل قبل ميعاد معين.", "Like working out when you would get home at your current speed, and how much faster you would need to go to arrive before a set time."],
         why: ["عشان تعرف إن الهدف مش مستحيل ولا مضمون، وإن الفرق بينه وبين المسار رقم محدد.", "So you know the target is neither impossible nor guaranteed, and the gap between it and the path is a specific number."] }
  };
 },
});

ana({
 sec: "forward", inds: ["NCD_DIABETES_PREVALENCE_AGESTD"],
 t: ["السكري سنة 2040 بالوتيرة الحالية", "Diabetes in 2040 at the current pace"],
 s: ["إسقاط انتشار السكري بمعدل 1990–2022 المركب، والمعدل المطلوب لوقفه عند 20%.", "A projection of diabetes prevalence at the 1990–2022 compound rate, and the rate needed to stop it at 20%."],
 run: function () {
  var L = latest("NCD_DIABETES_PREVALENCE_AGESTD", "EGY"), k = chg("NCD_DIABETES_PREVALENCE_AGESTD", "EGY", 1900, 9999);
  if (!L || !k.ok || k.cagr === null) return { html: note(t("لا توجد بيانات كافية.", "Not enough data.")) };
  var hz = 2040, proj = L.v * Math.pow(1 + k.cagr, hz - L.y);
  var need = Math.pow(20 / L.v, 1 / (hz - L.y)) - 1;
  var yearsOver = Math.log(20 / L.v) / Math.log(1 + k.cagr);
  return {
   html: figs([[t("آخر قيمة مقاسة", "Latest measured"), fmt(L.v, 1) + "%", "", nd(String(L.y))],
               [t("المعدل السنوي", "Annual rate"), sgn(k.cagr * 100, 2) + "%", "", t("مركب 1990–" + L.y, "compound 1990–" + L.y)],
               [t("إسقاط 2040", "Projection 2040"), fmt(proj, 1) + "%", "", t("حساب", "computed")],
               [t("المطلوب لـ20%", "Needed for 20%"), sgn(need * 100, 2) + "%", "", t("في السنة", "per year")]]) +
    tbl([t("السنة", "Year"), t("مقاس", "Measured"), t("إسقاط", "Projection")], [2022, 2030, 2035, 2040].map(function (y) {
     var m = val("NCD_DIABETES_PREVALENCE_AGESTD", "EGY", y);
     return [String(y), m === null ? "—" : fmt(m, 1) + "%", fmt(L.v * Math.pow(1 + k.cagr, y - L.y), 1) + "%"];
    })),
   f: "projection(2040) = " + fmt(L.v, 1) + " × (1 + " + fmt(k.cagr, 4) + ")^" + (hz - L.y) + " = " + fmt(proj, 1) + "%\nneeded for 20% = (20 ÷ " + fmt(L.v, 1) + ")^(1 ÷ " + (hz - L.y) + ") − 1 = " + sgn(need * 100, 2) + "%",
   as: t("المعدل المركب بيفترض إن الزيادة النسبية ثابتة، وده صعب عند نسب عالية لأن النمو بيقرب من سقف السكان البالغين. النسبة نفسها معيّرة عمرياً، فمش متأثرة بتغير أعمار السكان.", "The compound rate assumes a constant proportional rise, which is hard at high percentages because growth approaches the ceiling of the adult population. The measure is age-standardised, so it is not driven by a changing age structure."),
   cn: t("بالوتيرة الحالية السكري يوصل " + fmt(proj, 1) + "% في 2040. وقفه عند 20% محتاج " + sgn(need * 100, 2) + "% في السنة، وده مش إبطاء بسيط بل تغيير في الاتجاه. الرقم 20 بيتخطاه السكري أصلاً من حوالي " + Math.round(L.y + yearsOver) + " بالمعدل ده، فالنقاش عن «الوقاية» مش عن «الإبطاء» بس.", "At the current pace diabetes reaches " + fmt(proj, 1) + "% in 2040. Holding it at 20% needs " + sgn(need * 100, 2) + "% a year, which is not a mild slowdown but a change of direction. At this rate the number 20 was passed around " + Math.round(L.y + yearsOver) + ", so the question is prevention, not just slowing down."),
   ex: { what: ["نسبة السكري المتوقعة في 2040 لو كمل بنفس السرعة، والمعدل المطلوب لوقفها عند 20%.", "The expected diabetes share in 2040 if it keeps the same speed, and the rate needed to hold it at 20%."],
         ana: ["زي ما تحسب وزنك بعد 10 سنين لو زدت نفس الكيلو كل سنة، وتشوف إيه المطلوب توقفه عند حد معين.", "Like working out your weight in ten years at the same yearly gain, and what it takes to hold it at a limit."],
         why: ["عشان تعرف إن الإبطاء البسيط مش كافي مع نمو مركب، وإن الهدف محتاج تغيير اتجاه مش تقليل سرعة.", "So you know mild slowing is not enough with compound growth, and the target needs a change of direction, not a lower speed."] }
  };
 },
});

ana({
 sec: "forward", inds: ["NCD_BMI_30A"],
 t: ["السمنة سنة 2040 بالوتيرة الحالية", "Obesity in 2040 at the current pace"],
 s: ["إسقاط انتشار السمنة بمعدل 1980–2024 المركب، والسنة اللي هيعبر فيها 60%.", "A projection of obesity prevalence at the 1980–2024 compound rate, and the year it crosses 60%."],
 run: function () {
  var L = latest("NCD_BMI_30A", "EGY"), k = chg("NCD_BMI_30A", "EGY", 1900, 9999);
  if (!L || !k.ok || k.cagr === null) return { html: note(t("لا توجد بيانات كافية.", "Not enough data.")) };
  var hz = 2040, proj = L.v * Math.pow(1 + k.cagr, hz - L.y);
  var y60 = L.y + Math.log(60 / L.v) / Math.log(1 + k.cagr);
  var share2040 = proj > 100 ? 100 : proj;
  return {
   html: figs([[t("آخر قيمة مقاسة", "Latest measured"), fmt(L.v, 1) + "%", "", nd(String(L.y))],
               [t("المعدل السنوي", "Annual rate"), sgn(k.cagr * 100, 2) + "%", "", t("مركب 1980–" + L.y, "compound 1980–" + L.y)],
               [t("إسقاط 2040", "Projection 2040"), fmt(proj, 1) + "%", "", proj > 100 ? t("أعلى من 100% = غير ممكن", "above 100% = impossible") : t("حساب", "computed")],
               [t("عبور 60%", "Crossing 60%"), fmt(y60, 0), t("سنة", "year"), t("بالمعدل الحالي", "at this rate")]]) +
    tbl([t("السنة", "Year"), t("مقاس", "Measured"), t("إسقاط", "Projection")], [2024, 2030, 2035, 2040].map(function (y) {
     var m = val("NCD_BMI_30A", "EGY", y);
     return [String(y), m === null ? "—" : fmt(m, 1) + "%", fmt(L.v * Math.pow(1 + k.cagr, y - L.y), 1) + "%"];
    })),
   f: "projection(2040) = " + fmt(L.v, 1) + " × (1 + " + fmt(k.cagr, 4) + ")^" + (hz - L.y) + " = " + fmt(proj, 1) + "%\nyear crossing 60% = " + L.y + " + ln(60 ÷ " + fmt(L.v, 1) + ") ÷ ln(1 + " + fmt(k.cagr, 4) + ") = " + fmt(y60, 0),
   as: t("الإسقاط بيمشي على نسبة ثابتة، وده بيدي أرقام فوق 100% مع الوقت لأن أي نمو مركب بيخرج عن الحد الطبيعي. الرقم فوق 100% معناه إن الوتيرة مش ممكن تستمر، مش إن السمنة هتوصل له.", "The projection runs on a constant rate, which produces figures above 100% over time because any compound growth leaves the natural ceiling. A figure above 100% means the pace cannot continue, not that obesity will reach it."),
   cn: t("السمنة عند " + fmt(L.v, 1) + "% في " + L.y + "، وبالمعدل الحالي هتعدي 60% حوالي " + Math.round(y60) + "، وإسقاط 2040 بيطلع " + fmt(proj, 1) + "%. " + (proj > 100 ? "الرقم فوق 100% بنفسه دليل إن الوتيرة مش قابلة للاستمرار، فالإسقاط بيوصف الاتجاه مش بيوصف مستقبل ممكن." : "الإسقاط في نطاق ممكن، لكنه بيفترض استمرار نفس المعدل 16 سنة."), "Obesity stands at " + fmt(L.v, 1) + "% in " + L.y + ", and at the current rate it passes 60% around " + Math.round(y60) + ", with the 2040 projection at " + fmt(proj, 1) + "%. " + (proj > 100 ? "The figure above 100% is itself evidence the pace cannot continue, so the projection describes a direction, not a possible future." : "The projection stays within a possible range, but it assumes the same rate holds for 16 years.")),
   ex: { what: ["نسبة السمنة المتوقعة في 2040، والسنة اللي هتعدي فيها 60% لو استمر نفس النمو.", "The obesity share expected in 2040, and the year it would pass 60% if the same growth continues."],
         ana: ["زي ما تحسب فايدة مركبة: الرقم بيكبر أسرع من إحساسك، وفي الآخر بيطلع رقم مستحيل.", "Like compound interest: the number grows faster than it feels and eventually lands somewhere impossible."],
         why: ["عشان تعرف إن الأرقام العالية في الإسقاط علامة على إن الاتجاه لازم يتغير، مش تنبؤ حرفي.", "So you know high projected numbers signal that the trend must change, not a literal forecast."] }
  };
 },
});

ana({
 sec: "forward", inds: ["GHED_CHE_pc_US_SHA2011"],
 t: ["الإنفاق الصحي للفرد سنة 2035", "Health spending per person in 2035"],
 s: ["إسقاط الإنفاق للفرد بمعدل 2000–2023 المركب، والمعدل المطلوب للوصول إلى 250 دولاراً في 2035.", "A projection of spending per person at the 2000–2023 compound rate, and the rate needed to reach 250 dollars in 2035."],
 run: function () {
  var L = latest("GHED_CHE_pc_US_SHA2011", "EGY"), k = chg("GHED_CHE_pc_US_SHA2011", "EGY", 2000, 9999);
  if (!L || !k.ok || k.cagr === null) return { html: note(t("لا توجد بيانات كافية.", "Not enough data.")) };
  var hz = 2035, proj = L.v * Math.pow(1 + k.cagr, hz - L.y), need = Math.pow(250 / L.v, 1 / (hz - L.y)) - 1;
  var cnAr = "بالمعدل الحالي، الإنفاق للفرد يوصل $" + fmt(proj, 1) + " في 2035. الوصول لـ$250 محتاج " + sgn(need * 100, 2) + "% في السنة مقابل " + sgn(k.cagr * 100, 2) + "% حالياً، أي " + fmt(need / k.cagr, 2) + " ضعف الوتيرة. الأرقام بالدولار الجاري، فالتضخم بيدخل فيها.";
  var cnEn = "At the current rate, spending per person reaches $" + fmt(proj, 1) + " in 2035. Reaching $250 needs " + sgn(need * 100, 2) + "% a year against " + sgn(k.cagr * 100, 2) + "% now, which is " + fmt(need / k.cagr, 2) + " times the pace. The figures are current dollars, so inflation enters them.";
  return {
   html: figs([[t("آخر قيمة مقاسة", "Latest measured"), "$" + fmt(L.v, 1), "", nd(String(L.y))],
               [t("المعدل السنوي", "Annual rate"), sgn(k.cagr * 100, 2) + "%", "", t("مركب 2000–" + L.y, "compound 2000–" + L.y)],
               [t("إسقاط 2035", "Projection 2035"), "$" + fmt(proj, 1), "", t("حساب", "computed")],
               [t("المطلوب لـ$250", "Needed for $250"), sgn(need * 100, 2) + "%", "", t("في السنة", "per year")]]) +
    tbl([t("السنة", "Year"), t("مقاس", "Measured"), t("إسقاط", "Projection")], [2023, 2027, 2031, 2035].map(function (y) {
     var m = val("GHED_CHE_pc_US_SHA2011", "EGY", y);
     return [String(y), m === null ? "—" : "$" + fmt(m, 1), "$" + fmt(L.v * Math.pow(1 + k.cagr, y - L.y), 1)];
    })),
   f: "projection(2035) = " + fmt(L.v, 2) + " × (1 + " + fmt(k.cagr, 4) + ")^" + (hz - L.y) + " = $" + fmt(proj, 1) + "\nneeded for 250 = (250 ÷ " + fmt(L.v, 2) + ")^(1 ÷ " + (hz - L.y) + ") − 1 = " + sgn(need * 100, 2) + "%",
   as: t("المعدل المركب محسوب على قيم بالدولار الجاري، فبيضم تضخم الأسعار وتغير سعر الصرف مع النمو الحقيقي. الإسقاط بيفترض استمرار نفس الخليط.", "The compound rate is computed on current-dollar values, so it mixes price inflation and exchange-rate moves with real growth. The projection assumes the same mix continues."),
   cn: t(cnAr, cnEn),
   ex: { what: ["الإنفاق الصحي للفرد المتوقع في 2035، والمعدل المطلوب للوصول إلى 250 دولاراً.", "Health spending per person expected in 2035, and the rate needed to reach 250 dollars."],
         ana: ["زي ما تحسب مصروفك الشهري بعد سنين لو زاد بنفس النسبة كل سنة.", "Like working out your monthly spending years ahead if it rises by the same percentage each year."],
         why: ["عشان تعرف حجم الزيادة المطلوبة بالأرقام، وتشوف إن المعدل الحالي كافي ولا لأ.", "So you know the size of the required increase in numbers, and whether the current rate is enough."] }
  };
 },
});

ana({
 sec: "forward", inds: ["GHED_OOPSCHE_SHA2011"],
 t: ["نسبة الدفع من الجيب سنة 2030: طريق 30%", "The out-of-pocket share in 2030: a path to 30%"],
 s: ["إسقاط نسبة الدفع من الجيب بمعدل 2000–2023، والمعدل المطلوب للوصول إلى 30% في 2030.", "A projection of the out-of-pocket share at the 2000–2023 rate, and the rate needed to reach 30% in 2030."],
 run: function () {
  var L = latest("GHED_OOPSCHE_SHA2011", "EGY"), k = chg("GHED_OOPSCHE_SHA2011", "EGY", 2000, 9999);
  if (!L || !k.ok || k.cagr === null) return { html: note(t("لا توجد بيانات كافية.", "Not enough data.")) };
  var hz = 2030, proj = L.v * Math.pow(1 + k.cagr, hz - L.y), need = Math.pow(30 / L.v, 1 / (hz - L.y)) - 1;
  var cnAr = "النسبة نزلت من " + fmt(k.a, 1) + "% لـ" + fmt(L.v, 1) + "% بين " + k.y0 + " و" + L.y + "، وبالمعدل ده توصل " + fmt(proj, 1) + "% في 2030. الوصول لـ30% محتاج " + sgn(need * 100, 2) + "% في السنة، أي " + fmt(Math.abs(need / k.cagr), 2) + " ضعف سرعة النزول الحالية. النسبة مؤشر تمويل، مش مؤشر صحة.";
  var cnEn = "The share fell from " + fmt(k.a, 1) + "% to " + fmt(L.v, 1) + "% between " + k.y0 + " and " + L.y + ", and at that rate it reaches " + fmt(proj, 1) + "% in 2030. Reaching 30% needs " + sgn(need * 100, 2) + "% a year, which is " + fmt(Math.abs(need / k.cagr), 2) + " times the current pace of decline. This is a financing measure, not a health outcome.";
  return {
   html: figs([[t("آخر قيمة مقاسة", "Latest measured"), fmt(L.v, 1) + "%", "", nd(String(L.y))],
               [t("المعدل السنوي", "Annual rate"), sgn(k.cagr * 100, 2) + "%", "", t("مركب 2000–" + L.y, "compound 2000–" + L.y)],
               [t("إسقاط 2030", "Projection 2030"), fmt(proj, 1) + "%", "", t("حساب", "computed")],
               [t("المطلوب لـ30%", "Needed for 30%"), sgn(need * 100, 2) + "%", "", t("في السنة", "per year")]]),
   f: "projection(2030) = " + fmt(L.v, 2) + " × (1 + " + fmt(k.cagr, 4) + ")^" + (hz - L.y) + " = " + fmt(proj, 1) + "%\nneeded for 30 = (30 ÷ " + fmt(L.v, 2) + ")^(1 ÷ " + (hz - L.y) + ") − 1 = " + sgn(need * 100, 2) + "%",
   as: t("النسبة ليها سقف 100% وأرضية 0%، فالنمو المركب مش مناسب لمدى طويل. الإسقاط هنا لخمس سنين بس، والافتراض إن اتجاه 2000–2023 يكمل.", "The share is bounded between 0% and 100%, so compound growth is unsuitable over long horizons. This projection covers only five years and assumes the 2000–2023 direction continues."),
   cn: t(cnAr, cnEn),
   ex: { what: ["نسبة الدفع من الجيب المتوقعة في 2030، والمعدل المطلوب للوصول إلى 30%.", "The expected out-of-pocket share in 2030, and the rate needed to reach 30%."],
         ana: ["زي ما تحسب نسبة إيجارك من مرتبك بعد سنين لو الإيجار زاد بنفس المعدل.", "Like working out your rent as a share of your salary years ahead if the rent rises at the same rate."],
         why: ["عشان تعرف هل النزول الحالي كافي للوصول لحد مقبول، ولا محتاج تسريع.", "So you know whether the current decline is enough to reach an acceptable level or needs to speed up."] }
  };
 },
});

ana({
 sec: "forward", inds: ["HWF_0001"],
 t: ["الأطباء سنة 2030: الطريق لـ20 لكل 10 آلاف", "Doctors in 2030: the path to 20 per 10,000"],
 s: ["إسقاط عدد الأطباء لكل 10 آلاف بمعدل 2003–2021، والمعدل المطلوب للوصول إلى 20 في 2030.", "A projection of doctors per 10,000 at the 2003–2021 rate, and the rate needed to reach 20 in 2030."],
 run: function () {
  var L = latest("HWF_0001", "EGY"), k = chg("HWF_0001", "EGY", 1900, 9999);
  if (!L || !k.ok || k.cagr === null) return { html: note(t("لا توجد بيانات كافية.", "Not enough data.")) };
  var hz = 2030, proj = L.v * Math.pow(1 + k.cagr, hz - L.y), need = Math.pow(20 / L.v, 1 / (hz - L.y)) - 1;
  var best = rankAt("HWF_0001", 9999)[0];
  var cnAr = "الأطباء لكل 10 آلاف زادوا من " + fmt(k.a, 2) + " لـ" + fmt(L.v, 2) + " بين " + k.y0 + " و" + L.y + "، وبالمعدل ده يوصلوا " + fmt(proj, 2) + " في 2030. هدف 20 محتاج " + sgn(need * 100, 2) + "% في السنة، مقابل " + sgn(k.cagr * 100, 2) + "% حالياً. أعلى دولة في العشر عندها " + fmt(best.v, 2) + "، فهدف 20 قريب من المستوى الأعلى مش من المتوسط.";
  var cnEn = "Doctors per 10,000 rose from " + fmt(k.a, 2) + " to " + fmt(L.v, 2) + " between " + k.y0 + " and " + L.y + ", and at that rate reach " + fmt(proj, 2) + " in 2030. A target of 20 needs " + sgn(need * 100, 2) + "% a year against " + sgn(k.cagr * 100, 2) + "% now. The highest country in the ten stands at " + fmt(best.v, 2) + ", so a target of 20 sits near the top of the group rather than its middle.";
  return {
   html: figs([[t("آخر قيمة مقاسة", "Latest measured"), fmt(L.v, 2), t("لكل 10 آلاف", "per 10,000"), nd(String(L.y))],
               [t("المعدل السنوي", "Annual rate"), sgn(k.cagr * 100, 2) + "%", "", t("مركب " + k.y0 + "–" + L.y, "compound " + k.y0 + "–" + L.y)],
               [t("إسقاط 2030", "Projection 2030"), fmt(proj, 2), "", t("حساب", "computed")],
               [t("المطلوب لـ20", "Needed for 20"), sgn(need * 100, 2) + "%", "", t("في السنة", "per year")]]),
   f: "projection(2030) = " + fmt(L.v, 2) + " × (1 + " + fmt(k.cagr, 4) + ")^" + (hz - L.y) + " = " + fmt(proj, 2) + "\nneeded for 20 = (20 ÷ " + fmt(L.v, 2) + ")^(1 ÷ " + (hz - L.y) + ") − 1 = " + sgn(need * 100, 2) + "%",
   as: t("السلسلة فيها 9 سنوات فقط لمصر، والمعدل محسوب على أول وآخر قيمة متاحة، فسنة القياس بتفرق. عدد الأطباء المسجلين مش بالضرورة عددهم الفعلي في الخدمة.", "The series has only nine years for Egypt, and the rate is computed from the first and last available value, so the measurement year matters. Registered doctors are not necessarily doctors in active service."),
   cn: t(cnAr, cnEn),
   ex: { what: ["عدد الأطباء لكل 10 آلاف متوقع في 2030، والمعدل المطلوب للوصول إلى 20.", "Doctors per 10,000 expected in 2030, and the rate needed to reach 20."],
         ana: ["زي ما تحسب عدد الموظفين المطلوب بعد سنين لو الشركة بتكبر بنفس المعدل.", "Like working out the staff you will need years ahead if the company grows at the same rate."],
         why: ["عشان تعرف هل النمو الحالي في الكوادر كافي لهدف محدد، ولا محتاج تسريع.", "So you know whether current growth in staff is enough for a stated target or needs to speed up."] }
  };
 },
});

ana({
 sec: "forward", inds: ["WHS8_110"],
 t: ["تغطية الحصبة سنة 2030: الطريق لـ95%", "Measles coverage in 2030: the path to 95%"],
 s: ["إسقاط تغطية الحصبة بمعدل 2000–2025، والمعدل المطلوب للوصول إلى 95% في 2030، بالنقاط المئوية.", "A projection of measles coverage at the 2000–2025 rate, and the rate needed to reach 95% in 2030, in percentage points."],
 run: function () {
  var L = latest("WHS8_110", "EGY"), k = chg("WHS8_110", "EGY", 2000, 9999);
  if (!L || !k.ok) return { html: note(t("لا توجد بيانات كافية.", "Not enough data.")) };
  var hz = 2030, perYear = k.d / k.n, proj = Math.min(100, L.v + perYear * (hz - L.y));
  var needPts = (95 - L.v) / (hz - L.y);
  var cnAr = "التغطية عند " + fmt(L.v, 1) + "% في " + L.y + "، والتغير الصافي من " + k.y0 + " هو " + sgn(k.d, 1) + " نقطة، أي " + sgn(perYear, 2) + " نقطة في السنة. بنفس المعدل توصل " + fmt(proj, 1) + "% في 2030، و95% محتاجة " + sgn(needPts, 2) + " نقطة في السنة.";
  var cnEn = "Coverage stands at " + fmt(L.v, 1) + "% in " + L.y + ", and the net change since " + k.y0 + " is " + sgn(k.d, 1) + " points, or " + sgn(perYear, 2) + " points a year. At that rate it reaches " + fmt(proj, 1) + "% in 2030, and 95% needs " + sgn(needPts, 2) + " points a year.";
  return {
   html: figs([[t("آخر قيمة مقاسة", "Latest measured"), fmt(L.v, 1) + "%", "", nd(String(L.y))],
               [t("التغير في السنة", "Change per year"), sgn(perYear, 2), t("نقطة", "points"), k.y0 + "–" + L.y],
               [t("إسقاط 2030", "Projection 2030"), fmt(proj, 1) + "%", "", t("حساب", "computed")],
               [t("المطلوب لـ95%", "Needed for 95%"), sgn(needPts, 2), t("نقطة/سنة", "points/year"), t("محسوب", "computed")]]),
   f: "per year = (" + fmt(k.b, 1) + " − " + fmt(k.a, 1) + ") ÷ " + k.n + " = " + sgn(perYear, 2) + " points\nprojection(2030) = " + fmt(L.v, 1) + " + " + sgn(perYear, 2) + " × " + (hz - L.y) + " = " + fmt(proj, 1) + "%\nneeded for 95 = (95 − " + fmt(L.v, 1) + ") ÷ " + (hz - L.y) + " = " + sgn(needPts, 2) + " points",
   as: t("المؤشر كنسبة مئوية بسقف 100%، فالحساب هنا بالنقاط مش بالنسبة المركبة. التغطية مش بتقيس المناعة الفعلية ولا التوقيت ولا جودة الجرعة.", "The indicator is a percentage with a ceiling of 100%, so the arithmetic here is in points, not a compound rate. Coverage does not measure actual immunity, timing or dose quality."),
   cn: t(cnAr, cnEn),
   ex: { what: ["نسبة تغطية الحصبة المتوقعة في 2030، والزيادة السنوية المطلوبة للوصول إلى 95%.", "The measles coverage share expected in 2030, and the yearly increase needed to reach 95%."],
         ana: ["زي ما تحسب كام صفحة في اليوم عشان تخلص كتاب قبل ميعاد.", "Like working out how many pages a day it takes to finish a book by a deadline."],
         why: ["عشان تعرف إن الفرق الصغير في النسبة ممكن يحتاج جهد أكبر بكتير لما الرقم قريب من السقف.", "So you know a small gap in the share can take much more effort when the number is near the ceiling."] }
  };
 },
});

ana({
 sec: "forward", inds: ["MDG_0000000007"],
 t: ["سنوات اللحاق بوسيط العشر في وفيات الأطفال", "Years to catch the ten-country median on child mortality"],
 s: ["المسافة بين مصر ووسيط التسعة في وفيات الأطفال، والسنين المطلوبة لقطعها بالوتيرة الحالية، ومقارنة بوتيرة الوسيط.", "The distance between Egypt and the median of the nine on child mortality, the years needed to close it at the current pace, and the median's own pace."],
 run: function () {
  var L = latest("MDG_0000000007", "EGY"), k = chg("MDG_0000000007", "EGY", 2000, 9999);
  if (!L || !k.ok || k.cagr === null) return { html: note(t("لا توجد بيانات كافية.", "Not enough data.")) };
  var rows = latAll("MDG_0000000007"), others = rows.filter(function (r) { return r.cty !== "EGY"; }).map(function (r) { return r.v; });
  var md = median(others), gap = L.v - md;
  var years = gap > 0 && k.cagr < 0 ? Math.log(md / L.v) / Math.log(1 + k.cagr) : null;
  var mdPace = [];
  others.length && rows.filter(function (r) { return r.cty !== "EGY"; }).forEach(function (r) {
   var kk = chg("MDG_0000000007", r.cty, 2000, 9999);
   if (kk.ok && kk.cagr !== null) mdPace.push(kk.cagr);
  });
  var mdRate = mdPace.length ? median(mdPace) : null;
  var cnAr = "مصر عند " + fmt(L.v, 1) + " والوسيط عند " + fmt(md, 1) + "، بفارق " + fmt(gap, 1) + " لكل 1000. بالوتيرة الحالية، قطع الفارق محتاج حوالي " + fmt(years, 0) + " سنة. وسيط التسعة نفسه بينزل بـ" + sgn(mdRate * 100, 2) + "% في السنة، فطول ما الاتنين بينزلوا بنفس السرعة الفارق مش بيقفل: اللحاق محتاج وتيرة أسرع من الوسيط مش مساوية له.";
  var cnEn = "Egypt sits at " + fmt(L.v, 1) + " and the median at " + fmt(md, 1) + ", a gap of " + fmt(gap, 1) + " per 1,000. At the current pace, closing it takes about " + fmt(years, 0) + " years. The median of the nine is itself falling by " + sgn(mdRate * 100, 2) + "% a year, so as long as both fall at the same speed the gap does not close: catching up needs a faster pace than the median, not an equal one.";
  return {
   html: figs([[t("مصر", "Egypt"), fmt(L.v, 1), t("لكل 1000", "per 1,000"), nd(String(L.y))],
               [t("وسيط التسعة", "Median of nine"), fmt(md, 1), t("لكل 1000", "per 1,000"), t("آخر سنة لكل دولة", "each country's latest")],
               [t("الفارق", "Gap"), fmt(gap, 1), t("لكل 1000", "per 1,000"), t("مصر أعلى", "Egypt higher")],
               [t("سنوات اللحاق", "Years to catch up"), fmt(years, 0), t("سنة", "years"), t("بالوتيرة الحالية", "at current pace")]]),
   f: "gap = " + fmt(L.v, 1) + " − " + fmt(md, 1) + " = " + fmt(gap, 1) + "\nyears = ln(median ÷ Egypt) ÷ ln(1 + CAGR) = ln(" + fmt(md, 1) + " ÷ " + fmt(L.v, 1) + ") ÷ ln(1 + " + fmt(k.cagr, 4) + ") = " + fmt(years, 0),
   as: t("الوسيط محسوب على آخر سنة لكل دولة، والسنين مختلفة. الحساب بيفترض إن الوسيط ثابت في مكانه، وده غير صحيح لأن الدول التانية بتنزل كمان — فالسنتين دي حد أدنى تفاؤلي مش تقدير واقعي.", "The median uses each country's latest year, and those years differ. The calculation assumes the median stays where it is, which is wrong because the other countries are falling too, so the year count is an optimistic floor rather than a realistic estimate."),
   cn: t(cnAr, cnEn),
   ex: { what: ["المسافة بين مصر والدولة الوسطانية، وكام سنة محتاجة عشان تقطعها بالوتيرة الحالية.", "The distance between Egypt and the middle country, and how many years the current pace needs to close it."],
         ana: ["زي ما تجري ورا حد بيجري قدامك: لو بنفس السرعة، المسافة مش بتقصر.", "Like chasing someone running ahead of you: at the same speed the distance does not shrink."],
         why: ["عشان تعرف إن اللحاق بالمجموعة مش بيتحقق بالوتيرة العادية، ومحتاج أسرع من المتوسط.", "So you know catching the group does not happen at the ordinary pace and needs to beat the average."] }
  };
 },
});

ana({
 sec: "forward", inds: ["NCD_DIABETES_PREVALENCE_AGESTD"],
 t: ["السنة اللي السكري هيعبر فيها 35%", "The year diabetes crosses 35%"],
 s: ["سنة عبور عتبات 30% و35% و40% بالمعدل المركب الحالي، والزمن الفاضل لكل عتبة.", "The year each 30%, 35% and 40% threshold is crossed at the current compound rate, and the time left to each."],
 run: function () {
  var L = latest("NCD_DIABETES_PREVALENCE_AGESTD", "EGY"), k = chg("NCD_DIABETES_PREVALENCE_AGESTD", "EGY", 1900, 9999);
  if (!L || !k.ok || k.cagr === null || k.cagr <= 0) return { html: note(t("لا توجد بيانات كافية أو الاتجاه غير صاعد.", "Not enough data, or the direction is not upward.")) };
  var ths = [30, 35, 40], rows = [];
  ths.forEach(function (th) {
   var yrs = Math.log(th / L.v) / Math.log(1 + k.cagr);
   rows.push({ th: th, year: L.y + yrs, yrs: yrs, passed: th <= L.v });
  });
  var t35 = rows[1];
  var cnAr = "السكري عند " + fmt(L.v, 1) + "% في " + L.y + ". بالمعدل الحالي (" + sgn(k.cagr * 100, 2) + "% في السنة)، عتبة 30% بتتعدى حوالي " + Math.round(rows[0].year) + "، و35% حوالي " + Math.round(t35.year) + "، و40% حوالي " + Math.round(rows[2].year) + ". الأرقام دي حساب على وتيرة ثابتة، ومش تنبؤ: أي تغيير في المعدل بيغير السنين.";
  var cnEn = "Diabetes stands at " + fmt(L.v, 1) + "% in " + L.y + ". At the current rate (" + sgn(k.cagr * 100, 2) + "% a year) the 30% threshold is crossed around " + Math.round(rows[0].year) + ", 35% around " + Math.round(t35.year) + " and 40% around " + Math.round(rows[2].year) + ". These are arithmetic on a fixed rate, not a forecast: any change in the rate moves the years.";
  return {
   html: tbl([t("العتبة", "Threshold"), t("السنة", "Year"), t("سنوات من الآن", "Years from now"), t("الحالة", "Status")], rows.map(function (r) {
    return [fmt(r.th, 0) + "%", r.passed ? "—" : fmt(r.year, 0), r.passed ? "—" : fmt(r.yrs, 1), r.passed ? t("اتعدت بالفعل", "already passed") : t("لسه", "ahead")];
   })),
   f: "years to threshold = ln(threshold ÷ " + fmt(L.v, 2) + ") ÷ ln(1 + " + fmt(k.cagr, 4) + ")\n35%: ln(35 ÷ " + fmt(L.v, 2) + ") ÷ ln(1 + " + fmt(k.cagr, 4) + ") = " + fmt(t35.yrs, 1) + " years → " + Math.round(t35.year),
   as: t("المعادلة بتفترض إن النسبة بتزيد بنفس المعدل لحد العتبة، وده مستحيل عند نسب قريبة من نصف السكان. العتبات اختارها البرنامج كنقاط للمقارنة، مش معايير رسمية.", "The formula assumes the share rises at the same rate up to the threshold, which is impossible near half the population. The thresholds are the app's comparison points, not official standards."),
   cn: t(cnAr, cnEn),
   ex: { what: ["السنة اللي نسبة السكري هتوصل فيها 30% أو 35% أو 40% لو استمرت نفس الوتيرة.", "The year diabetes would reach 30%, 35% or 40% if the same pace continues."],
         ana: ["زي ما تحسب إمتى هتوصل لعدد معين من الكيلومترات في مشوار لو مشيت بنفس السرعة.", "Like working out when you will reach a set distance on a trip at the same speed."],
         why: ["عشان تحط العتبة على خط زمني بدل ما تفضل رقم مجرد.", "So you can place the threshold on a timeline instead of leaving it as a bare number."] }
  };
 },
});

ana({
 sec: "forward", inds: ["WHS6_102"],
 t: ["السنة اللي الأسرّة ترجع فيها لمستوى 2000", "The year hospital beds return to their 2000 level"],
 s: ["عدد الأسرّة لكل 10 آلاف في 2000 وآخر سنة، والزمن المطلوب للرجوع لمستوى 2000 بالوتيرة الحالية.", "Hospital beds per 10,000 in 2000 and at the latest year, and the time needed to return to the 2000 level at the current pace."],
 run: function () {
  var a = latest("WHS6_102", "EGY", 2000), L = latest("WHS6_102", "EGY"), k = chg("WHS6_102", "EGY", 1900, 9999);
  if (!a || !L || !k.ok) return { html: note(t("لا توجد بيانات كافية.", "Not enough data.")) };
  var per = k.d / k.n, back = per < 0 ? (a.v - L.v) / Math.abs(per) : null;
  var cnAr = "الأسرّة نزلت من " + fmt(a.v, 2) + " لكل 10 آلاف سنة " + a.y + " لـ" + fmt(L.v, 2) + " سنة " + L.y + "، أي " + sgn(per, 3) + " سرير لكل 10 آلاف في السنة. بالوتيرة دي، الرجوع لمستوى " + a.y + " محتاج " + fmt(back, 0) + " سنة، يعني حوالي " + Math.round(L.y + back) + ". الرقم مش هدف في حد ذاته: عدد الأسرّة بيوصف الطاقة الاستيعابية، مش جودة الخدمة.";
  var cnEn = "Beds fell from " + fmt(a.v, 2) + " per 10,000 in " + a.y + " to " + fmt(L.v, 2) + " in " + L.y + ", which is " + sgn(per, 3) + " beds per 10,000 a year. At that pace, returning to the " + a.y + " level takes " + fmt(back, 0) + " years, around " + Math.round(L.y + back) + ". The number is not a goal in itself: beds describe inpatient capacity, not quality of care.";
  return {
   html: figs([[t("مستوى " + a.y, "Level " + a.y), fmt(a.v, 2), t("لكل 10 آلاف", "per 10,000"), nd(String(a.y))],
               [t("آخر قيمة مقاسة", "Latest measured"), fmt(L.v, 2), t("لكل 10 آلاف", "per 10,000"), nd(String(L.y))],
               [t("التغير في السنة", "Change per year"), sgn(per, 3), t("سرير", "beds"), t("متوسط الفترة", "period average")],
               [t("سنوات الرجوع", "Years to return"), back === null ? "—" : fmt(back, 0), t("سنة", "years"), t("بالوتيرة الحالية", "at current pace")]]),
   f: "per year = (" + fmt(k.b, 2) + " − " + fmt(k.a, 2) + ") ÷ " + k.n + " = " + sgn(per, 3) + "\nyears back = (" + fmt(a.v, 2) + " − " + fmt(L.v, 2) + ") ÷ " + fmt(Math.abs(per), 3) + " = " + fmt(back, 0),
   as: t("السلسلة بتتوقف عند " + L.y + "، فالوتيرة محسوبة على آخر 21 سنة. عدد الأسرّة ممكن ينزل مع تحول الخدمة للعيادات الخارجية والرعاية النهارية، فالنزول مش دايماً تدهور.", "The series stops at " + L.y + ", so the pace covers the last 21 years. Bed counts can fall as care shifts to outpatient and day care, so a decline is not always deterioration."),
   cn: t(cnAr, cnEn),
   ex: { what: ["كام سرير مستشفى لكل 10 آلاف، وامتى ترجع لنفس مستوى سنة 2000 لو استمر النزول.", "How many hospital beds per 10,000 there are, and when the 2000 level would return if the decline continues."],
         ana: ["زي ما تحسب امتى مخزون البيت يرجع لمستواه القديم لو بتستهلك أكتر مما بتشتري.", "Like working out when your household stock returns to its old level if you use more than you buy."],
         why: ["عشان تحول اتجاه سلبي لخط زمني ملموس بدل رقم مجرد.", "So you turn a negative trend into a concrete timeline instead of a bare number."] }
  };
 },
});

ana({
 sec: "forward", inds: ["WHOSIS_000001", "MDG_0000000007", "NCD_BMI_30A", "GHED_CHE_pc_US_SHA2011"],
 t: ["ثلاث وتيرات لسنة 2040: نصف ونفس وضعف", "Three paces for 2040: half, the same and double"],
 s: ["كل مؤشر أساسي في 2040 بثلاث وتيرات: نصف الوتيرة التاريخية، والوتيرة نفسها، وضعفها.", "Each core indicator in 2040 at three paces: half the historical rate, the same rate, and double."],
 run: function () {
  var list = ["WHOSIS_000001", "MDG_0000000007", "NCD_BMI_30A", "GHED_CHE_pc_US_SHA2011"], hz = 2040, rows = [];
  list.forEach(function (c) {
   var L = latest(c, "EGY"), k = chg(c, "EGY", 2000, 9999);
   if (!L || !k.ok || k.cagr === null) return;
   var base = isAdditive(c) ? k.d / k.n : k.cagr;
   rows.push({ c: c, L: L, k: k, base: base,
    half: projAt(c, L.v, L.y, base / 2, hz),
    same: projAt(c, L.v, L.y, base, hz),
    dbl: projAt(c, L.v, L.y, base * 2, hz) });
  });
  if (!rows.length) return { html: note(t("لا توجد بيانات كافية.", "Not enough data.")) };
  var r0 = rows[0], r1 = rows[1];
  var cnAr = "الفروق بين السيناريوهات مش صغيرة: العمر المتوقع في 2040 بين " + fmt(r0.half, 1) + " و" + fmt(r0.dbl, 1) + " سنة حسب الوتيرة، ووفيات الأطفال بين " + fmt(r1.half, 1) + " و" + fmt(r1.dbl, 1) + " لكل 1000. الفرق بين نصف الوتيرة وضعفها بيتحدد بالسياسات والتمويل، مش بالاتجاه الحالي لوحده.";
  var cnEn = "The gap between the scenarios is not small: life expectancy in 2040 runs from " + fmt(r0.half, 1) + " to " + fmt(r0.dbl, 1) + " years depending on the pace, and child mortality from " + fmt(r1.half, 1) + " to " + fmt(r1.dbl, 1) + " per 1,000. What separates half the pace from double is policy and funding, not the current trend alone.";
  return {
   html: tbl([t("المؤشر", "Indicator"), t("آخر قيمة", "Latest"), t("نصف الوتيرة", "Half pace"), t("نفس الوتيرة", "Same pace"), t("ضعف الوتيرة", "Double pace")], rows.map(function (r) {
    return [esc(iname(r.c)) + " · " + nd(r.c), fmt(r.L.v, IND[r.c].dec) + " (" + r.L.y + ")", fmt(r.half, IND[r.c].dec), fmt(r.same, IND[r.c].dec), fmt(r.dbl, IND[r.c].dec)];
   })),
   f: "life expectancy: value(2040) = latest + rate × (2040 − " + r0.L.y + ")\nothers: value(2040) = latest × (1 + rate)^(2040 − " + r0.L.y + ")\nlife expectancy at the same pace: " + fmt(r0.L.v, 1) + " + " + fmt(r0.base, 3) + " × " + (hz - r0.L.y) + " = " + fmt(r0.same, 1),
   as: t("السيناريوهات مبنية على وتيرة 2000–آخر سنة، ومش بتفترض تحسناً في السياسات ولا تدهوراً. كلها حساب على معدل ثابت، والسيناريو «نفس الوتيرة» مش توقع مركزي بأي معنى إحصائي.", "The scenarios rest on the 2000–latest pace and assume neither policy improvement nor deterioration. All three are arithmetic on a fixed rate, and the same-pace scenario is not a central forecast in any statistical sense."),
   cn: t(cnAr, cnEn),
   ex: { what: ["مقارنة ثلاث سرعات مختلفة لكل مؤشر أساسي في 2040.", "A comparison of three different speeds for each core indicator in 2040."],
         ana: ["زي ما تحسب مشوارك بثلاث سرعات: نفس المسافة، ثلاث أوقات مختلفة.", "Like working out a trip at three speeds: the same distance, three different arrival times."],
         why: ["عشان تشوف إن الفرق بين المسارات مش تفصيلة، وإن حجم التغيير بيحدد النتيجة أكتر من نقطة البداية.", "So you see that the difference between paths is not a detail, and the size of the change shapes the result more than the starting point."] }
  };
 },
});
