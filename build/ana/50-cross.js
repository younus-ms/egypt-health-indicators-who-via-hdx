/* ============================================================================
   Section 5 — across indicators, and forward (analyses 44–52)
   ========================================================================== */
sec("cross", "عبر المؤشرات وإلى الأمام", "Across indicators and forward");

function dirRank(code, cty) {
  var i = IND[code];
  var rows = rankAt(code, 9999, i.direction === "down" ? "asc" : "desc");
  for (var k = 0; k < rows.length; k++) if (rows[k].cty === cty) return { rank: rows[k].rank, n: rows.length, v: rows[k].v, y: rows[k].y };
  return null;
}

ana({
 sec: "cross", inds: [],
 t: ["بطاقة أداء مصر على الـ32 مؤشراً", "Egypt's scorecard across the 32 indicators"],
 s: ["ترتيب مصر بين الدول العشر على كل مؤشر، بعد توحيد اتجاه «الأفضل».", "Egypt's rank among the ten on every indicator, after making “better” mean the same thing."],
 run: function () {
  var out = [], better = 0, worse = 0, mid = 0;
  CODES.forEach(function (code) {
   var r = dirRank(code, "EGY");
   if (!r) return;
   if (r.rank <= 3) better++; else if (r.rank >= r.n - 2) worse++; else mid++;
   out.push([esc(iname(code)), nd(String(r.rank)) + " / " + r.n, nd(fmt(r.v, IND[code].dec)), String(r.y),
     r.rank <= 3 ? '<span class="badge">' + t("الأفضل", "top") + "</span>" : r.rank >= r.n - 2 ? '<span class="badge missing">' + t("الأضعف", "bottom") + "</span>" : ""]);
  });
  return {
   html: figs([[t("ضمن أفضل 3", "In the top 3"), nd(String(better)), t("مؤشر", "indicators"), ""],
               [t("في المنتصف", "In the middle"), nd(String(mid)), t("مؤشر", "indicators"), ""],
               [t("ضمن آخر 3", "In the bottom 3"), nd(String(worse)), t("مؤشر", "indicators"), ""],
               [t("المجموع", "Total"), nd(String(out.length)), t("مؤشر", "indicators"), ""]]) +
     tbl([t("المؤشر", "Indicator"), t("الترتيب", "Rank"), t("القيمة", "Value"), t("السنة", "Year"), t("الموقع", "Position")], out),
   f: "rank is direction-adjusted: for indicators where higher is worse, the ranking is ascending\ncounts: top3 = " + better + ", middle = " + mid + ", bottom3 = " + worse,
   as: t("الترتيب على الدول العشر فقط (مصر + 5 أقران + 4 جيران)، مش على العالم. المؤشرات اللي فيها قيم ناقصة لدول تانية بتترتب على المتاح.", "The ranking covers only the ten countries (Egypt, five peers, four neighbours), not the world. Indicators with missing values for other countries rank on what is available."),
   cn: t("مصر في أفضل 3 في " + better + " مؤشراً، وفي آخر 3 في " + worse + "، وفي المنتصف في " + mid + ". الصورة مش متسقة: تفوق في بعض المؤشرات وتأخر في غيرها، وده أدق من وصف عام زي «صحة ضعيفة» أو «تحسن شامل».",
         "Egypt sits in the top three on " + better + " indicators, in the bottom three on " + worse + ", and in the middle on " + mid + ". The picture is not uniform: strength in some indicators and weakness in others, which is more accurate than a general label such as poor health or across-the-board improvement.")
  };
 },
 ex: { what: ["ملخص واحد لموقع مصر في 32 مؤشراً، بتحويل كل المؤشرات لاتجاه واحد «الأعلى فيه أفضل».",
               "One summary of Egypt's position across 32 indicators, converting every indicator to a single direction where higher means better."],
       ana: ["زي كشف درجات: مش المهم مجموع الدرجات، المهم تعرف في أنهي مواد قوي وفي أنهي مواد ضعيف.",
             "Like a school report: the total matters less than knowing which subjects are strong and which are weak."],
       why: ["عشان الأولويات تبان: دولة في آخر 3 في مؤشر معين دي إشارة أوضح من متوسط عام.", "So priorities become visible: being in the bottom three on a given indicator is a clearer signal than a general average."] }
});

