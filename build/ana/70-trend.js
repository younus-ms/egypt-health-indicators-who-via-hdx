/* ============================================================================
   Section 7 — trends and breaks: speed of change, single-year jumps,
   decade blocks, stagnation runs, and where the series left its own trend.
   ========================================================================== */
sec("trend", "الاتجاهات والانكسارات", "Trends and breaks");

ana({
 sec: "trend", inds: ["WHOSIS_000001", "MDG_0000000007", "NCD_DIABETES_PREVALENCE_AGESTD", "NCD_BMI_30A", "GHED_CHE_pc_US_SHA2011", "HWF_0001", "WSH_WATER_BASIC", "UHC_INDEX_REPORTED"],
 t: ["سرعة التغير: معدل النمو السنوي المركب لثمانية مؤشرات", "Speed of change: the compound annual rate for eight indicators"],
 s: ["معدل النمو السنوي المركب لمصر من 2000 لآخر سنة في كل مؤشر، مرتباً بالسرعة.", "Egypt's compound annual rate from 2000 to the latest year for each indicator, ranked by speed."],
 run: function () {
  var list = ["WHOSIS_000001", "MDG_0000000007", "NCD_DIABETES_PREVALENCE_AGESTD", "NCD_BMI_30A", "GHED_CHE_pc_US_SHA2011", "HWF_0001", "WSH_WATER_BASIC", "UHC_INDEX_REPORTED"];
  var rows = [];
  list.forEach(function (c) {
   var k = chg(c, "EGY", 2000, 9999);
   if (!k.ok || k.cagr === null) return;
   rows.push({ c: c, k: k });
  });
  if (!rows.length) return { html: note(t("لا توجد بيانات كافية.", "Not enough data.")) };
  rows.sort(function (a, b) { return Math.abs(b.k.cagr) - Math.abs(a.k.cagr); });
  var top = rows[0];
  return {
   html: tbl([t("المؤشر", "Indicator"), t("2000", "2000"), t("آخر سنة", "Latest"), t("سنوات", "Years"), t("CAGR", "CAGR")], rows.map(function (r) {
    return [esc(iname(r.c)) + " · " + nd(r.c), fmt(r.k.a, IND[r.c].dec), fmt(r.k.b, IND[r.c].dec) + " (" + r.k.y1 + ")", String(r.k.n), sgn(r.k.cagr * 100, 2) + "%"];
   })),
   f: "CAGR = (value(latest) ÷ value(2000))^(1 ÷ years) − 1\n" + top.c + ": (" + fmt(top.k.b, IND[top.c].dec) + " ÷ " + fmt(top.k.a, IND[top.c].dec) + ")^(1 ÷ " + top.k.n + ") − 1 = " + sgn(top.k.cagr * 100, 2) + "%",
   as: t("المعدل المركب بيفترض إن التغير نسبي وثابت، وده مش دقيق في مؤشرات بتتغير بالزيادة الخطية زي العمر المتوقع. في المؤشرات اللي بتقرب من سقف (زي التغطية) المعدل بيبان بطيء حتى لو التقدم شبه كامل.", "The compound rate assumes a constant proportional change, which is inaccurate for indicators that move linearly, such as life expectancy. For indicators near a ceiling (coverage, for example) the rate looks slow even when progress is nearly complete."),
   cn: t("أسرع تغير نسبي في " + iname(top.c) + " (" + sgn(top.k.cagr * 100, 2) + "% في السنة)، وأبطأه في " + iname(rows[rows.length - 1].c) + " (" + sgn(rows[rows.length - 1].k.cagr * 100, 2) + "%). الترتيب ده بيقيس السرعة النسبية بس، مش حجم التحسن: مؤشر بيبدأ من رقم صغير ممكن يطلع أسرع نسبة وأقل أثر.", "The fastest relative change is on " + iname(top.c) + " (" + sgn(top.k.cagr * 100, 2) + "% a year) and the slowest on " + iname(rows[rows.length - 1].c) + " (" + sgn(rows[rows.length - 1].k.cagr * 100, 2) + "%). That ordering measures relative speed only, not the size of the improvement: an indicator starting from a small number can show the fastest rate and the smallest effect."),
   ex: { what: ["سرعة تغير كل مؤشر بالنسبة لسنوياً، مش بالفرق الخام.", "How fast each indicator changes per year in proportional terms, not as a raw difference."],
         ana: ["زي ما تقارن نمو شركتين: واحدة كبرت من مليون لمليونين وواحدة من 10 لـ20 — نفس النسبة، حجم مختلف.", "Like comparing two companies' growth: one went from a million to two million and another from 10 to 20 — same rate, different size."],
         why: ["عشان تعرف أي مؤشر بيتحرك بسرعة وأي واحد واقف، من غير ما الحجم يلخبط المقارنة.", "So you know which indicator is moving quickly and which is stuck, without size confusing the comparison."] }
  };
 },
});

ana({
 sec: "trend", inds: ["MDG_0000000007", "MDG_0000000001", "WHOSIS_000003"],
 t: ["أكبر قفزة وأكبر هبوط في سنة واحدة", "The biggest one-year jump and drop"],
 s: ["أكبر تغير بين سنتين متتاليتين في وفيات الأطفال والرضّع وحديثي الولادة، وسنته.", "The largest change between two consecutive years in under-five, infant and neonatal mortality, and its year."],
 run: function () {
  var list = ["MDG_0000000007", "MDG_0000000001", "WHOSIS_000003"], rows = [];
  list.forEach(function (c) {
   var d = yoy(c, "EGY");
   if (d.length < 3) return;
   var dn = d.slice().sort(function (a, b) { return a.d - b.d; })[0];
   var up = d.slice().sort(function (a, b) { return b.d - a.d; })[0];
   rows.push({ c: c, dn: dn, up: up, n: d.length });
  });
  if (!rows.length) return { html: note(t("لا توجد بيانات كافية.", "Not enough data.")) };
  var r0 = rows[0];
  return {
   html: tbl([t("المؤشر", "Indicator"), t("أكبر هبوط", "Biggest drop"), t("السنة", "Year"), t("أكبر صعود", "Biggest rise"), t("السنة", "Year")], rows.map(function (r) {
    return [esc(iname(r.c)) + " · " + nd(r.c), sgn(r.dn.d, IND[r.c].dec), String(r.dn.y), sgn(r.up.d, IND[r.c].dec), String(r.up.y)];
   })),
   f: "Δ(y) = value(y) − value(y − 1)\ndrop = min(Δ) over " + r0.n + " year-pairs = " + sgn(r0.dn.d, IND[r0.c].dec) + " in " + r0.dn.y + "\nrise = max(Δ) = " + sgn(r0.up.d, IND[r0.c].dec) + " in " + r0.up.y,
   as: t("السلسلة سنوية، فالتغير بين سنتين ممكن يكون تعديل في طريقة التقدير مش تغير حقيقي في السنة دي. سنة الهبوط الكبير مش بالضرورة سنة حدث صحي، ومش دليل سبب.", "The series is annual, so a change between two years can be a revision of the estimate rather than a real change in that year. The year of the biggest drop is not necessarily the year of a health event, and it is not evidence of a cause."),
   cn: t("أكبر هبوط سنوي في " + iname(r0.c) + " كان " + sgn(r0.dn.d, IND[r0.c].dec) + " بين " + r0.dn.y0 + " و" + r0.dn.y + "، وأكبر صعود " + sgn(r0.up.d, IND[r0.c].dec) + " سنة " + r0.up.y + ". الفرق بين الاتنين بيوضح إن السلسلة مش نازلة بخط مستقيم: فيها سنين بتعكس الاتجاه، وده اللي بيخلي أي «معدل سنوي» رقم متوسط مش وصف لكل سنة.", "The biggest annual drop on " + iname(r0.c) + " was " + sgn(r0.dn.d, IND[r0.c].dec) + " between " + r0.dn.y0 + " and " + r0.dn.y + ", and the biggest rise " + sgn(r0.up.d, IND[r0.c].dec) + " in " + r0.up.y + ". The two together show the series does not fall in a straight line: some years reverse the direction, which is why any annual rate is an average and not a description of every year."),
   ex: { what: ["أكبر تغير في سنة واحدة، لفوق ولتحت، في مؤشرات وفيات الأطفال.", "The largest single-year change, up and down, in the child mortality indicators."],
         ana: ["زي ما تلاحظ أكبر زيادة وأكبر نقصان في وزنك بين أسبوع وأسبوع: الاتنين أهم من المتوسط الشهري.", "Like noticing your biggest weekly weight gain and loss: both say more than the monthly average."],
         why: ["عشان تشوف هل التقدم منتظم ولا فيه سنين قفزات وسنين انتكاسات.", "So you can see whether progress is steady or comes in jumps and reversals."] }
  };
 },
});

