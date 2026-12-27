/* ============================================================================
   Section 8 — composition and decomposition: what the totals are made of,
   and how much of a change comes from each part.
   ========================================================================== */
sec("compose", "التركيب والتفكيك", "Composition and decomposition");

ana({
 sec: "compose", inds: ["WHOSIS_000003", "MDG_0000000007"],
 t: ["نصيب حديثي الولادة من وفيات الأطفال", "The neonatal share of child deaths"],
 s: ["وفيات حديثي الولادة كنسبة من وفيات تحت 5 سنوات، في 2000 وآخر سنة.", "Neonatal deaths as a share of under-five deaths, in 2000 and at the latest year."],
 run: function () {
  var a0 = latest("WHOSIS_000003", "EGY", 2000), b0 = latest("MDG_0000000007", "EGY", 2000);
  var a1 = latest("WHOSIS_000003", "EGY"), b1 = latest("MDG_0000000007", "EGY");
  if (!a0 || !b0 || !a1 || !b1) return { html: note(t("لا توجد بيانات كافية.", "Not enough data.")) };
  var s0 = a0.v / b0.v * 100, s1 = a1.v / b1.v * 100;
  return {
   html: figs([[t("النسبة 2000", "Share 2000"), fmt(s0, 1) + "%", "", fmt(a0.v, 1) + " ÷ " + fmt(b0.v, 1)],
               [t("النسبة آخر سنة", "Share latest"), fmt(s1, 1) + "%", "", fmt(a1.v, 1) + " ÷ " + fmt(b1.v, 1)],
               [t("التغير", "Change"), sgn(s1 - s0, 1), t("نقطة مئوية", "points"), nd(String(a1.y))]]) +
    tbl([t("المؤشر", "Indicator"), t("2000", "2000"), t("آخر سنة", "Latest"), t("السنة", "Year")], [
     [esc(iname("WHOSIS_000003")), fmt(a0.v, 1), fmt(a1.v, 1), String(a1.y)],
     [esc(iname("MDG_0000000007")), fmt(b0.v, 1), fmt(b1.v, 1), String(b1.y)]
    ]),
   f: "share = neonatal rate ÷ under-five rate × 100\n2000: " + fmt(a0.v, 1) + " ÷ " + fmt(b0.v, 1) + " × 100 = " + fmt(s0, 1) + "%\n" + a1.y + ": " + fmt(a1.v, 1) + " ÷ " + fmt(b1.v, 1) + " × 100 = " + fmt(s1, 1) + "%",
   as: t("المؤشرين لكل 1000 مولود حي، فالقسمة بتقارن نفس المقام (المواليد) ومش محتاجة عدد مواليد. النسبة دي نسبة من المعدل، مش من عدد الوفيات الفعلي، والاتنين بيفرقوا لو عدد المواليد اتغير.", "Both indicators are per 1,000 live births, so dividing them compares the same denominator (births) and needs no birth count. This is a share of the rates, not of the actual death count; the two differ when the number of births changes."),
   cn: (function () {
    var why = s1 > s0 ? "يعني وفيات الأطفال نزلت أسرع من وفيات حديثي الولادة، فالجزء الأصعب بقى أكبر نسبة من الباقي: كل ما الرقم الكلي ينزل، الجزء اللي بيقاوم النزول بيبان أكتر." : "يعني وفيات حديثي الولادة نزلت أسرع من وفيات الأطفال عموماً، فنصيبها من الإجمالي قل.";
    var whyEn = s1 > s0 ? "Child mortality fell faster than neonatal mortality, so the harder part now makes up a larger share of what remains: as the total falls, the part that resists the fall shows up more." : "Neonatal mortality fell faster than child mortality overall, so its share of the total dropped.";
    return t("نصيب حديثي الولادة من وفيات الأطفال كان " + fmt(s0, 1) + "% سنة 2000 وبقى " + fmt(s1, 1) + "% سنة " + a1.y + "، بتغير " + sgn(s1 - s0, 1) + " نقطة. " + why,
             "The neonatal share of child deaths was " + fmt(s0, 1) + "% in 2000 and " + fmt(s1, 1) + "% in " + a1.y + ", a change of " + sgn(s1 - s0, 1) + " points. " + whyEn);
   })(),
   ex: { what: ["قد إيه من وفيات الأطفال تحت 5 سنوات بتحصل في أول شهر من الحياة.", "How much of under-five mortality happens in the first month of life."],
         ana: ["زي ما تصلح عربية: كل ما تغير القطع السهلة، الجزء الصعب بيبقى أكبر نسبة من الفاتورة.", "Like repairing a car: once the easy parts are replaced, the hard part makes up a bigger share of the bill."],
         why: ["عشان تعرف إن انخفاض الرقم الكلي مش معناه إن كل الأعمار اتحسنت بنفس النسبة.", "So you know a falling total does not mean every age group improved by the same proportion."] }
  };
 },
});

ana({
 sec: "compose", inds: ["MDG_0000000001", "MDG_0000000007"],
 t: ["نصيب الرضّع: وفيات تحت السنة من وفيات تحت الخمسة", "The infant share: deaths under one year within deaths under five"],
 s: ["وفيات الرضّع كنسبة من وفيات تحت 5 سنوات، في 2000 وآخر سنة، ومقارنة بأربع دول.", "Infant deaths as a share of under-five deaths in 2000 and at the latest year, compared with four countries."],
 run: function () {
  function share(cty, yMax) {
   var a = latest("MDG_0000000001", cty, yMax), b = latest("MDG_0000000007", cty, yMax);
   if (!a || !b || !b.v) return null;
   return { s: a.v / b.v * 100, y: b.y, a: a.v, b: b.v };
  }
  var eg0 = share("EGY", 2000), eg1 = share("EGY", 9999);
  if (!eg0 || !eg1) return { html: note(t("لا توجد بيانات كافية.", "Not enough data.")) };
  var others = ["SAU", "MAR", "TUR", "ZAF"].map(function (c) { return { c: c, s: share(c, 9999) }; }).filter(function (x) { return x.s; });
  return {
   html: figs([[t("مصر 2000", "Egypt 2000"), fmt(eg0.s, 1) + "%", "", nd(String(eg0.y))],
               [t("مصر آخر سنة", "Egypt latest"), fmt(eg1.s, 1) + "%", "", nd(String(eg1.y))],
               [t("التغير", "Change"), sgn(eg1.s - eg0.s, 1), t("نقطة", "points"), t("من 2000", "since 2000")]]) +
    tbl([t("الدولة", "Country"), t("النسبة", "Share"), t("السنة", "Year")], others.map(function (x) {
     return [esc(cname(x.c)), fmt(x.s.s, 1) + "%", String(x.s.y)];
    })),
   f: "share = infant rate ÷ under-five rate × 100\nEgypt " + eg1.y + ": " + fmt(eg1.a, 1) + " ÷ " + fmt(eg1.b, 1) + " × 100 = " + fmt(eg1.s, 1) + "%",
   as: t("النسبة بتفترض إن كل وفيات الرضّع جزء من وفيات تحت الخمسة، وده صحيح بالتعريف. الفرق بين 100% والنسبة هو وفيات الأطفال من سنة لخمس سنين.", "The share assumes every infant death is part of under-five deaths, which is true by definition. What remains between 100% and the share is deaths between one and five years."),
   cn: t("وفيات الرضّع بتمثل " + fmt(eg1.s, 1) + "% من وفيات تحت الخمسة في " + eg1.y + "، مقابل " + fmt(eg0.s, 1) + "% في 2000. " + (eg1.s > eg0.s ? "النسبة زادت، يعني الوفيات بعد الشهر الأول نزلت أسرع من وفيات الرضّع." : "النسبة قلت، يعني وفيات الرضّع نزلت أسرع من وفيات الأطفال الأكبر.") + " ده بيفسر ليه أي كلام عن «وفيات الأطفال» لازم يحدد السن: الأغلبية بتحصل في أول سنة.", "Infant deaths make up " + fmt(eg1.s, 1) + "% of under-five deaths in " + eg1.y + ", against " + fmt(eg0.s, 1) + "% in 2000. " + (eg1.s > eg0.s ? "The share rose, so deaths after the first month fell faster than infant deaths." : "The share fell, so infant deaths fell faster than deaths at older ages.") + " That is why any statement about child mortality has to name the age: most of it happens in the first year."),
   ex: { what: ["قد إيه من وفيات الأطفال بتحصل قبل ما الطفل يكمل سنة.", "How much of child mortality happens before a child turns one."],
         ana: ["زي ما تقول إن معظم حوادث الطريق بتحصل في أول كيلومتر من البيت: نفس الإجمالي، لكن التوزيع بيقول فين المشكلة.", "Like saying most road accidents happen within the first kilometre of home: the same total, but the distribution says where the problem is."],
         why: ["عشان تعرف هل الجهد لازم يكون على الولادة والرضاعة، ولا على الطفولة الأكبر.", "So you know whether the effort belongs in birth and infancy or in older childhood."] }
  };
 },
});