ana({
 sec: "cross", inds: [],
 t: ["مين اتحسن ومين اتأخر منذ 2000؟", "What improved and what slipped since 2000?"],
 s: ["تغير كل مؤشر بين 2000 وآخر سنة، بعد توحيد اتجاه «الأفضل».", "The change in every indicator between 2000 and the latest year, after unifying what “better” means."],
 run: function () {
  var imp = [], wor = [], flat = [];
  CODES.forEach(function (code) {
   var i = IND[code], c = chg(code, "EGY", 2000, 9999);
   if (!c.ok || c.a === 0) return;
   var pctChange = (c.b - c.a) / Math.abs(c.a) * 100;
   var good = i.direction === "down" ? -pctChange : pctChange;
   var row = [esc(iname(code)), nd(fmt(c.a, i.dec)), nd(fmt(c.b, i.dec)), sgn(pctChange, 1) + "%", c.y0 + "→" + c.y1];
   if (Math.abs(pctChange) < 1) flat.push(row); else if (good > 0) imp.push(row); else wor.push(row);
  });
  return {
   html: figs([[t("اتحسن", "Improved"), nd(String(imp.length)), t("مؤشر", "indicators"), ""],
               [t("اتأخر", "Slipped"), nd(String(wor.length)), t("مؤشر", "indicators"), ""],
               [t("تقريباً ثابت", "Broadly flat"), nd(String(flat.length)), t("مؤشر", "indicators"), t("أقل من 1%", "under 1%")]]) +
     tbl([t("المؤشر", "Indicator"), t("2000", "2000"), t("آخر سنة", "Latest"), t("التغير", "Change"), t("الفترة", "Period")], imp.concat(wor, flat)),
   f: "change% = (latest − 2000) ÷ |2000| × 100\n“good” = +change% when higher is better, −change% when higher is worse",
   as: t("المقارنة بنقطة 2000 ثابتة لكل المؤشرات، لكن بعض المؤشرات بتبدأ بعد 2000 أو تنتهي قبله، فالفترة الفعلية مكتوبة لكل صف.", "All indicators are compared to a fixed 2000 baseline, but some start after 2000 or end before it, so each row states its actual period."),
   cn: t("من " + (imp.length + wor.length + flat.length) + " مؤشراً، " + imp.length + " اتحسنوا، " + wor.length + " اتأخروا، و" + flat.length + " تقريباً ثابتين. الاتجاه العام مش واحد، والقرار لازم يبص على اللي اتأخر بالاسم مش على الصورة الكلية.",
         "Of " + (imp.length + wor.length + flat.length) + " indicators, " + imp.length + " improved, " + wor.length + " slipped and " + flat.length + " stayed broadly flat. The direction is not uniform, and decisions should look at what slipped by name rather than at the overall picture.")
  };
 },
 ex: { what: ["قائمة بالمؤشرات اللي اتحسنت والمؤشرات اللي اتأخرت من 2000، مع نسبة التغير.",
               "A list of the indicators that improved and those that slipped since 2000, with the percentage change."],
       ana: ["زي تقرير صيانة لعربية: قائمة بالحاجات اللي اتصلحت والحاجات اللي لسه محتاجة شغل.",
             "Like a car service report: a list of what was fixed and what still needs work."],
       why: ["عشان تعرف فين التقدم حقيقي وفين الاتجاه عكس المطلوب، بدل جملة عامة.", "So you know where progress is real and where the direction is wrong, instead of a general sentence."] }
});