ana({
 sec: "trend", inds: ["MDG_0000000007"],
 t: ["العقد بعقد: وفيات الأطفال من 1955", "Decade by decade: child mortality since 1955"],
 s: ["التغير المطلق في وفيات الأطفال في كل عقد، عشان يبان إذا كان الانخفاض بيتسارع ولا بيتباطأ.", "The absolute change in child mortality in each decade, to show whether the decline is speeding up or slowing down."],
 run: function () {
  var y0 = IND.MDG_0000000007.y0, y1 = IND.MDG_0000000007.y1, rows = [], prev = null;
  for (var d = Math.floor(y0 / 10) * 10; d < y1; d += 10) {
   var a = earliest("MDG_0000000007", "EGY", Math.max(d, y0)), b = latest("MDG_0000000007", "EGY", Math.min(d + 9, y1));
   if (!a || !b || a.y === b.y) continue;
   rows.push({ d: d, a: a, b: b, ch: b.v - a.v, per: (b.v - a.v) / (b.y - a.y) });
  }
  if (rows.length < 3) return { html: note(t("لا توجد بيانات كافية.", "Not enough data.")) };
  var best = rows.slice().sort(function (x, y) { return x.per - y.per; })[0];
  var last = rows[rows.length - 1], first = rows[0];
  return {
   html: tbl([t("العقد", "Decade"), t("من", "From"), t("إلى", "To"), t("التغير", "Change"), t("لكل سنة", "Per year")], rows.map(function (r) {
    return [r.d + "s", fmt(r.a.v, 1) + " (" + r.a.y + ")", fmt(r.b.v, 1) + " (" + r.b.y + ")", sgn(r.ch, 1), sgn(r.per, 2)];
   })),
   f: "per-year change in a decade = (value(end) − value(start)) ÷ (end − start)\n" + first.d + "s: (" + fmt(first.b.v, 1) + " − " + fmt(first.a.v, 1) + ") ÷ " + (first.b.y - first.a.y) + " = " + sgn(first.per, 2) + "\n" + last.d + "s: (" + fmt(last.b.v, 1) + " − " + fmt(last.a.v, 1) + ") ÷ " + (last.b.y - last.a.y) + " = " + sgn(last.per, 2),
   as: t("كل عقد بيبدأ وينتهي بأول وآخر سنة فيها بيانات، فالعقود مش بنفس الطول بالظبط. الرقم لكل سنة بيخلي المقارنة أعدل.", "Each decade starts and ends at its first and last year with data, so the blocks are not exactly equal in length. The per-year figure makes the comparison fairer."),
   cn: (function () {
    var dirAr = Math.abs(last.per) < Math.abs(best.per) ? "يعني الانخفاض بيتباطأ بالأرقام المطلقة لأن الرقم نفسه بقى صغير: صعب تنزل من 20 لـ10 زي ما نزلت من 400 لـ200." : "يعني الانخفاض لسه بياخد نفس السرعة تقريباً.";
    var dirEn = Math.abs(last.per) < Math.abs(best.per) ? "So the fall is slowing in absolute terms because the number itself is now small: going from 20 to 10 is harder than going from 400 to 200." : "So the fall is still running at roughly the same speed.";
    return t("أسرع انخفاض لكل سنة كان في عقد " + best.d + "s (" + sgn(best.per, 2) + " لكل سنة). آخر عقد مسجل نزل بـ" + sgn(last.per, 2) + " لكل سنة، مقابل " + sgn(first.per, 2) + " في أول عقد. " + dirAr,
             "The fastest per-year fall was in the " + best.d + "s (" + sgn(best.per, 2) + " per year). The last recorded decade fell " + sgn(last.per, 2) + " per year, against " + sgn(first.per, 2) + " in the first. " + dirEn);
   })(),
   ex: { what: ["مقارنة سرعة انخفاض وفيات الأطفال في كل عقد من العقود.", "A comparison of how fast child mortality fell in each decade."],
         ana: ["زي ما تنزل سلم: أول درجات بتنزل بسرعة، وآخر درجات محتاجة مجهود أكبر عشان تنزل نفس المسافة.", "Like walking down stairs: the first steps go quickly, and the last ones take more effort for the same distance."],
         why: ["عشان تعرف هل التحسن مستمر بنفس القوة ولا بيقف عند حد، وده بيحدد شكل أي هدف مستقبلي.", "So you know whether progress is holding its strength or flattening, which shapes any future target."] }
  };
 },
});

