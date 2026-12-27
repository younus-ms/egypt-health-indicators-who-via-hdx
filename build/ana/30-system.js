/* ============================================================================
   Section 3 — money and workforce (analyses 21–30)
   ========================================================================== */
sec("system", "النظام الصحي: الفلوس والكوادر", "The health system: money and staff");

ana({
 sec: "system", inds: ["GHED_CHE_pc_US_SHA2011"],
 t: ["الإنفاق الصحي للفرد: من كام لكام", "Health spending per person: from where to where"],
 s: ["بالدولار الأمريكي، 2000 مقابل آخر سنة، مع المضاعف.", "In US dollars, 2000 against the latest year, with the multiple."],
 run: function () {
  var c = chg("GHED_CHE_pc_US_SHA2011", "EGY", 1900, 9999);
  if (!c.ok || c.a <= 0) return { html: note(t("لا توجد بيانات كافية.", "Not enough data.")) };
  return {
   html: figs([[t("في " + c.y0, "In " + c.y0), fmt(c.a, 1), t("دولار", "US$"), ""],
               [t("في " + c.y1, "In " + c.y1), fmt(c.b, 1), t("دولار", "US$"), ""],
               [t("المضاعف", "Multiple"), nd(fmt(c.b / c.a, 1)) + "×", "", t("من قيمة البداية", "of the starting value")],
               [t("الزيادة السنوية", "Annual growth"), sgn(c.cagr * 100, 1) + "%", "", t("مركبة", "compound")]]),
   f: "multiple = " + fmt(c.b, 1) + " ÷ " + fmt(c.a, 1) + " = " + fmt(c.b / c.a, 2) + "×\nCAGR = (b ÷ a)^(1/" + c.n + ") − 1 = " + fmt(c.cagr * 100, 2) + "% per year",
   as: t("القيمة بالدولار الجاري، فجزء من الزيادة بيجي من التضخم وسعر الصرف مش من زيادة الخدمة. المقارنة عبر السنين في نفس البلد مفيدة، والمقارنة بين دول أقل موثوقية.", "The value is in current dollars, so part of the rise comes from inflation and the exchange rate rather than more service. Comparing years inside one country is useful; comparing countries is less reliable."),
   cn: t("الإنفاق الصحي للفرد زاد من " + fmt(c.a, 1) + " لـ" + fmt(c.b, 1) + " دولار بين " + c.y0 + " و" + c.y1 + "، يعني " + fmt(c.b / c.a, 1) + " مرة، بمعدل نمو " + fmt(c.cagr * 100, 1) + "% في السنة. الرقم اسمي، فمش كله زيادة حقيقية في الخدمة.",
         "Health spending per person rose from " + fmt(c.a, 1) + " to " + fmt(c.b, 1) + " dollars between " + c.y0 + " and " + c.y1 + ", or " + fmt(c.b / c.a, 1) + " times, at " + fmt(c.cagr * 100, 1) + "% a year. The figure is nominal, so not all of it is a real increase in service.")
  };
 },
 ex: { what: ["قد إيه زاد ما بيتصرف على صحة كل شخص في مصر، وبأي سرعة.",
               "How much spending on each person's health in Egypt grew, and how fast."],
       ana: ["زي مرتبك بعد 20 سنة: الرقم أكبر بكتير، بس لازم تعرف كام منه زيادة حقيقية وكام تضخم.",
             "Like your salary after 20 years: the number is much bigger, but you need to know how much is real and how much is inflation."],
       why: ["عشان ماتقارنش رقم 2000 برقم 2023 كأنهم بنفس العملة والقوة الشرائية.", "So you do not compare a 2000 figure with a 2023 figure as if they were the same money."] }
});