ana({
 sec: "compose", inds: ["CM_01", "MDG_0000000007"],
 t: ["تفكيك انخفاض عدد وفيات الأطفال: المعدل ولا المواليد؟", "Decomposing the fall in child deaths: the rate or the births?"],
 s: ["كام من الانخفاض في عدد الوفيات جاي من نزول المعدل، وكام من تغير عدد المواليد.", "How much of the fall in the death count comes from the lower rate and how much from the change in births."],
 run: function () {
  var c0 = latest("CM_01", "EGY", 2000), c1 = latest("CM_01", "EGY");
  if (!c0 || !c1) return { html: note(t("لا توجد بيانات كافية.", "Not enough data.")) };
  var r0 = val("MDG_0000000007", "EGY", c0.y), r1 = val("MDG_0000000007", "EGY", c1.y);
  var b0 = impliedBirths("EGY", c0.y), b1 = impliedBirths("EGY", c1.y);
  if (!r0 || !r1 || !b0 || !b1) return { html: note(t("لا توجد بيانات كافية لحساب المواليد.", "Not enough data to derive births.")) };
  var effRate = (r1 - r0) * b0 / 1000, effBirths = (b1 - b0) * r1 / 1000;
  var total = c1.v - c0.v;
  var shRate = total ? effRate / total * 100 : null, shBirths = total ? effBirths / total * 100 : null;
  var cnAr = "عدد وفيات الأطفال نزل من " + fmt(c0.v, 0) + " لـ" + fmt(c1.v, 0) + "، أي " + fmt(total, 0) + " حالة. " + pct(shRate, 0) + " من الانخفاض جاي من نزول المعدل، و" + pct(shBirths, 0) + " من تغير عدد المواليد. " + (Math.abs(effRate) > Math.abs(effBirths) ? "التحسن في المعدل هو اللي عمل أغلب الشغل، ومش مجرد تغير في عدد المواليد." : "المواليد كان لهم دور كبير، والرقم بيتحسن جزئياً بسبب تغير عددهم مش بسبب تحسن المعدل وحده.");
  var cnEn = "The count of child deaths fell from " + fmt(c0.v, 0) + " to " + fmt(c1.v, 0) + ", a drop of " + fmt(total, 0) + ". " + pct(shRate, 0) + " of that comes from the lower rate and " + pct(shBirths, 0) + " from the change in births. " + (Math.abs(effRate) > Math.abs(effBirths) ? "The improvement in the rate did most of the work, not a change in the number of births." : "Births played a large part, so the count improves partly because their number changed rather than because the rate alone improved.");
  return {
   html: figs([[t("الوفيات " + c0.y, "Deaths " + c0.y), fmt(c0.v, 0), t("حالة", "deaths"), nd(String(c0.y))],
               [t("الوفيات " + c1.y, "Deaths " + c1.y), fmt(c1.v, 0), t("حالة", "deaths"), nd(String(c1.y))],
               [t("أثر المعدل", "Rate effect"), fmt(effRate, 0), t("حالة", "deaths"), pct(shRate, 0) + " " + t("من التغير", "of the change")],
               [t("أثر المواليد", "Births effect"), fmt(effBirths, 0), t("حالة", "deaths"), pct(shBirths, 0) + " " + t("من التغير", "of the change")]]) +
    tbl([t("السنة", "Year"), t("المعدل", "Rate"), t("الوفيات", "Deaths"), t("المواليد الضمنية", "Implied births")], [
     [String(c0.y), fmt(r0, 1), fmt(c0.v, 0), fmt(b0, 0)],
     [String(c1.y), fmt(r1, 1), fmt(c1.v, 0), fmt(b1, 0)]
    ]),
   f: "births = deaths ÷ rate × 1000\nrate effect = (rate1 − rate0) × births0 ÷ 1000 = (" + fmt(r1, 1) + " − " + fmt(r0, 1) + ") × " + fmt(b0, 0) + " ÷ 1000 = " + fmt(effRate, 0) + "\nbirths effect = (births1 − births0) × rate1 ÷ 1000 = (" + fmt(b1, 0) + " − " + fmt(b0, 0) + ") × " + fmt(r1, 1) + " ÷ 1000 = " + fmt(effBirths, 0) + "\nsum = " + fmt(effRate + effBirths, 0) + " against actual " + fmt(total, 0),
   as: t("المواليد مش منشورة في الملف؛ محسوبة بقسمة عدد الوفيات على المعدل. الحساب بيفترض إن العدّ والمعدل لنفس السنة ونفس التعريف. التفكيك ترتيبي: أثر المعدل محسوب على مواليد سنة البداية، وأثر المواليد على معدل سنة النهاية.", "Births are not published in the file; they are derived by dividing the death count by the rate. The calculation assumes the count and the rate cover the same year and definition. The decomposition is sequential: the rate effect uses start-year births and the births effect uses the end-year rate."),
   cn: t(cnAr, cnEn),
   ex: { what: ["تقسيم انخفاض عدد وفيات الأطفال بين سببين: المعدل لكل 1000 مولود، وعدد المواليد نفسه.", "Splitting the fall in child deaths between two causes: the rate per 1,000 births and the number of births itself."],
         ana: ["زي ما تنزل فاتورة الكهرباء لأن سعر الكيلو نزل ولا لأنك استهلكت أقل: الاتنين بينزلوا الفاتورة، وأسبابهم مختلفة.", "Like a falling electricity bill: the price per unit fell or you used less. Both lower the bill, for different reasons."],
         why: ["عشان متخلطش بين تحسن حقيقي في النتيجة وتغير في حجم السكان.", "So you do not confuse a real improvement in outcomes with a change in population size."] }
  };
 },
});