ana({
 sec: "trend", inds: ["WHOSIS_000001"],
 t: ["العمر المتوقع: تغير كل خمس سنين وأكبر سنة", "Life expectancy: change every five years, and the biggest single year"],
 s: ["التغير في العمر المتوقع لكل كتلة خمس سنين، وأكبر مكسب وأكبر خسارة في سنة واحدة.", "The change in life expectancy for each five-year block, and the biggest single-year gain and loss."],
 run: function () {
  var rows = [], y0 = IND.WHOSIS_000001.y0, y1 = IND.WHOSIS_000001.y1;
  for (var y = y0; y < y1; y += 5) {
   var a = earliest("WHOSIS_000001", "EGY", y), b = latest("WHOSIS_000001", "EGY", Math.min(y + 4, y1));
   if (!a || !b || a.y === b.y) continue;
   rows.push({ y: y, a: a, b: b, ch: b.v - a.v });
  }
  var d = yoy("WHOSIS_000001", "EGY");
  if (!rows.length || !d.length) return { html: note(t("لا توجد بيانات كافية.", "Not enough data.")) };
  var up = d.slice().sort(function (x, y) { return y.d - x.d; })[0], dn = d.slice().sort(function (x, y) { return x.d - y.d; })[0];
  var zero = rows.filter(function (r) { return r.ch <= 0; }).length;
  return {
   html: tbl([t("الفترة", "Period"), t("من", "From"), t("إلى", "To"), t("التغير", "Change")], rows.map(function (r) {
    return [r.y + "–" + Math.min(r.y + 4, y1), fmt(r.a.v, 1), fmt(r.b.v, 1), sgn(r.ch, 1)];
   })) + figs([[t("أكبر مكسب في سنة", "Biggest one-year gain"), sgn(up.d, 1), t("سنة", "years"), nd(String(up.y))],
               [t("أكبر خسارة في سنة", "Biggest one-year loss"), sgn(dn.d, 1), t("سنة", "years"), nd(String(dn.y))]]),
   f: "Δ(block) = value(last year of block) − value(first year of block)\n" + up.y0 + "→" + up.y + ": " + sgn(up.d, 1) + " years\n" + dn.y0 + "→" + dn.y + ": " + sgn(dn.d, 1) + " years",
   as: t("الكتل الخمسية بتقارن أول وآخر سنة فيها، مش متوسط السنوات. لو في سنة شاذة جوه الكتلة أثرها يبان في الكتلة اللي بعدها.", "Each five-year block compares its first and last year, not the average of its years. A single unusual year inside a block shows up in the following block."),
   cn: t("من " + rows.length + " كتلة خمس سنين، " + zero + " منهم مافيهاش مكسب صافي. أكبر مكسب في سنة واحدة " + sgn(up.d, 1) + " سنة (" + up.y + ")، وأكبر خسارة " + sgn(dn.d, 1) + " (" + dn.y + "). المكسب الكلي صغير مقارنة بعدد السنين، والتقدم جاي في قفزات متباعدة مش بخط ثابت.", "Of " + rows.length + " five-year blocks, " + zero + " show no net gain. The biggest single-year gain is " + sgn(up.d, 1) + " years (" + up.y + ") and the biggest loss " + sgn(dn.d, 1) + " (" + dn.y + "). The total gain is small against the number of years, and progress arrives in spaced jumps rather than a steady line."),
   ex: { what: ["إزاي العمر المتوقع اتحرك في كل خمس سنين، وأكبر حركة في سنة واحدة.", "How life expectancy moved in each five-year stretch, and the largest single-year move."],
         ana: ["زي ما تتابع راتبك كل خمس سنين بدل ما تبص على الرقم النهائي بس.", "Like tracking your salary every five years instead of only looking at the final number."],
         why: ["عشان تعرف هل التحسن مستمر ولا متقطع، والفرق بين الرقم النهائي والمسار اللي وصله.", "So you know whether the improvement was continuous or broken, and the difference between the final number and the path to it."] }
  };
 },
});

ana({
 sec: "trend", inds: ["WHOSIS_000001", "UHC_INDEX_REPORTED", "HWF_0006"],
 t: ["أطول فترة ركود: السنين اللي الرقم فيها ما اتحركش", "The longest plateau: years in which the number barely moved"],
 s: ["أطول سلسلة سنوات متتالية بلا تغير يزيد عن 1% في ثلاثة مؤشرات.", "The longest run of consecutive years with no change above 1% in three indicators."],
 run: function () {
  var list = ["WHOSIS_000001", "UHC_INDEX_REPORTED", "HWF_0006"], rows = [];
  list.forEach(function (c) {
   var d = yoy(c, "EGY");
   if (d.length < 5) return;
   var best = null, cur = null;
   d.forEach(function (x) {
    var flat = x.p !== null && Math.abs(x.p) <= 1;
    if (flat) { if (!cur) cur = { y0: x.y0, y1: x.y, n: 1 }; else { cur.y1 = x.y; cur.n++; } }
    else { if (cur && (!best || cur.n > best.n)) best = cur; cur = null; }
   });
   if (cur && (!best || cur.n > best.n)) best = cur;
   if (best) rows.push({ c: c, b: best });
  });
  if (!rows.length) return { html: note(t("لا توجد فترات ركود.", "No plateaus found.")) };
  rows.sort(function (a, b) { return b.b.n - a.b.n; });
  var top = rows[0];
  return {
   html: tbl([t("المؤشر", "Indicator"), t("من", "From"), t("إلى", "To"), t("سنوات", "Years")], rows.map(function (r) {
    return [esc(iname(r.c)) + " · " + nd(r.c), String(r.b.y0), String(r.b.y1), String(r.b.n)];
   })),
   f: "flat year: |value(y) − value(y − 1)| ÷ |value(y − 1)| ≤ 1%\nlongest run: " + top.c + " from " + top.b.y0 + " to " + top.b.y1 + " = " + top.b.n + " consecutive flat years",
   as: t("حد الـ1% اختيار للبرنامج، مش تعريف رسمي للركود. سنة واحدة بتفرق: لو التغير كان 1.05% السلسلة بتتكسر.", "The 1% threshold is the app's own choice, not an official definition of stagnation. One year matters: at 1.05% the run breaks."),
   cn: t("أطول ركود في " + iname(top.c) + ": " + top.b.n + " سنة متتالية من " + top.b.y0 + " لـ" + top.b.y1 + " من غير تغير يزيد عن 1%. ركود طويل في مؤشر نظامي معناه إن الرقم مش بيتحرك لوحده، وإن أي هدف بيحتاج إجراء مش استمرار للاتجاه.", "The longest plateau is on " + iname(top.c) + ": " + top.b.n + " consecutive years from " + top.b.y0 + " to " + top.b.y1 + " with no change above 1%. A long plateau on a system indicator means the number does not move on its own, and that any target needs an action rather than a continuation of the trend."),
   ex: { what: ["أطول مدة وقف فيها المؤشر بدون تغير ملحوظ.", "The longest stretch in which an indicator stood still without a noticeable change."],
         ana: ["زي ما تقول إن وزنك ثابت سنة كاملة: مفيش زيادة ولا نقصان، وده في حد ذاته معلومة.", "Like saying your weight stayed the same for a whole year: neither up nor down, which is information in itself."],
         why: ["عشان تفرّق بين مؤشر بيتحسن ببطء ومؤشر واقف فعلاً، والاتنين بيدوا نفس الرقم تقريباً في نهاية السنة.", "So you can tell a slowly improving indicator from one that is genuinely stuck, when both end the year at about the same number."] }
  };
 },
});