ana({
 sec: "system", inds: ["GHED_CHE_pc_US_SHA2011"],
 t: ["الإنفاق للفرد: موقع مصر بين العشر", "Spending per person: Egypt among the ten"],
 s: ["الترتيب في آخر سنة لكل دولة، والمسافة عن الأعلى.", "The rank at each country's latest year, and the distance to the highest."],
 run: function () {
  var rows = rankAt("GHED_CHE_pc_US_SHA2011", 9999), eg = null;
  rows.forEach(function (r) { if (r.cty === "EGY") eg = r; });
  if (!eg) return { html: note(t("لا توجد بيانات.", "No data.")) };
  return {
   html: tbl([t("الدولة", "Country"), t("دولار للفرد", "US$ per person"), t("السنة", "Year")], rows.map(function (r) {
     return [(r.cty === "EGY" ? "<b>" + esc(cname(r.cty)) + "</b>" : esc(cname(r.cty))), fmt(r.v, 1), String(r.y)];
    })) + figs([[t("مصر", "Egypt"), fmt(eg.v, 1), t("دولار", "US$"), t("المرتبة", "rank") + " " + eg.rank],
                [t("الأعلى", "Highest"), fmt(rows[0].v, 1), t("دولار", "US$"), esc(cname(rows[0].cty))],
                [t("المضاعف للوصول للأعلى", "Multiple to reach the top"), nd(fmt(rows[0].v / eg.v, 1)) + "×", "", ""]]),
   f: "multiple = highest ÷ Egypt = " + fmt(rows[0].v, 1) + " ÷ " + fmt(eg.v, 1) + " = " + fmt(rows[0].v / eg.v, 2),
   as: t("الدولار الجاري بيخلي المقارنة بين الدول متأثرة بسعر الصرف ومستوى الأسعار المحلية، ومش بيقيس القوة الشرائية.", "Current dollars make cross-country comparison sensitive to the exchange rate and local prices, and do not measure purchasing power."),
   cn: t("مصر بتنفق " + fmt(eg.v, 1) + " دولار للفرد، والمرتبة " + eg.rank + " من " + rows.length + ". أعلى دولة بتنفق " + fmt(rows[0].v, 1) + " دولار، يعني " + fmt(rows[0].v / eg.v, 1) + " مرة إنفاق مصر. الفرق ده مش بالضرورة فرق في الصحة، لكنه فرق في الموارد المتاحة للنظام.",
         "Egypt spends " + fmt(eg.v, 1) + " dollars per person, rank " + eg.rank + " of " + rows.length + ". The highest spends " + fmt(rows[0].v, 1) + ", which is " + fmt(rows[0].v / eg.v, 1) + " times Egypt. That is not necessarily a difference in health, but a difference in the resources available to the system.")
  };
 },
 ex: { what: ["مقارنة ما ينفقه كل شخص سنوياً على الصحة في مصر والدول التسع التانية.",
               "A comparison of annual health spending per person in Egypt and the other nine countries."],
       ana: ["زي ما تقارن مصروف بيت ببيت تاني: الفرق بيقول حاجة عن الموارد، ومش بيقول حاجة عن جودة التدبير.",
             "Like comparing one household's spending with another's: the gap says something about resources and nothing about how well they are managed."],
       why: ["عشان تعرف حجم المورد المتاح قبل ما تحكم على النتائج: نتائج بمورد أقل ليها قراءة تانية.", "So you know the resource available before judging results: results on fewer resources read differently."] }
});