ana({
 sec: "cross", inds: ["GHED_CHE_pc_US_SHA2011", "WHOSIS_000001"],
 t: ["الإنفاق والعمر: هل الفلوس بتشتري سنين؟", "Spending and lifespan: does money buy years?"],
 s: ["ارتباط بين الإنفاق الصحي للفرد والعمر المتوقع في الدول العشر.", "The correlation between health spending per person and life expectancy across the ten countries."],
 run: function () {
  var pairs = [];
  CTC.forEach(function (c) {
   var a = latest("GHED_CHE_pc_US_SHA2011", c), b = latest("WHOSIS_000001", c);
   if (a && b) pairs.push([a.v, b.v]);
  });
  var r = pearson(pairs);
  if (r === null) return { html: note(t("لا توجد بيانات كافية.", "Not enough data.")) };
  return {
   html: figs([[t("عدد الدول", "Countries"), nd(String(pairs.length)), "", ""],
               [t("الارتباط", "Correlation r"), nd(fmt(r, 2)), "", ""],
               [t("القوة", "Strength"), Math.abs(r) > 0.7 ? t("قوية", "strong") : Math.abs(r) > 0.4 ? t("متوسطة", "moderate") : t("ضعيفة", "weak"), "", ""]]),
   f: "r = " + fmt(r, 2) + " between CHE per capita and life expectancy over " + pairs.length + " countries",
   as: t("10 دول بس، والإنفاق بالدولار الجاري بيتأثر بسعر الصرف. الارتباط بين مستوى الإنفاق والنتيجة مش بيقول إن الزيادة في الإنفاق هي اللي بتجيب السنين.", "Only 10 countries, and spending in current dollars is sensitive to the exchange rate. A correlation between spending level and outcome does not show that more spending produces the years."),
   cn: t("الارتباط " + fmt(r, 2) + " بين الإنفاق للفرد والعمر المتوقع. " + (r > 0.5 ? "العلاقة قوية، وده متسق مع إن الموارد بتساعد، لكن فيه دول بتنفق أقل وبتحقق عمر أعلى، وده بيقول إن كفاءة الإنفاق مش أقل أهمية من حجمه." : "العلاقة مش قوية في المجموعة دي، وده بيقول إن حجم الإنفاق مش العامل الوحيد."),
         "The correlation is " + fmt(r, 2) + " between spending per person and life expectancy. " + (r > 0.5 ? "The relation is strong, consistent with resources helping, but some countries spend less and achieve more years, which says efficiency matters as much as size." : "The relation is not strong in this group, which says the size of spending is not the only factor."))
  };
 },
 ex: { what: ["هل الدول اللي بتنفق أكتر على الصحة لكل شخص عندها عمر متوقع أعلى؟",
               "Do countries that spend more per person on health have higher life expectancy?"],
       ana: ["زي ملاحظة إن البيوت اللي فيها تكييف فاتورتها أعلى في الصيف: الاتنين مرتبطين، بس التكييف مش سبب الفاتورة لوحده.",
             "Like noticing that homes with air conditioning have higher summer bills: the two are linked, but the air conditioner is not the whole cause of the bill."],
       why: ["عشان ماتفترضش إن زيادة الإنفاق لوحدها هتجيب نتائج: الكفاءة والتوزيع بيفرقوا.", "So you do not assume that more spending alone delivers results: efficiency and distribution matter."] }
});