ana({
 sec: "trend", inds: ["MDG_0000000007"],
 t: ["زمن التنصيف: الفعلي مقابل الحساب الأسي", "Halving time: actual against the exponential calculation"],
 s: ["عدد السنين اللي وفيات الأطفال احتاجتها عشان تنزل للنص، مقابل الزمن النظري من المعدل المركب.", "How many years child mortality needed to halve, against the theoretical time implied by the compound rate."],
 run: function () {
  var ys = years("MDG_0000000007", "EGY"), start = null, half = null;
  for (var i = 0; i < ys.length; i++) { if (val("MDG_0000000007", "EGY", ys[i]) !== null) { start = { y: ys[i], v: val("MDG_0000000007", "EGY", ys[i]) }; break; } }
  if (!start) return { html: note(t("لا توجد بيانات.", "No data.")) };
  var target = start.v / 2;
  for (var j = 0; j < ys.length; j++) {
   var v = val("MDG_0000000007", "EGY", ys[j]);
   if (v !== null && v <= target) { half = { y: ys[j], v: v }; break; }
  }
  if (!half) return { html: note(t("السلسلة ما وصلتش للنص.", "The series never reached half.")) };
  var k = chg("MDG_0000000007", "EGY", 1955, 9999);
  var theo = k.ok && k.cagr && k.cagr < 0 ? Math.log(0.5) / Math.log(1 + k.cagr) : null;
  var actual = half.y - start.y;
  return {
   html: figs([[t("البداية", "Start"), fmt(start.v, 1), t("لكل 1000", "per 1,000"), nd(String(start.y))],
               [t("النص", "Half"), fmt(half.v, 1), t("لكل 1000", "per 1,000"), nd(String(half.y))],
               [t("الزمن الفعلي", "Actual time"), fmt(actual, 0), t("سنة", "years"), t("من " + start.y + " لـ" + half.y, start.y + " to " + half.y)],
               [t("الزمن النظري", "Theoretical"), fmt(theo, 0), t("سنة", "years"), t("من نفس المعدل المركب", "from the same compound rate")]]),
   f: "target = " + fmt(start.v, 1) + " ÷ 2 = " + fmt(target, 1) + "\ntheoretical = ln(0.5) ÷ ln(1 + CAGR) = ln(0.5) ÷ ln(1 + " + fmt(k.cagr, 4) + ") = " + fmt(theo, 1) + " years\nactual = " + half.y + " − " + start.y + " = " + actual + " years",
   as: t("الحساب النظري بيفترض معدل مركب ثابت من 1955 لآخر سنة، والسلسلة مش كده: الانخفاض كان أسرع في العقود الأولى. المقارنة بتوضح حجم الفرق بين افتراض ثابت ومسار متغير.", "The theoretical figure assumes one constant compound rate from 1955 to the latest year, which the series is not: the fall was faster in the early decades. The comparison shows how far a constant assumption sits from a changing path."),
   cn: t("وفيات الأطفال نزلت للنص في " + actual + " سنة فعلياً، والحساب من المعدل المركب بيقول " + fmt(theo, 0) + " سنة. الفرق معناه إن المعدل مش ثابت: معظم الانخفاض كان في العقود الأولى، والوتيرة بعد كده أهدأ. أي إسقاط بمعدل واحد هيغلط في الاتجاهين.", "Child mortality halved in " + actual + " years in practice, while the compound rate implies " + fmt(theo, 0) + " years. The gap means the rate is not constant: most of the fall came in the early decades and the pace has since calmed. Any projection on a single rate will be wrong in both directions."),
   ex: { what: ["كام سنة احتاج الرقم عشان ينزل للنص فعلاً، وكام سنة كان محتاج لو نزل بنفس المعدل من الأول.", "How long the number actually took to halve, and how long it would have taken at one constant rate."],
         ana: ["زي ما تحسب مدة رحلة بمتوسط سرعة الطريق: الرقم صح، بس مش بيقول إنك مشيت بنفس السرعة كل الطريق.", "Like estimating a journey from the road's average speed: the figure is right, but it does not say you drove at that speed the whole way."],
         why: ["عشان تعرف إن المعدل الواحد مش وصف كافي لسلسلة طويلة، وإن الإسقاط بيه بيفترض حاجة مش موجودة في البيانات.", "So you know a single rate is not an adequate description of a long series, and projecting with it assumes something the data does not show."] }
  };
 },
});

ana({
 sec: "trend", inds: ["NCD_BMI_30A", "NCD_DIABETES_PREVALENCE_AGESTD"],
 t: ["زمن التضاعف: السمنة والسكري", "Doubling time: obesity and diabetes"],
 s: ["عدد السنين اللي احتاجها كل مؤشر عشان يتضاعف، والمعدل السنوي اللي بيوصل له.", "How many years each indicator needed to double, and the annual rate that implies."],
 run: function () {
  var list = ["NCD_BMI_30A", "NCD_DIABETES_PREVALENCE_AGESTD"], rows = [];
  list.forEach(function (c) {
   var ys = years(c, "EGY"), s0 = null, dbl = null;
   for (var i = 0; i < ys.length; i++) { var v = val(c, "EGY", ys[i]); if (v !== null) { s0 = { y: ys[i], v: v }; break; } }
   if (!s0) return;
   for (var j = 0; j < ys.length; j++) { var w = val(c, "EGY", ys[j]); if (w !== null && w >= s0.v * 2) { dbl = { y: ys[j], v: w }; break; } }
   var k = chg(c, "EGY", 1900, 9999);
   rows.push({ c: c, s0: s0, dbl: dbl, k: k, cur: latest(c, "EGY") });
  });
  if (!rows.length) return { html: note(t("لا توجد بيانات.", "No data.")) };
  var r = rows[0];
  return {
   html: tbl([t("المؤشر", "Indicator"), t("البداية", "Start"), t("الضعف", "Double"), t("سنوات", "Years"), t("المعدل", "Rate")], rows.map(function (x) {
    return [esc(iname(x.c)) + " · " + nd(x.c), fmt(x.s0.v, 1) + " (" + x.s0.y + ")", x.dbl ? fmt(x.dbl.v, 1) + " (" + x.dbl.y + ")" : "—", x.dbl ? String(x.dbl.y - x.s0.y) : "—", sgn(x.k.cagr * 100, 2) + "%"];
   })),
   f: "doubling time (actual) = year when value first ≥ 2 × start − start year\nimplied doubling = ln(2) ÷ ln(1 + CAGR)\n" + (r.dbl ? r.c + ": " + r.dbl.y + " − " + r.s0.y + " = " + (r.dbl.y - r.s0.y) + " years" : ""),
   as: t("الزمن الفعلي بيتوقف على سنة البداية المتاحة، والسمنة عندها سلسلة أطول من السكري (من 1980 مقابل 1990). لو الرقم بيقرب من سقف طبيعي (100%) التضاعف بيبطأ تلقائياً.", "The actual doubling time depends on the first available year, and obesity has a longer series than diabetes (from 1980 against 1990). Where a number approaches a natural ceiling (100%), doubling slows by itself."),
   cn: t("السمنة اتضاعفت في " + (rows[0].dbl ? (rows[0].dbl.y - rows[0].s0.y) + " سنة" : "—") + "، والسكري في " + (rows[1] && rows[1].dbl ? (rows[1].dbl.y - rows[1].s0.y) + " سنة" : "—") + ". الاتنين بيكبروا بسرعة أعلى من أي مؤشر تاني في الملف، وده معناه إن المشكلة مش واقفة عند حد: أي إسقاط بمعدلهم الحالي بيوصل لأرقام أعلى بكتير في العشرين سنة الجاية.", "Obesity doubled in " + (rows[0].dbl ? (rows[0].dbl.y - rows[0].s0.y) + " years" : "—") + " and diabetes in " + (rows[1] && rows[1].dbl ? (rows[1].dbl.y - rows[1].s0.y) + " years" : "—") + ". Both are growing faster than any other indicator in the file, which means the problem is not levelling off: projecting them at their current rate lands on much higher numbers within twenty years."),
   ex: { what: ["كام سنة احتاج الرقم عشان يتضاعف، يعني إمتى بقى الضعف.", "How long the number took to double, that is, when it became twice as large."],
         ana: ["زي ما تسأل عن مدخرات: لو بتتضاعف كل عشر سنين، الفرق بين 10 سنين و20 سنة رقم كبير جداً.", "Like asking about savings: if they double every ten years, the difference between ten and twenty years is huge."],
         why: ["عشان تحس بسرعة النمو بدل ما تشوف رقم كبير من غير مقياس زمني.", "So you feel the speed of growth instead of seeing a large number without a time scale."] }
  };
 },
});

