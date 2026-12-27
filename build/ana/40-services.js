/* ============================================================================
   Section 4 — services and outcomes (analyses 31–43)
   ========================================================================== */
sec("services", "الخدمات والنتائج", "Services and outcomes");

ana({
 sec: "services", inds: ["WHS8_110"],
 t: ["تغطية لقاح الحصبة: من 2000 لآخر سنة", "Measles vaccine coverage: 2000 to the latest year"],
 s: ["الجرعة الأولى (MCV1)، التغير، والمسافة عن 95%.", "First dose (MCV1), the change, and the distance to 95%."],
 run: function () {
  var c = chg("WHS8_110", "EGY", 1900, 9999), L = latest("WHS8_110", "EGY"), r = rankOf("WHS8_110", "EGY", 9999);
  if (!c.ok) return { html: note(t("لا توجد بيانات.", "No data.")) };
  return {
   html: figs([[t("في " + c.y0, "In " + c.y0), pct(c.a), "", ""],
               [t("في " + c.y1, "In " + c.y1), pct(c.b), "", ""],
               [t("التغير", "Change"), sgn(c.d, 1), t("نقطة مئوية", "percentage points"), ""],
               [t("المسافة عن 95%", "Distance to 95%"), pct(95 - c.b), "", r ? t("المرتبة", "rank") + " " + r.rank : ""]]),
   f: "Δ = " + fmt(c.b, 1) + " − " + fmt(c.a, 1) + " = " + fmt(c.d, 1) + " pp\ndistance to 95% = 95 − " + fmt(c.b, 1) + " = " + fmt(95 - c.b, 1) + " pp",
   as: t("التغطية تقدير WUENIC (المنظمة واليونيسف) من بيانات إدارية ومسوح، وبتتعدل رجعياً. 95% هو عتبة مناعة القطيع للحصبة، مش هدف تعليمي.", "Coverage is the WUENIC estimate (WHO and UNICEF) from administrative data and surveys, revised backwards. 95% is the measles herd-immunity threshold, not a teaching target."),
   cn: t("تغطية الجرعة الأولى " + pct(c.b) + " في " + c.y1 + "، بتغير " + sgn(c.d, 1) + " نقطة عن " + c.y0 + "، وباقي " + fmt(95 - c.b, 1) + " نقطة للوصول لعتبة 95%. الفجوة دي هي المساحة اللي بيحصل فيها التفشي.",
         "First-dose coverage is " + pct(c.b) + " in " + c.y1 + ", a change of " + sgn(c.d, 1) + " points from " + c.y0 + ", leaving " + fmt(95 - c.b, 1) + " points to the 95% threshold. That gap is the space where outbreaks happen.")
  };
 },
 ex: { what: ["نسبة الأطفال اللي خدوا الجرعة الأولى من لقاح الحصبة، وقربها من العتبة المطلوبة.",
               "The share of children who received the first measles dose, and how close it is to the required threshold."],
       ana: ["زي نسبة الطلبة اللي خدوا الكتاب في أول أسبوع: بتقول التوصيل وصل ولا لأ، مش بتقول الطالب فهم.",
             "Like the share of pupils who got the book in the first week: it says delivery arrived, not that the pupil understood."],
       why: ["عشان الحصبة أول مرض بيظهر لما التغطية تنزل: الرقم ده إنذار مبكر لكل النظام.", "Because measles is the first disease to appear when coverage falls: this number is an early warning for the whole system."] }
});

ana({
 sec: "services", inds: ["VACCINECOVERAGE_DTP1"],
 t: ["الجرعة الأولى DTP1: أول تلامس مع التطعيم", "DTP1: the first contact with vaccination"],
 s: ["التغطية، التغير، ومقارنتها بتغطية الحصبة.", "Coverage, the change, and a comparison with measles coverage."],
 run: function () {
  var c = chg("VACCINECOVERAGE_DTP1", "EGY", 1900, 9999), m = latest("WHS8_110", "EGY");
  if (!c.ok) return { html: note(t("لا توجد بيانات.", "No data.")) };
  return {
   html: figs([[t("DTP1 في " + c.y0, "DTP1 in " + c.y0), pct(c.a), "", ""],
               [t("DTP1 في " + c.y1, "DTP1 in " + c.y1), pct(c.b), "", ""],
               [t("التغير", "Change"), sgn(c.d, 1), t("نقطة", "points"), ""],
               [t("الفرق عن MCV1", "Gap to MCV1"), m ? pct(c.b - m.v) : "—", "", m ? nd(String(m.y)) : ""]]),
   f: "ΔDTP1 = " + fmt(c.b, 1) + " − " + fmt(c.a, 1) + " = " + fmt(c.d, 1) + " pp\ngap to MCV1 = " + fmt(c.b, 1) + " − " + (m ? fmt(m.v, 1) : "—") + " = " + (m ? fmt(c.b - m.v, 1) : "—") + " pp",
   as: t("الرقمين بيقيسوا لقاحين مختلفين في نفس الزيارة تقريباً، فالفجوة بينهم بتقول حاجة عن التوقيت مش عن الرفض.", "The two measure different vaccines given at roughly the same visit, so the gap says something about timing rather than refusal."),
   cn: t("تغطية DTP1 " + pct(c.b) + " في " + c.y1 + (m ? "، والفرق عن الحصبة " + sgn(c.b - m.v, 1) + " نقطة" : "") + ". لما الاتنين قريبين، معناها إن الوصول للأطفال شغال، والمشكلة بعد كده في إكمال الجرعات.",
         "DTP1 coverage is " + pct(c.b) + " in " + c.y1 + (m ? ", with a gap of " + sgn(c.b - m.v, 1) + " points to measles" : "") + ". When the two are close, reaching children is working, and the problem lies in completing doses.")
  };
 },
 ex: { what: ["نسبة الأطفال اللي خدوا أول جرعة تطعيم، ومقارنتها بتطعيم تاني في نفس الفترة.",
               "The share of children who received the first vaccine dose, compared with another vaccine in the same period."],
       ana: ["زي نسبة البيوت اللي وصلهالها عداد كهرباء: بتقيس التوصيل الأول، مش الاستهلاك.",
             "Like the share of homes connected to electricity: it measures the first connection, not consumption."],
       why: ["عشان تفرّق بين مشكلة وصول ومشكلة استكمال: كل واحدة ليها حل مختلف.", "So you separate a problem of reaching from a problem of completing: each has a different fix."] }
});