ana({
 sec: "cross", inds: ["HWF_0001", "MDG_0000000007"],
 t: ["الأطباء ووفيات الأطفال", "Doctors and child mortality"],
 s: ["ارتباط بين الأطباء لكل 10 آلاف ووفيات الأطفال في الدول العشر.", "The correlation between doctors per 10,000 and child mortality across the ten countries."],
 run: function () {
  var pairs = [];
  CTC.forEach(function (c) {
   var a = latest("HWF_0001", c), b = latest("MDG_0000000007", c);
   if (a && b) pairs.push([a.v, b.v]);
  });
  var r = pearson(pairs);
  if (r === null) return { html: note(t("لا توجد بيانات كافية.", "Not enough data.")) };
  return {
   html: figs([[t("عدد الدول", "Countries"), nd(String(pairs.length)), "", ""],
               [t("الارتباط", "Correlation r"), nd(fmt(r, 2)), "", ""],
               [t("الاتجاه", "Direction"), r < 0 ? t("عكسي", "negative") : t("طردي", "positive"), "", ""]]),
   f: "r = " + fmt(r, 2) + " over " + pairs.length + " countries (doctors per 10,000 against under-five deaths per 1,000)",
   as: t("وفيات الأطفال بتتحسن بالتطعيم والمياه والتغذية والرعاية الأولية، والأطباء جزء واحد من المنظومة. كمان سنة مؤشر الأطباء متأخرة (2021) عن سنة وفيات الأطفال (2024).", "Child mortality improves through vaccination, water, nutrition and primary care, and doctors are one part of that system. The doctors indicator also lags (2021) behind child mortality (2024)."),
   cn: t("الارتباط " + fmt(r, 2) + ". " + (r < 0 ? "عكسي: الدول اللي فيها أطباء أكتر بتميل لوفيات أطفال أقل، وده متوقع لكنه مش دليل إن زيادة الأطباء لوحدها بتنقص الوفيات." : "مش عكسي في المجموعة دي، وده بيأكد إن عدد الأطباء لوحده مش بيحكي القصة."),
         "The correlation is " + fmt(r, 2) + ". " + (r < 0 ? "Negative: countries with more doctors tend to have lower child mortality, which is expected but is not proof that more doctors alone reduce deaths." : "Not negative in this group, which confirms that the number of doctors alone does not tell the story."))
  };
 },
 ex: { what: ["هل الدول اللي فيها أطباء أكتر لكل شخص عندها وفيات أطفال أقل؟",
               "Do countries with more doctors per person have lower child mortality?"],
       ana: ["زي ملاحظة إن المدارس اللي فيها مدرسين أكتر نتيجة طلبتها أعلى: المدرسين جزء من منظومة، مش العامل الوحيد.",
             "Like noticing that schools with more teachers get better results: teachers are part of a system, not the only factor."],
       why: ["عشان ماتبنيش قرار بتعيين أطباء بس وتتوقع نتيجة في وفيات الأطفال من غير تطعيم ومياه وتغذية.", "So you do not decide to hire doctors alone and expect child mortality to fall without vaccination, water and nutrition."] }
});

ana({
 sec: "cross", inds: ["WHOSIS_000001"],
 t: ["إسقاط العمر المتوقع لسنة 2040", "Projecting life expectancy to 2040"],
 s: ["بمعدل التحسن التاريخي من 2000 لآخر سنة، بمعادلة جمعية ظاهرة.", "At the historical pace since 2000, with the additive formula shown."],
 run: function () {
  var c = chg("WHOSIS_000001", "EGY", 2000, 9999), L = latest("WHOSIS_000001", "EGY");
  if (!c.ok || !L) return { html: note(t("لا توجد بيانات.", "No data.")) };
  var g = c.d / c.n, hz = 2040, v = L.v + g * (hz - L.y);
  return {
   html: figs([[t("الأساس", "Base"), fmt(L.v, 1), t("سنة", "years"), nd(String(L.y))],
               [t("المعدل", "Rate"), fmt(g, 3), t("سنة/سنة", "years/year"), nd(c.y0 + "→" + c.y1)],
               [t("إسقاط 2040", "2040 projection"), fmt(v, 1), t("سنة", "years"), t("محسوب", "computed")],
               [t("الفرق", "Change"), sgn(v - L.v, 1), t("سنة", "years"), ""]]),
   f: "g = (" + fmt(c.b, 1) + " − " + fmt(c.a, 1) + ") ÷ " + c.n + " = " + fmt(g, 4) + " years/year\nvalue(2040) = " + fmt(L.v, 1) + " + " + fmt(g, 4) + " × (" + hz + " − " + L.y + ") = " + fmt(v, 2),
   as: t("المعدل ثابت، ومفيش أوبئة أو حروب، ومفيش تغيير في طريقة التقدير. ده حساب مش تنبؤ، ومش رقم منشور من المنظمة.", "The rate is held constant, with no epidemics, wars or changes in the estimation method. This is arithmetic, not a forecast, and not a published WHO number."),
   cn: t("لو استمر التحسن بنفس معدل " + c.y0 + "–" + c.y1 + "، متوسط العمر المتوقع في 2040 يبقى حوالي " + fmt(v, 1) + " سنة، بزيادة " + fmt(v - L.v, 1) + " سنة عن آخر رقم. ده مش وعد، ده امتداد خط مستقيم.",
         "If improvement continues at the " + c.y0 + "–" + c.y1 + " pace, life expectancy in 2040 would be about " + fmt(v, 1) + " years, " + fmt(v - L.v, 1) + " above the latest figure. That is not a promise, it is a straight line extended.")
  };
 },
 ex: { what: ["حساب بسيط لمتوسط العمر المتوقع في 2040 لو استمر نفس معدل التحسن.",
               "A simple calculation of life expectancy in 2040 if the same pace of improvement continues."],
       ana: ["زي ما تحسب طول ابنك في 18 سنة لو كبر بنفس المعدل: رقم مفيد للتخطيط، مش حقيقة مؤكدة.",
             "Like working out your child's height at 18 if they grow at the same rate: useful for planning, not a certainty."],
       why: ["عشان التخطيط طويل المدى محتاج رقم، وده رقم شفاف بمعادلته مش صندوق أسود.", "Because long-term planning needs a number, and this is a transparent one with its formula, not a black box."] }
});