ana({
 sec: "trend", inds: ["MDG_0000000007", "WHOSIS_000001", "NCD_BMI_30A", "GHED_CHE_pc_US_SHA2011"],
 t: ["تسريع ولا تباطؤ؟ ميل الفترتين", "Accelerating or slowing? The slope of two periods"],
 s: ["ميل التغير السنوي في 2000–2012 مقابل 2012–آخر سنة، لأربعة مؤشرات.", "The annual-change slope in 2000–2012 against 2012–the latest year, for four indicators."],
 run: function () {
  var list = ["MDG_0000000007", "WHOSIS_000001", "NCD_BMI_30A", "GHED_CHE_pc_US_SHA2011"], rows = [];
  list.forEach(function (c) {
   var a = chg(c, "EGY", 2000, 2012), b = chg(c, "EGY", 2012, 9999);
   if (!a.ok || !b.ok) return;
   rows.push({ c: c, a: a, b: b, sa: a.d / a.n, sb: b.d / b.n });
  });
  if (!rows.length) return { html: note(t("لا توجد بيانات كافية.", "Not enough data.")) };
  var big = rows.slice().sort(function (x, y) { return Math.abs(y.sb - y.sa) - Math.abs(x.sb - x.sa); })[0];
  return {
   html: tbl([t("المؤشر", "Indicator"), t("2000–2012", "2000–2012"), t("2012–آخر سنة", "2012–latest"), t("الفرق", "Difference")], rows.map(function (r) {
    return [esc(iname(r.c)) + " · " + nd(r.c), sgn(r.sa, 3), sgn(r.sb, 3), sgn(r.sb - r.sa, 3)];
   })),
   f: "slope = (value(end) − value(start)) ÷ years\n" + big.c + ": 2000–2012 = (" + fmt(big.a.b, 2) + " − " + fmt(big.a.a, 2) + ") ÷ " + big.a.n + " = " + sgn(big.sa, 3) + "\n2012–latest = (" + fmt(big.b.b, 2) + " − " + fmt(big.b.a, 2) + ") ÷ " + big.b.n + " = " + sgn(big.sb, 3),
   as: t("المقارنة بين فترتين بسيطة ومش اختبار إحصائي للانكسار: بتوصف الفرق بين ميلين، ومش بتثبت إن التغير حصل سنة 2012 بالظبط. اخترنا 2012 لأنها بتقسم السلسلة لنصين متقاربين.", "The two-period comparison is simple and is not a statistical test for a break: it describes the difference between two slopes and does not prove the change happened in 2012 exactly. 2012 was chosen because it splits the series into two similar halves."),
   cn: t("أكبر فرق بين الميلين في " + iname(big.c) + " (" + sgn(big.sb - big.sa, 3) + "). " + (big.sb - big.sa < 0 ? "الفترة التانية أبطأ من الأولى، يعني التقدم بيتباطأ." : "الفترة التانية أسرع من الأولى، يعني التقدم بيتسارع.") + " الرقم ده وصف للفترتين، مش إثبات إن حاجة معينة حصلت في 2012.", "The largest difference between the slopes is on " + iname(big.c) + " (" + sgn(big.sb - big.sa, 3) + "). " + (big.sb - big.sa < 0 ? "The second period is slower than the first, so progress is slowing." : "The second period is faster than the first, so progress is accelerating.") + " That describes the two periods; it does not prove anything specific happened in 2012."),
   ex: { what: ["هل سرعة التغير في آخر عشر سنين زي الأول ولا مختلفة.", "Whether the speed of change in the last decade matches the one before it."],
         ana: ["زي ما تقارن سرعتك في أول نص ماراثون بآخر نص.", "Like comparing your pace in the first half of a marathon with the second."],
         why: ["عشان تعرف هل الاتجاه الحالي كافي ولا محتاج تغيير، بدل ما تفترض إن نفس المعدل هيكمل.", "So you know whether the current trend is enough or needs to change, instead of assuming the same rate continues."] }
  };
 },
});