ana({
 sec: "services", inds: ["WHS8_110", "MDG_0000000007"],
 t: ["التطعيم ووفيات الأطفال: هل بيتحركوا عكس بعض؟", "Vaccination and child mortality: do they move in opposite directions?"],
 s: ["ارتباط بين تغطية الحصبة ووفيات الأطفال تحت 5 سنوات في الدول العشر.", "The correlation between measles coverage and under-five mortality across the ten countries."],
 run: function () {
  var pairs = [];
  CTC.forEach(function (c) {
   var a = latest("WHS8_110", c), b = latest("MDG_0000000007", c);
   if (a && b) pairs.push([a.v, b.v]);
  });
  var r = pearson(pairs);
  if (r === null) return { html: note(t("لا توجد بيانات كافية.", "Not enough data.")) };
  return {
   html: figs([[t("عدد الدول", "Countries"), nd(String(pairs.length)), "", ""],
               [t("الارتباط", "Correlation r"), nd(fmt(r, 2)), "", ""],
               [t("الاتجاه", "Direction"), r < 0 ? t("عكسي", "negative") : t("طردي", "positive"), "", ""],
               [t("القوة", "Strength"), Math.abs(r) > 0.7 ? t("قوية", "strong") : Math.abs(r) > 0.4 ? t("متوسطة", "moderate") : t("ضعيفة", "weak"), "", ""]]),
   f: "r = " + fmt(r, 2) + " over " + pairs.length + " countries (coverage % against deaths per 1,000)",
   as: t("ارتباط بين 10 دول، كل واحدة بسنتها، ومش بيثبت سببية: التطعيم جزء من منظومة، والمنظومة القوية بتحسن الاتنين.", "A correlation over 10 countries, each at its own year, and it does not prove causation: vaccination is part of a system, and a strong system improves both."),
   cn: t("الارتباط " + fmt(r, 2) + "، " + (r < 0 ? "عكسي: الدول اللي تغطيتها أعلى بتميل لوفيات أطفال أقل." : "طردي في المجموعة دي، وده يستدعي مراجعة مش استنتاج.") + " ده يتفق مع المعرفة الطبية، لكن الأرقام دي لوحدها مش دليل سببي.",
         "The correlation is " + fmt(r, 2) + ", " + (r < 0 ? "negative: countries with higher coverage tend to have lower child mortality." : "positive in this set, which calls for a review rather than a conclusion.") + " That agrees with medical knowledge, but these numbers alone are not causal proof.")
  };
 },
 ex: { what: ["هل الدول اللي تغطية التطعيم فيها أعلى هي نفسها اللي وفيات الأطفال فيها أقل؟",
               "Are the countries with higher vaccination coverage the same ones with lower child mortality?"],
       ana: ["زي ملاحظة إن المدارس اللي فيها مكتبة أكبر نتيجتها أعلى: المكتبة مش لوحدها السبب، بس بتمشي مع حاجات تانية مفيدة.",
             "Like noticing that schools with bigger libraries get better results: the library alone is not the cause, it travels with other good things."],
       why: ["عشان تقرأ الأرقام كصورة متكاملة، مش كسهم واحد من سبب لنتيجة.", "So you read the numbers as a whole picture rather than a single arrow from cause to result."] }
});