ana({
 sec: "system", inds: ["GHED_OOPSCHE_SHA2011"],
 t: ["الدفع من الجيب: نسبة من الإنفاق الصحي", "Out of pocket: a share of health spending"],
 s: ["النسبة في 2000 وآخر سنة، والتغير بالنقاط المئوية.", "The share in 2000 and the latest year, and the change in points."],
 run: function () {
  var c = chg("GHED_OOPSCHE_SHA2011", "EGY", 1900, 9999);
  if (!c.ok) return { html: note(t("لا توجد بيانات.", "No data.")) };
  return {
   html: figs([[t("في " + c.y0, "In " + c.y0), pct(c.a), "", ""],
               [t("في " + c.y1, "In " + c.y1), pct(c.b), "", ""],
               [t("التغير", "Change"), sgn(c.d, 1), t("نقطة مئوية", "percentage points"), c.d > 0 ? t("زيادة", "increase") : t("نقص", "decrease")],
               [t("الحد التحذيري الشائع", "Common warning level"), pct(20), "", t("مرجع عام", "general reference")]]),
   f: "Δ = " + fmt(c.b, 1) + " − " + fmt(c.a, 1) + " = " + fmt(c.d, 1) + " pp\nOOP per person = " + fmt(c.b, 1) + "% × CHE per capita",
   as: t("النسبة بتقيس الحجم المالي للدفع المباشر، مش عدد الأسر اللي بتتعرض لضغط مالي ولا اللي بتفقر بسبب العلاج.", "The share measures the financial size of direct payment, not how many households face hardship or are pushed into poverty by treatment."),
   cn: t("الدفع من الجيب " + pct(c.b) + " من الإنفاق الصحي في " + c.y1 + "، بتغير " + sgn(c.d, 1) + " نقطة عن " + c.y0 + ". " + (c.b > 40 ? "النسبة عالية: أكثر من تلتين التكلفة ممكن تقع على الأسر، وده بيحوّل المرض لمخاطرة مالية." : "النسبة فوق مستوى الحماية الكاملة، ومعناها إن جزءاً كبيراً من المخاطرة المالية لسه على الأسرة."),
         "Out-of-pocket payment is " + pct(c.b) + " of health spending in " + c.y1 + ", a change of " + sgn(c.d, 1) + " points from " + c.y0 + ". " + (c.b > 40 ? "That is high: a large part of the cost can land on families, turning illness into financial risk." : "That is above the level of full protection, meaning a large part of the financial risk still sits with the household."))
  };
 },
 ex: { what: ["نسبة ما يدفعه الناس من جيبهم مباشرة من إجمالي ما يتصرف على الصحة.",
               "The share of total health spending that people pay directly from their own pocket."],
       ana: ["زي ما تدفع تمن كل حاجة كاش بدل تأمين: لو حصلت مصيبة كبيرة، الحساب كله عليك.",
             "Like paying cash for everything instead of being insured: if something big happens, the bill is yours."],
       why: ["عشان المؤشر ده هو اللي بيحدد هل العلاج بيقدر يبقى سبب فقر ولا لأ.", "Because this is the indicator that decides whether treatment can become a cause of poverty."] }
});

ana({
 sec: "system", inds: ["GHED_OOPSCHE_SHA2011", "GHED_CHE_pc_US_SHA2011"],
 t: ["كام بيدفع المصري من جيبه في السنة؟", "How much does an Egyptian pay out of pocket a year?"],
 s: ["النسبة مضروبة في الإنفاق للفرد = تقدير الدفع المباشر للفرد.", "The share multiplied by spending per person gives a per-person direct payment estimate."],
 run: function () {
  var o = latest("GHED_OOPSCHE_SHA2011", "EGY"), c = latest("GHED_CHE_pc_US_SHA2011", "EGY");
  if (!o || !c) return { html: note(t("لا توجد بيانات.", "No data.")) };
  var v = o.v / 100 * c.v;
  return {
   html: figs([[t("الإنفاق للفرد", "Spending per person"), fmt(c.v, 1), t("دولار", "US$"), nd(String(c.y))],
               [t("نسبة الجيب", "Out-of-pocket share"), pct(o.v), "", nd(String(o.y))],
               [t("الدفع المباشر للفرد", "Direct payment per person"), fmt(v, 1), t("دولار", "US$"), t("محسوب", "computed")],
               [t("في السنة بالجنيه (تقديري)", "Per year in EGP (indicative)"), nd(fmt(v * 50, 0)), t("جنيه", "EGP"), t("بسعر 50", "at 50 per US$")]]),
   f: "OOP per person = " + fmt(o.v, 1) + "% × " + fmt(c.v, 1) + " = " + fmt(v, 1) + " US$ per year",
   as: t("الرقم محسوب من مؤشرين مختلفي السنة، ومش بيقول توزيع الدفع بين الأسر: أسرة واحدة ممكن تدفع أضعاف المتوسط. التحويل للجنيه بسعر افتراضي 50 للتوضيح فقط، مش سعر صرف رسمي.", "Computed from two indicators of different years, and it says nothing about how payment is spread across households: one family may pay many times the average. The pound conversion uses an assumed 50 for illustration only, not an official rate."),
   cn: t("المتوسط المحسوب للدفع المباشر " + fmt(v, 1) + " دولار للفرد في السنة. المتوسط ده بيخفي التوزيع: الأسر اللي عندها مرض مزمن أو عملية بتدفع أضعاف الرقم، وده اللي بيسبب الفقر العلاجي.",
         "The computed average direct payment is " + fmt(v, 1) + " dollars per person per year. That average hides the distribution: households with a chronic illness or an operation pay multiples of it, and that is what produces medical impoverishment.")
  };
 },
 ex: { what: ["تقدير بسيط لكم يدفعه الفرد في السنة من جيبه للعلاج، محسوب من مؤشرين.",
               "A simple estimate of what one person pays for care from their own pocket in a year, computed from two indicators."],
       ana: ["زي ما تضرب نسبة البقشيش في فاتورة المطعم: الناتج تقريبي، ومش بيقول كل واحد دفع كام.",
             "Like applying a tip percentage to a restaurant bill: the result is approximate and does not say what each person paid."],
       why: ["عشان تحوّل نسبة مجردة لرقم ملموس، وتعرف إن المتوسط مش قصة كل أسرة.", "So an abstract share becomes a concrete amount, and you know the average is not every household's story."] }
});