ana({
 sec: "cross", inds: ["MDG_0000000007"],
 t: ["إسقاط وفيات الأطفال لسنة 2040", "Projecting child mortality to 2040"],
 s: ["بمعدل النزول التاريخي، بمعادلة مركبة ظاهرة.", "At the historical rate of decline, with the compound formula shown."],
 run: function () {
  var c = chg("MDG_0000000007", "EGY", 2000, 9999), L = latest("MDG_0000000007", "EGY");
  if (!c.ok || !L || !c.cagr) return { html: note(t("لا توجد بيانات.", "No data.")) };
  var hz = 2040, v = L.v * Math.pow(1 + c.cagr, hz - L.y);
  return {
   html: figs([[t("الأساس", "Base"), fmt(L.v, 1), t("لكل 1000", "per 1,000"), nd(String(L.y))],
               [t("معدل النزول", "Rate of decline"), fmt(c.cagr * 100, 2) + "%", t("في السنة", "per year"), nd(c.y0 + "→" + c.y1)],
               [t("إسقاط 2040", "2040 projection"), fmt(v, 1), t("لكل 1000", "per 1,000"), t("محسوب", "computed")],
               [t("نسبة النزول", "Fall"), pct((v / L.v - 1) * 100), "", ""]]),
   f: "r = (value(" + c.y1 + ") ÷ value(" + c.y0 + "))^(1/" + c.n + ") − 1 = " + fmt(c.cagr * 100, 3) + "% per year\nvalue(2040) = " + fmt(L.v, 1) + " × (1 + r)^(" + hz + " − " + L.y + ") = " + fmt(v, 2),
   as: t("النزول المركب بيفترض إن كل سنة بتاخد نفس النسبة من الباقي، وده مش مضمون: أصعب الحالات بتبقى في الآخر، فالنزول الفعلي غالباً أبطأ.", "Compound decline assumes each year takes the same percentage of what remains, which is not guaranteed: the hardest cases remain last, so real decline is usually slower."),
   cn: t("لو استمر النزول بنسبة " + fmt(c.cagr * 100, 2) + "% في السنة، وفيات الأطفال في 2040 تبقى حوالي " + fmt(v, 1) + " لكل 1000، يعني " + pct((v / L.v - 1) * 100) + " عن آخر رقم. الأرقام الصغيرة بتبقى أصعب في النزول، فالتوقع ده متفائل بطبيعته.",
         "If the decline continues at " + fmt(c.cagr * 100, 2) + "% a year, child mortality in 2040 would be about " + fmt(v, 1) + " per 1,000, " + pct((v / L.v - 1) * 100) + " from the latest figure. Small numbers are harder to push down, so this projection is optimistic by construction.")
  };
 },
 ex: { what: ["حساب لوفيات الأطفال في 2040 لو نزلت بنفس النسبة السنوية التاريخية.",
               "A calculation of child mortality in 2040 if it falls at the same historical annual percentage."],
       ana: ["زي ما تحسب فايدة مركبة على حساب توفير: نفس النسبة كل سنة، والفرق بيبان في الآخر.",
             "Like compound interest on a savings account: the same percentage each year, and the difference shows at the end."],
       why: ["عشان تعرف إن النزول بنسبة ثابتة بيبطأ في الأرقام الصغيرة، والتخطيط لازم ياخد ده في الحساب.", "So you know that a constant percentage slows down on small numbers, and planning has to allow for that."] }
});