ana({
 sec: "services", inds: ["MDG_0000000020"],
 t: ["السل: الحدوث من 2000 لآخر سنة", "Tuberculosis: incidence from 2000 to the latest year"],
 s: ["لكل 100 ألف نسمة في السنة، التغير، والترتيب.", "Per 100,000 population per year, the change, and the rank."],
 run: function () {
  var c = chg("MDG_0000000020", "EGY", 1900, 9999), r = rankOf("MDG_0000000020", "EGY", 9999, "asc");
  if (!c.ok) return { html: note(t("لا توجد بيانات.", "No data.")) };
  return {
   html: figs([[t("في " + c.y0, "In " + c.y0), fmt(c.a, 1), t("لكل 100 ألف", "per 100,000"), ""],
               [t("في " + c.y1, "In " + c.y1), fmt(c.b, 1), t("لكل 100 ألف", "per 100,000"), ""],
               [t("التغير", "Change"), sgn(c.d, 1), t("لكل 100 ألف", "per 100,000"), pct(c.pct)],
               [t("المرتبة (الأقل أفضل)", "Rank (lowest best)"), r ? nd(String(r.rank)) : "—", t("من", "of"), nd(String(rankAt("MDG_0000000020", 9999, "asc").length))]]),
   f: "Δ = " + fmt(c.b, 1) + " − " + fmt(c.a, 1) + " = " + fmt(c.d, 1) + " per 100,000 (" + fmt(c.pct, 1) + "%)",
   as: t("الحدوث تقدير من برنامج السل العالمي، مش عدّ حالات مسجلة؛ بيعتمد على تقدير الحالات اللي مش وصلت للخدمة.", "Incidence is a global-TB-programme estimate rather than a count of registered cases; it includes an estimate of cases that never reached care."),
   cn: t("حدوث السل " + fmt(c.b, 1) + " لكل 100 ألف في " + c.y1 + "، بتغير " + sgn(c.d, 1) + " عن " + c.y0 + " (" + pct(c.pct) + "). " + (c.d < 0 ? "النزول معناه تحسن في الكشف والعلاج أو في الظروف الاجتماعية." : "الثبات أو الزيادة معناه إن الفجوة العلاجية لسه موجودة."),
         "TB incidence is " + fmt(c.b, 1) + " per 100,000 in " + c.y1 + ", a change of " + sgn(c.d, 1) + " from " + c.y0 + " (" + pct(c.pct) + "). " + (c.d < 0 ? "The fall means better detection and treatment, or better social conditions." : "Stability or a rise means the treatment gap persists."))
  };
 },
 ex: { what: ["عدد حالات السل الجديدة لكل 100 ألف نسمة، وهل نزلت ولا زادت.",
               "New tuberculosis cases per 100,000 people, and whether that fell or rose."],
       ana: ["زي عدد الحرائق لكل 100 ألف بيت: بيقول حجم المشكلة، ومش بيقول كام حريقة اتطفت بسرعة.",
             "Like fires per 100,000 homes: it says the size of the problem, not how many were put out quickly."],
       why: ["عشان تعرف وضع مرض مرتبط بالفقر والازدحام، وبتكلفة علاج طويلة.", "So you know the state of a disease tied to poverty and crowding, with long treatment costs."] }
});

ana({
 sec: "services", inds: ["TB_1"],
 t: ["تغطية علاج السل: كام حالة بتوصل للعلاج؟", "TB treatment coverage: how many cases reach care?"],
 s: ["النسبة، والفجوة عن 100%، والتغير منذ 2000.", "The share, the gap to 100%, and the change since 2000."],
 run: function () {
  var L = latest("TB_1", "EGY"), c = chg("TB_1", "EGY", 2000, 9999);
  if (!L) return { html: note(t("لا توجد بيانات.", "No data.")) };
  return {
   html: figs([[t("آخر قيمة", "Latest value"), pct(L.v), "", nd(String(L.y))],
               [t("الحالات غير المغطاة", "Cases not covered"), pct(100 - L.v), "", t("من كل 100", "of every 100")],
               [t("التغير منذ 2000", "Change since 2000"), c.ok ? sgn(c.d, 1) : "—", t("نقطة", "points"), c.ok ? nd(c.y0 + "→" + c.y1) : ""],
               [t("المرتبة", "Rank"), (function () { var r = rankOf("TB_1", "EGY", 9999); return r ? nd(String(r.rank)) : "—"; })(), t("من", "of"), nd(String(rankAt("TB_1", 9999).length))]]),
   f: "uncovered = 100 − " + fmt(L.v, 1) + " = " + fmt(100 - L.v, 1) + "% of estimated cases",
   as: t("التغطية = الحالات المعالجة ÷ الحالات المقدرة. لو التقدير نفسه غلط، النسبة بتغلط معاه.", "Coverage = cases treated divided by estimated cases. If the estimate itself is off, the ratio moves with it."),
   cn: t("تغطية العلاج " + pct(L.v) + " في " + L.y + "، يعني حوالي " + fmt(100 - L.v, 1) + " من كل 100 حالة مقدرة مش موثقة كمعالجة. الجزء ده هو مصدر العدوى المستمر، وهو أهم من الرقم الكلي.",
         "Treatment coverage is " + pct(L.v) + " in " + L.y + ", meaning about " + fmt(100 - L.v, 1) + " of every 100 estimated cases are not documented as treated. That fraction is the source of continuing transmission, and it matters more than the total.")
  };
 },
 ex: { what: ["كام حالة من كل 100 حالة سل متوقعة وصلت للعلاج فعلاً.",
               "How many of every 100 expected TB cases actually reached treatment."],
       ana: ["زي نسبة البلاغات اللي الحي اتعامل معاها: بتقيس الاستجابة مش عدد البلاغات.",
             "Like the share of complaints a district actually handled: it measures response, not the number of complaints."],
       why: ["عشان الفجوة في العلاج هي اللي بتخلي المرض يفضل بين الناس.", "Because the treatment gap is what keeps the disease circulating."] }
});