ana({
 sec: "system", inds: ["GHED_GGHE-DCHE_SHA2011"],
 t: ["نصيب الحكومة من الإنفاق الصحي", "The government's share of health spending"],
 s: ["النسبة في 2000 وآخر سنة، والتغير.", "The share in 2000 and the latest year, and the change."],
 run: function () {
  var c = chg("GHED_GGHE-DCHE_SHA2011", "EGY", 1900, 9999), r = rankOf("GHED_GGHE-DCHE_SHA2011", "EGY", 9999);
  if (!c.ok) return { html: note(t("لا توجد بيانات.", "No data.")) };
  return {
   html: figs([[t("في " + c.y0, "In " + c.y0), pct(c.a), "", ""],
               [t("في " + c.y1, "In " + c.y1), pct(c.b), "", ""],
               [t("التغير", "Change"), sgn(c.d, 1), t("نقطة مئوية", "percentage points"), ""],
               [t("المرتبة", "Rank"), r ? nd(String(r.rank)) : "—", t("من", "of"), nd(String(rankAt("GHED_GGHE-DCHE_SHA2011", 9999).length))]]),
   f: "Δ = " + fmt(c.b, 1) + " − " + fmt(c.a, 1) + " = " + fmt(c.d, 1) + " pp",
   as: t("النسبة للحكومة العامة (مركزي + محلي + تأمين حكومي)، ومش بتشمل القطاع الخاص ولا التأمين الخاص.", "The share covers general government (central, local and public insurance) and excludes the private sector and private insurance."),
   cn: t("نصيب الحكومة " + pct(c.b) + " في " + c.y1 + "، بتغير " + sgn(c.d, 1) + " نقطة عن " + c.y0 + ". " + (c.d < 0 ? "التراجع معناه إن الأسرة والقطاع الخاص بقوا بيتحملوا جزء أكبر من الفاتورة." : "الزيادة معناه إن المخاطرة المالية بتنتقل تدريجياً من الأسرة للحكومة."),
         "The government share is " + pct(c.b) + " in " + c.y1 + ", a change of " + sgn(c.d, 1) + " points from " + c.y0 + ". " + (c.d < 0 ? "The decline means households and the private sector carry a larger part of the bill." : "The rise means financial risk is shifting gradually from households to government."))
  };
 },
 ex: { what: ["قد إيه من فاتورة الصحة بتتدفع من الموازنة الحكومية مش من جيب المواطن.",
               "How much of the health bill is paid from the public budget rather than the citizen's pocket."],
       ana: ["زي مدرسة: لو المصاريف بتتدفع من الحكومة النسبة كبيرة، ولو كل طالب بيدفع من جيبه النسبة صغيرة — والمدرسة نفسها.",
             "Like a school: if fees are paid publicly the share is large; if each pupil pays, the share is small, and it is the same school."],
       why: ["عشان النسبة دي هي المؤشر على اتجاه النظام: ناحية حماية أكبر ولا تحميل أكبر على الأسرة.", "Because this share shows the system's direction: towards more protection or more load on the household."] }
});