ana({
 sec: "compose", inds: ["CM_01", "MDG_0000000007"],
 t: ["المواليد اللي بتستنتجها الأرقام", "The births the numbers imply"],
 s: ["عدد المواليد المستنتج من عدد وفيات الأطفال والمعدل، وتغيره من 2000.", "The birth count implied by the death count and the rate, and how it moved since 2000."],
 run: function () {
  var rows = [];
  [2000, 2010, 2015, 2020, 2024].forEach(function (y) {
   var b = impliedBirths("EGY", y);
   if (b) rows.push({ y: y, b: b, c: val("CM_01", "EGY", y), r: val("MDG_0000000007", "EGY", y) });
  });
  if (rows.length < 3) return { html: note(t("لا توجد بيانات كافية.", "Not enough data.")) };
  var f = rows[0], l = rows[rows.length - 1];
  var ch = (l.b - f.b) / f.b * 100;
  return {
   html: tbl([t("السنة", "Year"), t("الوفيات", "Deaths"), t("المعدل", "Rate"), t("المواليد الضمنية", "Implied births")], rows.map(function (r) {
    return [String(r.y), fmt(r.c, 0), fmt(r.r, 1), fmt(r.b, 0)];
   })),
   f: "births(y) = deaths(y) ÷ rate(y) × 1000\n" + f.y + ": " + fmt(f.c, 0) + " ÷ " + fmt(f.r, 1) + " × 1000 = " + fmt(f.b, 0) + "\n" + l.y + ": " + fmt(l.c, 0) + " ÷ " + fmt(l.r, 1) + " × 1000 = " + fmt(l.b, 0),
   as: t("الرقم مش عدد مواليد منشور: هو نتيجة قسمة رقمين منشورين، فبيقيس ما تفترضه الأرقام نفسها. لو المعدل أو العدّ اتقدروا بطريقة مختلفة، المواليد المستنتجة بتتغير معاهم.", "This is not a published birth count: it is the result of dividing two published numbers, so it measures what the numbers themselves imply. If the rate or the count was estimated differently, the implied births move with them."),
   cn: t("الأرقام بتستنتج " + fmt(f.b, 0) + " مولود سنة " + f.y + " و" + fmt(l.b, 0) + " سنة " + l.y + "، بتغير " + sgn(ch, 1) + "%. زيادة المواليد مع نزول المعدل معناها إن عدد الوفيات بينزل أبطأ من المعدل، لأن القاعدة اللي بيتطبق عليها الرقم كبرت.", "The numbers imply " + fmt(f.b, 0) + " births in " + f.y + " and " + fmt(l.b, 0) + " in " + l.y + ", a change of " + sgn(ch, 1) + "%. Rising births alongside a falling rate means the death count falls more slowly than the rate, because the base it applies to has grown."),
   ex: { what: ["عدد المواليد اللي بتقوله الأرقام المنشورة، من غير ما يكون منشوراً بنفسه.", "The number of births the published figures imply, without being published itself."],
         ana: ["زي ما تعرف عدد التذاكر من إجمالي الإيراد وسعر التذكرة.", "Like working out how many tickets were sold from total revenue and the ticket price."],
         why: ["عشان تفهم ليه عدد الوفيات بينزل أبطأ من المعدل، وتشوف حجم القاعدة اللي المعدل بيتطبق عليها.", "So you understand why the death count falls more slowly than the rate, and see the size of the base the rate applies to."] }
  };
 },
});

ana({
 sec: "compose", inds: ["GHED_OOPSCHE_SHA2011", "GHED_GGHE-DCHE_SHA2011"],
 t: ["تركيب تمويل الصحة: مين بيدفع؟", "The composition of health financing: who pays?"],
 s: ["نصيب الحكومة ونصيب المواطن من الجيب والباقي، في 2000 وآخر سنة، ومجموعهم.", "The government share, the household out-of-pocket share and the remainder, in 2000 and at the latest year."],
 run: function () {
  var o0 = latest("GHED_OOPSCHE_SHA2011", "EGY", 2000), g0 = latest("GHED_GGHE-DCHE_SHA2011", "EGY", 2000);
  var o1 = latest("GHED_OOPSCHE_SHA2011", "EGY"), g1 = latest("GHED_GGHE-DCHE_SHA2011", "EGY");
  if (!o0 || !g0 || !o1 || !g1) return { html: note(t("لا توجد بيانات كافية.", "Not enough data.")) };
  var rest0 = 100 - o0.v - g0.v, rest1 = 100 - o1.v - g1.v;
  var cnAr = "سنة " + o0.y + " كان المواطن بيدفع " + fmt(o0.v, 1) + "% والحكومة " + fmt(g0.v, 1) + "%، والباقي " + fmt(rest0, 1) + "%. سنة " + o1.y + " بقى المواطن " + fmt(o1.v, 1) + "% والحكومة " + fmt(g1.v, 1) + "% والباقي " + fmt(rest1, 1) + "%. " + (rest1 > rest0 ? "الجزء التالت (تأمين ومساهمات تانية) كبر على حساب الاتنين، وده تغير في التركيب مش في الحجم: نسبة المواطن لسه هي الأكبر." : "التركيب اتغير بشكل محدود، والمواطن لسه هو أكبر مصدر تمويل.");
  var cnEn = "In " + o0.y + " households paid " + fmt(o0.v, 1) + "% and government " + fmt(g0.v, 1) + "%, with " + fmt(rest0, 1) + "% from other sources. In " + o1.y + " households pay " + fmt(o1.v, 1) + "%, government " + fmt(g1.v, 1) + "% and other sources " + fmt(rest1, 1) + "%. " + (rest1 > rest0 ? "The third part (insurance and other contributions) grew at the expense of both, which is a change in composition rather than in size: households are still the largest single source." : "The mix changed only modestly, and households remain the largest single source.");
  return {
   html: tbl([t("المصدر", "Source"), String(o0.y), String(o1.y), t("التغير", "Change")], [
     [t("من الجيب", "Out of pocket"), fmt(o0.v, 1) + "%", fmt(o1.v, 1) + "%", sgn(o1.v - o0.v, 1)],
     [t("الحكومة", "Government"), fmt(g0.v, 1) + "%", fmt(g1.v, 1) + "%", sgn(g1.v - g0.v, 1)],
     [t("الباقي", "Remainder"), fmt(rest0, 1) + "%", fmt(rest1, 1) + "%", sgn(rest1 - rest0, 1)],
     ["<b>" + t("المجموع", "Total") + "</b>", "100.0%", "100.0%", "—"]
    ]),
   f: "remainder = 100 − out-of-pocket − government\n" + o1.y + ": 100 − " + fmt(o1.v, 1) + " − " + fmt(g1.v, 1) + " = " + fmt(rest1, 1) + "%",
   as: t("النسبتين منشورتين كنسبة من الإنفاق الصحي الجاري، والباقي محسوب بالطرح ومش منشور كرقم مستقل. الباقي بيضم التأمين الخاص والمساعدات والمساهمات التانية، ومش ممكن تفصيله من الملف ده.", "The two shares are published as a share of current health spending; the remainder is computed by subtraction and is not published as its own figure. It includes private insurance, aid and other contributions, and cannot be broken down from this file."),
   cn: t(cnAr, cnEn),
   ex: { what: ["تقسيم فاتورة الصحة بين الحكومة والمواطن من جيبه ومصادر تانية.", "Splitting the health bill between government, households paying out of pocket, and other sources."],
         ana: ["زي ما تقسم فاتورة عشاء بين العيلة: الحكومة بتدفع جزء، وكل واحد بيدفع من جيبه جزء، وفيه جزء بيدفعه حد تاني.", "Like splitting a family dinner bill: the government covers a part, each person pays a part from their own pocket, and someone else covers a part."],
         why: ["عشان تعرف مين شايل العبء فعلاً، ومين بيتحمل المخاطرة لو المرض كبر.", "So you know who actually carries the burden and who takes the risk when illness grows."] }
  };
 },
});