ana({
 sec: "services", inds: ["NUTSTUNTINGPREV"],
 t: ["التقزّم بين الأطفال تحت 5 سنوات", "Stunting among children under five"],
 s: ["النسبة في 2000 وآخر سنة، والتغير.", "The share in 2000 and the latest year, and the change."],
 run: function () {
  var c = chg("NUTSTUNTINGPREV", "EGY", 1900, 9999), r = rankOf("NUTSTUNTINGPREV", "EGY", 9999, "asc");
  if (!c.ok) return { html: note(t("لا توجد بيانات.", "No data.")) };
  return {
   html: figs([[t("في " + c.y0, "In " + c.y0), pct(c.a), "", ""],
               [t("في " + c.y1, "In " + c.y1), pct(c.b), "", ""],
               [t("التغير", "Change"), sgn(c.d, 1), t("نقطة", "points"), pct(c.pct)],
               [t("المرتبة (الأقل أفضل)", "Rank (lowest best)"), r ? nd(String(r.rank)) : "—", t("من", "of"), nd(String(rankAt("NUTSTUNTINGPREV", 9999, "asc").length))]]),
   f: "Δ = " + fmt(c.b, 1) + " − " + fmt(c.a, 1) + " = " + fmt(c.d, 1) + " pp (" + fmt(c.pct, 1) + "%)",
   as: t("التقدير نموذجي مشتركة بين اليونيسف والمنظمة والبنك الدولي، ومبني على مسوح متباعدة في الزمن.", "A joint UNICEF, WHO and World Bank model estimate built on surveys spaced apart in time."),
   cn: t("التقزّم " + pct(c.b) + " في " + c.y1 + "، بتغير " + sgn(c.d, 1) + " نقطة عن " + c.y0 + ". يعني حوالي " + fmt(c.b, 0) + " طفل من كل 100 تحت 5 سنوات متأثر، وأول ألف يوم هي فرصة المنع.",
         "Stunting is " + pct(c.b) + " in " + c.y1 + ", a change of " + sgn(c.d, 1) + " points from " + c.y0 + ". That is about " + fmt(c.b, 0) + " children in every 100 under five, and the first thousand days are the window to prevent it.")
  };
 },
 ex: { what: ["نسبة الأطفال اللي طولهم أقل من المتوقع لعمرهم بشكل كبير.",
               "The share of children whose height is far below what is expected for their age."],
       ana: ["زي طفل بيطول أقل من زمايله: المشكلة بتبان في الطول، وأصلها في التغذية والعدوى في أول سنتين.",
             "Like a child growing less than classmates: the problem shows in height, and its root is nutrition and infection in the first two years."],
       why: ["عشان التقزّم بيأثر على التعلم والإنتاجية طول العمر، مش على الشكل.", "Because stunting affects learning and lifetime productivity, not appearance."] }
});

ana({
 sec: "services", inds: ["NUTSTUNTINGPREV", "MDG_0000000007"],
 t: ["التقزّم ووفيات الأطفال", "Stunting and child mortality"],
 s: ["ارتباط بين نسبة التقزّم ووفيات الأطفال في الدول العشر.", "The correlation between stunting and child mortality across the ten countries."],
 run: function () {
  var pairs = [];
  CTC.forEach(function (c) {
   var a = latest("NUTSTUNTINGPREV", c), b = latest("MDG_0000000007", c);
   if (a && b) pairs.push([a.v, b.v]);
  });
  var r = pearson(pairs);
  if (r === null) return { html: note(t("لا توجد بيانات كافية.", "Not enough data.")) };
  return {
   html: figs([[t("عدد الدول", "Countries"), nd(String(pairs.length)), "", ""],
               [t("الارتباط", "Correlation r"), nd(fmt(r, 2)), "", ""],
               [t("الاتجاه", "Direction"), r > 0 ? t("طردي", "positive") : t("عكسي", "negative"), "", ""]]),
   f: "r = " + fmt(r, 2) + " over " + pairs.length + " countries",
   as: t("التقزّم ووفيات الأطفال بيتشاركوا أسباب (فقر، تغذية، مياه، عدوى)، فالارتباط متوقع ومش بيثبت إن واحد سبب التاني.", "Stunting and child mortality share causes (poverty, nutrition, water, infection), so correlation is expected and does not prove that one causes the other."),
   cn: t("الارتباط " + fmt(r, 2) + " بين التقزّم ووفيات الأطفال. " + (r > 0 ? "الدول اللي تقزّمها أعلى بتميل لوفيات أطفال أعلى، وده متسق مع إن الاتنين نتيجة لنفس الظروف." : "العلاقة في المجموعة دي عكسية، وده يستدعي مراجعة مش استنتاج."),
         "The correlation is " + fmt(r, 2) + " between stunting and child mortality. " + (r > 0 ? "Countries with more stunting tend to have higher child mortality, consistent with both being results of the same conditions." : "The relationship in this set is inverse, which calls for a review rather than a conclusion."))
  };
 },
 ex: { what: ["هل الدول اللي فيها تقزّم أعلى هي نفسها اللي وفيات أطفالها أعلى؟",
               "Are the countries with more stunting the same ones with higher child mortality?"],
       ana: ["زي ملاحظة إن الأحياء اللي فيها مياه أقل فيها مرض أكتر: الاتنين من نفس السبب، مش واحد سبب التاني.",
             "Like noticing that districts with less water have more disease: both come from the same cause, one is not causing the other."],
       why: ["عشان تعرف إن معالجة التغذية والمياه بتضرب عصفورين، مش حل منفصل لكل مشكلة.", "So you know that fixing nutrition and water hits two targets, rather than needing a separate fix for each."] }
});