ana({
 sec: "trend", inds: ["MDG_0000000007", "WHOSIS_000001"],
 t: ["هل السلسلة خط مستقيم؟ معامل التحديد للخط", "Is the series a straight line? The fit of a line"],
 s: ["معامل التحديد (R²) لخط مستقيم على سلسلة وفيات الأطفال والعمر المتوقع، وأكبر سنة خارج الخط.", "The coefficient of determination (R²) for a straight line on child mortality and life expectancy, and the year furthest from that line."],
 run: function () {
  var list = ["MDG_0000000007", "WHOSIS_000001"], rows = [];
  list.forEach(function (c) {
   var ys = years(c, "EGY").filter(function (y) { return val(c, "EGY", y) !== null; });
   var pts = ys.map(function (y) { return [y, val(c, "EGY", y)]; });
   var f = fitLine(pts);
   if (!f) return;
   var worst = null;
   pts.forEach(function (p) { var e = p[1] - (f.intercept + f.slope * p[0]); if (!worst || Math.abs(e) > Math.abs(worst.e)) worst = { y: p[0], e: e, v: p[1], fit: f.intercept + f.slope * p[0] }; });
   rows.push({ c: c, f: f, worst: worst, n: pts.length, y0: pts[0][0], y1: pts[pts.length - 1][0] });
  });
  if (!rows.length) return { html: note(t("لا توجد بيانات كافية.", "Not enough data.")) };
  var r = rows[0];
  return {
   html: tbl([t("المؤشر", "Indicator"), t("سنوات", "Years"), t("ميل الخط", "Slope"), t("R²", "R²"), t("أكبر انحراف", "Worst point")], rows.map(function (x) {
    return [esc(iname(x.c)) + " · " + nd(x.c), String(x.n), sgn(x.f.slope, 3), fmt(x.f.r2, 3), x.worst.y + " (" + sgn(x.worst.e, 1) + ")"];
   })),
   f: "value ≈ a + b × year, R² = 1 − SS(residual) ÷ SS(total)\n" + r.c + ": b = " + sgn(r.f.slope, 3) + " per year, R² = " + fmt(r.f.r2, 3) + "\nworst point: " + r.worst.y + ", value " + fmt(r.worst.v, 1) + " against fitted " + fmt(r.worst.fit, 1),
   as: t("الخط المستقيم مش نموذج سببي ولا إسقاط: هو أداة وصف. R² قريب من 1 معناه إن الخط بيوصف المسار، مش إن المسار هيكمل.", "The straight line is neither a causal model nor a projection: it is a description. An R² near 1 means the line describes the path, not that the path will continue."),
   cn: t("R² لوفيات الأطفال " + fmt(rows[0].f.r2, 3) + " وللعمر المتوقع " + fmt(rows[1] ? rows[1].f.r2 : null, 3) + ". " + (rows[0].f.r2 > 0.95 ? "وفيات الأطفال بتتبع خط قريب جداً، فالمسار منتظم والانحرافات صغيرة." : "وفيات الأطفال مش خط مستقيم، فالمسار فيه تغيرات في السرعة.") + " أكبر نقطة خارج الخط في " + rows[0].worst.y + " بفرق " + sgn(rows[0].worst.e, 1) + "، ودي السنة اللي تستحق النظر قبل أي إسقاط.", "The R² for child mortality is " + fmt(rows[0].f.r2, 3) + " and for life expectancy " + fmt(rows[1] ? rows[1].f.r2 : null, 3) + ". " + (rows[0].f.r2 > 0.95 ? "Child mortality follows a line very closely, so the path is regular and the deviations are small." : "Child mortality is not a straight line, so the speed of change varies along the path.") + " The furthest point from the line is " + rows[0].worst.y + ", off by " + sgn(rows[0].worst.e, 1) + ", and that is the year to look at before any projection."),
   ex: { what: ["قد إيه السلسلة قريبة من خط مستقيم، وأي سنة بعيدة عنه.", "How close the series is to a straight line, and which year sits furthest from it."],
         ana: ["زي ما تحط مسطرة على نقاط مرسومة: لو النقاط كلها على المسطرة، الاتجاه منتظم.", "Like laying a ruler across plotted points: if every point touches the ruler, the trend is regular."],
         why: ["عشان تعرف هل ينفع توصف السلسلة بمعدل واحد، ولا لازم تتقسم لفترات.", "So you know whether one rate can describe the series or it has to be split into periods."] }
  };
 },
});

ana({
 sec: "trend", inds: ["WHOSIS_000001"],
 t: ["أسوأ نافذة ثلاث سنين في العمر المتوقع", "The worst three-year window in life expectancy"],
 s: ["أكبر خسارة صافية في أي نافذة ثلاث سنين، وهل اتعوضت بعدها.", "The largest net loss over any three-year window, and whether it was recovered afterwards."],
 run: function () {
  var ys = years("WHOSIS_000001", "EGY"), best = null;
  for (var i = 0; i + 2 < ys.length; i++) {
   var a = val("WHOSIS_000001", "EGY", ys[i]), b = val("WHOSIS_000001", "EGY", ys[i + 2]);
   if (a === null || b === null) continue;
   var d = b - a;
   if (!best || d < best.d) best = { y0: ys[i], y1: ys[i + 2], a: a, b: b, d: d };
  }
  if (!best) return { html: note(t("لا توجد بيانات كافية.", "Not enough data.")) };
  var after = latest("WHOSIS_000001", "EGY");
  var recovered = after && after.y > best.y1 ? after.v - best.b : null;
  return {
   html: figs([[t("من", "From"), fmt(best.a, 1), t("سنة", "years"), nd(String(best.y0))],
               [t("إلى", "To"), fmt(best.b, 1), t("سنة", "years"), nd(String(best.y1))],
               [t("الخسارة", "Loss"), sgn(best.d, 1), t("سنة", "years"), t("في 3 سنين", "over 3 years")],
               [t("بعد النافذة", "After the window"), recovered === null ? "—" : sgn(recovered, 1), t("سنة", "years"), after ? nd(String(after.y)) : "—"]]),
   f: "window(y, y+2) = value(y + 2) − value(y)\nworst = " + best.y0 + "→" + best.y1 + ": " + fmt(best.b, 1) + " − " + fmt(best.a, 1) + " = " + sgn(best.d, 1) + " years\nrecovery = value(" + (after ? after.y : "—") + ") − " + fmt(best.b, 1) + " = " + (recovered === null ? "—" : sgn(recovered, 1)),
   as: t("النافذة بتقارن سنتين بينهم سنتين كاملتين، فمش بتقول أي سنة بالظبط كانت الأسوأ. والعمر المتوقع تقدير سكاني، فخسارة سنة واحدة مش خسارة سنة لكل شخص.", "The window compares two years two apart, so it does not identify which single year was worst. Life expectancy is a population estimate, so a one-year loss is not one year lost by every person."),
   cn: t("أسوأ نافذة ثلاث سنين بين " + best.y0 + " و" + best.y1 + " بخسارة " + sgn(best.d, 1) + " سنة. " + (recovered !== null && recovered > 0 ? "بعدها اتعوض " + sgn(recovered, 1) + " سنة لحد " + after.y + "، يعني الرقم رجع فوق مستواه السابق." : "لحد آخر سنة متاحة ما اتعوضتش بالكامل.") + " الخسارة دي في تقدير سكاني متوسط، مش في عمر حد بعينه.", "The worst three-year window runs from " + best.y0 + " to " + best.y1 + " with a loss of " + sgn(best.d, 1) + " years. " + (recovered !== null && recovered > 0 ? "It was followed by a recovery of " + sgn(recovered, 1) + " years up to " + after.y + ", so the figure returned above its earlier level." : "It had not been fully recovered by the latest year.") + " That loss sits in a population average, not in any one person's life."),
   ex: { what: ["أسوأ فترة قصيرة في العمر المتوقع، وهل رجعت بعدها.", "The worst short stretch for life expectancy, and whether it came back afterwards."],
         ana: ["زي ما تشوف سنة سيئة في مبيعات محل وتشوف السنة اللي بعدها عوّضت ولا لأ.", "Like looking at a bad year for a shop's sales and then checking whether the next year made it up."],
         why: ["عشان تفرّق بين انتكاسة مؤقتة وتحول دائم في الاتجاه.", "So you can tell a temporary setback from a lasting change in direction."] }
  };
 },
});