ana({
 sec: "compose", inds: ["GHED_OOPSCHE_SHA2011", "GHED_CHE_pc_US_SHA2011"],
 t: ["كام بيدفع المصري من جيبه في السنة؟", "How much does an Egyptian pay out of pocket in a year?"],
 s: ["نصيب الفرد من الدفع المباشر بالدولار: نسبة الجيب مضروبة في الإنفاق الصحي للفرد.", "The out-of-pocket amount per person in dollars: the out-of-pocket share times health spending per person."],
 run: function () {
  var o0 = latest("GHED_OOPSCHE_SHA2011", "EGY", 2000), c0 = latest("GHED_CHE_pc_US_SHA2011", "EGY", 2000);
  var o1 = latest("GHED_OOPSCHE_SHA2011", "EGY"), c1 = latest("GHED_CHE_pc_US_SHA2011", "EGY");
  if (!o0 || !c0 || !o1 || !c1) return { html: note(t("لا توجد بيانات كافية.", "Not enough data.")) };
  var a0 = o0.v / 100 * c0.v, a1 = o1.v / 100 * c1.v;
  return {
   html: figs([[t("من الجيب " + o0.y, "Out of pocket " + o0.y), "$" + fmt(a0, 1), t("للفرد في السنة", "per person per year"), fmt(o0.v, 1) + "% × $" + fmt(c0.v, 1)],
               [t("من الجيب " + o1.y, "Out of pocket " + o1.y), "$" + fmt(a1, 1), t("للفرد في السنة", "per person per year"), fmt(o1.v, 1) + "% × $" + fmt(c1.v, 1)],
               [t("التغير", "Change"), sgn(a1 - a0, 1), t("دولار", "US$"), sgn((a1 - a0) / a0 * 100, 1) + "%"]]),
   f: "out-of-pocket per person = share ÷ 100 × spending per person\n" + o1.y + ": " + fmt(o1.v, 1) + " ÷ 100 × " + fmt(c1.v, 1) + " = $" + fmt(a1, 1),
   as: t("الإنفاق بالدولار الأمريكي وبأسعار السنة نفسها، ومش معدّل للتضخم ولا لفرق القوة الشرائية. الرقم متوسط وطني: بيتوزع بشكل غير متساوٍ بين الأسر.", "Spending is in US dollars at the prices of the same year, not adjusted for inflation or purchasing power. The figure is a national average: it is distributed unevenly across households."),
   cn: t("المصري بيدفع من جيبه $" + fmt(a0, 1) + " سنة " + o0.y + " و$" + fmt(a1, 1) + " سنة " + o1.y + "، بزيادة " + sgn((a1 - a0) / a0 * 100, 1) + "%. الزيادة دي أكبر من نصيب الحكومة، لأن نصيب الجيب لسه فوق النص من الإنفاق كله: أغلب الفاتورة الصحية بيشيلها الفرد مش النظام.", "An Egyptian paid $" + fmt(a0, 1) + " out of pocket in " + o0.y + " and $" + fmt(a1, 1) + " in " + o1.y + ", a rise of " + sgn((a1 - a0) / a0 * 100, 1) + "%. That rise is larger than the government's share, and the out-of-pocket share is still above half of all spending: most of the health bill is carried by the individual, not the system."),
   ex: { what: ["مبلغ الفلوس اللي الفرد بيدفعها من جيبه للصحة في السنة، بالدولار.", "The amount an individual pays out of pocket for health in a year, in dollars."],
         ana: ["زي ما تحسب مصاريف العلاج من نصيبها في الفاتورة: النسبة لوحدها مش بتقول المبلغ.", "Like working out your treatment cost from its share of the bill: the share alone does not give the amount."],
         why: ["عشان تحوّل نسبة مجردة لمبلغ محسوس، وتشوف هل العبء كبر فعلاً ولا النسبة بس اللي بتتحرك.", "So you can turn an abstract share into a tangible amount, and see whether the burden grew or only the share moved."] }
  };
 },
});

ana({
 sec: "compose", inds: ["GHED_GGHE-DCHE_SHA2011", "GHED_CHE_pc_US_SHA2011"],
 t: ["الحكومة بتدفع كام للفرد في السنة؟", "How much does government pay per person in a year?"],
 s: ["نصيب الفرد من الإنفاق الحكومي العام على الصحة بالدولار، ومقارنته بنصيب الفرد من الدفع المباشر.", "The government health spending per person in dollars, against the out-of-pocket amount per person."],
 run: function () {
  var g0 = latest("GHED_GGHE-DCHE_SHA2011", "EGY", 2000), c0 = latest("GHED_CHE_pc_US_SHA2011", "EGY", 2000);
  var g1 = latest("GHED_GGHE-DCHE_SHA2011", "EGY"), c1 = latest("GHED_CHE_pc_US_SHA2011", "EGY");
  var o1 = latest("GHED_OOPSCHE_SHA2011", "EGY");
  if (!g0 || !c0 || !g1 || !c1 || !o1) return { html: note(t("لا توجد بيانات كافية.", "Not enough data.")) };
  var a0 = g0.v / 100 * c0.v, a1 = g1.v / 100 * c1.v, oop1 = o1.v / 100 * c1.v;
  return {
   html: figs([[t("الحكومة " + g0.y, "Government " + g0.y), "$" + fmt(a0, 1), t("للفرد", "per person"), fmt(g0.v, 1) + "% × $" + fmt(c0.v, 1)],
               [t("الحكومة " + g1.y, "Government " + g1.y), "$" + fmt(a1, 1), t("للفرد", "per person"), fmt(g1.v, 1) + "% × $" + fmt(c1.v, 1)],
               [t("المواطن " + g1.y, "Household " + g1.y), "$" + fmt(oop1, 1), t("للفرد", "per person"), fmt(o1.v, 1) + "% × $" + fmt(c1.v, 1)]]),
   f: "government per person = share ÷ 100 × spending per person\n" + g1.y + ": " + fmt(g1.v, 1) + " ÷ 100 × " + fmt(c1.v, 1) + " = $" + fmt(a1, 1) + "\nhousehold: " + fmt(o1.v, 1) + " ÷ 100 × " + fmt(c1.v, 1) + " = $" + fmt(oop1, 1),
   as: t("«الحكومة» هنا الإنفاق الحكومي المحلي على الصحة من المصادر العامة، مش إجمالي الموازنة الصحية. الأرقام بالدولار الجاري ومتوسط وطني.", "“Government” here is domestic general government health spending from public sources, not the whole health budget. The figures are current US dollars and a national average."),
   cn: (function () {
    var a = "الحكومة بتدفع $" + fmt(a1, 1) + " للفرد في السنة، والمواطن بيدفع $" + fmt(oop1, 1) + "، أي إن نصيب الفرد من جيبه " + fmt(oop1 / a1, 2) + " ضعف نصيب الحكومة.";
    var b = " الزيادة الحكومية من $" + fmt(a0, 1) + " لـ$" + fmt(a1, 1) + " حقيقية، لكنها مش بتغيّر الترتيب: الفرد لسه بيدفع أكتر.";
    var c = "Government pays $" + fmt(a1, 1) + " per person a year and households pay $" + fmt(oop1, 1) + ", so the out-of-pocket amount is " + fmt(oop1 / a1, 2) + " times the government amount.";
    var d = " The government rise from $" + fmt(a0, 1) + " to $" + fmt(a1, 1) + " is real, but it does not change the order: the individual still pays more.";
    return t(a + b, c + d);
   })(),
   ex: { what: ["قد إيه بتدفع الحكومة عن كل شخص في السنة، مقابل اللي الشخص بيدفعه من جيبه.", "How much government pays for each person in a year against what the person pays themselves."],
         ana: ["زي تأمين صحي: الشركة بتدفع جزء وأنت بتدفع جزء، والمهم تعرف مين بيدفع أكتر.", "Like health insurance: the company pays a part and you pay a part, and what matters is who pays more."],
         why: ["عشان تعرف حجم الدور الحكومي الفعلي مش نسبته بس.", "So you know the actual size of the government's role, not just its share."] }
  };
 },
});