ana({
 sec: "services", inds: ["WSH_WATER_BASIC"],
 t: ["مياه الشرب الأساسية", "Basic drinking water"],
 s: ["نسبة السكان، من 2000 لآخر سنة، والمسافة عن 100%.", "The population share, 2000 to the latest year, and the distance to 100%."],
 run: function () {
  var c = chg("WSH_WATER_BASIC", "EGY", 1900, 9999), L = latest("WSH_WATER_BASIC", "EGY");
  if (!c.ok) return { html: note(t("لا توجد بيانات.", "No data.")) };
  return {
   html: figs([[t("في " + c.y0, "In " + c.y0), pct(c.a), "", ""],
               [t("في " + c.y1, "In " + c.y1), pct(c.b), "", ""],
               [t("التغير", "Change"), sgn(c.d, 1), t("نقطة", "points"), ""],
               [t("الباقي بلا خدمة أساسية", "Without basic service"), pct(100 - c.b), "", t("محسوب", "computed")]]),
   f: "without = 100 − " + fmt(c.b, 1) + " = " + fmt(100 - c.b, 1) + "% of the population",
   as: t("التعريف «مصدر محسّن في حدود 30 دقيقة ذهاب وعودة»؛ مش بيقيس الجودة ولا انتظام الضخ.", "The definition is “improved source within a 30-minute round trip”; it does not measure quality or continuity of supply."),
   cn: t("تغطية المياه الأساسية " + pct(c.b) + " في " + c.y1 + "، بتغير " + sgn(c.d, 1) + " نقطة عن " + c.y0 + ". الباقي " + fmt(100 - c.b, 1) + "% من السكان — وهو الجزء اللي بيظهر في الإسهال ووفيات الأطفال.",
         "Basic water coverage is " + pct(c.b) + " in " + c.y1 + ", a change of " + sgn(c.d, 1) + " points from " + c.y0 + ". The remainder is " + fmt(100 - c.b, 1) + "% of the population, and that is the part that shows up in diarrhoea and child deaths.")
  };
 },
 ex: { what: ["نسبة السكان اللي عندهم مصدر مياه محسّن قريب منهم.",
               "The share of the population with an improved water source within reach."],
       ana: ["زي نسبة البيوت اللي فيها حنفية جوه البيت مش في الشارع: الاتنين مياه، بس واحد بيوفر وقت ومجهود ومرض.",
             "Like the share of homes with a tap inside rather than in the street: both are water, but one saves time, effort and illness."],
       why: ["عشان آخر نسبة مئوية هي الأصعب والأغلى، وهي اللي بتحدد صحة أفقر الناس.", "Because the last few percent are the hardest and costliest, and they decide the health of the poorest."] }
});