ana({
 sec: "cross", inds: ["WHOSIS_000001"],
 t: ["كام سنة عشان مصر تلحق أعلى دولة؟", "How many years to catch the top country?"],
 s: ["بمعدل تحسن مصر الحالي، ومعدل الدولة الأعلى الحالي.", "At Egypt's current pace and the top country's current pace."],
 run: function () {
  var rows = rankAt("WHOSIS_000001", 9999), eg = null;
  rows.forEach(function (r) { if (r.cty === "EGY") eg = r; });
  if (!eg) return { html: note(t("لا توجد بيانات.", "No data.")) };
  var top = rows[0];
  var ce = chg("WHOSIS_000001", "EGY", 2000, 9999), ct = chg("WHOSIS_000001", top.cty, 2000, 9999);
  if (!ce.ok || !ct.ok) return { html: note(t("لا توجد بيانات كافية.", "Not enough data.")) };
  var ge = ce.d / ce.n, gt = ct.d / ct.n, gap = top.v - eg.v, rel = ge - gt;
  return {
   html: figs([[t("مصر", "Egypt"), fmt(eg.v, 1), t("سنة", "years"), t("معدل", "pace") + " " + fmt(ge, 3)],
               [t("الأعلى", "Top") + ": " + esc(cname(top.cty)), fmt(top.v, 1), t("سنة", "years"), t("معدل", "pace") + " " + fmt(gt, 3)],
               [t("الفجوة", "Gap"), fmt(gap, 1), t("سنة", "years"), ""],
               [t("سنين اللحاق", "Years to catch up"), rel > 0 ? nd(fmt(gap / rel, 0)) : t("لا يلحق", "never at this pace"), "", rel > 0 ? t("بشرط ثبات المعدلين", "if both paces hold") : ""]]),
   f: "gap = " + fmt(top.v, 1) + " − " + fmt(eg.v, 1) + " = " + fmt(gap, 1) + " years\nrelative pace = " + fmt(ge, 4) + " − " + fmt(gt, 4) + " = " + fmt(rel, 4) + " years/year\nyears = gap ÷ relative pace = " + (rel > 0 ? fmt(gap / rel, 0) : "not reachable"),
   as: t("الحساب بيفترض إن معدلين ثابتين للأبد، وإن الدولة الأعلى مش هتسرع. في الواقع المعدلات بتتغير، والفجوة ممكن تتقفل أو تتفتح.", "The calculation assumes both paces hold forever and that the top country does not accelerate. In reality paces change and the gap can close or open."),
   cn: t("مصر محتاجة " + (rel > 0 ? fmt(gap / rel, 0) + " سنة عشان تلحق " + cname(top.cty) + " لو الاتنين مشيوا بنفس معدل 2000–" + ce.y1 : "مش هتلحق " + cname(top.cty) + " بالمعدل الحالي لأن الدولة الأعلى بتتحسن بنفس السرعة أو أسرع") + ". الرقم ده أداة نقاش، مش خطة.",
         "Egypt would need " + (rel > 0 ? fmt(gap / rel, 0) + " years to catch " + cname(top.cty) + " if both keep their 2000–" + ce.y1 + " pace" : "never catch " + cname(top.cty) + " at the current pace, because the top country is improving at the same speed or faster") + ". That number is an argument, not a plan.")
  };
 },
 ex: { what: ["كم سنة محتاجة مصر عشان توصل لمستوى أعلى دولة في متوسط العمر المتوقع، لو الاتنين كملوا بنفس السرعة.",
               "How many years Egypt needs to reach the top country's life expectancy if both keep their current pace."],
       ana: ["زي ما تحسب امتى هتلحق عربية سبقتك على الطريق: لو هي بنفس سرعتك، مش هتلحقها أبداً.",
             "Like working out when you will catch a car ahead on the road: if it moves at your speed, you never will."],
       why: ["عشان يبان إن اللحاق مش بالاستمرار على نفس المعدل، لكن بتسريع المعدل نفسه.", "So it becomes clear that catching up needs a faster pace, not the same one continued."] }
});