ana({
 sec: "compose", inds: ["GHED_OOPSCHE_SHA2011", "GHED_GGHE-DCHE_SHA2011"],
 t: ["المواطن مقابل الحكومة: النسبة اللي مش بتتغير", "Household against government: the ratio that barely moves"],
 s: ["نسبة نصيب الفرد من الدفع المباشر إلى نصيب الفرد من الإنفاق الحكومي، سنة 2000 وآخر سنة، وتركيب التمويل في الدول العشر.", "The ratio of out-of-pocket spending per person to government spending per person in 2000 and at the latest year, and the financing mix across the ten countries."],
 run: function () {
  var o0 = latest("GHED_OOPSCHE_SHA2011", "EGY", 2000), g0 = latest("GHED_GGHE-DCHE_SHA2011", "EGY", 2000);
  var o1 = latest("GHED_OOPSCHE_SHA2011", "EGY"), g1 = latest("GHED_GGHE-DCHE_SHA2011", "EGY");
  if (!o0 || !g0 || !o1 || !g1) return { html: note(t("لا توجد بيانات كافية.", "Not enough data.")) };
  var r0 = o0.v / g0.v, r1 = o1.v / g1.v;
  var rows = CTC.map(function (c) {
   var o = latest("GHED_OOPSCHE_SHA2011", c), g = latest("GHED_GGHE-DCHE_SHA2011", c);
   return (o && g) ? { cty: c, o: o.v, g: g.v, r: o.v / g.v } : null;
  }).filter(function (x) { return x; }).sort(function (a, b) { return b.r - a.r; });
  return {
   html: figs([[t("النسبة 2000", "Ratio 2000"), fmt(r0, 2), "×", fmt(o0.v, 1) + "% ÷ " + fmt(g0.v, 1) + "%"],
               [t("النسبة آخر سنة", "Ratio latest"), fmt(r1, 2), "×", fmt(o1.v, 1) + "% ÷ " + fmt(g1.v, 1) + "%"],
               [t("الفرق", "Difference"), sgn(r1 - r0, 2), "×", t("في " + (o1.y - o0.y) + " سنة", "over " + (o1.y - o0.y) + " years")]]) +
    tbl([t("الدولة", "Country"), t("من الجيب", "Out of pocket"), t("الحكومة", "Government"), t("النسبة", "Ratio")], rows.map(function (x) {
     return [esc(cname(x.cty)), fmt(x.o, 1) + "%", fmt(x.g, 1) + "%", fmt(x.r, 2)];
    })),
   f: "ratio = out-of-pocket share ÷ government share\nEgypt " + o1.y + ": " + fmt(o1.v, 1) + " ÷ " + fmt(g1.v, 1) + " = " + fmt(r1, 2),
   as: t("النسبة بين نصيبين من نفس الإنفاق، فمش متأثرة بحجم الإنفاق ولا بسعر الصرف. النسبة الثابتة مش معناها إن المبالغ ثابتة: الاتنين كبروا.", "The ratio compares two shares of the same spending, so it is unaffected by the size of spending or the exchange rate. A stable ratio does not mean stable amounts: both grew."),
   cn: t("نسبة المواطن للحكومة " + fmt(r0, 2) + " سنة " + o0.y + " و" + fmt(r1, 2) + " سنة " + o1.y + "، أي إن التركيب شبه ثابت رغم إن المبالغ الاتنين اتضاعفت. في الدول العشر النسبة بتتراوح من " + fmt(rows[rows.length - 1].r, 2) + " (" + cname(rows[rows.length - 1].cty) + ") لـ" + fmt(rows[0].r, 2) + " (" + cname(rows[0].cty) + ")، ومصر في المرتبة " + (rows.map(function (x) { return x.cty; }).indexOf("EGY") + 1) + " من " + rows.length + ".", "The household-to-government ratio was " + fmt(r0, 2) + " in " + o0.y + " and " + fmt(r1, 2) + " in " + o1.y + ", so the mix stayed nearly fixed even though both amounts doubled. Across the ten the ratio runs from " + fmt(rows[rows.length - 1].r, 2) + " (" + cname(rows[rows.length - 1].cty) + ") to " + fmt(rows[0].r, 2) + " (" + cname(rows[0].cty) + "), with Egypt at position " + (rows.map(function (x) { return x.cty; }).indexOf("EGY") + 1) + " of " + rows.length + "."),
   ex: { what: ["نسبة اللي بيدفعه المواطن من جيبه إلى اللي بتدفعه الحكومة، وهل النسبة دي ثابتة.", "The ratio of what households pay to what government pays, and whether that ratio is stable."],
         ana: ["زي ما تقارن نصيبك من إيجار الشقة بنصيب شريكك: ممكن الإيجار يتضاعف والنسبة تفضل زي ما هي.", "Like comparing your share of the rent with your flatmate's: the rent can double while the ratio stays the same."],
         why: ["عشان تعرف هل النظام بيتحمل مسؤولية أكبر ولا الاتنين بيكبروا مع بعض.", "So you know whether the system is taking on more responsibility or both are growing together."] }
  };
 },
});