ana({
 sec: "trend", inds: ["WHS3_62", "WHS8_110"],
 t: ["الحصبة: تقلب الحالات مقابل ثبات التطعيم", "Measles: volatile cases against steady vaccination"],
 s: ["تقلب عدد الحالات المُبلَّغ عنها سنوياً، وأكبر ثلاث سنوات، مقابل تغطية التطعيم في نفس الفترة.", "The year-to-year volatility of reported cases and the three largest years, against vaccination coverage over the same period."],
 run: function () {
  var ys = years("WHS3_62", "EGY").filter(function (y) { return y >= 2000 && val("WHS3_62", "EGY", y) !== null; });
  if (ys.length < 6) return { html: note(t("لا توجد بيانات كافية.", "Not enough data.")) };
  var vals = ys.map(function (y) { return val("WHS3_62", "EGY", y); });
  var top = ys.map(function (y, i) { return { y: y, v: vals[i] }; }).sort(function (a, b) { return b.v - a.v; }).slice(0, 3);
  var cv = cvp(vals);
  var cov0 = latest("WHS8_110", "EGY", 2000), cov1 = latest("WHS8_110", "EGY");
  return {
   html: figs([[t("أقل سنة", "Lowest year"), fmt(Math.min.apply(null, vals), 0), t("حالة", "cases"), nd(String(ys[vals.indexOf(Math.min.apply(null, vals))]))],
               [t("أعلى سنة", "Highest year"), fmt(Math.max.apply(null, vals), 0), t("حالة", "cases"), nd(String(top[0].y))],
               [t("معامل الاختلاف", "Coefficient of variation"), fmt(cv, 1) + "%", "", t("على " + vals.length + " سنة", "over " + vals.length + " years")],
               [t("التغطية 2000", "Coverage 2000"), cov0 ? fmt(cov0.v, 1) + "%" : "—", "", t("آخر سنة", "latest") + " " + (cov1 ? fmt(cov1.v, 1) + "% (" + cov1.y + ")" : "—")]]) +
    tbl([t("السنة", "Year"), t("الحالات", "Cases")], top.map(function (x) { return [String(x.y), fmt(x.v, 0)]; })),
   f: "CV = sd(annual cases) ÷ mean(annual cases) × 100\nsd = " + fmt(sd(vals), 0) + ", mean = " + fmt(mean(vals), 0) + " → CV = " + fmt(cv, 1) + "%",
   as: t("عدد الحالات المُبلَّغ عنها بيعتمد على التبليغ نفسه: سنة بتبليغ ضعيف بتبان قليلة، وسنة بترصد مكثف بتبان كثيرة. التغطية مؤشر مختلف (نسبة المطعمين) ومش بتقيس نفس الحاجة.", "Reported cases depend on reporting itself: a year with weak reporting looks small and a year of intense surveillance looks large. Coverage is a different measure (the share vaccinated) and does not measure the same thing."),
   cn: t("عدد الحالات بيتقلب بمعامل اختلاف " + fmt(cv, 1) + "% حول متوسط " + fmt(mean(vals), 0) + " حالة، وأعلى سنة " + top[0].y + " بـ" + fmt(top[0].v, 0) + " حالة. التغطية في نفس الفترة " + (cov0 && cov1 ? (cov1.v >= cov0.v ? "مرتفعة وثابتة تقريباً (" + fmt(cov0.v, 1) + "% → " + fmt(cov1.v, 1) + "%)" : "نزلت شوية (" + fmt(cov0.v, 1) + "% → " + fmt(cov1.v, 1) + "%)") : "غير متاحة بالكامل") + ". يعني الحالات بتتحرك أكتر بكتير من التغطية، والسبب في التبليغ والترصد مش في التطعيم وحده.", "Reported cases swing with a coefficient of variation of " + fmt(cv, 1) + "% around a mean of " + fmt(mean(vals), 0) + ", peaking in " + top[0].y + " at " + fmt(top[0].v, 0) + ". Coverage over the same period is " + (cov0 && cov1 ? (cov1.v >= cov0.v ? "high and nearly flat (" + fmt(cov0.v, 1) + "% → " + fmt(cov1.v, 1) + "%)" : "slightly lower (" + fmt(cov0.v, 1) + "% → " + fmt(cov1.v, 1) + "%)") : "not fully available") + ". Cases move far more than coverage does, and that is about reporting and surveillance as much as about vaccination."),
   ex: { what: ["قد إيه عدد حالات الحصبة بيتغير من سنة لسنة، وأكبر السنوات، مقابل ثبات نسبة التطعيم.", "How much the reported measles count changes year to year, the largest years, and the steady vaccination share."],
         ana: ["زي عدد شكاوى وصلت لمكتب: مش بيتغير لأن المشاكل زادت بالضرورة، ممكن لأن الناس بدأت تشتكي أكتر.", "Like the number of complaints reaching an office: it can change because people started complaining more, not because the problems grew."],
         why: ["عشان متقرأش رقم حالات متقلب كأنه مقياس ثابت للمرض.", "So you do not read a volatile case count as a stable measure of the disease."] }
  };
 },
});