ana({
 sec: "cross", inds: ["GHED_CHE_pc_US_SHA2011"],
 t: ["ثلاثة سيناريوهات للإنفاق الصحي في 2030", "Three scenarios for health spending in 2030"],
 s: ["نمو 0% و3% و6% في السنة، من آخر قيمة منشورة.", "Growth of 0%, 3% and 6% a year from the latest published value."],
 run: function () {
  var L = latest("GHED_CHE_pc_US_SHA2011", "EGY");
  if (!L) return { html: note(t("لا توجد بيانات.", "No data.")) };
  var hz = 2030, out = [0, 0.03, 0.06].map(function (r) {
   var v = L.v * Math.pow(1 + r, hz - L.y);
   return { r: r, v: v };
  });
  return {
   html: figs(out.map(function (o) {
     return [o.r === 0 ? t("ثبات", "Flat") : fmt(o.r * 100, 0) + "% " + t("سنوياً", "a year"), fmt(o.v, 1), t("دولار", "US$"), t("في 2030", "in 2030")];
    })),
   f: "value(2030) = " + fmt(L.v, 1) + " × (1 + r)^(" + hz + " − " + L.y + ")\nr = 0% → " + fmt(out[0].v, 1) + "\nr = 3% → " + fmt(out[1].v, 1) + "\nr = 6% → " + fmt(out[2].v, 1),
   as: t("السيناريوهات حسابية فقط، بأسعار دولار جارية، ومن غير تضخم أو تغير في سعر الصرف. مش توقعات سياسة ولا ميزانية.", "The scenarios are arithmetic only, in current dollars, with no inflation or exchange-rate change. They are not policy or budget forecasts."),
   cn: t("لو الإنفاق للفرد ثبت، يفضل " + fmt(out[0].v, 1) + " دولار في 2030؛ وبنمو 3% يوصل " + fmt(out[1].v, 1) + "؛ وبنمو 6% يوصل " + fmt(out[2].v, 1) + ". الفرق بين السيناريو الأول والتالت " + fmt(out[2].v - out[0].v, 1) + " دولار للفرد في السنة — وده الفرق اللي بيحدد حجم الخدمة المتاحة.",
         "If spending per person stays flat it remains " + fmt(out[0].v, 1) + " dollars in 2030; at 3% growth it reaches " + fmt(out[1].v, 1) + "; at 6% it reaches " + fmt(out[2].v, 1) + ". The gap between the first and third scenario is " + fmt(out[2].v - out[0].v, 1) + " dollars per person a year, which is what decides the size of the service available.")
  };
 },
 ex: { what: ["ثلاث صور لما يمكن أن يصل إليه الإنفاق الصحي للفرد في 2030 تحت معدلات نمو مختلفة.",
               "Three pictures of what health spending per person could reach in 2030 under different growth rates."],
       ana: ["زي ما تحسب إيجار الشقة بعد 4 سنين بزيادة 0% و3% و6%: ثلاث أرقام من نفس المعادلة.",
             "Like working out rent in four years at 0%, 3% and 6% increases: three numbers from one formula."],
       why: ["عشان تعرف حجم الفرق بين «نكمل زي ما إحنا» و«نزود»، قبل ما تناقش أي خطة.", "So you know the size of the gap between carrying on and scaling up before discussing any plan."] }
});