ana({
 sec: "compose", inds: ["HWF_0001", "HWF_0006", "WHS6_102"],
 t: ["أسرّة لكل طبيب ونسبة التمريض للأطباء", "Beds per doctor and the nurse-to-doctor ratio"],
 s: ["نسبة التمريض للأطباء والأسرّة لكل طبيب في أول وآخر سنة فيها بيانات للمؤشرات الثلاثة.", "The nurse-to-doctor ratio and beds per doctor at the first and latest year with data for all three indicators."],
 run: function () {
  function at(cty, yMax) {
   var d = latest("HWF_0001", cty, yMax), n = latest("HWF_0006", cty, yMax), b = latest("WHS6_102", cty, yMax);
   if (!d || !n || !b) return null;
   return { y: d.y, d: d.v, n: n.v, b: b.v, nd: n.v / d.v, bd: b.v / d.v };
  }
  var a = at("EGY", 2005), z = at("EGY", 9999);
  if (!a || !z) return { html: note(t("لا توجد بيانات كافية.", "Not enough data.")) };
  var others = CTC.filter(function (c) { return c !== "EGY"; }).map(function (c) { return { cty: c, s: at(c, 9999) }; }).filter(function (x) { return x.s; });
  return {
   html: tbl([t("السنة", "Year"), t("أطباء", "Doctors"), t("تمريض", "Nursing"), t("أسرّة", "Beds"), t("تمريض ÷ أطباء", "Nurses ÷ doctors"), t("أسرّة ÷ أطباء", "Beds ÷ doctors")], [
     [String(a.y), fmt(a.d, 2), fmt(a.n, 1), fmt(a.b, 1), fmt(a.nd, 2), fmt(a.bd, 2)],
     [String(z.y), fmt(z.d, 2), fmt(z.n, 1), fmt(z.b, 1), fmt(z.nd, 2), fmt(z.bd, 2)]
    ]) +
    tbl([t("الدولة", "Country"), t("تمريض ÷ أطباء", "Nurses ÷ doctors"), t("أسرّة ÷ أطباء", "Beds ÷ doctors")], others.map(function (x) {
     return [esc(cname(x.cty)), fmt(x.s.nd, 2), fmt(x.s.bd, 2)];
    })),
   f: "nurses ÷ doctors = " + fmt(z.n, 1) + " ÷ " + fmt(z.d, 2) + " = " + fmt(z.nd, 2) + "\nbeds ÷ doctors = " + fmt(z.b, 1) + " ÷ " + fmt(z.d, 2) + " = " + fmt(z.bd, 2),
   as: t("المؤشرات الثلاثة مش من نفس السنة دايماً؛ استخدمنا آخر سنة متاحة لكل واحد، فالنسبة تقريبية. «الأطباء» و«التمريض» عدد لكل 10 آلاف نسمة، فالقسمة بتشيل حجم السكان.", "The three indicators are not always from the same year; the latest available year of each is used, so the ratio is approximate. Doctors and nursing are counts per 10,000 people, so dividing them removes population size."),
   cn: t("نسبة التمريض للأطباء نزلت من " + fmt(a.nd, 2) + " لـ" + fmt(z.nd, 2) + " بينما الأطباء زادوا من " + fmt(a.d, 2) + " لـ" + fmt(z.d, 2) + " لكل 10 آلاف. يعني الزيادة جت في جانب الأطباء، والتمريض شبه ثابت، والأسرّة نزلت. التركيب ده بيغيّر طبيعة الخدمة: أطباء أكتر على أسرّة أقل وتمريض أقل نسبياً.", "The nurse-to-doctor ratio fell from " + fmt(a.nd, 2) + " to " + fmt(z.nd, 2) + " while doctors rose from " + fmt(a.d, 2) + " to " + fmt(z.d, 2) + " per 10,000. The growth came on the doctor side, nursing was nearly flat and beds fell. That mix changes the shape of care: more doctors on fewer beds and relatively less nursing."),
   ex: { what: ["كام ممرض لكل طبيب، وكام سرير لكل طبيب، وهل النسب دي اتغيرت.", "How many nurses per doctor, how many beds per doctor, and whether those ratios changed."],
         ana: ["زي ما تبص على مطعم: عدد الطهاة مش كافي لوحده، لازم تشوف عدد الويترز والترابيزات معاهم.", "Like looking at a restaurant: the number of chefs alone is not enough, you also look at the waiters and the tables."],
         why: ["عشان تعرف هل الزيادة في الكوادر متوازنة ولا في جانب واحد بس.", "So you know whether the growth in staff is balanced or sits on one side only."] }
  };
 },
});

ana({
 sec: "compose", inds: ["VACCINECOVERAGE_DTP1", "WHS8_110"],
 t: ["فاقد التطعيم: الفرق بين أول جرعة وجرعة الحصبة", "Vaccination drop-out: the gap between the first dose and measles"],
 s: ["الفرق بين تغطية الجرعة الأولى (DTP1) وتغطية الحصبة (MCV1) في 2000 وآخر سنة، كتقدير لعدد الأطفال اللي بدأوا ومكملوش.", "The gap between first-dose coverage (DTP1) and measles coverage (MCV1) in 2000 and at the latest year, as an estimate of children who started but did not finish."],
 run: function () {
  var d0 = latest("VACCINECOVERAGE_DTP1", "EGY", 2000), m0 = latest("WHS8_110", "EGY", 2000);
  var d1 = latest("VACCINECOVERAGE_DTP1", "EGY"), m1 = latest("WHS8_110", "EGY");
  if (!d0 || !m0 || !d1 || !m1) return { html: note(t("لا توجد بيانات كافية.", "Not enough data.")) };
  var g0 = d0.v - m0.v, g1 = d1.v - m1.v;
  return {
   html: figs([[t("الفاقد 2000", "Drop-out 2000"), fmt(g0, 1), t("نقطة مئوية", "points"), fmt(d0.v, 1) + " − " + fmt(m0.v, 1)],
               [t("الفاقد آخر سنة", "Drop-out latest"), fmt(g1, 1), t("نقطة مئوية", "points"), fmt(d1.v, 1) + " − " + fmt(m1.v, 1)],
               [t("التغير", "Change"), sgn(g1 - g0, 1), t("نقطة", "points"), nd(String(m1.y))]]) +
    tbl([t("المؤشر", "Indicator"), t("2000", "2000"), t("آخر سنة", "Latest")], [
     [esc(iname("VACCINECOVERAGE_DTP1")), fmt(d0.v, 1) + "%", fmt(d1.v, 1) + "%"],
     [esc(iname("WHS8_110")), fmt(m0.v, 1) + "%", fmt(m1.v, 1) + "%"]
    ]),
   f: "drop-out = DTP1 coverage − MCV1 coverage\n" + m1.y + ": " + fmt(d1.v, 1) + " − " + fmt(m1.v, 1) + " = " + fmt(g1, 1) + " points",
   as: t("الفرق بين المؤشرين تقدير غير مباشر: هم مش نفس اللقاح ولا نفس السن بالضرورة، والفرق ممكن يعكس توقيت الجرعات مش عدم إكمال. الرقم بيقيس فجوة بين مؤشرين، مش عدد أطفال بالاسم.", "The gap between the two indicators is an indirect estimate: they are not the same vaccine or necessarily the same age, and the gap can reflect the timing of doses rather than non-completion. It measures a gap between two indicators, not a count of named children."),
   cn: t("الفاقد بين أول جرعة وجرعة الحصبة " + fmt(g0, 1) + " نقطة سنة 2000 و" + fmt(g1, 1) + " نقطة سنة " + m1.y + ". " + (g1 < g0 ? "الفجوة ضاقت، يعني نسبة أكبر من الأطفال اللي بدأوا التطعيم وصلوا لجرعة الحصبة." : "الفجوة اتسعت، يعني نسبة أكبر بدأت ومكملتش.") + " في الحالتين التغطية عالية، والفاقد الصغير في بلد بحجم مصر بيمثل أعداداً كبيرة.", "The gap between the first dose and measles was " + fmt(g0, 1) + " points in 2000 and " + fmt(g1, 1) + " points in " + m1.y + ". " + (g1 < g0 ? "The gap narrowed, so a larger share of children who started reached the measles dose." : "The gap widened, so a larger share started without finishing.") + " Coverage is high either way, and a small gap in a country Egypt's size is a large number of children."),
   ex: { what: ["الفرق بين نسبة الأطفال اللي خدوا أول جرعة ونسبة اللي وصلوا لجرعة الحصبة.", "The difference between the share who took the first dose and the share who reached the measles dose."],
         ana: ["زي ما تسجل في كورس وتحضر أول محاضرة وتغيب بعدها: التسجيل عالي والحضور الكامل أقل.", "Like enrolling in a course and attending the first lecture then stopping: enrolment is high and completion is lower."],
         why: ["عشان تفرّق بين بداية التطعيم واستكماله، والاتنين مش نفس الإنجاز.", "So you can separate starting vaccination from completing it, which are not the same achievement."] }
  };
 },
});