ana({
 sec: "services", inds: ["WSH_SANITATION_BASIC", "WSH_WATER_BASIC"],
 t: ["الصرف الصحي مقابل المياه", "Sanitation against water"],
 s: ["الفرق بين تغطية الصرف الصحي وتغطية المياه في آخر سنة.", "The gap between sanitation and water coverage in the latest year."],
 run: function () {
  var s = latest("WSH_SANITATION_BASIC", "EGY"), w = latest("WSH_WATER_BASIC", "EGY");
  if (!s || !w) return { html: note(t("لا توجد بيانات.", "No data.")) };
  return {
   html: figs([[t("مياه أساسية", "Basic water"), pct(w.v), "", nd(String(w.y))],
               [t("صرف صحي أساسي", "Basic sanitation"), pct(s.v), "", nd(String(s.y))],
               [t("الفرق", "Gap"), sgn(w.v - s.v, 1), t("نقطة", "points"), t("مياه أعلى", "water higher")],
               [t("السكان بلا صرف أساسي", "Without basic sanitation"), pct(100 - s.v), "", ""]]),
   f: "gap = " + fmt(w.v, 1) + " − " + fmt(s.v, 1) + " = " + fmt(w.v - s.v, 1) + " percentage points",
   as: t("المؤشرين من نفس المصدر (برنامج الرصد المشترك) وبيستخدموا تعريفات مختلفة، فالمقارنة بينهم بتقول أولوية مش إنجاز.", "Both come from the same source (the joint monitoring programme) with different definitions, so the comparison says priority, not achievement."),
   cn: t("المياه " + pct(w.v) + " والصرف " + pct(s.v) + "، بفرق " + fmt(w.v - s.v, 1) + " نقطة. الفرق ده معناه إن حوالي " + fmt(100 - s.v, 1) + " من كل 100 شخص لسه بدون صرف صحي أساسي، وده المسار اللي بيقطع دورة العدوى.",
         "Water is " + pct(w.v) + " and sanitation " + pct(s.v) + ", a gap of " + fmt(w.v - s.v, 1) + " points. That means about " + fmt(100 - s.v, 1) + " in every 100 people still lack basic sanitation, which is the route that breaks the infection cycle.")
  };
 },
 ex: { what: ["الفرق بين وصول المياه ووصول الصرف الصحي لنفس السكان.",
               "The difference between water and sanitation reaching the same population."],
       ana: ["زي بيت فيه حنفية ومفيش حمام: المياه دخلت، بس مخلفاتها لسه في الشارع.",
             "Like a house with a tap and no toilet: water comes in, but the waste stays in the street."],
       why: ["عشان تعرف فين الخطر الحقيقي: المياه لوحدها مش كفاية بدون صرف.", "So you see where the real risk is: water alone is not enough without sanitation."] }
});

ana({
 sec: "services", inds: ["UHC_INDEX_REPORTED"],
 t: ["مؤشر تغطية الخدمات الصحية", "The service coverage index"],
 s: ["من 0 لـ100، التغير منذ 2000، والترتيب.", "From 0 to 100, the change since 2000, and the rank."],
 run: function () {
  var c = chg("UHC_INDEX_REPORTED", "EGY", 1900, 9999), r = rankOf("UHC_INDEX_REPORTED", "EGY", 9999);
  if (!c.ok) return { html: note(t("لا توجد بيانات.", "No data.")) };
  return {
   html: figs([[t("في " + c.y0, "In " + c.y0), fmt(c.a, 1), t("من 100", "of 100"), ""],
               [t("في " + c.y1, "In " + c.y1), fmt(c.b, 1), t("من 100", "of 100"), ""],
               [t("التغير", "Change"), sgn(c.d, 1), t("نقطة", "points"), ""],
               [t("المرتبة", "Rank"), r ? nd(String(r.rank)) : "—", t("من", "of"), nd(String(rankAt("UHC_INDEX_REPORTED", 9999).length))]]),
   f: "Δ = " + fmt(c.b, 1) + " − " + fmt(c.a, 1) + " = " + fmt(c.d, 1) + " points on a 0–100 scale",
   as: t("المؤشر بيجمع 14 مؤشراً فرعياً بوزن متساوٍ، وبيقيس التغطية مش الجودة ولا الحماية المالية.", "The index combines 14 sub-indicators with equal weight and measures coverage, not quality or financial protection."),
   cn: t("مؤشر التغطية " + fmt(c.b, 1) + " من 100 في " + c.y1 + "، بتغير " + sgn(c.d, 1) + " نقطة عن " + c.y0 + ". الرقم قريب من سقفه، لكنه مش بيقول حاجة عن جودة الخدمة ولا عن الفاتورة اللي بيدفعها المريض.",
         "The coverage index is " + fmt(c.b, 1) + " of 100 in " + c.y1 + ", a change of " + sgn(c.d, 1) + " points from " + c.y0 + ". That is near its ceiling, but it says nothing about service quality or the bill the patient pays.")
  };
 },
 ex: { what: ["درجة من 100 بتلخص تغطية الخدمات الصحية الأساسية.",
               "A score out of 100 summarising coverage of essential health services."],
       ana: ["زي درجة تقييم لسيارة: بتجمع الفرامل والموتور والإضاءة في رقم واحد، ومش بتقول إيه بالظبط اللي بايظ.",
             "Like a car's overall rating: it combines brakes, engine and lights into one number and does not say what exactly is wrong."],
       why: ["عشان تعرف إن التغطية مش الحماية: نظام بيغطي خدمات كتير وأسر بتدفع من جيبها ممكن يكون تغطيته عالية ومخاطرة عالية.", "So you know coverage is not protection: a system covering many services while families pay out of pocket can score high and still expose them."] }
});