ana({
 sec: "system", inds: ["GHED_CHEGDP_SHA2011"],
 t: ["الصحة كنسبة من الاقتصاد", "Health as a share of the economy"],
 s: ["الإنفاق الصحي الجاري كنسبة من الناتج المحلي الإجمالي.", "Current health spending as a share of GDP."],
 run: function () {
  var c = chg("GHED_CHEGDP_SHA2011", "EGY", 1900, 9999);
  if (!c.ok) return { html: note(t("لا توجد بيانات.", "No data.")) };
  return {
   html: figs([[t("في " + c.y0, "In " + c.y0), pct(c.a), "", ""],
               [t("في " + c.y1, "In " + c.y1), pct(c.b), "", ""],
               [t("التغير", "Change"), sgn(c.d, 1), t("نقطة مئوية", "percentage points"), ""],
               [t("أقصى قيمة في السلسلة", "Series maximum"), pct(Math.max.apply(null, years("GHED_CHEGDP_SHA2011", "EGY").map(function (y) { return val("GHED_CHEGDP_SHA2011", "EGY", y); }))), "", ""]]),
   f: "Δ = " + fmt(c.b, 1) + " − " + fmt(c.a, 1) + " = " + fmt(c.d, 1) + " pp",
   as: t("النسبة بتتحرك مع نمو الاقتصاد نفسه: لو الناتج نزل، النسبة تطلع من غير زيادة في الإنفاق الصحي.", "The share moves with economic growth itself: if GDP falls, the share rises without any increase in health spending."),
   cn: t("الإنفاق الصحي " + pct(c.b) + " من الناتج في " + c.y1 + " مقابل " + pct(c.a) + " في " + c.y0 + ". التغير " + sgn(c.d, 1) + " نقطة. النسبة دي لازم تتقرأ مع الإنفاق للفرد، لأن الاتنين بيتحركوا لأسباب مختلفة.",
         "Health spending is " + pct(c.b) + " of GDP in " + c.y1 + " against " + pct(c.a) + " in " + c.y0 + ", a change of " + sgn(c.d, 1) + " points. It has to be read together with spending per person, because the two move for different reasons.")
  };
 },
 ex: { what: ["قد إيه البلد بيحط من ثروته في الصحة، مقارنة بحجم الاقتصاد.",
               "How much of the country's output goes to health, relative to the size of the economy."],
       ana: ["زي نسبة إيجار الشقة من مرتبك: لو النسبة زادت، ممكن تكون الزيادة في الإيجار أو نقص في المرتب.",
             "Like rent as a share of your salary: a rise can be the rent going up or the salary coming down."],
       why: ["عشان ماتفسّرش النسبة على إنها زيادة إنفاق من غير ما تشوف الإنفاق نفسه.", "So you do not read the share as more spending without checking the spending itself."] }
});