ana({
 sec: "trend", inds: ["UHC_INDEX_REPORTED", "WSH_WATER_BASIC", "WHS6_102", "GHED_OOPSCHE_SHA2011", "GHED_GGHE-DCHE_SHA2011", "NCDMORT3070"],
 t: ["المؤشرات اللي مشيت في الاتجاه الغلط", "The indicators that moved the wrong way"],
 s: ["كل مؤشر في الملف ساء من 2000 لآخر سنة، بفرقه ونسبته، مرتباً بحجم التراجع.", "Every indicator in the file that worsened from 2000 to the latest year, with its change and share, ranked by size."],
 run: function () {
  var low = { MDG_0000000007: 1, MDG_0000000001: 1, WHOSIS_000003: 1, WHOSIS_000004: 1, NCDMORT3070: 1, NCD_DIABETES_PREVALENCE_AGESTD: 1, NCD_BMI_25A: 1, NCD_BMI_30A: 1, NCD_PAA: 1, MH_12: 1, RS_198: 1, MDG_0000000020: 1, SA_0000001688: 1, NUTSTUNTINGPREV: 1, GHED_OOPSCHE_SHA2011: 1, WHS3_62: 1, MALARIA_EST_INCIDENCE: 1 };
  var rows = [];
  CODES.forEach(function (c) {
   var k = chg(c, "EGY", 2000, 9999);
   if (!k.ok || k.pct === null) return;
   var bad = low[c] ? k.d > 0 : k.d < 0;
   if (!bad) return;
   rows.push({ c: c, k: k, low: !!low[c] });
  });
  if (!rows.length) return { html: note(t("لا يوجد مؤشر ساء في الفترة دي.", "No indicator worsened over this period.")) };
  rows.sort(function (a, b) { return Math.abs(b.k.pct) - Math.abs(a.k.pct); });
  return {
   html: tbl([t("المؤشر", "Indicator"), t("2000", "2000"), t("آخر سنة", "Latest"), t("التغير", "Change"), t("النسبة", "Percent")], rows.map(function (r) {
    return [esc(iname(r.c)) + " · " + nd(r.c), fmt(r.k.a, IND[r.c].dec), fmt(r.k.b, IND[r.c].dec) + " (" + r.k.y1 + ")", sgn(r.k.d, IND[r.c].dec), sgn(r.k.pct, 1) + "%"];
   })),
   f: "worsened = value moved away from the better direction\nworst: " + rows[0].c + " " + fmt(rows[0].k.a, IND[rows[0].c].dec) + " → " + fmt(rows[0].k.b, IND[rows[0].c].dec) + " = " + sgn(rows[0].k.pct, 1) + "%",
   as: t("اتجاه كل مؤشر محدد يدوياً في البرنامج (الأقل أحسن في الوفيات والسكري والسمنة وقلة الحركة والكحول والسل والملاريا والحوادث والانتحار ونسبة الجيب، والأعلى أحسن في الباقي). المؤشرات اللي مش داخلة في القائمتين مستبعدة.", "Each indicator's direction is set in the app by hand (lower is better for mortality, diabetes, obesity, inactivity, alcohol, TB, malaria, road deaths, suicide and the out-of-pocket share; higher for the rest). Indicators outside those two lists are left out."),
   cn: t("عدد المؤشرات اللي ساءت " + rows.length + " من " + CODES.length + ". أكبرها " + iname(rows[0].c) + " (" + sgn(rows[0].k.pct, 1) + "%). وجود تراجعات جوه ملف بيتحسن في معظمه معناه إن الصورة مش موحدة: نفس الفترة فيها تقدم في مؤشرات وتراجع في مؤشرات تانية، وأي جملة عامة عن «تحسن الصحة» بتخفي نص الحكاية.", rows.length + " of the " + CODES.length + " indicators worsened. The largest is " + iname(rows[0].c) + " (" + sgn(rows[0].k.pct, 1) + "%). Regressions inside a file that mostly improves mean the picture is not uniform: the same period carries gains on some indicators and losses on others, and any general statement about health improving hides half of the story."),
   ex: { what: ["كل المؤشرات اللي الرقم فيها اتحرك في الاتجاه السيئ، مش بس اللي اتحسن.", "Every indicator whose number moved in the wrong direction, not only the ones that improved."],
         ana: ["زي ما تراجع ميزانية: لازم تبص على البنود اللي زادت واللي قلت، مش على الإجمالي.", "Like reviewing a budget: you look at the lines that rose and the ones that fell, not just the total."],
         why: ["عشان متاخدش صورة وردية من متوسط الملف، وتعرف فين التراجع بالتحديد.", "So you do not take a rosy picture from the file's average, and you know exactly where the regression is."] }
  };
 },
});

ana({
 sec: "trend", inds: ["WSH_WATER_BASIC", "WSH_SANITATION_BASIC", "VACCINECOVERAGE_DTP1", "WHS8_110", "TB_1"],
 t: ["المؤشرات اللي وصلت السقف: كام فاضل من المية؟", "Indicators that reached the ceiling: how much of the hundred is left?"],
 s: ["المؤشرات اللي عدت 95% في آخر سنة، والمسافة الفاضلة للمية، ومعدل التقدم في آخر عشر سنين.", "The indicators above 95% at their latest year, the distance left to one hundred, and the pace of progress over the last ten years."],
 run: function () {
  var list = ["WSH_WATER_BASIC", "WSH_SANITATION_BASIC", "VACCINECOVERAGE_DTP1", "WHS8_110", "TB_1"], rows = [];
  list.forEach(function (c) {
   var L = latest(c, "EGY");
   if (!L || L.v < 95) return;
   var k = chg(c, "EGY", Math.max(IND[c].y0, L.y - 10), 9999);
   rows.push({ c: c, L: L, room: 100 - L.v, k: k });
  });
  if (!rows.length) return { html: note(t("مفيش مؤشر فوق 95% في آخر سنة.", "No indicator is above 95% at its latest year.")) };
  rows.sort(function (a, b) { return a.room - b.room; });
  return {
   html: tbl([t("المؤشر", "Indicator"), t("آخر قيمة", "Latest"), t("الفاضل للمية", "Left to 100"), t("التقدم في 10 سنين", "Change over 10 years")], rows.map(function (r) {
    return [esc(iname(r.c)) + " · " + nd(r.c), fmt(r.L.v, 1) + "% (" + r.L.y + ")", fmt(r.room, 1), r.k.ok ? sgn(r.k.d, 1) : "—"];
   })),
   f: "room = 100 − latest value\n" + rows[0].c + ": 100 − " + fmt(rows[0].L.v, 1) + " = " + fmt(rows[0].room, 1),
   as: t("سقف 100% افتراض رياضي: ممكن المؤشر يقف عند 97% لأن 3% من السكان في مناطق صعبة الوصول أو مش مسجلين. «الفاضل للمية» مش فجوة حقيقية بالضرورة.", "The 100% ceiling is an arithmetic assumption: an indicator can stall at 97% because 3% of the population is hard to reach or unregistered. The distance to one hundred is not necessarily a real gap."),
   cn: t(rows.length + " مؤشرات فوق 95% في آخر سنة، وأقربها للسقف " + iname(rows[0].c) + " بـ" + fmt(rows[0].L.v, 1) + "%. التقدم في المؤشرات دي بيتقاس بنقاط مئوية صغيرة، فمعدل النمو النسبي بيبان بطيء أو صفر حتى لو الحالة شبه مكتملة. أي مقارنة بينها وبين مؤشر في نص الطريق لازم تكون بنقاط مئوية مش بنسب.", rows.length + " indicators sit above 95% at their latest year, the closest to the ceiling being " + iname(rows[0].c) + " at " + fmt(rows[0].L.v, 1) + "%. Progress on these is measured in a few percentage points, so the proportional growth rate looks slow or zero even when the situation is nearly complete. Any comparison between them and an indicator halfway up has to use percentage points, not ratios."),
   ex: { what: ["المؤشرات اللي قربت من 100%، وقد إيه فاضل لها، وسرعة تقدمها.", "The indicators close to 100%, how much is left, and how fast they are moving."],
         ana: ["زي ما تقيس الوقت الفاضل في امتحان: آخر 3 دقايق مش زي أول 30 دقيقة.", "Like the time left in an exam: the last three minutes are not the same as the first thirty."],
         why: ["عشان متقارنش مؤشر شبه مكتمل بمؤشر لسه في النص وتستنتج إن الأول واقف.", "So you do not compare a nearly complete indicator with one halfway through and conclude the first is stuck."] }
  };
 },
});