ana({
 sec: "services", inds: ["RS_198"],
 t: ["الوفيات المرورية", "Road traffic deaths"],
 s: ["لكل 100 ألف نسمة، التغير منذ 2000، والترتيب.", "Per 100,000 population, the change since 2000, and the rank."],
 run: function () {
  var c = chg("RS_198", "EGY", 1900, 9999), r = rankOf("RS_198", "EGY", 9999, "asc");
  if (!c.ok) return { html: note(t("لا توجد بيانات.", "No data.")) };
  return {
   html: figs([[t("في " + c.y0, "In " + c.y0), fmt(c.a, 1), t("لكل 100 ألف", "per 100,000"), ""],
               [t("في " + c.y1, "In " + c.y1), fmt(c.b, 1), t("لكل 100 ألف", "per 100,000"), ""],
               [t("التغير", "Change"), sgn(c.d, 1), t("لكل 100 ألف", "per 100,000"), pct(c.pct)],
               [t("المرتبة (الأقل أفضل)", "Rank (lowest best)"), r ? nd(String(r.rank)) : "—", t("من", "of"), nd(String(rankAt("RS_198", 9999, "asc").length))]]),
   f: "Δ = " + fmt(c.b, 1) + " − " + fmt(c.a, 1) + " = " + fmt(c.d, 1) + " per 100,000 (" + fmt(c.pct, 1) + "%)",
   as: t("تقدير المنظمة بعد تصحيح نقص الإبلاغ، مش عدّ شرطة. التعريف بيشمل الوفاة في 30 يوم من الحادث.", "A WHO estimate corrected for under-reporting, not a police count. The definition covers death within 30 days of the crash."),
   cn: t("الوفيات المرورية " + fmt(c.b, 1) + " لكل 100 ألف في " + c.y1 + "، بتغير " + sgn(c.d, 1) + " عن " + c.y0 + " (" + pct(c.pct) + "). " + (c.d < 0 ? "النزول إنجاز حقيقي لأنه بيحصل في سن شباب." : "الزيادة بتضرب متوسط العمر مباشرة لأنها في سن صغيرة."),
         "Road deaths are " + fmt(c.b, 1) + " per 100,000 in " + c.y1 + ", a change of " + sgn(c.d, 1) + " from " + c.y0 + " (" + pct(c.pct) + "). " + (c.d < 0 ? "The fall is a real gain because it happens in young ages." : "The rise hits life expectancy directly because it falls on young ages."))
  };
 },
 ex: { what: ["عدد الوفيات في حوادث الطرق لكل 100 ألف نسمة.",
               "Road crash deaths per 100,000 people."],
       ana: ["زي عدد حوادث طريق سريع لكل 100 ألف عربية: بيقول خطورة الطريق، مش كفاءة السواقين بس.",
             "Like crashes per 100,000 cars on a highway: it says how dangerous the road is, not only how good the drivers are."],
       why: ["عشان ده من أكبر أسباب الوفاة اللي يمكن منعها، وأي تحسن فيه بيبان فوراً في العمر المتوقع.", "Because this is one of the largest preventable causes of death, and any gain shows at once in life expectancy."] }
});

ana({
 sec: "services", inds: ["WHS3_62"],
 t: ["الحصبة المُبلَّغ عنها: الرقم اللي محتاج حذر", "Reported measles: the number that needs care"],
 s: ["عدد الحالات المُبلَّغ عنها، أعلى سنة، وآخر سنة، مع تنبيه على الأصفار.", "Reported cases, the peak year, the latest year, with a warning about zeros."],
 run: function () {
  var ys = years("WHS3_62", "EGY"), peak = null, L = latest("WHS3_62", "EGY"), zeros = ys.filter(function (y) { return val("WHS3_62", "EGY", y) === 0; });
  ys.forEach(function (y) { var v = val("WHS3_62", "EGY", y); if (v !== null && (!peak || v > peak.v)) peak = { y: y, v: v }; });
  if (!peak || !L) return { html: note(t("لا توجد بيانات.", "No data.")) };
  return {
   html: figs([[t("أعلى سنة", "Peak year"), nd(fmt(peak.v, 0)), t("حالة", "cases"), nd(String(peak.y))],
               [t("آخر سنة", "Latest year"), nd(fmt(L.v, 0)), t("حالة", "cases"), nd(String(L.y))],
               [t("سنوات بصفر منشور", "Years with a published zero"), nd(String(zeros.length)), "", zeros.slice(0, 6).join(", ")],
               [t("من أعلى سنة لآخر سنة", "Peak to latest"), nd(fmt(peak.v - L.v, 0)), t("حالة", "cases"), ""]]),
   f: "peak = max(value) = " + fmt(peak.v, 0) + " (" + peak.y + ")\nlatest = " + fmt(L.v, 0) + " (" + L.y + ")\nzeros published in " + zeros.length + " years",
   as: t("ده عدّ بلاغات من الترصد، مش تقدير حالات. صفر منشور معناه غالباً مفيش بلاغات في السنة دي، مش إن مفيش مرض. البرنامج بيعرضه زي ما اتنشر ومش بيستبدله برقم.", "This is a surveillance count of reports, not an estimate of cases. A published zero usually means no reports that year, not no disease. The app shows it as published and does not replace it."),
   cn: t("أعلى عدد بلاغات " + fmt(peak.v, 0) + " في " + peak.y + "، وآخر سنة " + fmt(L.v, 0) + " في " + L.y + ". في " + zeros.length + " سنة كان الرقم المنشور صفر — وده أشبه بانقطاع بلاغات مش باختفاء المرض، ولهذا ما ينفعش يُقرأ كإنجاز.",
         "The highest number of reports is " + fmt(peak.v, 0) + " in " + peak.y + " and the latest year is " + fmt(L.v, 0) + " in " + L.y + ". In " + zeros.length + " years the published figure was zero, which looks like a break in reporting rather than the disappearance of the disease, and cannot be read as an achievement.")
  };
 },
 ex: { what: ["عدد حالات الحصبة اللي البلد أبلغ عنها رسمياً كل سنة، مع التنبيه إنه عدّ بلاغات.",
               "The number of measles cases the country officially reported each year, with the warning that it is a count of reports."],
       ana: ["زي عدد البلاغات اللي وصلت لقسم الشرطة: مش نفس عدد الجرائم، هو عدد اللي اتبلّغ عنه.",
             "Like the number of reports reaching a police station: not the same as the number of crimes, it is the number reported."],
       why: ["عشان ما تفرحش برقم نازل بسبب انقطاع البلاغات، ولا تخاف من رقم طالع بسبب تحسن الترصد.", "So you do not celebrate a fall caused by broken reporting, nor fear a rise caused by better surveillance."] }
});