ana({
 sec: "system", inds: ["HWF_0001"],
 t: ["الأطباء لكل 10 آلاف نسمة", "Medical doctors per 10,000 people"],
 s: ["آخر قيمة منشورة، عدد السنوات المتاحة، والترتيب بين العشر.", "The latest published value, the number of years available, and the rank among the ten."],
 run: function () {
  var L = latest("HWF_0001", "EGY"), cv = coverage("HWF_0001", "EGY"), r = rankOf("HWF_0001", "EGY", 9999);
  if (!L) return { html: note(t("لا توجد بيانات.", "No data.")) };
  return {
   html: figs([[t("آخر قيمة", "Latest value"), fmt(L.v, 1), t("لكل 10 آلاف", "per 10,000"), nd(String(L.y))],
               [t("سنوات متاحة", "Years available"), nd(String(cv.n)), t("سنة", "years"), nd(cv.y0 + "–" + cv.y1)],
               [t("سنوات ناقصة", "Missing years"), nd(String(cv.missing.length)), "", ""],
               [t("المرتبة", "Rank"), r ? nd(String(r.rank)) : "—", t("من", "of"), nd(String(rankAt("HWF_0001", 9999).length))]]),
   f: "value = doctors per 10,000 population, latest published year " + L.y + "\ncoverage = " + cv.n + " published years between " + cv.y0 + " and " + cv.y1,
   as: t("الرقم بيقيس التوفر الوطني، مش التوزيع على المحافظات ولا جودة العمل. السلسلة فيها " + cv.missing.length + " سنة ناقصة، فالاتجاه بيتقرأ بحذر.", "The figure measures national supply, not distribution across governorates or quality of work. The series has " + cv.missing.length + " missing years, so the trend must be read with care."),
   cn: t("مصر عندها " + fmt(L.v, 1) + " طبيب لكل 10 آلاف نسمة في " + L.y + "، والمرتبة " + (r ? r.rank : "—") + " من " + rankAt("HWF_0001", 9999).length + ". السلسلة فيها " + cv.missing.length + " سنة بلا رقم بين " + cv.y0 + " و" + cv.y1 + "، فأي كلام عن «اتجاه» لازم يذكر ده.",
         "Egypt has " + fmt(L.v, 1) + " doctors per 10,000 people in " + L.y + ", rank " + (r ? r.rank : "—") + " of " + rankAt("HWF_0001", 9999).length + ". The series has " + cv.missing.length + " years with no number between " + cv.y0 + " and " + cv.y1 + ", so any claim about a trend has to say so.")
  };
 },
 ex: { what: ["عدد الأطباء لكل 10 آلاف نسمة، وآخر سنة منشورة، وجودة السلسلة نفسها.",
               "The number of doctors per 10,000 people, the latest published year, and the quality of the series itself."],
       ana: ["زي عدد المدرسين في مدرسة: بيقول حجم الكادر، ومش بيقول مستوى التدريس ولا كام فصل لكل مدرس.",
             "Like the number of teachers in a school: it says the size of the staff, not the teaching quality or class loads."],
       why: ["عشان تفرّق بين نقص الكوادر ونقص توزيعها، وتعرف إن السلسلة نفسها فيها فراغات.", "So you separate a shortage of staff from a shortage of distribution, and you know the series itself has holes."] }
});