ana({
 sec: "compose", inds: ["MDG_0000000020", "TB_1"],
 t: ["السل: الحالات المتوقعة مقابل اللي بتوصل للعلاج", "Tuberculosis: expected cases against those reaching treatment"],
 s: ["تقدير الحالات المتوقعة من معدل الحدوث، ونسبة تغطية العلاج، وحالات العلاج المقدرة، في 2000 وآخر سنة.", "The expected case count from the incidence rate, the treatment coverage, and the implied treated cases, in 2000 and at the latest year."],
 run: function () {
  var r0 = latest("MDG_0000000020", "EGY", 2000), c0 = latest("TB_1", "EGY", 2000);
  var r1 = latest("MDG_0000000020", "EGY"), c1 = latest("TB_1", "EGY");
  if (!r0 || !c0 || !r1 || !c1) return { html: note(t("لا توجد بيانات كافية.", "Not enough data.")) };
  var gap0 = 100 - c0.v, gap1 = 100 - c1.v;
  return {
   html: figs([[t("الحدوث 2000", "Incidence 2000"), fmt(r0.v, 1), t("لكل 100 ألف", "per 100,000"), t("تغطية", "coverage") + " " + fmt(c0.v, 1) + "%"],
               [t("الحدوث آخر سنة", "Incidence latest"), fmt(r1.v, 1), t("لكل 100 ألف", "per 100,000"), t("تغطية", "coverage") + " " + fmt(c1.v, 1) + "%"],
               [t("غير المغطى 2000", "Uncovered 2000"), fmt(gap0, 1), t("نقطة", "points"), t("من 100", "of 100")],
               [t("غير المغطى آخر سنة", "Uncovered latest"), fmt(gap1, 1), t("نقطة", "points"), t("من 100", "of 100")]]) +
    tbl([t("المؤشر", "Indicator"), t("2000", "2000"), t("آخر سنة", "Latest"), t("التغير", "Change")], [
     [esc(iname("MDG_0000000020")), fmt(r0.v, 1), fmt(r1.v, 1), sgn(r1.v - r0.v, 1)],
     [esc(iname("TB_1")), fmt(c0.v, 1) + "%", fmt(c1.v, 1) + "%", sgn(c1.v - c0.v, 1)]
    ]),
   f: "uncovered = 100 − treatment coverage\n2000: 100 − " + fmt(c0.v, 1) + " = " + fmt(gap0, 1) + "\n" + c1.y + ": 100 − " + fmt(c1.v, 1) + " = " + fmt(gap1, 1),
   as: t("تغطية العلاج مؤشر نسبة، والحدوث معدل لكل 100 ألف. البرنامج مش بينشر عدد السكان، فمش ممكن تحويل الرقم لحالات فعلية من غير عدد سكان، واللي مكتوب هنا نسب ومعدلات مش أعداد.", "Treatment coverage is a share and incidence is a rate per 100,000. The programme does not publish population, so the rate cannot be turned into actual cases without a population count; what is shown here is shares and rates, not counts."),
   cn: t("الحدوث نزل من " + fmt(r0.v, 1) + " لـ" + fmt(r1.v, 1) + " لكل 100 ألف، وتغطية العلاج طلعت من " + fmt(c0.v, 1) + "% لـ" + fmt(c1.v, 1) + "%. الاتنين اتحسنوا في نفس الفترة، والفجوة المتبقية " + fmt(gap1, 1) + " نقطة معناها إن فيه نسبة من الحالات المتوقعة لسه مش مغطاة، مهما كان الرقم المطلق.", "Incidence fell from " + fmt(r0.v, 1) + " to " + fmt(r1.v, 1) + " per 100,000 and treatment coverage rose from " + fmt(c0.v, 1) + "% to " + fmt(c1.v, 1) + "%. Both improved over the same period, and the remaining gap of " + fmt(gap1, 1) + " points means a share of expected cases is still not covered, whatever the absolute number."),
   ex: { what: ["معدل حدوث السل مقابل نسبة الحالات اللي بتوصل للعلاج.", "The tuberculosis incidence rate against the share of cases reaching treatment."],
         ana: ["زي ما تقارن عدد المرضى اللي دخلوا مستشفى بعدد اللي اتقبلوا فعلاً في الأقسام.", "Like comparing the number of patients who arrived at a hospital with the number actually admitted to wards."],
         why: ["عشان تعرف إن نزول المرض ونزول الفجوة في العلاج حاجتين منفصلتين، والاتنين لازم يتحسنوا.", "So you know that falling disease and a closing treatment gap are two separate things, and both have to improve."] }
  };
 },
});

ana({
 sec: "compose", inds: ["NUTSTUNTINGPREV", "NCD_BMI_30A"],
 t: ["العبء المزدوج: تقزّم الأطفال وسمنة البالغين", "The double burden: child stunting and adult obesity"],
 s: ["مقارنة تقزّم الأطفال تحت 5 سنوات بسمنة البالغين في الدول العشر، ومكان مصر من الاتنين.", "Child stunting under five against adult obesity across the ten countries, and Egypt's place on both."],
 run: function () {
  var pairs = [], rows = [];
  CTC.forEach(function (c) {
   var s = latest("NUTSTUNTINGPREV", c), o = latest("NCD_BMI_30A", c);
   if (!s || !o) return;
   pairs.push([s.v, o.v]);
   rows.push({ cty: c, s: s.v, o: o.v, sy: s.y, oy: o.y });
  });
  if (rows.length < 4) return { html: note(t("لا توجد بيانات كافية.", "Not enough data.")) };
  var r = pearson(pairs), eg = rowOf(rows, "EGY");
  rows.sort(function (a, b) { return b.o - a.o; });
  return {
   html: tbl([t("الدولة", "Country"), t("تقزّم %", "Stunting %"), t("سمنة %", "Obesity %"), t("المجموع", "Sum")], rows.map(function (x) {
    return [esc(cname(x.cty)), fmt(x.s, 1), fmt(x.o, 1), fmt(x.s + x.o, 1)];
   })) + figs([[t("ارتباط بيرسون", "Pearson correlation"), fmt(r, 2), "", t("على " + pairs.length + " دولة", "over " + pairs.length + " countries")],
               [t("مصر: تقزّم", "Egypt: stunting"), fmt(eg ? eg.s : null, 1) + "%", "", eg ? nd(String(eg.sy)) : "—"],
               [t("مصر: سمنة", "Egypt: obesity"), fmt(eg ? eg.o : null, 1) + "%", "", eg ? nd(String(eg.oy)) : "—"]]),
   f: "r = Σ(x − x̄)(y − ȳ) ÷ √(Σ(x − x̄)² Σ(y − ȳ)²)\nover " + pairs.length + " country pairs: r = " + fmt(r, 2),
   as: t("الارتباط بين دول مختلفة في سنة واحدة، مش بين أفراد ولا بين سنين. الارتباط تزامن مش سببية: ممكن العاملين يتقاسموا نفس أسباب الفقر والتغذية من غير ما يكون واحد سبب للتاني.", "The correlation is between countries at one point in time, not between individuals or over time. It is co-movement, not causation: the two can share the same drivers of poverty and diet without one causing the other."),
   cn: t("ارتباط التقزّم بالسمنة بين الدول العشر " + fmt(r, 2) + "، " + (r > 0.3 ? "موجب: الدول اللي فيها تقزّم أعلى بتميل لسمنة أعلى كمان، وده شكل العبء المزدوج — سوء تغذية في الاتجاهين في نفس البلد." : r < -0.3 ? "سالب: الدول اللي فيها تقزّم أعلى بتميل لسمنة أقل." : "ضعيف: مفيش علاقة واضحة بين الاتنين في المجموعة دي.") + " مصر عندها " + fmt(eg ? eg.s : null, 1) + "% تقزّم و" + fmt(eg ? eg.o : null, 1) + "% سمنة، ومجموعهم " + fmt(eg ? eg.s + eg.o : null, 1) + " نقطة.", "The correlation between stunting and obesity across the ten is " + fmt(r, 2) + ", " + (r > 0.3 ? "positive: countries with more stunting also tend toward more obesity, which is the shape of a double burden, malnutrition in both directions in the same country." : r < -0.3 ? "negative: countries with more stunting tend toward less obesity." : "weak: no clear relationship between the two in this group.") + " Egypt has " + fmt(eg ? eg.s : null, 1) + "% stunting and " + fmt(eg ? eg.o : null, 1) + "% obesity, a combined " + fmt(eg ? eg.s + eg.o : null, 1) + " points."),
   ex: { what: ["هل البلدان اللي فيها تقزّم أطفال أعلى فيها سمنة بالغين أعلى كمان.", "Whether countries with more child stunting also have more adult obesity."],
         ana: ["زي ما تلاقي في نفس البيت واحد مش لاقي ياكل وواحد بياكل أكتر من حاجته: نفس البيئة بتنتج الاتنين.", "Like finding one person short of food and another eating more than they need in the same household: the same environment produces both."],
         why: ["عشان تعرف إن مشكلة التغذية مش خط واحد من النقص للزيادة، وممكن الاتنين يتواجدوا في نفس البلد.", "So you know nutrition is not a single line from shortage to excess, and both can exist in the same country."] }
  };
 },
});