ana({
 sec: "services", inds: ["MALARIA_EST_INCIDENCE"],
 t: ["الملاريا: من أين بدأت وإلى أين وصلت", "Malaria: where it started and where it reached"],
 s: ["الحدوث المقدر لكل 1000 معرض للخطر، أول سنة وآخر سنة.", "Estimated incidence per 1,000 at risk, first and latest year."],
 run: function () {
  var c = chg("MALARIA_EST_INCIDENCE", "EGY", 1900, 9999), ys = years("MALARIA_EST_INCIDENCE", "EGY");
  var zeroFrom = null;
  ys.forEach(function (y) { if (zeroFrom === null && val("MALARIA_EST_INCIDENCE", "EGY", y) === 0) zeroFrom = y; });
  if (!c.ok) return { html: note(t("لا توجد بيانات.", "No data.")) };
  return {
   html: figs([[t("في " + c.y0, "In " + c.y0), fmt(c.a, 2), t("لكل 1000", "per 1,000"), ""],
               [t("في " + c.y1, "In " + c.y1), fmt(c.b, 2), t("لكل 1000", "per 1,000"), ""],
               [t("التغير", "Change"), sgn(c.d, 2), t("لكل 1000", "per 1,000"), ""],
               [t("أول سنة بصفر", "First year at zero"), zeroFrom === null ? "—" : nd(String(zeroFrom)), "", t("في السلسلة", "in the series")]]),
   f: "Δ = " + fmt(c.b, 2) + " − " + fmt(c.a, 2) + " = " + fmt(c.d, 2) + " per 1,000 at risk",
   as: t("الحدوث تقدير من برنامج الملاريا العالمي، مش عدّ حالات. الصفر هنا مش بلاغ ناقص: هو نتيجة ترصد ورشح لسنين، ومذكور في صفحة المصادر إنه مش صفر بلاغات.", "Incidence is a global malaria programme estimate, not a case count. A zero here is not a missing report: it follows years of surveillance and vector control, and the sources screen states that it is not a zero of reports."),
   cn: t("حدوث الملاريا نزل من " + fmt(c.a, 2) + " لـ" + fmt(c.b, 2) + " لكل 1000 معرض للخطر بين " + c.y0 + " و" + c.y1 + (zeroFrom !== null ? "، ووصل للصفر في السلسلة من " + zeroFrom : "") + ". ده مثال على إن القضاء على مرض ممكن لما الترصد والرشح يشتغلوا سنين.",
         "Malaria incidence fell from " + fmt(c.a, 2) + " to " + fmt(c.b, 2) + " per 1,000 at risk between " + c.y0 + " and " + c.y1 + (zeroFrom !== null ? ", reaching zero in the series from " + zeroFrom : "") + ". It shows elimination is possible when surveillance and vector control work for years.")
  };
 },
 ex: { what: ["عدد حالات الملاريا المقدرة لكل 1000 شخص معرض للخطر.",
               "Estimated malaria cases per 1,000 people at risk."],
       ana: ["زي تقدير عدد المصابين بالإنفلونزا في مدينة: مبني على الترصد والعينات، مش عدّ كل حالة.",
             "Like estimating flu cases in a city: built from surveillance and samples, not a count of every case."],
       why: ["عشان الصفر في المرض ده مختلف عن الصفر في الحصبة: هنا معناه نجاح ترصد ومكافحة، وهناك معناه انقطاع بلاغات.", "Because a zero here differs from a zero in measles: here it means successful surveillance and control, there it means broken reporting."] }
});