ana({
 sec: "cross", inds: [],
 t: ["إيه اللي البيانات دي مش بتقوله", "What these data do not say"],
 s: ["حساب تغطية البيانات نفسها: كام مؤشر، كام سنة، وكام سنة ناقصة.", "A count of the data's own coverage: how many indicators, how many years, how many missing."],
 run: function () {
  var nInd = CODES.length, vals = 0, miss = 0, span = 0;
  CODES.forEach(function (c) {
   CTC.forEach(function (k) {
    var cv = coverage(c, k);
    vals += cv.n; miss += cv.missing.length; span += cv.span;
   });
  });
  return {
   html: figs([[t("مؤشرات", "Indicators"), nd(String(nInd)), "", ""],
               [t("قيم مخزّنة", "Stored values"), nd(String(vals)), "", t("لكل الدول", "all countries")],
               [t("سنوات ناقصة", "Missing years"), nd(String(miss)), "", t("محسوبة", "counted")],
               [t("نسبة الاكتمال", "Completeness"), pct(vals / span * 100), "", t("من المدة الكاملة", "of the full span")]]) +
     '<ul class="plain">' +
     "<li>" + t("مفيش تفصيل محلي: كل الأرقام وطنية لمصر، فمفيش محافظة أو مدينة.", "No local detail: every number for Egypt is national, with no governorate or city.") + "</li>" +
     "<li>" + t("مفيش جودة خدمة ولا رضا مرضى ولا انتظار ولا تكلفة لكل حالة.", "No service quality, patient satisfaction, waiting time or cost per case.") + "</li>" +
     "<li>" + t("مفيش سبب ونتيجة: كل التحليلات بتوصف تزامن، ومفيش واحدة بتقول إن حاجة سببت حاجة.", "No cause and effect: every analysis describes co-movement, and none claims that one thing caused another.") + "</li>" +
     "<li>" + t("السنين مختلفة من مؤشر لمؤشر، فمقارنة مؤشرين لازم تحترم الفرق الزمني.", "Years differ by indicator, so any comparison of two indicators must respect the time difference.") + "</li>" +
     "</ul>",
   f: "completeness = stored values ÷ (years between first and last published year, summed over indicators and countries) = " + fmt(vals / span * 100, 1) + "%",
   as: t("الحساب بيقيس اكتمال البيانات نفسها، مش اكتمال صحة الناس. غياب رقم مش معناه غياب ظاهرة.", "The calculation measures the completeness of the data, not of people's health. A missing number is not a missing phenomenon."),
   cn: t("البرنامج فيه " + vals + " قيمة مخزّنة بنسبة اكتمال " + pct(vals / span * 100) + "، و" + miss + " سنة ناقصة. الجزء الناقص ده هو حدود البرنامج، ومكتوب صريح بدل ما يتخمّن.",
         "The app holds " + vals + " stored values at " + pct(vals / span * 100) + " completeness, with " + miss + " missing years. That missing part is the app's boundary, stated plainly rather than guessed.")
  };
 },
 ex: { what: ["عدّ لما هو موجود وما هو ناقص في البيانات، وحدودها المعروفة.",
               "A count of what is present and what is missing in the data, and its known limits."],
       ana: ["زي ما تقول «عندي 32 مؤشر، منهم 9 فيهم سنين ناقصة»: الصدق في الوصف جزء من قوة التحليل.",
             "Like saying “I have 32 indicators, nine of them with missing years”: honest description is part of good analysis."],
       why: ["عشان اللي بيستخدم الأرقام يعرف حدودها قبل ما يبني عليها قرار.", "So anyone using the numbers knows their limits before building a decision on them."] }
});