ana({
 sec: "system", inds: ["HWF_0006", "HWF_0001"],
 t: ["التمريض مقابل الأطباء", "Nursing against doctors"],
 s: ["نسبة هيئة التمريض والقبالة للأطباء، آخر سنة متاحة للاثنين.", "The ratio of nursing and midwifery personnel to doctors, at the latest year available for both."],
 run: function () {
  var n = latest("HWF_0006", "EGY"), d = latest("HWF_0001", "EGY");
  if (!n || !d) return { html: note(t("لا توجد بيانات.", "No data.")) };
  var ratio = n.v / d.v;
  return {
   html: figs([[t("تمريض وقبالة", "Nursing and midwifery"), fmt(n.v, 1), t("لكل 10 آلاف", "per 10,000"), nd(String(n.y))],
               [t("أطباء", "Doctors"), fmt(d.v, 1), t("لكل 10 آلاف", "per 10,000"), nd(String(d.y))],
               [t("النسبة", "Ratio"), nd(fmt(ratio, 2)), t("ممرض لكل طبيب", "nurses per doctor"), ""],
               [t("الفرق الزمني", "Year difference"), nd(String(Math.abs(n.y - d.y))), t("سنة", "years"), ""]]),
   f: "ratio = " + fmt(n.v, 1) + " ÷ " + fmt(d.v, 1) + " = " + fmt(ratio, 2) + " nurses per doctor",
   as: t("الرقمين ممكن يكونوا من سنتين مختلفتين، والنسبة بتوصف الهيكل مش الأداء. في أنظمة كتير النسبة دي أقل من 2، وفي أنظمة رعاية أولية قوية بتعدي 3.", "The two values can be from different years, and the ratio describes structure, not performance. Many systems run below 2, while strong primary-care systems exceed 3."),
   cn: t("في مصر " + fmt(ratio, 2) + " ممرض لكل طبيب في أحدث سنة متاحة. النسبة دي بتقول إن النظام معتمد على الأطباء أكتر من التمريض، وده بيرفع التكلفة وبيقلل وقت الطبيب للمريض.",
         "Egypt has " + fmt(ratio, 2) + " nurses per doctor in the latest available year. That ratio says the system leans on doctors more than on nurses, which raises cost and cuts the doctor's time with each patient.")
  };
 },
 ex: { what: ["كام ممرض وممرضة لكل طبيب، وده بيقول إيه عن شكل النظام الصحي.",
               "How many nurses there are per doctor, and what that says about the shape of the health system."],
       ana: ["زي فريق مطبخ فيه 5 طباخين ومساعد واحد: الشغل هيتعطل عند المساعد، مش عند الطباخين.",
             "Like a kitchen with five cooks and one assistant: the bottleneck is the assistant, not the cooks."],
       why: ["عشان تعرف إن زيادة الأطباء لوحدها مش بالضرورة تحسن الخدمة لو التمريض ناقص.", "So you know that more doctors alone may not improve care if nursing is short."] }
});

ana({
 sec: "system", inds: ["WHS6_102"],
 t: ["أسرّة المستشفيات: الطاقة الاستيعابية", "Hospital beds: inpatient capacity"],
 s: ["آخر قيمة، والتغير منذ 2000، والترتيب.", "The latest value, the change since 2000, and the rank."],
 run: function () {
  var L = latest("WHS6_102", "EGY"), c = chg("WHS6_102", "EGY", 2000, 9999), r = rankOf("WHS6_102", "EGY", 9999);
  if (!L) return { html: note(t("لا توجد بيانات.", "No data.")) };
  return {
   html: figs([[t("آخر قيمة", "Latest value"), fmt(L.v, 1), t("لكل 10 آلاف", "per 10,000"), nd(String(L.y))],
               [t("في " + (c.ok ? c.y0 : "2000"), "In " + (c.ok ? c.y0 : "2000")), c.ok ? fmt(c.a, 1) : "—", t("لكل 10 آلاف", "per 10,000"), ""],
               [t("التغير", "Change"), c.ok ? sgn(c.d, 1) : "—", t("لكل 10 آلاف", "per 10,000"), ""],
               [t("المرتبة", "Rank"), r ? nd(String(r.rank)) : "—", t("من", "of"), nd(String(rankAt("WHS6_102", 9999).length))]]),
   f: "Δ = " + (c.ok ? fmt(c.b, 1) + " − " + fmt(c.a, 1) + " = " + fmt(c.d, 1) : "n/a"),
   as: t("السرير بيقيس الطاقة الاستيعابية، ومش بيقيس كفاءة الاستخدام ولا جودة العلاج ولا طول الإقامة.", "A bed measures capacity, not how efficiently it is used, the quality of care, or length of stay."),
   cn: t("أسرّة المستشفيات " + fmt(L.v, 1) + " لكل 10 آلاف نسمة في " + L.y + (c.ok ? "، بتغير " + sgn(c.d, 1) + " عن " + c.y0 : "") + ". الطاقة الاستيعابية لوحدها مش كافية: مستشفى بأسرّة كتير وبدون كوادر مش مستشفى.",
         "Hospital beds stand at " + fmt(L.v, 1) + " per 10,000 in " + L.y + (c.ok ? ", a change of " + sgn(c.d, 1) + " from " + c.y0 : "") + ". Capacity alone is not enough: a hospital with many beds and no staff is not a hospital.")
  };
 },
 ex: { what: ["عدد أسرّة المستشفيات لكل 10 آلاف نسمة، وهل زادت ولا قلت.",
               "The number of hospital beds per 10,000 people, and whether it rose or fell."],
       ana: ["زي عدد الكراسي في قاعة: كراسي كتير وقاعة فاضية مش مشكلة، وكراسي قليلة وحدث كبير زحمة.",
             "Like seats in a hall: many seats and an empty hall is fine; few seats and a big event is a crowd."],
       why: ["عشان تقرأ الطاقة الاستيعابية مع الكوادر والإنفاق، مش لوحدها.", "So you read capacity together with staff and spending, not alone."] }
});