ana({
 sec: "compose", inds: ["GHED_CHE_pc_US_SHA2011", "GHED_CHEGDP_SHA2011"],
 t: ["الإنفاق الصحي كبر لأنه الاقتصاد كبر، مش لأن الصحة بقت أولوية", "Health spending grew because the economy grew, not because health became a priority"],
 s: ["تفكيك نمو الإنفاق الصحي للفرد إلى جزء من نمو الاقتصاد وجزء من تغير نصيب الصحة من الناتج.", "Decomposing the growth in health spending per person into the part from economic growth and the part from a change in health's share of output."],
 run: function () {
  var c0 = latest("GHED_CHE_pc_US_SHA2011", "EGY", 2000), s0 = latest("GHED_CHEGDP_SHA2011", "EGY", 2000);
  var c1 = latest("GHED_CHE_pc_US_SHA2011", "EGY"), s1 = latest("GHED_CHEGDP_SHA2011", "EGY");
  if (!c0 || !s0 || !c1 || !s1) return { html: note(t("لا توجد بيانات كافية.", "Not enough data.")) };
  var gdp0 = c0.v / (s0.v / 100), gdp1 = c1.v / (s1.v / 100);
  var gTotal = c1.v / c0.v, gGdp = gdp1 / gdp0, gShare = s1.v / s0.v;
  return {
   html: figs([[t("إنفاق الفرد 2000", "Spending 2000"), "$" + fmt(c0.v, 1), "", fmt(s0.v, 2) + "% " + t("من الناتج", "of output")],
               [t("إنفاق الفرد " + c1.y, "Spending " + c1.y), "$" + fmt(c1.v, 1), "", fmt(s1.v, 2) + "% " + t("من الناتج", "of output")],
               [t("النمو الكلي", "Total growth"), fmt(gTotal, 2) + "×", "", t("في " + (c1.y - c0.y) + " سنة", "over " + (c1.y - c0.y) + " years")],
               [t("منه الاقتصاد", "From the economy"), fmt(gGdp, 2) + "×", "", t("ناتج الفرد الضمني", "implied output per person")],
               [t("منه نصيب الصحة", "From the health share"), fmt(gShare, 2) + "×", "", sgn((gShare - 1) * 100, 1) + "%"]]) +
    tbl([t("السنة", "Year"), t("إنفاق الفرد", "Spending per person"), t("نصيب الصحة من الناتج", "Health share of output"), t("ناتج الفرد الضمني", "Implied output per person")], [
     [String(c0.y), "$" + fmt(c0.v, 1), fmt(s0.v, 2) + "%", "$" + fmt(gdp0, 0)],
     [String(c1.y), "$" + fmt(c1.v, 1), fmt(s1.v, 2) + "%", "$" + fmt(gdp1, 0)]
    ]),
   f: "output per person = spending ÷ (share ÷ 100)\ngrowth = spending(latest) ÷ spending(2000) = " + fmt(c1.v, 1) + " ÷ " + fmt(c0.v, 1) + " = " + fmt(gTotal, 2) + "\noutput growth = " + fmt(gdp1, 0) + " ÷ " + fmt(gdp0, 0) + " = " + fmt(gGdp, 2) + "   share growth = " + fmt(s1.v, 2) + " ÷ " + fmt(s0.v, 2) + " = " + fmt(gShare, 2),
   as: t("ناتج الفرد الضمني محسوب بقسمة الإنفاق على نصيبه من الناتج، فهو مش رقم منشور ومش معدّل لتعادل القوة الشرائية. التفكيك ضربي: النمو الكلي = نمو الناتج × نمو النصيب، وده حساب حسابي دقيق مش تقدير.", "The implied output per person is computed by dividing spending by its share of output, so it is neither a published figure nor purchasing-power adjusted. The decomposition is multiplicative: total growth = output growth × share growth, which is exact arithmetic, not an estimate."),
   cn: (function () {
    var mid = Math.abs(gShare - 1) < 0.05;
    var a = "الإنفاق الصحي للفرد كبر " + fmt(gTotal, 2) + " مرة بين " + c0.y + " و" + c1.y + ". الاقتصاد كبر " + fmt(gGdp, 2) + " مرة، ونصيب الصحة من الناتج " + (gShare >= 1 ? "كبر " : "نزل ") + fmt(Math.abs(gShare), 2) + " مرة (" + sgn((gShare - 1) * 100, 1) + "%). ";
    a += mid ? "يعني النمو كله تقريباً جاي من الاقتصاد: الصحة حافظت على نفس مكانها في الموازنة الوطنية، ومكسبتش أولوية جديدة." : "النصيب نفسه اتغير، فجزء من النمو جاي من قرار تخصيص مش من الاقتصاد وحده.";
    var b = "Health spending per person grew " + fmt(gTotal, 2) + " times between " + c0.y + " and " + c1.y + ". The economy grew " + fmt(gGdp, 2) + " times and health's share of output " + (gShare >= 1 ? "grew " : "fell ") + fmt(Math.abs(gShare), 2) + " times (" + sgn((gShare - 1) * 100, 1) + "%). ";
    b += mid ? "So nearly all of the growth came from the economy: health held the same place in the national budget and did not gain a new priority." : "The share itself changed, so part of the growth came from an allocation decision and not from the economy alone.";
    return t(a, b);
   })(),
   ex: { what: ["تفكيك زيادة الإنفاق الصحي إلى جزء جاي من كبر الاقتصاد وجزء جاي من زيادة نصيب الصحة.", "Splitting the rise in health spending into the part from a bigger economy and the part from a bigger health share."],
         ana: ["زي ما مصاريفك على الأكل تزيد لأن مرتبك زاد، مش لأنك بتاكل نسبة أكبر من مرتبك.", "Like your food spending rising because your salary rose, not because you spend a larger share of it on food."],
         why: ["عشان تعرف هل الصحة بقت أولوية أكبر ولا هي بس بتكبر مع الاقتصاد، والفرق بينهم كبير في القرار.", "So you know whether health became a bigger priority or only grew with the economy, and the difference matters for decisions."] }
  };
 },
});