ana({
 sec: "system", inds: ["GHED_CHE_pc_US_SHA2011", "GHED_OOPSCHE_SHA2011", "GHED_GGHE-DCHE_SHA2011"],
 t: ["صورة تمويل الصحة في ثلاث أرقام", "Health financing in three numbers"],
 s: ["الإنفاق للفرد، نسبة الجيب، ونصيب الحكومة، آخر سنة.", "Spending per person, the out-of-pocket share, and the government share, latest year."],
 run: function () {
  var c = latest("GHED_CHE_pc_US_SHA2011", "EGY"), o = latest("GHED_OOPSCHE_SHA2011", "EGY"), g = latest("GHED_GGHE-DCHE_SHA2011", "EGY");
  if (!c || !o || !g) return { html: note(t("لا توجد بيانات.", "No data.")) };
  var rest = 100 - o.v - g.v;
  return {
   html: figs([[t("الإنفاق للفرد", "Spending per person"), fmt(c.v, 1), t("دولار", "US$"), nd(String(c.y))],
               [t("من الجيب", "Out of pocket"), pct(o.v), "", ""],
               [t("حكومي", "Government"), pct(g.v), "", ""],
               [t("تأمين خاص وغيره", "Private insurance and other"), pct(rest), "", t("الباقي", "the remainder")]]) +
     note(t("النسب الثلاثة المفروض تجمع 100% لو نفس السنة ونفس التعريف. الفرق هنا " + fmt(rest, 1) + " نقطة، وهو التأمين الخاص والمساعدات الخارجية وغيرها.", "The three shares should sum to 100% for the same year and definition. The remainder here is " + fmt(rest, 1) + " points, which is private insurance, external aid and other sources.")),
   f: "100% = out-of-pocket " + fmt(o.v, 1) + "% + government " + fmt(g.v, 1) + "% + other " + fmt(rest, 1) + "%",
   as: t("السنين ممكن تختلف سنة واحدة بين المؤشرات؛ الحساب تقريبي بغرض وصف الهيكل.", "The years can differ by one; the arithmetic is approximate and meant to describe structure."),
   cn: t("من كل 100 جنيه بتتصرف على الصحة، " + fmt(o.v, 0) + " بتتدفع من جيوب الناس، " + fmt(g.v, 0) + " من الحكومة، و" + fmt(rest, 0) + " من مصادر تانية. الترتيب ده هو اللي بيحدد مين بيحمل المخاطرة.",
         "Of every 100 spent on health, " + fmt(o.v, 0) + " comes from people's pockets, " + fmt(g.v, 0) + " from government and " + fmt(rest, 0) + " from other sources. That split decides who carries the risk.")
  };
 },
 ex: { what: ["تقسيم فاتورة الصحة بين الأسرة والحكومة والمصادر التانية.",
               "The split of the health bill between households, government and other sources."],
       ana: ["زي تقسيم فاتورة عشاء بين الأصدقاء: النسبة بتقول مين دفع أكتر، والفاتورة نفسها بتقول الأكل كان إيه.",
             "Like splitting a dinner bill among friends: the shares say who paid more, the bill says what was eaten."],
       why: ["عشان تعرف هيكل التمويل في لمحة، وتشوف حجم المخاطرة على الأسرة.", "So you see the financing structure at a glance and the size of household risk."] }
});
