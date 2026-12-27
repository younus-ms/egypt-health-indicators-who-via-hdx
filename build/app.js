/* Egypt health (HDX) — single-file app. Engine: same approved shell as the WHO GHO pilot. */
/* ============================================================================
   صحة مصر والعالم — Egypt and the world: health
   Single-file offline app built from a WHO Global Health Observatory snapshot.
   Part 1 of 6: data, language, formatting, small helpers.
   ========================================================================== */
(function () {
"use strict";

var D = JSON.parse(document.getElementById("egy-data").textContent);
var META = D.meta, SER = D.series, CIR = D.ci || {}, QUINT = D.quintiles || {};
var IND = {}, CODES = [], CTY = {}, CTC = [];
META.indicators.forEach(function (i) { IND[i.code] = i; CODES.push(i.code); });
META.countries.forEach(function (c) { CTY[c.code] = c; CTC.push(c.code); });

/* ---------- language ---------- */
var LS = window.localStorage;
function lsGet(k, d) { try { var v = LS.getItem(k); return v === null ? d : v; } catch (e) { return d; } }
function lsSet(k, v) { try { LS.setItem(k, v); } catch (e) {} }
var DEFLANG = lsGet("egy.deflang", "ar") === "en" ? "en" : "ar";
var LANG = lsGet("egy.lang", DEFLANG) === "en" ? "en" : "ar";
function isAr() { return LANG === "ar"; }
function t(a, b) { return LANG === "ar" ? a : b; }
function cname(c) { return LANG === "ar" ? CTY[c].ar : CTY[c].en; }
function iname(code) { var i = IND[code]; return LANG === "ar" ? i.ar : i.en; }
function iunit(code) { var i = IND[code]; return LANG === "ar" ? i.unit_ar : i.unit_en; }

/* ---------- DOM ---------- */
function el(id) { return document.getElementById(id); }
function esc(s) {
  return String(s === null || s === undefined ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
function nd(s) { return '<bdi class="nd">' + s + "</bdi>"; }

/* ---------- numbers ---------- */
function fmt(v, dec) {
  if (v === null || v === undefined || (typeof v === "number" && !isFinite(v))) return "—";
  var d = dec === undefined ? 2 : dec;
  var x = Number(v);
  var a = Math.abs(x);
  if (a >= 1000) d = 0;
  return x.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
}
function sgn(v, dec) {
  if (v === null || v === undefined || !isFinite(v)) return "—";
  return (v > 0 ? "+" : v < 0 ? "−" : "") + fmt(Math.abs(v), dec);
}
function pct(v, dec) { return v === null || v === undefined || !isFinite(v) ? "—" : fmt(v, dec === undefined ? 1 : dec) + "%"; }

/* ---------- series access (missing years are simply absent) ---------- */
function obj(code, cty) { return (SER[code] && SER[code][cty]) || null; }
function years(code, cty) {
  var o = obj(code, cty); if (!o) return [];
  return Object.keys(o).map(Number).sort(function (a, b) { return a - b; });
}
function val(code, cty, y) {
  var o = obj(code, cty); if (!o) return null;
  var v = o[y]; return v === undefined ? null : v;
}
function latest(code, cty, yMax) {
  var ys = years(code, cty);
  if (yMax !== undefined) ys = ys.filter(function (y) { return y <= yMax; });
  if (!ys.length) return null;
  var y = ys[ys.length - 1];
  return { y: y, v: val(code, cty, y) };
}
function earliest(code, cty, yMin) {
  var ys = years(code, cty);
  if (yMin !== undefined) ys = ys.filter(function (y) { return y >= yMin; });
  if (!ys.length) return null;
  var y = ys[0];
  return { y: y, v: val(code, cty, y) };
}
function coverage(code, cty) {
  var ys = years(code, cty);
  if (!ys.length) return { n: 0, y0: null, y1: null, missing: [], span: 0 };
  var y0 = ys[0], y1 = ys[ys.length - 1], miss = [];
  for (var y = y0; y <= y1; y++) if (val(code, cty, y) === null) miss.push(y);
  return { n: ys.length, y0: y0, y1: y1, missing: miss, span: y1 - y0 + 1 };
}
function chg(code, cty, y0, y1) {
  var a = earliest(code, cty, y0), b = latest(code, cty, y1);
  if (!a || !b || a.y === b.y) return { ok: false };
  var n = b.y - a.y;
  return {
    ok: true, a: a.v, b: b.v, y0: a.y, y1: b.y, n: n, d: b.v - a.v,
    pct: a.v !== 0 ? ((b.v - a.v) / Math.abs(a.v)) * 100 : null,
    cagr: a.v > 0 && b.v > 0 ? Math.pow(b.v / a.v, 1 / n) - 1 : null
  };
}
/* latest value per country at or before a given year, sorted */
function rankAt(code, yMax, dir) {
  var rows = [];
  CTC.forEach(function (c) {
    var L = latest(code, c, yMax);
    if (L && L.v !== null) rows.push({ cty: c, y: L.y, v: L.v });
  });
  rows.sort(function (a, b) { return dir === "asc" ? a.v - b.v : b.v - a.v; });
  rows.forEach(function (r, i) { r.rank = i + 1; });
  return rows;
}
function rankOf(code, cty, yMax, dir) {
  var rows = rankAt(code, yMax, dir);
  for (var i = 0; i < rows.length; i++) if (rows[i].cty === cty) return rows[i];
  return null;
}
/* Pearson correlation over paired country values */
function pearson(pairs) {
  var n = pairs.length; if (n < 3) return null;
  var sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0;
  pairs.forEach(function (p) { sx += p[0]; sy += p[1]; sxx += p[0] * p[0]; syy += p[1] * p[1]; sxy += p[0] * p[1]; });
  var num = n * sxy - sx * sy;
  var den = Math.sqrt((n * sxx - sx * sx) * (n * syy - sy * sy));
  return den === 0 ? null : num / den;
}
function median(arr) {
  var a = arr.slice().sort(function (x, y) { return x - y; });
  if (!a.length) return null;
  var m = Math.floor(a.length / 2);
  return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
}

/* ---------- fragments ---------- */
function prov(code, y, extra) {
  var i = IND[code];
  var s = nd(code) + " · " + (y ? nd(String(y)) : t("كل السنوات", "all years")) +
    " · " + esc(t("منظمة الصحة العالمية عبر HDX", "WHO via HDX"));
  if (extra) s += " · " + extra;
  return '<div class="prov">' + s + "</div>";
}
function figs(items) {
  var h = '<div class="figs">';
  items.forEach(function (f) {
    h += '<div class="fig"><div class="fl">' + f[0] + '</div><div class="fv">' + f[1] +
      (f[2] ? '<span class="fu">' + f[2] + "</span>" : "") + "</div>" +
      (f[3] ? '<div class="fn">' + f[3] + "</div>" : "") + "</div>";
  });
  return h + "</div>";
}
function formula(txt) { return '<div class="formula">' + esc(txt) + "</div>"; }
function note(txt, cls) { return '<div class="note' + (cls ? " " + cls : "") + '">' + txt + "</div>"; }
function concl(txt) { return '<div class="concl"><span class="cl">' + t("الخلاصة", "Conclusion") + "</span>" + txt + "</div>"; }
function cap(txt) { return '<div class="cap">' + txt + "</div>"; }
function tbl(headers, rows, cls) {
  var h = '<div class="scroll"><table' + (cls ? ' class="' + cls + '"' : "") + "><thead><tr>";
  headers.forEach(function (x) { h += "<th>" + x + "</th>"; });
  h += "</tr></thead><tbody>";
  rows.forEach(function (r) {
    h += "<tr>";
    r.forEach(function (cell, i) {
      if (cell && typeof cell === "object" && cell.html !== undefined) h += "<td" + (cell.cls ? ' class="' + cell.cls + '"' : "") + ">" + cell.html + "</td>";
      else h += "<td" + (i > 0 ? ' class="num"' : "") + ">" + cell + "</td>";
    });
    h += "</tr>";
  });
  return h + "</tbody></table></div>";
}
function toast(msg) {
  var box = el("toast"); if (!box) return;
  box.textContent = msg; box.classList.add("on");
  clearTimeout(toast._t);
  toast._t = setTimeout(function () { box.classList.remove("on"); }, 2600);
}
function csvDownload(name, rows) {
  var out = rows.map(function (r) {
    return r.map(function (c) {
      var s = c === null || c === undefined ? "" : String(c);
      return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    }).join(",");
  }).join("\r\n");
  var blob = new Blob(["\ufeff" + out], { type: "text/csv;charset=utf-8" });
  var a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  toast(t("تم تنزيل الملف: ", "File downloaded: ") + name);
}
/* ============================================================================
   Part 2 of 6: plain explanations (every screen, chart, table, control)
   and what each indicator measures, in plain words. Arabic first, English
   second in every pair.
   ========================================================================== */
var EX = {
 "screen:overview": {
  what: ["الشاشة دي بتعرض آخر رقم نشرته منظمة الصحة العالمية لكل مؤشر من الـ32 مؤشر، لمصر، في كروت واضحة، وتحتها جدول يقول كل مؤشر من أي سنة لأي سنة وكام سنة ناقصة.",
   "This screen shows the latest number WHO published for each of the 32 indicators for Egypt in clear cards, followed by a table that says which years each indicator covers and how many years are missing."],
  ana: ["زي لوحة عدادات في عيادة: كل عداد له اسم ووحدة قياس، وتحت كل عداد ورقة مكتوب فيها مين أصدر الرقم وامتى. مش رقم واحد مبهم في نص الصفحة.",
   "Like the gauge panel of a clinic: every gauge has a name and a unit, and under each one a label saying who issued the reading and when. Not a mysterious number in the middle of the page."],
  where: ["كل الأرقام من مجموعة بيانات «مؤشرات الصحة لمصر» اللي منظمة الصحة العالمية بتنشرها على مركز بيانات المساعدات الإنسانية (HDX)، ومكتوب تحت كل كارت كود المؤشر والسنة. تاريخ السحب وبصمة كل ملف مكتوبين في صفحة المصادر.",
   "Every number comes from WHO's Health Indicators for Egypt dataset on the Humanitarian Data Exchange (HDX), and each card names the indicator code and the year. The download date and each file's fingerprint are on the sources screen."],
  why: ["عشان تاخد صورة سريعة عن صحة مصر في نص دقيقة، وفي نفس الوقت تقدر تتأكد من أي رقم بنفسك من صفحة المصادر.",
   "So you get a quick picture of Egypt's health in half a minute while still being able to check any number yourself from the sources screen."],
 },
 "screen:series": {
  what: ["الشاشة دي بتعرض المؤشر اللي تختاره سنة بسنة، لأي مجموعة من الدول العشر تحددها. الرسم بيوضح الشكل، والجدول بيعرض كل سنة برقمها.",
   "This screen shows the indicator you pick year by year, for any set of the ten countries you choose. The chart shows the shape; the table shows every year with its number."],
  ana: ["زي كشف حساب: الرسم بيوريك الاتجاه، والجدول بيوريك كل حركة بتاريخها. الاتنين من نفس البيانات.",
   "Like a bank statement: the chart shows the trend, the table shows every entry with its date. Both come from the same data."],
  where: ["من نفس ملفات HDX، بعد فلترة البُعد الصح لكل مؤشر (نوع الجنس «الجنسين» والإقامة «الإجمالي»). المؤشرات اللي فيها بُعد تاني اتحدد لها الإجمالي، والطريقة مكتوبة في صفحة المصادر.",
   "From the same HDX files, after filtering each indicator to the right dimension (sex = both sexes, residence = total). Where an indicator carries a second dimension, the total was identified, and the method is written on the sources screen."],
  why: ["عشان تشوف هل الرقم بيتحسن ولا بيتراجع، ومن إمتى، ومن غير ما حد يوصفلك الاتجاه بكلام.",
   "So you can see whether a number is improving or slipping, and since when, without anyone describing the trend for you in words."],
 },
 "screen:compare": {
  what: ["الشاشة دي بتعرض نفس المؤشر في الدول العشر، كل دولة بآخر سنة عندها، بأعمدة أفقية وجدول بالفرق عن الأعلى والأقل.",
   "This screen shows the same indicator across the ten countries, each at its own latest year, as horizontal bars plus a table of the gaps to the highest and the lowest."],
  ana: ["زي ترتيب طابور بالمدرسة: كل طالب واقف بمقاسه، بس في ناس اتقاسوا النهاردة وناس اتقاسوا من سنتين — والجدول بيقول تاريخ قياس كل واحد.",
   "Like a school height chart: everyone stands at their own height, but some were measured today and some two years ago, and the table gives each person's measurement date."],
  where: ["نفس الملفات، نفس الفلاتر. سنة كل دولة مكتوبة جنب رقمها، ومش كلهم من نفس السنة.",
   "The same files and the same filters. Each country's year is written next to its number, and they are not all from the same year."],
  why: ["عشان تعرف موقع مصر بين جيرانها وأقرانها على نفس المؤشر، من غير ما تقارن رقم من 2024 برقم من 2019 كأنهم نفس اللحظة.",
   "So you know where Egypt sits among its neighbours and peers on the same indicator, without comparing a 2024 number to a 2019 number as if they were the same moment."],
 },
 "screen:simulate": {
  what: ["الشاشة دي بتحسب إسقاط بسيط: آخر رقم مقاس لمصر + معدل تغيير تختاره أنت = رقم مستقبلي، والمعادلة مكتوبة تحته. وفيها حساب عكسي: إيه المعدل المطلوب للوصول لهدف تحدده.",
   "This screen computes a simple projection: Egypt's latest measured value plus a rate of change you choose equals a future number, with the formula written underneath. It also runs backwards: what rate would reach a target you set."],
  ana: ["زي ما تحسب فلوسك بعد 5 سنين لو حوشت مبلغ ثابت كل شهر: العملية واضحة، والنتيجة بتتغير لو غيّرت المبلغ.",
   "Like working out your savings in five years if you put aside a fixed amount each month: the arithmetic is clear, and the answer changes when you change the amount."],
  where: ["نقطة البداية رقم منشور من HDX/منظمة الصحة العالمية؛ كل اللي بعدها حساب البرنامج، ومكتوب عليه «إسقاط».",
   "The starting point is a number published by HDX/WHO; everything after it is the app's own arithmetic, labelled “projection”."],
  why: ["عشان تشوف أثر معدل معين على المدى الطويل، وتفرّق بين رقم اتقاس ورقم اتحسب — الفرق بينهم هو الفرق بين معلومة وتوقع.",
   "So you can see what a given rate does over the long run, and keep a measured number apart from a computed one. That difference is the difference between information and a guess."],
 },
 "screen:models": {
  what: ["ثمانية نماذج حسابية، كل واحد على مؤشر واحد: آخر رقم مقاس لمصر، ومعدل تختاره أنت، وإسقاط لسنة تختارها، وحساب عكسي للمعدل اللي يوصل لهدف تحدده.",
   "Eight arithmetic models, each on one indicator: Egypt's latest measured value, a rate you choose, a projection to a year you choose, and the reverse calculation for the rate that reaches a target you set."],
  ana: ["زي ما تجرب ثلاث سرعات في مشوار واحد: نفس نقطة البداية، وكل سرعة بتوصلك في وقت مختلف.",
   "Like trying three speeds on the same trip: the same starting point, and each speed gets you there at a different time."],
  where: ["نقطة البداية رقم منشور من HDX/منظمة الصحة العالمية؛ كل اللي بعدها حساب البرنامج ومكتوب عليه «إسقاط»، والفرق بينهم واضح في الرسم والجدول.",
   "The starting point is a number published by HDX/WHO; everything after it is the app's own arithmetic labelled “projection”, and the difference is visible in both the chart and the table."],
  why: ["عشان تفرّق بين رقم اتقاس ورقم اتحسب، وتشوف حجم المعدل المطلوب لهدف قبل ما تقرر إن الهدف واقعي.",
   "So you can keep a measured number apart from a computed one, and see the rate a target requires before deciding whether it is realistic."],
 },
 "screen:analyses": {
  what: ["52 تحليلاً مرقّماً في ستة أقسام. كل تحليل بيحسب أرقامه من اللقطة المخزّنة، وبيعرض المعادلة بالأرقام الحقيقية، والافتراض، وخلاصة مكتوبة.",
   "Fifty-two numbered analyses in six sections. Each one computes its figures from the stored snapshot and shows the formula with real numbers, the assumption, and a written conclusion."],
  ana: ["زي 52 سؤال امتحان محلول: كل سؤال بإجابته وخطوات الحل، مش نتيجة نهائية بس.",
   "Like 52 worked exam questions: each with its answer and the steps, not just a final result."],
  where: ["كل الأرقام من نفس اللقطة المدمجة في الملف؛ مفيش أي رقم مكتوب بالإيد في التحليلات.",
   "Every number comes from the same snapshot embedded in the file; none of the analysis numbers is typed by hand."],
  why: ["عشان أي حد يقدر يعيد الحساب بنفسه ويتأكد، ويعرف على أي افتراض الرقم واقف.",
   "So anyone can redo the arithmetic and check it, and know which assumption a number stands on."],
 },
 "screen:sources": {
  what: ["الشاشة دي بتقول البيانات جاية منين بالظبط: اسم مجموعة البيانات، رابط كل ملف، حجمه، بصمة SHA-256، تاريخ آخر تحديث، والترخيص وشروطه. وفيها جدول بأبعاد كل مؤشر والملاحظات على جودة البيانات.",
   "This screen says exactly where the data came from: the dataset name, each file's link, size and SHA-256 fingerprint, its last-modified date, and the licence with its conditions. It also carries a table of each indicator's dimensions and the data-quality notes."],
  ana: ["زي الفاتورة الأصلية محفوظة مع الحساب: لو حد شك في رقم، يرجع للورقة الأصلية.",
   "Like keeping the original receipt with the accounts: if anyone doubts a number, they go back to the original sheet."],
  where: ["روابط HDX المباشرة ومخرجات سحب فعلية محفوظة في ملف المصادر، ومنسوخة في الـzip المصدر.",
   "The direct HDX links and the actual download record are saved in the sources file and copied into the source zip."],
  why: ["عشان البيانات المفتوحة قيمة، والبيانات اللي مصدرها مش معروف مش قيمة. ولو المنظمة حدّثت رقم، تقدر تشوف الفرق.",
   "Because open data is only worth something when its origin is known. And if the publisher revises a number, you can see the difference."],
 },
 "chart:overview-le": {
  what: ["خط بيوضح متوسط العمر المتوقع في مصر من سنة لسنة. كل نقطة سنة منشورة، والخط بيقف عند أي سنة ناقصة ويكمل بعدها.",
   "A line of Egypt's life expectancy year by year. Each dot is a published year, and the line stops at any missing year and resumes after it."],
  ana: ["زي رسم بياني للحرارة: الشكل بيبان في لمحة، لكن القرار بيتاخد من الأرقام اللي تحته.",
   "Like a temperature chart: the shape is visible at a glance, but the decision comes from the numbers underneath."],
  where: ["منظمة الصحة العالمية، تقديرات الأمم المتحدة لتوقعات الحياة، سنوية 2000–2023.",
   "WHO, UN life-table estimates, annual 2000–2023."],
  why: ["عشان تشوف الهبوط والصعود بوضوح: أي سنة كانت أسوأ، وأي سنة رجعت.",
   "So the dips and recoveries are visible: which year was worst, and which year recovered."],
 },
 "chart:series": {
  what: ["خط لكل دولة على حدة لنفس المؤشر. النقط هي السنوات اللي فيها رقم منشور فقط.",
   "One line per country for the same indicator. Dots are the years that carry a published number only."],
  ana: ["زي خطوط سباق على مضمار واحد: كل متسابق بخط، والمحور الأفقي هو الزمن — والمتسابق اللي خطه بيقف مش بيختفي، هو بس مش متسجل في السنة دي.",
   "Like lanes in a race: one line each, the horizontal axis is time, and a line that stops is not a runner who vanished, it is a year with no recorded number."],
  where: ["نفس ملفات HDX بعد فلترة الأبعاد. مفيش أي استيفاء بين نقطتين.",
   "The same HDX files after dimension filtering. Nothing is interpolated between two dots."],
  why: ["عشان تقارن الاتجاهات مش الأرقام المفردة، وتعرف فين البيانات نفسها ناقصة.",
   "So you compare trends rather than single numbers, and you can see where the data itself is thin."],
 },
 "chart:compare": {
  what: ["أعمدة أفقية: كل عمود دولة، طوله قيمتها في آخر سنة عندها. المحور بيبدأ من صفر عشان الفروق تبان بمقاسها الحقيقي.",
   "Horizontal bars: one per country, its length is that country's value in its own latest year. The axis starts at zero so differences show at their true size."],
  ana: ["زي مسطرة على الحائط: اللي واقف جنب العلامة بيبان طوله الحقيقي، لو قصّيت أول المسطرة كل الأطوال هتبان متساوية.",
   "Like a height chart on a wall: someone standing against it shows their true height; cut the bottom off the ruler and everyone looks the same."],
  where: ["آخر قيمة منشورة لكل دولة، وسنة كل واحدة مكتوبة في الجدول تحتها.",
   "The latest published value for each country, with each country's year in the table below."],
  why: ["عشان الترتيب ما يخدعش: الفرق الصغير في الرسم ممكن يكون كبير في الواقع، والفرق الكبير ممكن يكون سنة قديمة.",
   "So the ranking does not mislead: a small visual gap can be large in reality, and a large gap can be an old year."],
 },
 "chart:sim": {
  what: ["خط متصل للبيانات المنشورة، وخط متقطع للإسقاط المحسوب. الاثنان على نفس المحور، والفاصل بينهم هو سنة الأساس.",
   "A solid line for published data and a dashed line for the computed projection, on the same axis, split at the base year."],
  ana: ["زي خط الطريق اللي بيوصل المدينة بالخريطة: الجزء اللي مشيته معروف، والجزء اللي جاي مستقيم لأنه مبني على نفس السرعة.",
   "Like a route line from the city to the map: the part already travelled is known, and the rest is straight because it assumes the same speed."],
  where: ["الجزء المتصل من HDX/منظمة الصحة العالمية؛ الجزء المتقطع حساب البرنامج من المعدل اللي في الخانة.",
   "The solid part is HDX/WHO; the dashed part is the app's arithmetic from the rate in the box."],
  why: ["عشان تشوف بعينك فين تنتهي المعلومة ويبدأ الحساب.",
   "So you can see with your own eyes where the information ends and the arithmetic begins."],
 },
 "table:coverage": {
  what: ["جدول بيقول لكل مؤشر: أول سنة فيها رقم، آخر سنة، عدد السنوات اللي فيها رقم، وعدد السنوات الناقصة وأسماءها.",
   "A table that gives, for each indicator, the first year with a number, the last year, how many years carry a number, and how many years are missing, by name."],
  ana: ["زي كشف حضور: مش بس مين حاضر، كمان مين غايب بالاسم.",
   "Like an attendance sheet: not only who is present, but who is absent, by name."],
  where: ["محسوب من اللقطة المخزّنة، اللي هي نسخة من ملفات HDX.",
   "Computed from the stored snapshot, which is a copy of the HDX files."],
  why: ["عشان تعرف قبل ما تقارن: مؤشر فيه 70 سنة غير مؤشر فيه 9 سنوات، والفرق ده مهم.",
   "So you know before comparing: an indicator with 70 years is not the same as one with 9."],
 },
 "table:series": {
  what: ["كل سنة في صف، وكل دولة في عمود، والرقم في الخانة. الخانة اللي فيها شرطة معناها مفيش رقم منشور للسنة دي.",
   "One row per year, one column per country, the number in the cell. A dash means no published number for that year."],
  ana: ["زي جدول مباريات: النتيجة في الخانة، والشرطة معناها الماتش ماتلعبش، مش إنه انتهى صفر.",
   "Like a fixture table: the result sits in the cell, and a dash means the match was not played, not that it ended nil."],
  where: ["نفس اللقطة، بدون أي تعديل.",
   "The same snapshot, unmodified."],
  why: ["عشان تقدر تنقل الأرقام لـExcel وتشتغل عليها بنفسك.",
   "So you can move the numbers into Excel and work on them yourself."],
 },
 "table:compare": {
  what: ["لكل دولة: القيمة، سنتها، عدد السنوات المتاحة، والفرق عن الأقل وعن الأعلى.",
   "For each country: the value, its year, the number of years available, and the gap to the lowest and to the highest."],
  ana: ["زي مقارنة أسعار في السوق: السعر لوحده مش كفاية، لازم تعرف تاريخه ومن أنهي محل.",
   "Like comparing prices in a market: the price alone is not enough; you need its date and which shop."],
  where: ["محسوب من القيم المعروضة في نفس الجدول.",
   "Computed from the values shown in the same table."],
  why: ["عشان الفرق يبقى رقم، مش إحساس.",
   "So the gap becomes a number rather than an impression."],
 },
 "ctl:indicator": {
  what: ["قائمة المؤشرات: كل مؤشر باسمه ووحدته. تغيير المؤشر بيعيد رسم الشاشة كلها بالبيانات الجديدة.",
   "The indicator list: each indicator with its name and unit. Changing it redraws the whole screen with the new data."],
  ana: ["زي ما تختار قناة في التلفزيون: نفس الجهاز، محتوى مختلف.",
   "Like changing the channel on a television: the same set, different content."],
  where: ["كل مؤشر مكتوب جنبه كوده الرسمي، وتقدر ترجع لصفحة المؤشر عند المنظمة لتفاصيل طريقة التقدير.",
   "Each indicator is listed with its official code, and you can go to WHO's indicator page for how the estimate is made."],
  why: ["عشان ماتخلطش بين مؤشرين شبه بعض: «وفيات الأطفال» و«وفيات الرضّع» مش نفس الرقم ولا نفس المعنى.",
   "So you do not mix up two similar indicators: under-five mortality and infant mortality are neither the same number nor the same meaning."],
 },
 "ctl:countries": {
  what: ["أزرار الدول: تضغط على دولة تظهر أو تختفي من الرسم والجدول. مصر ثابتة عشان تفضل المرجع.",
   "Country buttons: press one to show or hide it in the chart and table. Egypt stays fixed as the reference."],
  ana: ["زي ما تشيل ورق من على ترابيزة: اللي سايب اللي محتاجه بس، من غير ما تضيع الأصلي.",
   "Like clearing paper off a table: you keep only what you need without losing the original."],
  where: ["قائمة الدول ثابتة في الملف: مصر، ثم خمس دول مقارنة، ثم أربع دول مجاورة.",
   "The country list is fixed in the file: Egypt, then five comparison countries, then four neighbours."],
  why: ["عشان المقارنة تبقى على قد السؤال، مش على قد المساحة.",
   "So the comparison is as wide as the question, not as wide as the space."],
 },
 "ctl:export": {
  what: ["زر التنزيل بيطلع الأرقام المعروضة نفسها في ملف CSV بترميز UTF-8 مع علامة BOM، عشان العربي يفتح صح في Excel.",
   "The download button writes the numbers on screen to a CSV file in UTF-8 with a BOM, so Arabic opens correctly in Excel."],
  ana: ["زي ما تصوّر الصفحة، بس بجدول تقدر تعدّل فيه.",
   "Like photographing the page, except you get an editable table."],
  where: ["من نفس اللقطة المدمجة، مش من الإنترنت.",
   "From the same embedded snapshot, not from the internet."],
  why: ["عشان تقدر تعمل حسابك الخاص من غير ما تعيد كتابة الأرقام.",
   "So you can do your own arithmetic without retyping the numbers."],
 },
 "method:formula": {
  what: ["كل معادلة مستخدمة مكتوبة نصاً تحت التحليل اللي بيستخدمها، بنفس الرموز، وبأرقام حقيقية من البيانات.",
   "Every formula used is written out under the analysis that uses it, with the same symbols and real numbers from the data."],
  ana: ["زي وصفة طبخ مكتوبة: تقدر تعيدها بنفسك وتشوف النتيجة.",
   "Like a written recipe: you can repeat it yourself and see the result."],
  where: ["المعادلات مكتوبة في البرنامج، وبتشتغل على الأرقام المخزّنة فقط.",
   "The formulas live in the app and operate only on the stored numbers."],
  why: ["عشان ماتكونش مضطر تثق في رقم من غير ما تعرف إزاي اتولد.",
   "So you never have to trust a number without knowing how it was produced."],
 },
 "method:missing": {
  what: ["السنة اللي المنظمة مش ناشرة فيها رقم بتفضل فاضية: مفيش صفر، مفيش متوسط، مفيش سحب من سنة قريبة.",
   "A year with no published number stays empty: no zero, no average, no borrowing from a nearby year."],
  ana: ["زي فجوة في سلم: مش بتحط لوح خشب من عندك عشان تعدي، بتكتب إن في فجوة.",
   "Like a missing rung on a ladder: you do not fit your own plank to climb over it, you write down that there is a gap."],
  where: ["محسوب من اللقطة: أي سنة بين أول وآخر سنة منشورة وملهاش رقم بتتحسب ناقصة وبتتسمّى.",
   "Computed from the snapshot: any year between the first and last published year with no number is counted and named as missing."],
  why: ["عشان الفرق بين «صفر» و«مش معروف» هو الفرق بين قرار صح وقرار غلط.",
   "Because the difference between zero and unknown is the difference between a right decision and a wrong one."],
 },
 "method:licence": {
  what: ["الترخيص هو الشرط القانوني لاستخدام البيانات: نسبة العمل للمنظمة، عدم الاستخدام التجاري، والمشاركة بالمثل.",
   "The licence is the legal condition for using the data: attribution to WHO, no commercial use, and share-alike."],
  ana: ["زي استعارة كتاب من مكتبة: مسموح تقراه وتقتبس منه بشرط تذكر المصدر ومتبيعهوش.",
   "Like borrowing a library book: you may read and quote it, provided you credit it and do not sell it."],
  where: ["مكتوب في صفحة مجموعة البيانات على HDX، ومنسوخ في صفحة المصادر جوه البرنامج.",
   "Stated on the HDX dataset page and copied on the sources screen inside the app."],
  why: ["عشان تستخدم البيانات وأنت مطمّن، وتعرف إن أي استخدام تجاري محتاج موافقة كتابية من المنظمة.",
   "So you use the data on solid ground, knowing that commercial use needs written permission from WHO."],
 },
};

/* per-indicator explanations: what / analogy / why.  The "where" line is generated
   from the snapshot metadata for every indicator, so it always names the real series,
   its second dimension (if any) and its year span. */
var INDEX = {};
var IDX = {
 "WHOSIS_000001": [
  ["متوسط عدد السنوات اللي متوقع مولود في سنة معينة يعيشها لو ظلت معدلات الوفاة في كل عمر زي ما هي في السنة دي. رقم متوسط للسكان، مش عمر أي شخص بعينه.",
   "The average number of years a newborn in a given year would live if death rates at every age stayed as they were that year. An average for the population, not the lifespan of any one person."],
  ["زي متوسط طول الفصل الدراسي: الطلبة بيحضروا أيام مختلفة، والمتوسط بيوصف الفصل كله ومش بيوصف طالب واحد.",
   "Like the average attendance of a school term: students attend different numbers of days, and the average describes the class, not one student."],
  ["أقصر مؤشر يلخص نتيجة الصحة كلها: تغذية، عدوى، رعاية، أمان. لما يزيد معناها الناس بتعيش أطول، ومش بالضرورة أصح.",
   "The shortest summary of the whole health system's result: nutrition, infection, care, safety. When it rises, people live longer, which does not by itself mean healthier."]
 ],
 "WHOSIS_000002": [
  ["عدد السنوات اللي متوقع يعيشها المولود في صحة جيدة، بدون مرض أو عجز يمنعه من حياته اليومية. دايماً أقل من متوسط العمر المتوقع.",
   "The years a newborn is expected to live in good health, without illness or disability limiting daily life. Always lower than life expectancy."],
  ["زي عمر العربية: عدد الكيلومترات اللي قطعتها مش نفس عدد الكيلومترات اللي قطعتها وهي سليمة.",
   "Like a car's age: the distance it has covered is not the same as the distance it covered while running well."],
  ["الفرق بين المؤشرين بيقول كام سنة بتعيشها في مرض أو عجز — وهو اللي بيحدد الضغط الحقيقي على الأسرة والنظام الصحي.",
   "The gap between the two says how many years are lived in illness or disability, which is what actually presses on families and on the health system."]
 ],
 "MDG_0000000007": [
  ["احتمال إن طفل يموت قبل ما يكمل خمس سنين، لكل 1000 مولود حي. مقياس لصحة الأطفال وللظروف اللي بيعيشوا فيها.",
   "The probability that a child dies before turning five, per 1,000 live births. A measure of child health and of the conditions children live in."],
  ["زي نسبة الطلبة اللي مايكملوش أول خمس سنين دراسية من كل ألف داخلين: بيوصف المدرسة كلها، مش طالب بعينه.",
   "Like the share of pupils who do not finish the first five school years out of every thousand who enrol: it describes the school, not one pupil."],
  ["رقم واحد بيجمع تأثير التغذية والمياه والتطعيم والرعاية الأساسية ومستوى الفقر، وعشان كده بيستخدم كأهم مؤشر تنموي.",
   "One number that combines nutrition, water, vaccination, basic care and poverty, which is why it is used as the headline development indicator."]
 ],
 "MDG_0000000001": [
  ["احتمال إن المولود يموت قبل ما يكمل سنة واحدة، لكل 1000 مولود حي. بيركز على أول سنة، وهي أخطر سنة في حياة الطفل.",
   "The probability that a newborn dies before turning one, per 1,000 live births. It concentrates on the first year, the riskiest in a child's life."],
  ["زي أول يوم في مصنع جديد: أي عطل صغير في أول ساعات بيوقف كل حاجة، وبعد كده الجهاز بيثبت.",
   "Like the first day of a new factory: a small fault in the first hours stops everything, and after that the machine settles."],
  ["بيرصد أثر رعاية الحمل والولادة والرضاعة والتطعيم في السنة الأولى — وده اللي بيتحسن أسرع لما الرعاية الأساسية تتحسن.",
   "It tracks the effect of antenatal care, delivery care, breastfeeding and infant vaccination, which is what moves fastest when primary care improves."]
 ],
 "WHOSIS_000003": [
  ["احتمال الوفاة في أول 28 يوم من الحياة، لكل 1000 مولود حي. أصعب جزء في وفيات الأطفال على التحسين لأنه مرتبط بالولادة نفسها.",
   "The probability of dying in the first 28 days of life, per 1,000 live births. The hardest part of child mortality to reduce, because it is tied to birth itself."],
  ["زي أول 28 يوم في ورشة: لو المكان والتجهيزات مش جاهزين، الخسارة بتحصل قبل ما الشغل يبدأ.",
   "Like the first 28 days in a workshop: if the place and equipment are not ready, the loss happens before the work begins."],
  ["لما وفيات حديثي الولادة تفضل عالية بينما وفيات الأطفال تنزل، معناها إن الرعاية بعد الولادة بتتحسن أسرع من رعاية الولادة نفسها.",
   "When neonatal deaths stay high while overall child deaths fall, it means post-natal care is improving faster than care at birth."]
 ],
 "CM_01": [
  ["عدد وفيات الأطفال تحت 5 سنوات في الدولة في سنة معينة، بالعدد مش بالنسب. بيقول حجم المشكلة، مش احتمالها.",
   "The number of under-five deaths in the country in a given year, as a count rather than a rate. It says the size of the problem, not the risk."],
  ["زي عدد الحوادث في طريق: ممكن المعدل ينزل والناس تزيد، فعدد الحوادث يفضل زي ما هو.",
   "Like accidents on a road: the rate can fall while traffic grows, so the number of accidents stays the same."],
  ["المعدل والنسبة بيقولوا الخطر، والعدد بيقول الحمل الفعلي على المستشفيات والأسر — والاتنين بيتحركوا بشكل مختلف لما عدد المواليد يزيد.",
   "The rate says the risk and the count says the actual load on hospitals and families, and the two move differently when births grow."]
 ],
 "WHOSIS_000004": [
  ["احتمال إن شخص عنده 15 سنة يموت قبل ما يكمل 60، لكل 1000. بيقيس الوفاة في سن العمل، وهي اللي بتضرب الاقتصاد والأسرة.",
   "The probability that a 15-year-old dies before turning 60, per 1,000. It measures death in working age, which hits the economy and the household."],
  ["زي ما تقيس احتمال إن موظف يسيب الشغل قبل المعاش: مش بيقول حاجة عن طول العمر، بيقول حاجة عن وسط الشغل.",
   "Like measuring the chance an employee leaves before retirement: it says nothing about lifespan, it says something about the middle of working life."],
  ["بيتحرك مع الحوادث وأمراض القلب والسرطان أكثر من تحركه مع أمراض الطفولة، عشان كده بيقرأ حالة مختلفة عن وفيات الأطفال.",
   "It moves with injuries, heart disease and cancer more than with childhood illness, so it reads a different part of the picture from child mortality."]
 ],
 "NCDMORT3070": [
  ["احتمال إن شخص عنده 30 سنة يموت قبل 70 من واحد من أربع مجموعات: قلب وأوعية، سرطان، سكري، أمراض تنفسية مزمنة. هدف أممي معلن.",
   "The probability that a 30-year-old dies before 70 from one of four groups: cardiovascular disease, cancer, diabetes or chronic respiratory disease. A declared global target."],
  ["زي احتمال إن عربية تعطل تعطل نهائي قبل 20 سنة من الخدمة، بسبب أربع أعطال معروفة مش أي عطل.",
   "Like the chance a car fails for good before 20 years of service, from four known faults rather than any fault."],
  ["أغلب الوفيات المبكرة في العالم دلوقتي سببها الأمراض غير المعدية، والمؤشر ده بيقيسها في السن اللي بتضرب فيها الإنتاجية.",
   "Most premature deaths worldwide now come from non-communicable diseases, and this indicator measures them at the age where they hit productivity."]
 ],
 "MH_12": [
  ["عدد الوفيات بالانتحار لكل 100 ألف نسمة في السنة، بعد تعديل الأعمار. الأرقام عادة أقل من الواقع لأن كثير من الوفيات بتتسجل بسبب تاني.",
   "Suicide deaths per 100,000 population per year, age-adjusted. The numbers are usually lower than reality because many deaths are registered under another cause."],
  ["زي عدد الحوادث اللي بتتبلغ للشرطة: مش كل اللي حصل بيتبلغ، واللي بيتبلغ مش كل اللي حصل.",
   "Like the number of incidents reported to the police: not everything that happened is reported, and what is reported is not everything that happened."],
  ["مؤشر مباشر على صحة الصحة النفسية في المجتمع، والتحسن فيه بيعتمد على خدمات نفسية متاحة ووصمة أقل، مش على الوعظ.",
   "A direct signal of mental health in a society, and moving it depends on available mental-health services and less stigma, not on exhortation."]
 ],
 "NCD_DIABETES_PREVALENCE_AGESTD": [
  ["نسبة البالغين 18 سنة وأكثر اللي عندهم سكري، بعد تعديل أعمارهم عشان المقارنة تبقى عادلة بين دول أعمارها مختلفة.",
   "The share of adults aged 18 and over living with diabetes, after adjusting for age so the comparison between countries with different age structures is fair."],
  ["زي نسبة موظفين عندهم تأمين صحي في شركتين: لو شركة موظفيها أكبر سناً، النسبة هتبان أعلى حتى لو الخدمة زيها — التعديل العمري بيصلّح ده.",
   "Like the share of employees with health cover at two firms: if one has older staff the share looks higher even with the same cover, and age adjustment corrects for that."],
  ["السكري بيمشي مع زيادة الوزن وقلة الحركة، وتكلفته بتقع على الأسرة والنظام الصحي سنين طويلة — مش وفاة سريعة، عبء ممتد.",
   "Diabetes travels with excess weight and inactivity, and its cost falls on families and the health system for years. Not a quick death, a long burden."]
 ],
 "NCD_BMI_25A": [
  ["نسبة البالغين اللي مؤشر كتلة الجسم عندهم 25 أو أكثر (زيادة وزن أو سمنة)، بعد تعديل الأعمار.",
   "The share of adults whose body-mass index is 25 or above (overweight or obese), age-adjusted."],
  ["زي نسبة عربيات في مدينة محتاجة صيانة: العدد نفسه مش بيقول حاجة عن نوع العطل، بس بيقول حجم الضغط على الورش.",
   "Like the share of cars in a city that need servicing: the number does not say what the fault is, but it says the size of the load on the workshops."],
  ["زيادة الوزن مقدمة لسكري وضغط وأمراض قلب، وبتزيد بالعمر وبطريقة الأكل وقلة الحركة — يعني مؤشر بيقيس النمط الحياتي مش مجرد جسم.",
   "Excess weight is the road to diabetes, high blood pressure and heart disease, and it rises with age, diet and inactivity, so it measures a way of living rather than a body."]
 ],
 "NCD_BMI_30A": [
  ["نسبة البالغين اللي مؤشر كتلة الجسم عندهم 30 أو أكثر (سمنة)، بعد تعديل الأعمار. أشد من زيادة الوزن.",
   "The share of adults with a body-mass index of 30 or above (obesity), age-adjusted. A stricter threshold than overweight."],
  ["زي الفرق بين عربية محتاجة صيانة وعربية واقفة على الرصيف: الاتنين مش حلوين، بس التانية مش بتتحرك.",
   "Like the difference between a car needing service and one stuck on the kerb: neither is good, but the second is not moving."],
  ["السمنة مرتبطة بأعلى تكلفة علاجية وأعلى خطر للسكري وأمراض القلب، والفرق بينها وبين زيادة الوزن بيقول شدة المشكلة مش بس وجودها.",
   "Obesity carries the highest treatment cost and the highest risk of diabetes and heart disease, and the gap between it and overweight says how severe the problem is, not only that it exists."]
 ],
 "NCD_PAA": [
  ["نسبة البالغين اللي ما بيحققوش الحد الأدنى الموصى به من النشاط البدني (150 دقيقة معتدلة أو 75 شديدة أسبوعياً)، بعد تعديل الأعمار.",
   "The share of adults not reaching the recommended minimum of physical activity (150 moderate or 75 vigorous minutes a week), age-adjusted."],
  ["زي موظف بيقعد على مكتبه 8 ساعات وبيعتبر المشي للعربية رياضة: الجسم بيتحرك، بس مش بالمقدار اللي بيحفظ صحته.",
   "Like an office worker who sits for eight hours and counts the walk to the car as exercise: the body moves, but not by the amount that protects health."],
  ["قلة الحركة عامل خطر مستقل لسكري وقلب وأمراض نفسية، وسهل القياس والتغيير نسبياً — عشان كده بيستخدم كمؤشر قابل للتدخل.",
   "Inactivity is an independent risk factor for diabetes, heart disease and mental illness, and it is comparatively easy to measure and change, which is why it is used as an actionable indicator."]
 ],
 "SA_0000001688": [
  ["كمية الكحول الصافي المستهلكة للفرد في السنة (15 سنة وأكثر)، كمتوسط ثلاث سنوات. بيقيس الاستهلاك المسجل، مش الضرر الناتج.",
   "Litres of pure alcohol consumed per person per year (15+), averaged over three years. It measures recorded consumption, not the harm that follows."],
  ["زي متوسط استهلاك بنزين لكل عربية في بلد: بيقول حاجة عن السلوك، ومش بيقول حاجة عن عدد الحوادث.",
   "Like average petrol use per car in a country: it says something about behaviour and nothing about the number of crashes."],
  ["في دول قليلة الاستهلاك المسجل، الرقم الصغير ممكن يعكس ثقافة أو منع أو عدم تسجيل، مش صحة أعلى بالضرورة — لازم يتقرأ بحذر.",
   "Where recorded consumption is low, the small number can reflect culture, prohibition or missing records rather than better health, so it has to be read with care."]
 ],
 "HWF_0001": [
  ["عدد الأطباء لكل 10 آلاف نسمة. بيقيس توفر الكوادر، مش جودة العمل ولا توزيعهم على المحافظات.",
   "The number of medical doctors per 10,000 population. It measures the supply of staff, not the quality of their work or how they are spread across regions."],
  ["زي عدد المدرسين في مدرسة: بيقول حجم الكادر، ومش بيقول مستوى التدريس ولا كام فصل لكل مدرس.",
   "Like the number of teachers in a school: it says the size of the staff and nothing about teaching quality or class loads."],
  ["نقص الأطباء بيظهر أول ما يظهر في المناطق الريفية وفي الطوارئ، والنسبة الوطنية بتخفي التوزيع — عشان كده بتتقرأ مع أسرّة المستشفيات والتمريض.",
   "A shortage of doctors shows first in rural areas and in emergencies, and the national average hides the distribution, which is why it is read alongside hospital beds and nursing staff."]
 ],
 "HWF_0006": [
  ["عدد هيئة التمريض والقبالة لكل 10 آلاف نسمة. في أنظمة كتير التمريض هو اللي بيشيل الرعاية اليومية فعلياً.",
   "Nursing and midwifery personnel per 10,000 population. In many systems nurses carry most of day-to-day care."],
  ["زي عدد أفراد الأمن في مول: مش الظاهر في الصورة، بس من غيره المول مش شغال.",
   "Like the security staff in a mall: not in the picture, but without them the mall does not run."],
  ["نسبة التمريض للأطباء بتقول شكل النظام: نظام بيركز على المستشفيات ولا على الرعاية الأولية، والاتنين بيعالجوا حاجات مختلفة.",
   "The nurse-to-doctor ratio says what kind of system this is: one built around hospitals or one built around primary care, and the two treat different things."]
 ],
 "WHS6_102": [
  ["عدد أسرّة المستشفيات لكل 10 آلاف نسمة. بيقيس الطاقة الاستيعابية للعلاج داخل المستشفى، ومش بيقيس كفاءتها.",
   "Hospital beds per 10,000 population. It measures inpatient capacity, not how well that capacity is used."],
  ["زي عدد الكراسي في قاعة: لو الكراسي كتير والقاعة فاضية مفيش مشكلة، ولو قليلة والحدث كبير في زحمة.",
   "Like seats in a hall: many seats and an empty hall is no problem; few seats and a big event is a crowd."],
  ["الأسرّة لوحدها مش كافية: مستشفى بأسرّة كتير وبدون أطباء وتمريض مش مستشفى. عشان كده بتتقرأ مع الكوادر والإنفاق.",
   "Beds alone are not enough: a hospital with many beds and no doctors or nurses is not a hospital, which is why this is read with staff and spending."]
 ],
 "GHED_CHE_pc_US_SHA2011": [
  ["ما ينفقه البلد على الصحة لكل شخص في السنة بالدولار الأمريكي، بأسعار الصرف الجارية، حسب نظام الحسابات الصحية.",
   "What the country spends on health per person per year in US dollars at current exchange rates, under the health accounts system."],
  ["زي مصروف البيت على الدوا والطبيب مقسوم على عدد أفراد البيت: بيقول المتوسط، مش بيقول مين بيدفع ولا مين بيستفيد.",
   "Like a household's spending on medicine and doctors divided by the number of people: it gives the average, not who pays or who benefits."],
  ["الإنفاق للفرد بيتأثر بسعر الصرف وبحجم الاقتصاد، فمقارنة دول ببعضها بتحتاج حذر — لكن اتجاهه عبر السنين في نفس البلد مفيد جداً.",
   "Spending per person is pushed around by the exchange rate and the size of the economy, so comparing countries needs care, but its trend inside one country over time is very informative."]
 ],
 "GHED_OOPSCHE_SHA2011": [
  ["نسبة ما يدفعه الناس من جيبهم مباشرة من إجمالي الإنفاق على الصحة. أعلى نسبة معناها إن الأسرة بتتحمل المخاطرة المالية للعلاج.",
   "The share of health spending paid directly by households. A higher share means families carry the financial risk of illness."],
  ["زي ما تدفع تمن كل حاجة كاش في السوق بدل تأمين: لو حصلت مصيبة كبيرة، الحساب كله عليك.",
   "Like paying cash for everything instead of being insured: if something big happens, the bill is yours."],
  ["لما النسبة دي تعدي حدود معينة، العلاج بيبقى سبب فقر — والمؤشر ده من أهم مؤشرات العدالة في النظام الصحي، مش مجرد رقم مالي.",
   "Once this share passes a certain level, treatment becomes a cause of poverty, which makes it one of the key fairness indicators of a health system rather than just a financial number."]
 ],
 "GHED_GGHE-DCHE_SHA2011": [
  ["نسبة الإنفاق الحكومي العام على الصحة من إجمالي الإنفاق الصحي. بتقول قد إيه النظام معتمد على الحكومة مش على جيب المواطن.",
   "The share of health spending that comes from government. It says how far the system rests on public funding rather than on households."],
  ["زي مدرسة: لو المصاريف بتتدفع من الحكومة النسبة كبيرة، ولو كل طالب بيدفع من جيبه النسبة صغيرة — والمدرسة نفسها.",
   "Like a school: if fees are paid publicly the share is large; if each pupil pays, the share is small — same school."],
  ["الإنفاق الحكومي بيحمي الأسر من المفاجآت، والتحول من الجيب للحكومة (أو العكس) هو أهم تغيير في تمويل الصحة.",
   "Public spending protects families from shocks, and the shift from households to government, or the reverse, is the most important change in health financing."]
 ],
 "GHED_CHEGDP_SHA2011": [
  ["الإنفاق الصحي كنسبة من الناتج المحلي الإجمالي: قد إيه البلد بيحط من ثروته في الصحة.",
   "Health spending as a share of GDP: how much of the country's output goes to health."],
  ["زي نسبة إيجار الشقة من مرتبك: لو النسبة زادت بسرعة، ممكن تكون الزيادة في الإيجار أو نقص في المرتب.",
   "Like rent as a share of your salary: a fast rise can be the rent going up or the salary coming down."],
  ["النسبة بتتحرك مع النمو الاقتصادي نفسه، فالنزول مش معناه بالضرورة تقليل الإنفاق الصحي — لازم تتقرأ مع الإنفاق للفرد.",
   "The share moves with economic growth itself, so a fall does not necessarily mean less health spending, and it has to be read with spending per person."]
 ],
 "WHS8_110": [
  ["نسبة الأطفال في عمر سنة اللي خدوا الجرعة الأولى من لقاح الحصبة، حسب تقديرات منظمة الصحة العالمية واليونيسف.",
   "The share of one-year-olds who received the first measles dose, per WHO and UNICEF estimates."],
  ["زي نسبة الطلبة اللي خدوا الكتاب في أول أسبوع: بتقول التوصيل وصل ولا لأ، مش بتقول الطالب فهم.",
   "Like the share of pupils who got the book in the first week: it says delivery arrived, not that the pupil understood."],
  ["الحصبة من أسرع الأمراض انتشاراً، وتغطية 95% مطلوبة لوقف الانتشار. الرقم ده بيقول قد إيه النظام بيوصل لكل طفل.",
   "Measles spreads faster than almost anything, and 95% coverage is needed to stop it, so this number says how far the system reaches every child."]
 ],
 "VACCINECOVERAGE_DTP1": [
  ["نسبة الأطفال اللي خدوا الجرعة الأولى من لقاح الدفتيريا والتيتانوس والسعال الديكي. بتقيس الوصول لأول تلامس مع التطعيم.",
   "The share of children who received the first diphtheria-tetanus-pertussis dose. It measures reaching the first contact with vaccination."],
  ["زي نسبة البيوت اللي وصلهالها عداد كهرباء: بتقيس التوصيل الأول، مش الاستهلاك.",
   "Like the share of homes connected to electricity: it measures the first connection, not consumption."],
  ["الفرق بين تغطية الجرعة الأولى والجرعات اللي بعدها بيقول قد إيه الأسر بتكمل التطعيم — وده اختبار لثقة الناس في الخدمة.",
   "The gap between the first dose and later doses says how well families complete vaccination, and that is a test of trust in the service."]
 ],
 "MDG_0000000020": [
  ["عدد حالات السل الجديدة والمتكررة لكل 100 ألف نسمة في السنة، تقدير من برنامج السل العالمي.",
   "New and relapsed tuberculosis cases per 100,000 population per year, estimated by the global TB programme."],
  ["زي عدد الحرائق لكل 100 ألف بيت: بيقول حجم المشكلة في المدينة، ومش بيقول كام حريقة اتطفت بسرعة.",
   "Like fires per 100,000 homes: it says the size of the problem in the city, not how many were put out quickly."],
  ["السل بيضرب الفقراء وأصحاب المناعة الضعيفة، ونزوله بيقول حاجة عن الكشف والعلاج وعن الظروف الاجتماعية مع بعض.",
   "Tuberculosis hits the poor and the immuno-compromised, and its fall says something about detection and treatment and about social conditions at the same time."]
 ],
 "TB_1": [
  ["نسبة الحالات المقدرة اللي بتتلقى علاج، يعني كام حالة من كل 100 حالة متوقعة وصلت للعلاج فعلاً.",
   "The share of estimated cases that receive treatment: how many of every 100 expected cases actually reach care."],
  ["زي نسبة البلاغات اللي اتعامل معاها الحي: بتقيس الاستجابة مش عدد البلاغات.",
   "Like the share of complaints a district actually handled: it measures response, not the number of complaints."],
  ["الفجوة بين حدوث السل وتغطية العلاج هي الحالات اللي مش بتوصل للخدمة — وهي مصدر العدوى المستمر.",
   "The gap between estimated incidence and treatment coverage is the cases that never reach care, and those are the source of continuing transmission."]
 ],
 "NUTSTUNTINGPREV": [
  ["نسبة الأطفال تحت 5 سنوات اللي طولهم أقل من المتوقع لعمرهم بفارق كبير (تقزّم)، بتقديرات نموذجية مشتركة بين اليونيسف والمنظمة والبنك الدولي.",
   "The share of children under five whose height is far below what is expected for their age (stunting), from joint UNICEF, WHO and World Bank model estimates."],
  ["زي طفل بيطول أقل من زمايله في نفس العمر: المشكلة بتبان في الطول، وأصلها في التغذية والعدوى في أول سنتين.",
   "Like a child growing less than classmates of the same age: the problem shows in height, and its root is nutrition and infection in the first two years."],
  ["التقزّم مش جمال: بيأثر على نمو المخ والتعلم والإنتاجية طول العمر، وأول ألف يوم هي النافذة اللي فيها يمكن منعه.",
   "Stunting is not about looks: it affects brain development, learning and lifetime productivity, and the first thousand days are the window where it can be prevented."]
 ],
 "WSH_WATER_BASIC": [
  ["نسبة السكان اللي بيستخدموا مصدر مياه محسّن ومتاح في حدود 30 دقيقة ذهاب وعودة، حسب برنامج الرصد المشترك.",
   "The share of the population using an improved water source within a 30-minute round trip, per the joint monitoring programme."],
  ["زي نسبة البيوت اللي فيها حنفية جوه البيت مش في الشارع: الاتنين مياه، بس واحد بيوفر وقت ومجهود ومرض.",
   "Like the share of homes with a tap inside rather than in the street: both are water, but one saves time, effort and illness."],
  ["المياه الأساسية أول شرط للوقاية من الإسهال والكوليرا، وأي نقص فيها بيظهر فوراً في وفيات الأطفال.",
   "Basic water is the first condition for preventing diarrhoea and cholera, and any shortfall shows up immediately in child deaths."]
 ],
 "WSH_SANITATION_BASIC": [
  ["نسبة السكان اللي بيستخدموا مرحاض محسّن غير مشترك مع أسر تانية، حسب برنامج الرصد المشترك.",
   "The share of the population using an improved sanitation facility that is not shared with other households."],
  ["زي حمام في البيت مش في البيت اللي جنبك: الفرق مش في الشكل، الفرق في انتقال المرض.",
   "Like a toilet in your own home rather than the neighbour's: the difference is not comfort, it is disease transmission."],
  ["الصرف الصحي هو اللي بيقطع دورة العدوى، والفرق بين تغطيته وتغطية المياه بيقول فين الخطر الأساسي.",
   "Sanitation is what breaks the cycle of infection, and the gap between its coverage and water coverage says where the main risk sits."]
 ],
 "UHC_INDEX_REPORTED": [
  ["مؤشر تغطية الخدمات الصحية من 0 لـ100: بيجمع 14 مؤشراً فرعياً عن خدمات الإنجاب والأطفال والعدوى والأمراض غير المعدية والسعة.",
   "A 0–100 index of service coverage that combines 14 sub-indicators on reproductive, child, infectious and non-communicable disease services and capacity."],
  ["زي درجة تقييم لسيارة: بتجمع الفرامل والموتور والإضاءة في رقم واحد — مفيد للمقارنة، ومش بيقول إيه بالظبط اللي بايظ.",
   "Like a car's overall rating: it combines brakes, engine and lights into one number, useful for comparison and silent on what exactly is wrong."],
  ["المؤشر بيقيس التغطية مش الجودة ولا الحماية المالية؛ عشان كده لازم يتقرأ مع نسبة الدفع من الجيب.",
   "The index measures coverage, not quality and not financial protection, which is why it has to be read with the out-of-pocket share."]
 ],
 "RS_198": [
  ["عدد الوفيات المرورية لكل 100 ألف نسمة، تقدير منظمة الصحة العالمية بعد تصحيح نقص الإبلاغ.",
   "Road traffic deaths per 100,000 population, a WHO estimate corrected for under-reporting."],
  ["زي عدد حوادث طريق سريع لكل 100 ألف عربية: بيقول خطورة الطريق، مش كفاءة السواقين بس.",
   "Like crashes per 100,000 cars on a highway: it says how dangerous the road is, not only how good the drivers are."],
  ["الحوادث من أكبر أسباب الوفاة في سن الشباب، وأي تحسن فيها بيظهر مباشرة في متوسط العمر وفي وفيات البالغين.",
   "Injuries are among the biggest causes of death in young adulthood, and any improvement there shows up directly in life expectancy and adult mortality."]
 ],
 "WHS3_62": [
  ["عدد حالات الحصبة اللي البلد أبلغ عنها رسمياً في السنة. عدّ إداري من الترصد، مش تقدير نماذج.",
   "The number of measles cases the country officially reported in the year. An administrative surveillance count, not a model estimate."],
  ["زي عدد البلاغات اللي وصلت لقسم الشرطة: مش نفس عدد الجرائم، هو عدد اللي اتبلّغ عنه.",
   "Like the number of reports that reached a police station: not the same as the number of crimes, it is the number reported."],
  ["الصفر هنا ممكن يكون صفر بلاغات مش صفر مرض، عشان كده البرنامج بيعرضه زي ما اتنشر وبيوضح إنه عدّ بلاغات.",
   "A zero here can mean zero reports rather than zero disease, which is why the app shows it as published and states that it is a count of reports."]
 ],
 "MALARIA_EST_INCIDENCE": [
  ["عدد حالات الملاريا المقدرة لكل 1000 شخص معرض للخطر في السنة، تقدير من برنامج الملاريا العالمي.",
   "Estimated malaria cases per 1,000 people at risk per year, from the global malaria programme."],
  ["زي تقدير عدد المصابين بالإنفلونزا في مدينة: مبني على الترصد والعينات، مش عدّ كل حالة.",
   "Like estimating flu cases in a city: built from surveillance and samples, not a count of every case."],
  ["مصر وصلت لصفر حالات محلية في السلسلة، والرقم ده بيوضح إن القضاء على المرض ممكن لما الترصد والرشح يشتغلوا سنين.",
   "Egypt reached zero locally transmitted cases in the series, and that number shows elimination is possible when surveillance and vector control work for years."]
 ],
};


/* per-indicator explanations: what / analogy / why.  The "where" line is generated
   from the snapshot metadata for every indicator, so it always names the real
   series, its second dimension (if any) and its year span. */
CODES.forEach(function (code) {
  var src = IDX[code];
  if (!src) return;
  var i = IND[code];
  INDEX[code] = {
    what: src[0],
    ana: src[1],
    why: src[2],
    where: [
      "من مجموعة بيانات HDX لمؤشرات الصحة (الجهة الناشرة: منظمة الصحة العالمية). المؤشر الرسمي: " + i.gho_name + ". " +
        (i.second_dim ? "البُعد التاني المستخدم: " + i.second_dim + " (الإجمالي، مش فئة فرعية). " : "") +
        "السنوات المنشورة: " + i.y0 + "–" + i.y1 + ".",
      "From the HDX health-indicators dataset (publisher: WHO). Official indicator: " + i.gho_name + ". " +
        (i.second_dim ? "Second dimension used: " + i.second_dim + " (the total, not a sub-group). " : "") +
        "Published years: " + i.y0 + "–" + i.y1 + "."
    ]
  };
});


/* per-indicator explanations, filled in Part 3 */
var INDEX = {};

/* ============================================================================
   Charts (inline SVG, no libraries)
   ========================================================================== */
function niceTicks(min, max, count) {
  var span = max - min;
  if (span <= 0) span = Math.abs(max) || 1;
  var step = Math.pow(10, Math.floor(Math.log(span / count) / Math.LN10));
  var err = (span / count) / step;
  if (err >= 7.5) step *= 10; else if (err >= 3.5) step *= 5; else if (err >= 1.5) step *= 2;
  var out = [], v = Math.ceil(min / step) * step;
  for (; v <= max + step * 0.001; v += step) out.push(Math.round(v * 1e6) / 1e6);
  return out;
}
function svgLine(lines, opts) {
  opts = opts || {};
  var W = 940, H = opts.height || 330, ml = 54, mr = 16, mt = 14, mb = 34;
  var y0 = opts.y0, y1 = opts.y1, dec = opts.dec === undefined ? 1 : opts.dec;
  var all = [];
  lines.forEach(function (L) { L.pts.forEach(function (p) { if (p[1] !== null) all.push(p[1]); }); });
  if (!all.length) return '<div class="note">' + t("لا توجد بيانات للرسم.", "No data to plot.") + "</div>";
  var lo = Math.min.apply(null, all), hi = Math.max.apply(null, all);
  var pad = (hi - lo) * 0.08 || Math.abs(hi) * 0.08 || 1;
  lo = Math.max(0, lo - pad); hi = hi + pad;
  var ticks = niceTicks(lo, hi, 5);
  lo = Math.min(lo, ticks[0]); hi = Math.max(hi, ticks[ticks.length - 1]);
  function X(y) { return ml + ((y - y0) / (y1 - y0)) * (W - ml - mr); }
  function Y(v) { return mt + (1 - (v - lo) / (hi - lo)) * (H - mt - mb); }
  var s = '<svg class="chart" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + esc(opts.aria || "") + '">';
  ticks.forEach(function (v) {
    s += '<line x1="' + ml + '" x2="' + (W - mr) + '" y1="' + Y(v).toFixed(1) + '" y2="' + Y(v).toFixed(1) + '" stroke="#e4e9ec" stroke-width="1"/>';
    s += '<text x="' + (ml - 8) + '" y="' + (Y(v) + 4).toFixed(1) + '" text-anchor="end" font-size="11" fill="#5a6a76">' + fmt(v, Math.abs(v) < 10 ? 1 : 0) + "</text>";
  });
  var steps = [1, 2, 5, 10, 20, 25, 50], step = steps[steps.length - 1];
  for (var si = 0; si < steps.length; si++) { if ((y1 - y0) / steps[si] <= 8) { step = steps[si]; break; } }
  for (var yy = y0; yy <= y1; yy += step) {
    s += '<text x="' + X(yy).toFixed(1) + '" y="' + (H - mb + 18) + '" text-anchor="middle" font-size="11" fill="#5a6a76">' + yy + "</text>";
  }
  lines.forEach(function (L) {
    var d = "", open = false;
    L.pts.forEach(function (p) {
      if (p[1] === null) { open = false; return; }
      d += (open ? "L" : "M") + X(p[0]).toFixed(1) + " " + Y(p[1]).toFixed(1) + " ";
      open = true;
    });
    s += '<path d="' + d + '" fill="none" stroke="' + L.color + '" stroke-width="' + (L.width || 2.2) + '"' +
      (L.dash ? ' stroke-dasharray="6 5"' : "") + ' stroke-linejoin="round" stroke-linecap="round"/>';
    L.pts.forEach(function (p) {
      if (p[1] === null) return;
      s += '<circle cx="' + X(p[0]).toFixed(1) + '" cy="' + Y(p[1]).toFixed(1) + '" r="' + (L.dot === false ? 0 : 2.4) + '" fill="' + L.color + '">' +
        "<title>" + esc(L.label + " · " + p[0] + ": " + fmt(p[1], dec)) + "</title></circle>";
    });
  });
  s += '<line x1="' + ml + '" x2="' + (W - mr) + '" y1="' + (H - mb) + '" y2="' + (H - mb) + '" stroke="#d5dde2"/>';
  return s + "</svg>";
}
function legend(lines) {
  var h = '<div class="legend">';
  lines.forEach(function (L) {
    h += '<span><i style="background:' + L.color + (L.dash ? ";background:repeating-linear-gradient(90deg," + L.color + " 0 5px,transparent 5px 9px)" : "") + '"></i>' + esc(L.label) + "</span>";
  });
  return h + "</div>";
}
var COLORS = ["#0d6b62", "#1f4e79", "#a9551a", "#6b4c9a", "#2b7a3d", "#8c2f39"];
function ctyColor(c) { var i = CTC.indexOf(c); return COLORS[i < 0 ? 0 : i % COLORS.length]; }
function svgBars(items, opts) {
  opts = opts || {};
  var dec = opts.dec === undefined ? 1 : opts.dec;
  var W = 940, rowH = 34, ml = opts.ml || 150, mr = 96, mt = 8, mb = 26;
  var H = mt + items.length * rowH + mb;
  var hi = Math.max.apply(null, items.map(function (x) { return x.v; }));
  var lo = 0;   /* bars always start at zero: a truncated bar axis exaggerates gaps */
  var span = hi - lo || 1;
  var s = '<svg class="chart" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + esc(opts.aria || "") + '">';
  items.forEach(function (it, i) {
    var y = mt + i * rowH + 8, w = Math.max(1, ((it.v - lo) / span) * (W - ml - mr));
    s += '<text x="' + (ml - 10) + '" y="' + (y + 15) + '" text-anchor="end" font-size="12" fill="#0f1d26">' + esc(it.label) + "</text>";
    s += '<rect x="' + ml + '" y="' + y + '" width="' + w.toFixed(1) + '" height="20" rx="3" fill="' + it.color + '"><title>' +
      esc(it.label + " · " + it.year + ": " + fmt(it.v, dec)) + "</title></rect>";
    s += '<text x="' + (ml + w + 8).toFixed(1) + '" y="' + (y + 15) + '" font-size="12" fill="#2f404b">' + fmt(it.v, dec) +
      ' <tspan fill="#5a6a76" font-size="10.5">' + esc(String(it.year)) + "</tspan></text>";
  });
  s += '<line x1="' + ml + '" x2="' + ml + '" y1="' + mt + '" y2="' + (H - mb) + '" stroke="#d5dde2"/>';
  return s + "</svg>";
}
function explainHtml(e) {
  if (!e) return "";
  return '<details class="explain"><summary>' + t("شرح مبسط", "Plain explanation") + '</summary><div class="ex-body">' +
    '<p><span class="ex-l">' + t("ما الذي يقيسه", "What it measures") + "</span>" + t(e.what[0], e.what[1]) + "</p>" +
    '<p><span class="ex-l">' + t("مثال من الحياة", "An everyday analogy") + "</span>" + t(e.ana[0], e.ana[1]) + "</p>" +
    '<p><span class="ex-l">' + t("من أين تأتي الأرقام", "Where the numbers come from") + "</span>" + t(e.where[0], e.where[1]) + "</p>" +
    '<p><span class="ex-l">' + t("لماذا يهم", "Why it matters") + "</span>" + t(e.why[0], e.why[1]) + "</p>" +
    "</div></details>";
}
function ex(key) { return explainHtml(EX[key]); }
function indEx(code) { return explainHtml(INDEX[code]); }

/* ============================================================================
   Shell + screens.  Ten countries: Egypt first, five comparison countries,
   four neighbours.  Egypt is always selected and always first.
   ========================================================================== */
function setLang(l) { LANG = l === "en" ? "en" : "ar"; lsSet("egy.lang", LANG); render(); }
function setDefLang(l) { DEFLANG = l === "en" ? "en" : "ar"; lsSet("egy.deflang", DEFLANG); setLang(DEFLANG); }
var TABS = [
 { id: "overview", ar: "نظرة عامة", en: "Overview" },
 { id: "series", ar: "السلاسل الزمنية", en: "Series" },
 { id: "compare", ar: "مقارنة الدول", en: "Country comparison" },
 { id: "simulate", ar: "محاكاة", en: "Simulation" },
 { id: "models", ar: "النماذج", en: "Models" },
 { id: "analyses", ar: "التحليلات", en: "Analyses" },
 { id: "sources", ar: "المصادر والمنهج", en: "Sources & method" }
];
var state = {
 screen: "overview",
 ind: "MDG_0000000007",
 sel: {},
 sim: { ind: "WHOSIS_000001", cty: "EGY", horizon: 2040, rate: null, target: null },
 models: {},
 anaQ: "",
 from: undefined
};
CTC.forEach(function (c) { state.sel[c] = true; });

function setHash() {
  var h = "#" + state.screen;
  if (state.screen === "series" || state.screen === "compare") h += "/" + state.ind;
  try { history.replaceState(null, "", h); } catch (e) {}
}
function readHash() {
  var h = (location.hash || "").replace(/^#/, "");
  if (!h) return;
  var parts = h.split("/");
  var s = parts[0];
  if (s === "a" && parts[1]) { state.screen = "analyses"; state.jump = Number(parts[1]); return; }
  for (var i = 0; i < TABS.length; i++) if (TABS[i].id === s) state.screen = s;
  if (parts[1] && IND[parts[1]]) state.ind = parts[1];
}
function renderTabs() {
  var box = el("tabs"); if (!box) return;
  box.innerHTML = TABS.map(function (x) {
    return '<button type="button" role="tab" id="tab-' + x.id + '" data-tab="' + x.id + '" aria-selected="' +
      (state.screen === x.id ? "true" : "false") + '">' + esc(t(x.ar, x.en)) + "</button>";
  }).join("");
}
function renderHead() {
  document.documentElement.lang = LANG;
  document.documentElement.dir = isAr() ? "rtl" : "ltr";
  document.title = t("صحة مصر (HDX) — مؤشرات الصحة من منظمة الصحة العالمية", "Egypt health (HDX) — health indicators from WHO");
  var ti = el("appTitle"); if (ti) ti.textContent = t(META.app_ar, META.app_en);
  var sub = el("appSub");
  if (sub) sub.textContent = t("منظمة الصحة العالمية · عبر HDX · لقطة " + META.retrieved_utc.slice(0, 10) + " · " + CODES.length + " مؤشراً · " + CTC.length + " دول",
                              "World Health Organization · via HDX · snapshot " + META.retrieved_utc.slice(0, 10) + " · " + CODES.length + " indicators · " + CTC.length + " countries");
  var lbl = el("lblDefault"); if (lbl) lbl.textContent = t("اللغة الافتراضية", "Default language");
  document.querySelectorAll("[data-lang]").forEach(function (b) {
    b.setAttribute("aria-pressed", b.getAttribute("data-lang") === LANG ? "true" : "false");
  });
  var dl = document.querySelector("[data-deflang]");
  if (dl) dl.value = DEFLANG;
}
function renderFoot() {
  var f = el("foot"); if (!f) return;
  f.innerHTML = '<div class="foot-in">' + t(
    "المصدر: منظمة الصحة العالمية، مجموعة بيانات «مؤشرات الصحة» المنشورة على HDX، ترخيص CC BY-NC-SA 3.0 IGO. اللقطة: " + META.retrieved_utc.slice(0, 10) +
    ". البرنامج يعمل بالكامل بدون إنترنت من بيانات مخزّنة داخله، وكل رقم فيه يحمل اسم مؤشره وسنته.",
    "Source: World Health Organization, Health Indicators dataset published on HDX, licence CC BY-NC-SA 3.0 IGO. Snapshot: " + META.retrieved_utc.slice(0, 10) +
    ". The app runs fully offline from data stored inside it, and every figure names its indicator and year.") + "</div>";
}

/* ---------------- overview ---------------- */
var KPI = ["WHOSIS_000001", "MDG_0000000007", "MDG_0000000001", "NCDMORT3070",
           "NCD_DIABETES_PREVALENCE_AGESTD", "GHED_CHE_pc_US_SHA2011", "GHED_OOPSCHE_SHA2011", "UHC_INDEX_REPORTED"];

function kpiCard(code) {
  var L = latest(code, "EGY");
  if (!L) return '<div class="card kpi"><div class="n">' + esc(iname(code)) + '</div><div class="v">—</div></div>';
  var i = IND[code];
  return '<div class="card kpi">' +
    '<div class="n">' + esc(iname(code)) + "</div>" +
    '<div class="v">' + fmt(L.v, i.dec) + '<span class="u">' + esc(iunit(code)) + "</span></div>" +
    prov(code, L.y, t("مصر", "Egypt")) +
    '<div class="explain">' + indEx(code) + "</div>" +
    "</div>";
}
function overviewFacts() {
  var items = [];
  var le = "WHOSIS_000001";
  var e = latest(le, "EGY"), rows = rankAt(le, 9999);
  var best = rows[0];
  if (e && best) items.push(t(
    "متوسط العمر المتوقع في مصر " + fmt(e.v, 1) + " سنة في " + e.y + "، والأعلى بين الدول العشر " + cname(best.cty) + " بـ" + fmt(best.v, 1) + " سنة (" + best.y + ")، بفرق " + fmt(best.v - e.v, 1) + " سنة.",
    "Egypt's life expectancy is " + fmt(e.v, 1) + " years in " + e.y + "; the highest of the ten is " + cname(best.cty) + " at " + fmt(best.v, 1) + " (" + best.y + "), a gap of " + fmt(best.v - e.v, 1) + " years."));
  var g = chg(le, "EGY", 2000, 9999);
  if (g.ok) {
    var gains = CTC.map(function (c) { var x = chg(le, c, 2000, 9999); return { c: c, d: x.ok ? x.d : null }; })
      .filter(function (r) { return r.d !== null; }).sort(function (a, b) { return b.d - a.d; });
    items.push(t(
      "من " + g.y0 + " لـ" + g.y1 + " زاد العمر المتوقع في مصر " + fmt(g.d, 1) + " سنة؛ أعلى زيادة بين العشر " + fmt(gains[0].d, 1) + " سنة في " + cname(gains[0].c) + "، وأقلها " + fmt(gains[gains.length - 1].d, 1) + " في " + cname(gains[gains.length - 1].c) + ".",
      "From " + g.y0 + " to " + g.y1 + " Egypt gained " + fmt(g.d, 1) + " years; the largest gain among the ten is " + fmt(gains[0].d, 1) + " years in " + cname(gains[0].c) + " and the smallest " + fmt(gains[gains.length - 1].d, 1) + " in " + cname(gains[gains.length - 1].c) + "."));
  }
  var u5 = "MDG_0000000007", u = chg(u5, "EGY", 1955, 9999);
  if (u.ok) items.push(t(
    "وفيات الأطفال تحت 5 سنوات في مصر نزلت من " + fmt(u.a, 1) + " لكل 1000 مولود حي في " + u.y0 + " لـ" + fmt(u.b, 1) + " في " + u.y1 + "، يعني انخفاض " + fmt(u.pct, 1) + "% في " + u.n + " سنة.",
    "Under-five mortality in Egypt fell from " + fmt(u.a, 1) + " per 1,000 live births in " + u.y0 + " to " + fmt(u.b, 1) + " in " + u.y1 + ", a fall of " + fmt(u.pct, 1) + "% over " + u.n + " years."));
  var d = rankOf("NCD_DIABETES_PREVALENCE_AGESTD", "EGY", 9999);
  if (d) items.push(t(
    "انتشار السكري في مصر " + pct(d.v) + " في " + d.y + " (18 سنة وأكثر، معيّر عمرياً)، والمرتبة " + d.rank + " من " + rankAt("NCD_DIABETES_PREVALENCE_AGESTD", 9999).length + " دول.",
    "Diabetes prevalence in Egypt is " + pct(d.v) + " in " + d.y + " (age 18+, age-standardised), rank " + d.rank + " of " + rankAt("NCD_DIABETES_PREVALENCE_AGESTD", 9999).length + " countries."));
  var o = rankOf("GHED_OOPSCHE_SHA2011", "EGY", 9999);
  if (o) items.push(t(
    "الأسرة في مصر بتدفع " + pct(o.v) + " من الإنفاق الصحي من جيبها مباشرة في " + o.y + "، والمرتبة " + o.rank + " من " + rankAt("GHED_OOPSCHE_SHA2011", 9999).length + " دول.",
    "Households in Egypt pay " + pct(o.v) + " of health spending directly out of pocket in " + o.y + ", rank " + o.rank + " of " + rankAt("GHED_OOPSCHE_SHA2011", 9999).length + " countries."));
  var c = rankOf("GHED_CHE_pc_US_SHA2011", "EGY", 9999);
  if (c) items.push(t(
    "الإنفاق الصحي للفرد في مصر " + fmt(c.v, 1) + " دولار في " + c.y + "، والمرتبة " + c.rank + " من " + rankAt("GHED_CHE_pc_US_SHA2011", 9999).length + " دول.",
    "Health spending per person in Egypt is US$" + fmt(c.v, 1) + " in " + c.y + ", rank " + c.rank + " of " + rankAt("GHED_CHE_pc_US_SHA2011", 9999).length + " countries."));
  return items;
}
function viewOverview() {
  var h = "<h2>" + t("صحة مصر في أرقام", "Egypt's health in numbers") + "</h2>" +
    '<p class="lede">' + t("آخر رقم نشرته منظمة الصحة العالمية لكل مؤشر، مع اسم المؤشر وسنته تحت كل رقم. اضغط «شرح مبسط» تحت أي رقم لو عايز تعرف هو بيقيس إيه.",
      "The latest number WHO published for each indicator, with the indicator name and year under every figure. Open “Plain explanation” under any figure to see what it measures.") + "</p>" + ex("screen:overview");
  h += '<div class="grid g4">' + KPI.map(kpiCard).join("") + "</div>";

  var items = overviewFacts();
  if (items.length) {
    h += '<div class="card"><h3>' + t("جمل محسوبة من الأرقام فوق", "Sentences computed from the numbers above") + '</h3><ul class="plain">' +
      items.map(function (x) { return "<li>" + x + "</li>"; }).join("") + "</ul>" +
      cap(t("كل جملة محسوبة من اللقطة المخزّنة؛ مفيش استنتاج عن الأسباب، ومفيش خلط بين مؤشرين مختلفين.",
            "Each sentence is computed from the stored snapshot; none of them infers a cause, and none mixes two different indicators.")) + "</div>";
  }

  var y0 = 2000, y1 = IND.WHOSIS_000001.y1;
  var pts = [], pts2 = [];
  for (var y = y0; y <= y1; y++) pts.push([y, val("WHOSIS_000001", "EGY", y)]);
  for (var yb = y0; yb <= y1; yb++) pts2.push([yb, val("WHOSIS_000002", "EGY", yb)]);
  h += '<div class="card"><h3>' + t("العمر المتوقع والعمر الصحي في مصر", "Life expectancy and healthy life expectancy in Egypt") + "</h3>" +
    legend([{ label: t("متوسط العمر المتوقع", "Life expectancy"), color: COLORS[0] }, { label: t("العمر الصحي المتوقع", "Healthy life expectancy"), color: COLORS[1] }]) +
    svgLine([{ label: t("متوسط العمر المتوقع", "Life expectancy"), color: COLORS[0], pts: pts },
             { label: t("العمر الصحي المتوقع", "Healthy life expectancy"), color: COLORS[1], pts: pts2 }],
            { y0: y0, y1: y1, dec: 1, aria: t("العمر المتوقع", "Life expectancy") }) +
    cap(t("مؤشرا <code>WHOSIS_000001</code> و<code>WHOSIS_000002</code>، مصر، " + y0 + "–" + y1 + ". النقط هي السنوات المنشورة فقط.",
          "Indicators <code>WHOSIS_000001</code> and <code>WHOSIS_000002</code>, Egypt, " + y0 + "–" + y1 + ". Dots are published years only.")) +
    ex("chart:overview-le") + "</div>";

  var u0 = IND.MDG_0000000007.y0, u1 = IND.MDG_0000000007.y1, pu = [];
  for (var yu = u0; yu <= u1; yu++) pu.push([yu, val("MDG_0000000007", "EGY", yu)]);
  h += '<div class="card"><h3>' + t("وفيات الأطفال تحت 5 سنوات في مصر، من " + u0 + " لـ" + u1, "Under-five mortality in Egypt, " + u0 + " to " + u1) + "</h3>" +
    svgLine([{ label: t("مصر", "Egypt"), color: COLORS[0], pts: pu }], { y0: u0, y1: u1, dec: 1, aria: t("وفيات الأطفال", "Under-five mortality") }) +
    cap(t("مؤشر <code>MDG_0000000007</code>، لكل 1000 مولود حي. الإجمالي الوطني (مش فئة ثراء واحدة) بعد تحديد البُعد التاني — التفاصيل في صفحة المصادر.",
          "Indicator <code>MDG_0000000007</code>, per 1,000 live births. The national total (not a wealth group) after resolving the second dimension; details on the sources screen.")) +
    ex("chart:overview-le") + "</div>";

  var rows = CODES.map(function (code) {
    var c = coverage(code, "EGY");
    return [esc(iname(code)) + '<div class="prov">' + nd(code) + "</div>", c.y0 === null ? "—" : String(c.y0),
      c.y1 === null ? "—" : String(c.y1), String(c.n),
      c.missing.length ? '<span class="badge missing">' + c.missing.length + "</span>" : '<span class="badge">0</span>',
      c.missing.length ? c.missing.join(", ") : t("لا يوجد", "none")];
  });
  h += '<div class="card"><h3>' + t("تغطية البيانات لمصر — الـ" + CODES.length + " مؤشراً", "Data coverage for Egypt — all " + CODES.length + " indicators") + "</h3>" +
    tbl([t("المؤشر", "Indicator"), t("أول سنة", "First year"), t("آخر سنة", "Last year"), t("سنوات فيها رقم", "Years with a number"),
         t("سنوات ناقصة", "Missing years"), t("السنوات الناقصة", "The missing years")], rows) +
    cap(t("محسوب من اللقطة المخزّنة. «سنوات ناقصة» هي السنوات بين أول وآخر سنة منشورة وليس فيها رقم.",
          "Computed from the stored snapshot. “Missing years” are years between the first and last published year that carry no number.")) +
    ex("table:coverage") +
    '<div class="ctl-notes">' + ex("ctl:export") + '<button type="button" class="dl" data-csv="overview">' +
    t("تنزيل جدول التغطية CSV", "Download coverage CSV") + "</button></div></div>";
  return h;
}

/* ---------------- series ---------------- */
function seriesYears(code) { var i = IND[code]; return { y0: i.y0, y1: i.y1 }; }
function viewSeries() {
  var code = state.ind, i = IND[code], R = seriesYears(code);
  var startOpts = [R.y0].concat([1980, 1990, 2000, 2010, 2015, 2020].filter(function (y) { return y > R.y0 && y < R.y1; }));
  var from = state.from !== undefined && state.from >= R.y0 ? state.from : R.y0;
  var sel = CTC.filter(function (c) { return state.sel[c]; });
  var lines = sel.map(function (c) {
    var pts = [];
    for (var y = from; y <= R.y1; y++) pts.push([y, val(code, c, y)]);
    return { label: cname(c), color: ctyColor(c), pts: pts };
  });
  var h = "<h2>" + t("السلاسل الزمنية", "Time series") + "</h2>" +
    '<p class="lede">' + t("اختر مؤشراً ودولاً، وشوف كل سنة برقمها. الفراغات بتفضل فراغات.",
      "Pick an indicator and countries, and see every year with its number. Gaps stay gaps.") + "</p>" + ex("screen:series");
  h += '<div class="card"><div class="controls">' +
    '<div class="ctl-h"><span class="ctl-i">▦</span>' + t("اختيارات هذا الرسم", "This chart's settings") + "</div>" +
    '<div class="ctl-row"><div class="fld"><label for="indSel">' + t("المؤشر", "Indicator") + '</label><select id="indSel">' +
    CODES.map(function (c) { return '<option value="' + c + '"' + (c === code ? " selected" : "") + ">" + esc(iname(c)) + " (" + esc(iunit(c)) + ")</option>"; }).join("") +
    "</select></div>" +
    '<div class="fld"><label for="fromSel">' + t("من سنة", "From year") + '</label><select id="fromSel">' +
    startOpts.map(function (y) { return '<option value="' + y + '"' + (y === from ? " selected" : "") + ">" + y + "</option>"; }).join("") + "</select></div>" +
    '<div class="fld"><label>' + t("الدول", "Countries") + '</label><div class="chips" id="ctyChips">' +
    CTC.map(function (c) { return '<button type="button" class="chip" data-cty="' + c + '" aria-pressed="' + (state.sel[c] ? "true" : "false") + '">' + esc(cname(c)) + "</button>"; }).join("") +
    "</div></div></div>" +
    '<div class="ctl-notes">' + ex("ctl:indicator") + ex("ctl:countries") + ex("ctl:export") + "</div></div>" +
    '<div class="metric-pick"><span class="prov">' + nd(code) + " · " + esc(i.gho_name) + " · " + esc(iunit(code)) + "</span></div>" +
    legend(lines) + svgLine(lines, { y0: from, y1: R.y1, dec: i.dec, aria: iname(code) }) +
    cap(t("مؤشر <code>" + code + "</code>، " + from + "–" + R.y1 + "، منظمة الصحة العالمية عبر HDX. النقط هي السنوات المنشورة فقط؛ الخط بيقف عند السنة الناقصة ويكمل بعدها.",
          "Indicator <code>" + code + "</code>, " + from + "–" + R.y1 + ", WHO via HDX. Dots are published years only; the line stops at a missing year and resumes after it.")) +
    ex("chart:series") + "</div>";

  var head = [t("السنة", "Year")].concat(sel.map(function (c) { return esc(cname(c)); }));
  var rows = [];
  for (var yy = from; yy <= R.y1; yy++) {
    var r = [String(yy)];
    sel.forEach(function (c) {
      var v = val(code, c, yy);
      r.push(v === null ? { html: "—", cls: "miss" } : { html: fmt(v, i.dec), cls: "num" });
    });
    rows.push(r);
  }
  h += '<div class="card"><h3>' + t("نفس الأرقام في جدول", "The same numbers in a table") + "</h3>" + tbl(head, rows) + ex("table:series");
  var missNotes = sel.map(function (c) {
    var cv = coverage(code, c);
    if (!cv.missing.length) return null;
    return "<li><b>" + esc(cname(c)) + "</b>: " + cv.missing.length + " " + t("سنة ناقصة بين " + cv.y0 + " و" + cv.y1 + " — ", "missing years between " + cv.y0 + " and " + cv.y1 + " — ") + cv.missing.join(", ") + "</li>";
  }).filter(Boolean);
  if (missNotes.length) h += note(t("سنوات بلا رقم منشور (لم تُملأ ولم تُقدَّر هنا):", "Years with no published number (not filled, not estimated here):") + '<ul class="plain">' + missNotes.join("") + "</ul>");
  h += '<div class="ctl-notes"><button type="button" class="dl" data-csv="series">' + t("تنزيل هذه السلسلة CSV", "Download this series CSV") + "</button></div></div>";
  return h;
}

/* ---------------- compare ---------------- */
function viewCompare() {
  var code = state.ind, i = IND[code];
  var rows = rankAt(code, 9999);
  var top = rows[0], bot = rows[rows.length - 1];
  var h = "<h2>" + t("مقارنة الدول", "Country comparison") + "</h2>" +
    '<p class="lede">' + t("نفس المؤشر في الدول العشر، كل دولة بآخر سنة عندها. سنة كل رقم مكتوبة جنبه.",
      "The same indicator across the ten countries, each at its own latest year. Every number carries its year.") + "</p>" + ex("screen:compare");
  h += '<div class="card"><div class="controls"><div class="ctl-h"><span class="ctl-i">▦</span>' +
    t("اختيار المؤشر", "Indicator choice") + '</div><div class="ctl-row"><div class="fld"><label for="indSelC">' +
    t("المؤشر", "Indicator") + '</label><select id="indSelC">' +
    CODES.map(function (c) { return '<option value="' + c + '"' + (c === code ? " selected" : "") + ">" + esc(iname(c)) + "</option>"; }).join("") +
    "</select></div></div><div class=\"ctl-notes\">" + ex("ctl:indicator") + ex("ctl:export") + "</div></div>" +
    '<div class="metric-pick"><span class="prov">' + nd(code) + " · " + esc(i.gho_name) + " · " + esc(iunit(code)) + "</span></div>" +
    svgBars(rows.map(function (r) { return { label: cname(r.cty), v: r.v, year: r.y, color: ctyColor(r.cty) }; }), { dec: i.dec, aria: iname(code) }) +
    cap(t("آخر سنة متاحة لكل دولة على حدة، مؤشر <code>" + code + "</code>. الأعمدة مش كلها من نفس السنة، والمحور الرأسي بيبدأ من صفر.",
          "Each country's own latest available year, indicator <code>" + code + "</code>. The bars are not all from the same year, and the axis starts at zero.")) +
    ex("chart:compare") + "</div>";

  var trows = rows.map(function (r) {
    return ["<b>" + esc(cname(r.cty)) + "</b>", fmt(r.v, i.dec) + ' <span class="prov">' + esc(iunit(code)) + "</span>", String(r.y),
      String(coverage(code, r.cty).n), fmt(r.v - bot.v, i.dec), fmt(top.v - r.v, i.dec)];
  });
  h += '<div class="card"><h3>' + t("الأرقام والفرق", "The numbers and the gaps") + "</h3>" +
    tbl([t("الدولة", "Country"), t("القيمة", "Value"), t("السنة", "Year"), t("سنوات متاحة", "Years available"),
         t("الفرق عن الأقل", "Gap to lowest"), t("الفرق عن الأعلى", "Gap to highest")], trows) +
    cap(t("الفرق محسوب من القيم المعروضة في نفس الجدول، مش من سنة واحدة موحدة. المؤشرات اللي رقمها أعلى أفضل (زي العمر المتوقع) واللي رقمها أعلى أسوأ (زي وفيات الأطفال) الاتنين معروضين بنفس الشكل، والاتجاه مكتوب في شرح المؤشر وفي عمود «أفضل/أسوأ» في جدول الترتيب.",
          "Gaps are computed from the values shown in this table, not from one common year. Indicators where higher is better (life expectancy) and where higher is worse (child mortality) are shown the same way; the direction is stated in the indicator's explanation and in the ranking table's direction column.")) +
    ex("table:compare") + '<div class="ctl-notes"><button type="button" class="dl" data-csv="compare">' +
    t("تنزيل المقارنة CSV", "Download comparison CSV") + "</button></div></div>";

  /* the same comparison at a common year, where every country has a value */
  var common = null;
  for (var cy = IND[code].y1; cy >= IND[code].y0 && common === null; cy--) {
    var all = CTC.every(function (c) { return val(code, c, cy) !== null; });
    if (all) common = cy;
  }
  if (common !== null && common !== undefined) {
    var crow = CTC.map(function (c) { return { cty: c, v: val(code, c, common), y: common }; })
      .sort(function (a, b) { return i.direction === "down" ? a.v - b.v : b.v - a.v; });
    h += '<div class="card"><h3>' + t("نفس المؤشر في سنة واحدة مشتركة: " + common, "The same indicator in one common year: " + common) + "</h3>" +
      svgBars(crow.map(function (r) { return { label: cname(r.cty), v: r.v, year: common, color: ctyColor(r.cty) }; }), { dec: i.dec, aria: iname(code) }) +
      cap(t("هنا كل الأعمدة من سنة واحدة (" + common + ")، فالمقارنة عادلة زمنياً — بس ممكن تكون السنة دي أقدم من آخر رقم منشور لكل دولة.",
            "Here every bar is from the same year (" + common + "), so the comparison is fair in time, though that year may be older than each country's latest published value.")) +
      tbl([t("الدولة", "Country"), t("القيمة في " + common, "Value in " + common)],
          crow.map(function (r) { return ["<b>" + esc(cname(r.cty)) + "</b>", fmt(r.v, i.dec)]; })) + "</div>";
  }
  return h;
}

/* ---------------- simulation ---------------- */
var SIM_INDS = CODES.slice();
function isAdditive(code) { return code === "WHOSIS_000001" || code === "WHOSIS_000002"; }
function histRate(code, cty) {
  var c = chg(code, cty, 2000, 9999);
  if (!c.ok || !c.n) return null;
  if (isAdditive(code)) return { mode: "add", r: c.d / c.n, c: c };
  if (c.cagr === null) return null;
  return { mode: "mul", r: c.cagr, c: c };
}
function project(code, cty, horizon, rate) {
  var L = latest(code, cty);
  if (!L) return null;
  var base = L.v, t0 = L.y, out = [];
  for (var y = t0; y <= horizon; y++) {
    var v = isAdditive(code) ? base + rate * (y - t0) : base * Math.pow(1 + rate, y - t0);
    if (v < 0) v = 0;
    out.push([y, Math.round(v * 1000) / 1000]);
  }
  return { base: base, t0: t0, pts: out };
}
function rateLabel(code) { return isAdditive(code) ? t("سنة لكل سنة", "years per year") : t("% في السنة", "% per year"); }
function viewSimulate() {
  var code = state.sim.ind, cty = state.sim.cty, horizon = state.sim.horizon;
  var i = IND[code], L = latest(code, cty);
  var hr = histRate(code, cty);
  if (state.sim.rate === null || state.sim.rate === undefined) state.sim.rate = hr ? hr.r : 0;
  var rate = state.sim.rate;
  var rShown = isAdditive(code) ? rate : rate * 100;
  var h = "<h2>" + t("محاكاة", "Simulation") + "</h2>" +
    '<p class="lede">' + t("مش تنبؤ. ده حساب: آخر رقم مقاس، ومعدل تغيير تختاره أنت، والنتيجة معادلة ظاهرة — مش رقم منشور من منظمة الصحة العالمية.",
      "Not a forecast. It is arithmetic: the latest measured value, a rate of change you choose, and the result is a visible formula — not a number WHO published.") + "</p>" + ex("screen:simulate");
  if (!L) return h + note(t("لا توجد بيانات لهذا المؤشر في هذه الدولة.", "No data for this indicator in this country."));
  var pr = project(code, cty, horizon, rate);

  h += '<div class="card"><div class="controls">' +
    '<div class="ctl-h"><span class="ctl-i">▦</span>' + t("إعدادات المحاكاة", "Simulation settings") + "</div>" +
    '<div class="ctl-row">' +
    '<div class="fld"><label for="simInd">' + t("المؤشر", "Indicator") + '</label><select id="simInd">' +
    SIM_INDS.map(function (c) { return '<option value="' + c + '"' + (c === code ? " selected" : "") + ">" + esc(iname(c)) + "</option>"; }).join("") + "</select></div>" +
    '<div class="fld"><label for="simCty">' + t("الدولة", "Country") + '</label><select id="simCty">' +
    CTC.map(function (c) { return '<option value="' + c + '"' + (c === cty ? " selected" : "") + ">" + esc(cname(c)) + "</option>"; }).join("") + "</select></div>" +
    '<div class="fld"><label for="simRate">' + t("المعدل السنوي", "Annual rate") + " (" + rateLabel(code) + ')</label><input id="simRate" type="number" step="0.01" value="' + rShown.toFixed(2) + '" style="width:120px"></div>' +
    '<div class="fld"><label for="simHz">' + t("لسنة", "Until") + '</label><select id="simHz">' +
    [2030, 2035, 2040, 2045, 2050].filter(function (y) { return y > L.y; }).map(function (y) { return '<option value="' + y + '"' + (y === horizon ? " selected" : "") + ">" + y + "</option>"; }).join("") + "</select></div>" +
    (hr ? '<div class="fld"><label>&nbsp;</label><button type="button" class="chip" id="simHist">' + t("استخدم المعدل التاريخي (" + (isAdditive(code) ? hr.r : hr.r * 100).toFixed(2) + ")", "Use the historical rate (" + (isAdditive(code) ? hr.r : hr.r * 100).toFixed(2) + ")") + "</button></div>" : "") +
    "</div>" +
    '<div class="ctl-notes">' + ex("ctl:indicator") + ex("ctl:export") + "</div></div>" +
    '<div class="metric-pick"><span class="prov">' + nd(code) + " · " + esc(i.gho_name) + " · " + esc(iunit(code)) + " · " +
    esc(t("أساس الإسقاط: ", "projection base: ")) + nd(String(L.y)) + "</span></div>";

  var hist = [];
  for (var y = IND[code].y0; y <= L.y; y++) hist.push([y, val(code, cty, y)]);
  var proj = pr.pts.filter(function (p) { return p[0] >= L.y; });
  var lines = [
    { label: t("مقاس", "Measured") + " · " + cname(cty), color: COLORS[0], pts: hist },
    { label: t("إسقاط", "Projection") + " · " + cname(cty), color: COLORS[2], pts: proj, dash: true }
  ];
  h += legend(lines) + svgLine(lines, { y0: IND[code].y0, y1: horizon, dec: i.dec, aria: t("إسقاط", "Projection") }) +
    cap(t("الخط المتصل بيانات منشورة؛ المتقطع حساب من المعدل اللي في الخانة. سنة الأساس " + L.y + " هي آخر رقم مقاس.",
          "The solid line is published data; the dashed line is arithmetic from the rate in the box. The base year " + L.y + " is the last measured value.")) +
    ex("chart:sim") + "</div>";

  var end = pr.pts[pr.pts.length - 1];
  var formulaTxt = isAdditive(code)
    ? "value(t) = value(" + L.y + ") + g × (t − " + L.y + ")\nvalue(" + L.y + ") = " + fmt(L.v, i.dec) + "   g = " + rate.toFixed(3) + " years per year\nvalue(" + horizon + ") = " + fmt(end[1], i.dec)
    : "value(t) = value(" + L.y + ") × (1 + r)^(t − " + L.y + ")\nvalue(" + L.y + ") = " + fmt(L.v, i.dec) + "   r = " + rShown.toFixed(2) + "% per year\nvalue(" + horizon + ") = " + fmt(end[1], i.dec);
  h += '<div class="card"><h3>' + t("المعادلة والافتراضات", "The formula and the assumptions") + "</h3>" + formula(formulaTxt) +
    '<ul class="assump">' +
    '<li><span class="k">' + t("نقطة البداية", "Starting point") + '</span><span class="val">' + fmt(L.v, i.dec) + " " + esc(iunit(code)) + " · " + esc(t("مؤشر ", "indicator ") + code) + " · " + L.y + "</span></li>" +
    '<li><span class="k">' + t("المعدل المستخدم", "Rate used") + '</span><span class="val">' + rShown.toFixed(2) + " " + esc(rateLabel(code)) + "</span></li>" +
    '<li><span class="k">' + t("الأفق", "Horizon") + '</span><span class="val">' + horizon + " (" + (horizon - L.y) + " " + t("سنة", "years") + ")</span></li>" +
    '<li><span class="k">' + t("القيمة عند الأفق", "Value at the horizon") + '</span><span class="val">' + fmt(end[1], i.dec) + " " + esc(iunit(code)) + "</span></li>" +
    '<li><span class="k">' + t("الفرق عن الأساس", "Change from the base") + '</span><span class="val">' + sgn(end[1] - L.v, i.dec) + "</span></li>" +
    "</ul>" +
    note(t("<b>افتراضات صريحة:</b> المعدل ثابت طول المدة، ومفيش أوبئة أو حروب أو أزمات اقتصادية، ومفيش تغيير في تعريف المؤشر أو طريقة تقديره. أي واحد من دول يتغير، الرقم يتغير. ده مش إسقاط من منظمة الصحة العالمية ومش تنبؤ إحصائي.",
           "<b>Explicit assumptions:</b> the rate stays constant for the whole period; there are no epidemics, wars or economic shocks; and the indicator's definition and estimation method do not change. If any of those change, the number changes. This is not a WHO projection and not a statistical forecast."), "proj") +
    ex("method:formula") + "</div>";

  var trows = pr.pts.filter(function (p) { return (p[0] - L.y) % 5 === 0 || p[0] === L.y; }).map(function (p) {
    var measured = val(code, cty, p[0]);
    return [String(p[0]), measured === null ? { html: "—", cls: "miss" } : { html: fmt(measured, i.dec), cls: "num" },
      p[0] === L.y ? { html: "—", cls: "miss" } : { html: fmt(p[1], i.dec), cls: "num" },
      p[0] === L.y ? "—" : sgn(p[1] - L.v, i.dec)];
  });
  h += '<div class="card"><h3>' + t("القيم سنة بخمس سنين", "Values every five years") + "</h3>" +
    tbl([t("السنة", "Year"), t("مقاس", "Measured"), t("إسقاط", "Projection"), t("الفرق عن الأساس", "Change from base")], trows) +
    cap(t("عمود «مقاس» فيه رقم منشور فقط. عمود «إسقاط» حساب البرنامج، ومكتوب «—» عند سنة الأساس لأنها مش إسقاط.",
          "The “measured” column holds published numbers only. The “projection” column is the app's arithmetic, and shows a dash at the base year because that year is not a projection.")) +
    '<div class="ctl-notes"><button type="button" class="dl" data-csv="sim">' + t("تنزيل الإسقاط CSV", "Download projection CSV") + "</button></div></div>";

  var target = state.sim.target;
  if (target === null || target === undefined) target = Math.round((isAdditive(code) ? L.v + (horizon - L.y) * 0.2 : L.v * 0.8) * 100) / 100;
  var need = isAdditive(code) ? (target - L.v) / (horizon - L.y)
    : (L.v > 0 && target > 0 ? Math.pow(target / L.v, 1 / (horizon - L.y)) - 1 : null);
  h += '<div class="card"><h3>' + t("بالعكس: إيه المعدل المطلوب للوصول لهدف؟", "In reverse: what rate reaches a target?") + "</h3>" +
    '<div class="controls"><div class="ctl-row"><div class="fld"><label for="simTarget">' +
    t("الهدف سنة " + horizon, "Target in " + horizon) + " (" + esc(iunit(code)) + ')</label><input id="simTarget" type="number" step="0.1" value="' + target + '" style="width:130px"></div></div></div>' +
    (need === null ? note(t("الهدف لازم يكون أكبر من صفر لهذا المؤشر.", "The target must be above zero for this indicator.")) :
      figs([[t("الهدف", "Target"), fmt(target, i.dec), iunit(code), String(horizon)],
            [t("المعدل المطلوب", "Required rate"), (isAdditive(code) ? need : need * 100).toFixed(2), rateLabel(code), t("محسوب", "computed")],
            [t("المعدل الحالي في الخانة", "Rate in the box"), rShown.toFixed(2), rateLabel(code), t("اختيارك", "your choice")]]) +
      concl(t("لو الهدف " + fmt(target, i.dec) + " " + iunit(code) + " سنة " + horizon + "، فالمعدل المطلوب " + (isAdditive(code) ? need : need * 100).toFixed(2) + " " + rateLabel(code) +
        "، مقابل " + rShown.toFixed(2) + " في الخانة. الرقم محسوب من نفس المعادلة بالعكس، ومش معناه إن المعدل ده ممكن أو مستدام — ده حساب رياضي فقط.",
        "If the target is " + fmt(target, i.dec) + " " + iunit(code) + " in " + horizon + ", the required rate is " + (isAdditive(code) ? need : need * 100).toFixed(2) + " " + rateLabel(code) +
        ", against " + rShown.toFixed(2) + " in the box. The number comes from the same formula run backwards; it does not mean that rate is achievable or sustainable — it is arithmetic only.")));
  return h;
}

/* ============================================================================
   Part 6 of 6: the numbered analyses, the sources screen, and the wiring
   ========================================================================== */
var SECS = [], ANA = [];
function sec(id, ar, en) { SECS.push({ id: id, ar: ar, en: en }); }
function ana(o) { o.n = ANA.length + 1; ANA.push(o); return o; }
function secName(id) { for (var i = 0; i < SECS.length; i++) if (SECS[i].id === id) return t(SECS[i].ar, SECS[i].en); return ""; }

/*__ANALYSES__*/

function anaBody(a) {
  var r;
  try { r = a.run(); }
  catch (e) {
   ERRORS.push("analysis " + a.n + ": " + String(e && e.message || e));
   return note(t("تعذّر حساب هذا التحليل من البيانات المخزّنة.", "This analysis could not be computed from the stored data."));
  }
  if (r.ex && !a.ex) a.ex = r.ex;
  var h = r.html || "";
  if (r.f) h += formula(r.f);
  if (r.as) h += cap("<b>" + t("الافتراض", "Assumption") + ":</b> " + r.as);
  if (r.cn) h += concl(r.cn);
  if (a.inds && a.inds.length) h += '<div class="prov">' + provInline(a.inds) + "</div>";
  return h;
}
function anaExplain(a) {
  var e = a.ex;
  if (!e) return "";
  return '<details class="explain"><summary>' + t("شرح مبسط", "Plain explanation") + '</summary><div class="ex-body">' +
    '<p><span class="ex-l">' + t("ما الذي يقيسه", "What it measures") + "</span>" + t(e.what[0], e.what[1]) + "</p>" +
    '<p><span class="ex-l">' + t("مثال من الحياة", "An everyday analogy") + "</span>" + t(e.ana[0], e.ana[1]) + "</p>" +
    '<p><span class="ex-l">' + t("من أين تأتي الأرقام", "Where the numbers come from") + "</span>" +
      (e.where ? t(e.where[0], e.where[1]) : provInline(a.inds)) + "</p>" +
    '<p><span class="ex-l">' + t("لماذا يهم", "Why it matters") + "</span>" + t(e.why[0], e.why[1]) + "</p>" +
    "</div></details>";
}
function provInline(inds) {
  if (!inds || !inds.length) return "";
  return inds.map(function (c) {
    var L = latest(c, "EGY");
    return nd(c) + " (" + esc(iname(c)) + (L ? ", " + t("آخر سنة ", "latest ") + L.y : "") + ")";
  }).join(" · ") + " · " + esc(t(META.publisher_ar, META.publisher_en));
}
function anaCard(a) {
  var lbl = t("نسخ رابط التحليل ", "Copy link to analysis ");
  return '<section class="ana" id="a' + a.n + '" data-n="' + a.n + '" data-sec="' + a.sec + '">' +
    '<div class="ana-h"><span class="ana-n" aria-hidden="true">' + a.n + "</span>" +
    '<div><h4 class="ana-t">' + esc(t(a.t[0], a.t[1])) + "</h4>" +
    '<div class="ana-s">' + esc(t(a.s[0], a.s[1])) + "</div></div>" +
    '<button type="button" class="ana-link" data-copy="' + a.n + '" title="' + esc(lbl + a.n) + '" aria-label="' + esc(lbl + a.n) + '">' +
    t("رابط", "Link") + "</button></div>" +
    '<div class="ana-b">' + anaBody(a) + "</div>" + anaExplain(a) + "</section>";
}
function normQ(s) {
  return String(s || "").toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه")
    .replace(/\s+/g, " ").trim();
}
function viewAnalyses() {
  var h = "<h2>" + t("التحليلات المرقّمة", "Numbered analyses") + "</h2>" +
    '<p class="lede">' + t("كل تحليل بيحسب أرقامه من اللقطة المخزّنة، وبيعرض المعادلة والافتراض والخلاصة. مفيش استنتاج عن الأسباب.",
      "Each analysis computes its figures from the stored snapshot and shows the formula, the assumption and the conclusion. None of them infers causes.") + "</p>" + ex("screen:analyses");
  h += '<div class="card"><div class="controls"><div class="ctl-row"><div class="fld" style="flex:1 1 320px">' +
    '<label for="anaQ">' + t("ابحث في التحليلات", "Search the analyses") + '</label>' +
    '<input id="anaQ" type="search" value="' + esc(state.anaQ) + '" placeholder="' +
    esc(t("مثال: سكري، عمر، إنفاق، 12", "e.g. diabetes, life, spending, 12")) + '" style="width:100%"></div></div>' +
    '<div class="ctl-notes">' + ex("ctl:export") + "</div></div>";
  h += '<div class="toc">';
  SECS.forEach(function (s) {
    var list = ANA.filter(function (a) { return a.sec === s.id; });
    if (!list.length) return;
    h += '<div class="toc-s"><div class="toc-h">' + esc(t(s.ar, s.en)) + " · " + list.length + "</div><div class=\"toc-l\">" +
      list.map(function (a) { return '<a href="#a' + a.n + '" data-goto="' + a.n + '"><span class="toc-n">' + a.n + "</span>" + esc(t(a.t[0], a.t[1])) + "</a>"; }).join("") +
      "</div></div>";
  });
  h += "</div></div>";
  SECS.forEach(function (s) {
    var list = ANA.filter(function (a) { return a.sec === s.id; });
    if (!list.length) return;
    h += '<div class="sec-h"><h3>' + esc(t(s.ar, s.en)) + "</h3><span><bdi>" + list[0].n + "–" + list[list.length - 1].n + "</bdi></span></div>";
    list.forEach(function (a) {
      a._q = normQ([a.n, a.t[0], a.t[1], a.s[0], a.s[1], (a.inds || []).join(" ")].join(" "));
      h += anaCard(a);
    });
  });
  return h;
}
function applyAnaFilter() {
  var q = normQ(state.anaQ);
  ANA.forEach(function (a) {
    var card = el("a" + a.n); if (!card) return;
    var show = !q || (a._q && a._q.indexOf(q) >= 0);
    card.style.display = show ? "" : "none";
  });
  document.querySelectorAll(".sec-h").forEach(function (sh) {
    var nx = sh.nextElementSibling, any = false;
    while (nx && nx.classList && nx.classList.contains("ana")) {
      if (nx.style.display !== "none") any = true;
      nx = nx.nextElementSibling;
    }
    sh.style.display = any ? "" : "none";
  });
}
/* ============================================================================
   Shared helpers for sections 6–9. Nothing here reads data at load time;
   every function is called inside an analysis' run().
   ========================================================================== */
function mean(a) { if (!a.length) return null; var s = 0; a.forEach(function (x) { s += x; }); return s / a.length; }
function sd(a) { if (a.length < 2) return null; var m = mean(a), s = 0; a.forEach(function (x) { s += (x - m) * (x - m); }); return Math.sqrt(s / a.length); }
function cvp(a) { var m = mean(a), s = sd(a); return (m && s !== null) ? s / m * 100 : null; }
function latAll(code) { return rankAt(code, 9999); }
function latVals(code) { return latAll(code).map(function (r) { return r.v; }); }
function latOf(code, cty) { return rowOf(latAll(code), cty); }
function rowOf(rows, cty) { for (var i = 0; i < rows.length; i++) if (rows[i].cty === cty) return rows[i]; return null; }
function zAt(code, cty) {
  var v = latVals(code), m = mean(v), s = sd(v), r = latOf(code, cty);
  if (!r || !s) return null;
  return { z: (r.v - m) / s, m: m, s: s, v: r.v, y: r.y };
}
/* share of the other countries Egypt does better than; lowerBetter flips the direction */
function pctile(code, cty, lowerBetter) {
  var rows = latAll(code), r = latOf(code, cty);
  if (!r) return null;
  var better = 0, n = rows.length - 1;
  rows.forEach(function (x) {
    if (x.cty === cty) return;
    if (lowerBetter ? x.v > r.v : x.v < r.v) better++;
  });
  return { better: better, n: n, pct: n ? better / n * 100 : null, v: r.v, y: r.y, rank: r.rank, total: rows.length };
}
function fitLine(pts) {
  var n = pts.length; if (n < 3) return null;
  var sx = 0, sy = 0, sxx = 0, sxy = 0;
  pts.forEach(function (p) { sx += p[0]; sy += p[1]; sxx += p[0] * p[0]; sxy += p[0] * p[1]; });
  var den = n * sxx - sx * sx; if (!den) return null;
  var b = (n * sxy - sx * sy) / den, a = (sy - b * sx) / n;
  var ss = 0, st = 0, my = sy / n;
  pts.forEach(function (p) { var f = a + b * p[0]; ss += (p[1] - f) * (p[1] - f); st += (p[1] - my) * (p[1] - my); });
  return { slope: b, intercept: a, r2: st ? 1 - ss / st : null };
}
function yoy(code, cty) {
  var ys = years(code, cty), out = [];
  for (var i = 1; i < ys.length; i++) {
    var a = val(code, cty, ys[i - 1]), b = val(code, cty, ys[i]);
    if (a === null || b === null) continue;
    out.push({ y: ys[i], y0: ys[i - 1], d: b - a, p: a !== 0 ? (b - a) / Math.abs(a) * 100 : null, prev: a, v: b });
  }
  return out;
}
function projAt(code, base, t0, rate, year) { return isAdditive(code) ? base + rate * (year - t0) : base * Math.pow(1 + rate, year - t0); }
function reqRate(code, base, target, t0, t1) {
  if (t1 <= t0) return null;
  return isAdditive(code) ? (target - base) / (t1 - t0)
    : (base > 0 && target > 0 ? Math.pow(target / base, 1 / (t1 - t0)) - 1 : null);
}
function yearsTo(code, base, rate, target) {
  if (isAdditive(code)) return rate ? (target - base) / rate : null;
  if (!rate || base <= 0 || target <= 0) return null;
  return Math.log(target / base) / Math.log(1 + rate);
}
/* births implied by the published count and the published rate per 1,000 */
function impliedBirths(cty, y) {
  var c = val("CM_01", cty, y), r = val("MDG_0000000007", cty, y);
  if (c === null || !r) return null;
  return c / r * 1000;
}
function pcOf(a, b) { return (b ? a / b * 100 : null); }

/* ============================================================================
   Shared helpers for sections 6–9. Nothing here reads data at load time;
   every function is called inside an analysis' run().
   ========================================================================== */
function mean(a) { if (!a.length) return null; var s = 0; a.forEach(function (x) { s += x; }); return s / a.length; }
function sd(a) { if (a.length < 2) return null; var m = mean(a), s = 0; a.forEach(function (x) { s += (x - m) * (x - m); }); return Math.sqrt(s / a.length); }
function cvp(a) { var m = mean(a), s = sd(a); return (m && s !== null) ? s / m * 100 : null; }
function latAll(code) { return rankAt(code, 9999); }
function latVals(code) { return latAll(code).map(function (r) { return r.v; }); }
function latOf(code, cty) { return rowOf(latAll(code), cty); }
function rowOf(rows, cty) { for (var i = 0; i < rows.length; i++) if (rows[i].cty === cty) return rows[i]; return null; }
function zAt(code, cty) {
  var v = latVals(code), m = mean(v), s = sd(v), r = latOf(code, cty);
  if (!r || !s) return null;
  return { z: (r.v - m) / s, m: m, s: s, v: r.v, y: r.y };
}
/* share of the other countries Egypt does better than; lowerBetter flips the direction */
function pctile(code, cty, lowerBetter) {
  var rows = latAll(code), r = latOf(code, cty);
  if (!r) return null;
  var better = 0, n = rows.length - 1;
  rows.forEach(function (x) {
    if (x.cty === cty) return;
    if (lowerBetter ? x.v > r.v : x.v < r.v) better++;
  });
  return { better: better, n: n, pct: n ? better / n * 100 : null, v: r.v, y: r.y, rank: r.rank, total: rows.length };
}
function fitLine(pts) {
  var n = pts.length; if (n < 3) return null;
  var sx = 0, sy = 0, sxx = 0, sxy = 0;
  pts.forEach(function (p) { sx += p[0]; sy += p[1]; sxx += p[0] * p[0]; sxy += p[0] * p[1]; });
  var den = n * sxx - sx * sx; if (!den) return null;
  var b = (n * sxy - sx * sy) / den, a = (sy - b * sx) / n;
  var ss = 0, st = 0, my = sy / n;
  pts.forEach(function (p) { var f = a + b * p[0]; ss += (p[1] - f) * (p[1] - f); st += (p[1] - my) * (p[1] - my); });
  return { slope: b, intercept: a, r2: st ? 1 - ss / st : null };
}
function yoy(code, cty) {
  var ys = years(code, cty), out = [];
  for (var i = 1; i < ys.length; i++) {
    var a = val(code, cty, ys[i - 1]), b = val(code, cty, ys[i]);
    if (a === null || b === null) continue;
    out.push({ y: ys[i], y0: ys[i - 1], d: b - a, p: a !== 0 ? (b - a) / Math.abs(a) * 100 : null, prev: a, v: b });
  }
  return out;
}
function projAt(code, base, t0, rate, year) { return isAdditive(code) ? base + rate * (year - t0) : base * Math.pow(1 + rate, year - t0); }
function reqRate(code, base, target, t0, t1) {
  if (t1 <= t0) return null;
  return isAdditive(code) ? (target - base) / (t1 - t0)
    : (base > 0 && target > 0 ? Math.pow(target / base, 1 / (t1 - t0)) - 1 : null);
}
function yearsTo(code, base, rate, target) {
  if (isAdditive(code)) return rate ? (target - base) / rate : null;
  if (!rate || base <= 0 || target <= 0) return null;
  return Math.log(target / base) / Math.log(1 + rate);
}
/* births implied by the published count and the published rate per 1,000 */
function impliedBirths(cty, y) {
  var c = val("CM_01", cty, y), r = val("MDG_0000000007", cty, y);
  if (c === null || !r) return null;
  return c / r * 1000;
}
function pcOf(a, b) { return (b ? a / b * 100 : null); }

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

/* ---------------- sources & method ---------------- */
function viewSources() {
  var vals = 0;
  CODES.forEach(function (c) { CTC.forEach(function (k) { vals += years(c, k).length; }); });
  var Q = META.quality || {}, files = META.files || [];
  var h = "<h2>" + t("المصادر والمنهج", "Sources and method") + "</h2>" +
    '<p class="lede">' + t("مين نشر البيانات، إزاي اتسحبت بالظبط، الترخيص وشروطه، وإيه اللي البيانات دي مش بتقوله.",
      "Who published the data, exactly how it was downloaded, the licence and its conditions, and what these data do not say.") + "</p>" + ex("screen:sources");

  /* 1. the source itself */
  h += '<div class="card"><h3>' + t("١. المصدر", "1. The source") + "</h3>" +
    '<ul class="plain">' +
    "<li><b>" + t("المصدر:", "Publisher:") + "</b> " + esc(t(META.publisher_ar, META.publisher_en)) + "</li>" +
    "<li><b>" + t("مجموعة البيانات:", "Dataset:") + "</b> " + esc(t(META.dataset_ar, META.dataset_en)) +
      ' · <a href="https://data.humdata.org/en/dataset/who-data-for-egy" target="_blank" rel="noopener">data.humdata.org/en/dataset/who-data-for-egy</a></li>' +
    "<li><b>" + t("الملف المستخدم لكل دولة:", "File used for each country:") + "</b> " +
      t("ملف «All Health Indicators» بصيغة CSV من صفحة الدولة على HDX (نفس العائلة لمصر والدول التسع التانية).",
        "the “All Health Indicators” CSV from each country's HDX page (the same dataset family for Egypt and the nine other countries).") + "</li>" +
    "<li><b>" + t("تاريخ السحب:", "Retrieved:") + "</b> " + nd(META.retrieved_utc.slice(0, 10)) + " (UTC " + esc(META.retrieved_utc.slice(11, 19)) + ")</li>" +
    "<li><b>" + t("حجم اللقطة:", "Snapshot size:") + "</b> " + nd(String(vals)) + " " + t("قيمة، " + CODES.length + " مؤشراً، " + CTC.length + " دول", "values, " + CODES.length + " indicators, " + CTC.length + " countries") + "</li>" +
    "</ul>" +
    cap(t("كل الأرقام في البرنامج جاية من الملفات دي مباشرة. مفيش أي رقم مكتوب بالإيد، ومفيش أي مصدر تاني.",
          "Every number in the app comes straight from these files. Nothing is typed in by hand, and there is no other source.")) + "</div>";

  /* 2. licence */
  h += '<div class="card"><h3>' + t("٢. الترخيص وشروط الاستخدام", "2. Licence and conditions of use") + "</h3>" +
    '<div class="notice">' +
    '<div class="lic">' + esc(META.licence) + "</div>" +
    "<p>" + esc(t(META.licence_note_ar, META.licence_note_en)) + "</p>" +
    '<p class="prov">' + t("نص الترخيص كما أعلنته الجهة الناشرة على صفحة مجموعة البيانات:", "The licence as stated by the publisher on the dataset page:") +
      " <code>Creative Commons Attribution-NonCommercial-ShareAlike 3.0 Intergovernmental Organization (CC BY-NC-SA 3.0 IGO)</code>" +
      ' · <a href="' + esc(META.licence_url) + '" target="_blank" rel="noopener">' + esc(META.licence_url) + "</a></p>" +
    "<p>" + t("<b>معنى الشروط عملياً:</b> الاستخدام مسموح مع ذكر منظمة الصحة العالمية كمصدر، وممنوع الاستخدام التجاري من غير موافقة كتابية، وأي عمل مشتق ينشر بنفس الترخيص. البرنامج ده نفسه مش تابع للمنظمة ومش معتمد منها.",
              "<b>What the conditions mean in practice:</b> use is allowed with attribution to WHO, commercial use is not allowed without written permission, and any derived work must carry the same licence. This app is not affiliated with or endorsed by WHO.") + "</p>" +
    "</div>" + ex("method:licence") + "</div>";

  /* 3. the exact download path */
  h += '<div class="card"><h3>' + t("٣. المسار الفعلي للتنزيل والبصمات", "3. The exact download path and fingerprints") + "</h3>" +
    '<p class="lede">' + t("لكل دولة: رابط الملف اللي اتنزّل فعلاً، حجمه بالبايت، بصمة SHA-256، وتاريخ آخر تحديث على HDX. البصمة تخليك تتأكد إن الملف اللي عندك هو نفسه اللي اتبنى عليه البرنامج.",
      "For each country: the file actually downloaded, its byte size, its SHA-256 fingerprint, and its last-modified date on HDX. The fingerprint lets you confirm the file you have is the one the app was built from.") + "</p>" +
    tbl([t("الدولة", "Country"), t("حجم (بايت)", "Bytes"), t("آخر تحديث", "Last modified"), t("SHA-256", "SHA-256"), t("الرابط", "Link")],
      files.map(function (f) {
        return [esc(cname(f.country)), { html: nd(String(f.bytes)), cls: "num" }, { html: nd(f.last_modified ? f.last_modified.slice(0, 10) : "—"), cls: "num" },
          '<code style="font-size:10.5px;word-break:break-all">' + esc(f.sha256.slice(0, 16)) + "…</code>",
          '<a href="' + esc(f.url) + '" target="_blank" rel="noopener">CSV</a>'];
      })) +
    cap(t("الملف الكامل لكل بصمة موجود في <code>data/sources.json</code> داخل الـzip المصدر. البصمة مختصرة هنا للعرض فقط.",
          "The full fingerprint for each file is in <code>data/sources.json</code> inside the source zip; it is shortened here for display only.")) +
    (Q.api_unavailable && Q.api_unavailable.length ?
      note(t("<b>ملاحظة:</b> استخدمنا واجهة GHO الرسمية للمنظمة في خطوة تحديد البُعد التاني فقط (البند ٥ تحت)، و" + Q.api_unavailable.length + " طلب فشل. السلسلة الأساسية كلها من ملفات HDX نفسها.",
             "<b>Note:</b> WHO's own GHO API was used only for the second-dimension step (item 5 below), and " + Q.api_unavailable.length + " request(s) failed. The series themselves all come from the HDX files."), "proj") : "") +
    "</div>";

  /* 4. indicators and dimensions */
  h += '<div class="card"><h3>' + t("٤. المؤشرات وأبعادها", "4. Indicators and their dimensions") + "</h3>" +
    '<p class="lede">' + t("لكل مؤشر: كوده الرسمي، الوحدة، البُعد التاني اللي اتحدد (لو موجود)، والسنوات المنشورة لمصر وعدد السنوات الناقصة.",
      "For each indicator: its official code, unit, the second dimension that was fixed (where one exists), the published years for Egypt and the number of missing years.") + "</p>" +
    tbl([t("الكود", "Code"), t("المؤشر", "Indicator"), t("الوحدة", "Unit"), t("البُعد التاني المستخدم", "Second dimension used"),
         t("سنوات مصر", "Egypt years"), t("ناقصة", "Missing")],
      CODES.map(function (code) {
        var i = IND[code], c = coverage(code, "EGY");
        return ["<code>" + esc(code) + "</code>", esc(iname(code)), esc(iunit(code)),
          i.second_dim ? "<code>" + esc(i.second_dim) + "</code>" : t("لا يوجد", "none"),
          { html: nd(c.y0 + "–" + c.y1 + " (" + c.n + ")"), cls: "num" },
          { html: c.missing.length ? '<span class="badge missing">' + c.missing.length + "</span>" : '<span class="badge">0</span>', cls: "num" }];
      })) + "</div>";

  /* 5. the dimension trap */
  var dup = Q.duplicate_indicators || [];
  h += '<div class="card"><h3>' + t("٥. مشكلة أبعاد حقيقية اتصلحت قبل التسليم", "5. A real dimension problem caught before delivery") + "</h3>" +
    "<p>" + t("ملفات HDX بتطلع صف لكل (مؤشر، سنة، بُعد). تلات مؤشرات في المجموعة دي بتيجي بأكتر من صف لنفس الدولة والسنة، لأن ملف التصدير ضيّع البُعد التاني (فئة الثراء أو الفئة العمرية). لو قريت الملف ببساطة وأخدت «آخر صف»، بتاخد فئة فرعية بدل الإجمالي الوطني.",
              "The HDX files carry one row per (indicator, year, dimension). Three indicators in this set arrive with more than one row for the same country and year, because the export dropped the second dimension (wealth group or age band). Read the file naively and take “the last row”, and you take a sub-group instead of the national total.") + "</p>" +
    (dup.length ? tbl([t("المؤشر", "Indicator"), t("أقصى صفوف في السنة", "Max rows per year"), t("سنوات متأثرة (مصر)", "Affected years (Egypt)"), t("الحل", "Resolution")],
      dup.map(function (d) {
        return ["<code>" + esc(d.code) + "</code> " + esc(iname(d.code)), { html: nd(String(d.max_rows_per_year)), cls: "num" },
          { html: nd(String(d.egypt_years || 0)), cls: "num" },
          "<code>" + esc((IND[d.code].second_dim || "")) + "</code>"];
      })) : "") +
    "<p>" + t("الحل: لكل سنة، اتسألت واجهة منظمة الصحة العالمية الرسمية (GHO API) عن صف الإجمالي لنفس الدولة والسنة، واتقارن بالصفوف في ملف HDX بقيمة مطابقة بالضبط (فرق أقل من 0.000001). السنة اللي ملهاش مطابق بتتشال وتتسجل، مش تتخمّن.",
              "The fix: for each year, WHO's own GHO API was asked for the total row for that country and year, and it was matched to the HDX rows by exact value (difference below 0.000001). A year with no match is dropped and recorded, never guessed.") + "</p>" +
    figs([
      [t("سنوات اتحدد إجماليها", "Years resolved"), nd(String((Q.resolved_years_total || 0))), "", t("بالقيمة المطابقة", "exact value match")],
      [t("سنوات اتشالت", "Years dropped"), nd(String(Q.dropped || 0)), "", t("مفيش مطابق", "no match")],
      [t("قيم اتشالت", "Values removed"), nd(String(Q.dropped || 0)), "", t("مش مخمّنة", "not guessed")]
    ]) +
    note(t("<b>المثال اللي كان هيبوّظ الرقم:</b> وفيات الأطفال تحت 5 سنوات لمصر في 2024 موجودة في الملف بست قيم للجنسين: 32.5 و25.2 و22.2 و19.1 و14.2 و22.37. القيمة الصح هي <b>22.37</b> (الإجمالي)، والـ14.2 هي أغنى خُمس والـ32.5 أفقر خُمس. البرنامج بيخزّن 22.37، ومكتوب جنبها إنها الإجمالي. وبالمثل السكري: 27.78 (18 سنة وأكثر) مش 33.50 (30 سنة وأكثر).",
           "<b>The example that would have broken the number:</b> under-five mortality for Egypt in 2024 appears in the file with six values for both sexes: 32.5, 25.2, 22.2, 19.1, 14.2 and 22.37. The correct value is <b>22.37</b> (the total); 14.2 is the richest fifth and 32.5 the poorest fifth. The app stores 22.37 and names it as the total. Likewise diabetes: 27.78 (age 18+) not 33.50 (age 30+)."), "proj") +
    "</div>";

  /* 6. gaps and zeros */
  var zg = Q.zero_gaps || [];
  h += '<div class="card"><h3>' + t("٦. الفراغات والأصفار", "6. Gaps and zeros") + "</h3>" +
    "<ul class=\"plain\">" +
    "<li>" + t("<b>الفراغ:</b> أي سنة مش منشورة بتفضل فاضية. مفيش استيفاء، مفيش متوسط بين سنتين، مفيش سحب من سنة قريبة. الخط في الرسم بيقف عندها ويكمل بعدها، والجدول بيسميها.", "<b>Gap:</b> a year with no published value stays empty. No imputation, no averaging between two years, no borrowing from a nearby year. The line stops at it and resumes after it, and the table names it.") + "</li>" +
    "<li>" + t("<b>الصفر:</b> صفر منشور بيتعرض زي ما اتنشر. في مؤشر «حالات الحصبة المُبلَّغ عنها» الصفر معناه غالباً صفر بلاغات مش صفر مرض، والبرنامج بيقول كده في شرح المؤشر ومش بيستبدله برقم.", "<b>Zero:</b> a published zero is shown as published. In “reported measles cases” a zero usually means zero reports rather than zero disease, and the app says so in the indicator's explanation instead of replacing it with a number.") + "</li>" +
    "<li>" + t("<b>فحص الأصفار المستحيلة:</b> البرنامج بيفحص أي صفر محصور بين قيمتين ≥ 100 في مؤشرات العدّ. النتيجة في السجل: " + (zg.length ? zg.length + " حالة مسجلة." : "مفيش حالة استوفت الشرط، فمفيش صفر اتشال."), "<b>Impossible-zero check:</b> the build checks any zero sitting between two values ≥ 100 in the count indicators. The log records " + (zg.length ? zg.length + " case(s)." : "no case that met the condition, so no zero was removed.")) + "</li>" +
    "</ul>" +
    (zg.length ? tbl([t("المؤشر", "Indicator"), t("الدولة", "Country"), t("السنة", "Year"), t("القيمة قبل", "Value before"), t("القيمة بعد", "Value after")],
      zg.map(function (z) { return [esc(iname(z.code)), esc(cname(z.country)), { html: nd(String(z.year)), cls: "num" }, { html: nd(fmt(z.previous_value, 0)), cls: "num" }, { html: nd(fmt(z.next_value, 0)), cls: "num" }]; })) : "") +
    "</div>";

  /* 7. what the data do not say */
  h += '<div class="card"><h3>' + t("٧. إيه اللي البيانات دي مش بتقوله", "7. What these data do not say") + "</h3>" +
    '<ul class="plain">' +
    "<li>" + t("مفيش تفصيل على مستوى المحافظة: كل الأرقام وطنية لمصر. أي كلام عن «الصعيد» أو «الدلتا» مش من البيانات دي.", "There is no sub-national breakdown: every number for Egypt is national. Any statement about Upper Egypt or the Delta does not come from these data.") + "</li>" +
    "<li>" + t("مفيش جودة الخدمة ولا رضا المرضى ولا زمن الانتظار. المؤشرات بتقيس تغطية ونتائج، مش تجربة المريض.", "There is no service quality, patient satisfaction or waiting time. The indicators measure coverage and outcomes, not the patient's experience.") + "</li>" +
    "<li>" + t("كثير من القيم تقديرات نماذج مش عدّ كامل: وفيات الأطفال وتوزيع السكري والتقزّم والملاريا تقديرات، وبتتعدّل رجعياً كل ما تنشر المنظمة نسخة جديدة.", "Many values are model estimates rather than complete counts: child mortality, diabetes prevalence, stunting and malaria are estimates, and they are revised backwards whenever WHO publishes a new version.") + "</li>" +
    "<li>" + t("سنين آخر رقم مختلفة من مؤشر لمؤشر: 2025 للحصبة والسل والملاريا، 2024 لوفيات الأطفال والتقزّم، 2023 للعمر المتوقع والإنفاق الصحي، 2022 للسكري وقلة الحركة، 2021 للأطباء والأسرّة. أي مقارنة بين مؤشرين لازم تاخد ده في الحساب.", "The latest year differs by indicator: 2025 for measles, TB and malaria; 2024 for child mortality and stunting; 2023 for life expectancy and health spending; 2022 for diabetes and inactivity; 2021 for doctors and beds. Any comparison across two indicators has to allow for that.") + "</li>" +
    "<li>" + t("الإنفاق الصحي بالدولار بيتأثر بسعر الصرف، فمقارنة مصر بدولة عملتها مختلفة بتتأثر بحركة العملة مش بمستوى الخدمة بس.", "Health spending in dollars is pushed around by the exchange rate, so comparing Egypt with a country on another currency reflects currency movements, not only the level of service.") + "</li>" +
    "<li>" + t("الأرقام ممنوع تتجمع: مينفعش تجمع «الذكور + الإناث» كإجمالي (البرنامج بيستخدم صف «الجنسين»)، ومينفعش تجمع فئات ثراء أو فئات عمرية كأنها دولة واحدة.", "The numbers must not be summed: male plus female is not a total (the app uses the “both sexes” row), and wealth groups or age bands cannot be added up as if they were a country.") + "</li>" +
    "</ul>" +
    '<div class="ctl-notes">' + ex("ctl:export") + '<button type="button" class="dl" data-csv="sources">' +
    t("تنزيل كل البيانات CSV (" + vals + " قيمة)", "Download all data as CSV (" + vals + " values)") + "</button></div></div>";
  return h;
}

/* ---------------- CSV builders ---------------- */
function csvRows(which) {
  var rows = [];
  if (which === "overview" || which === "sources") {
    rows.push(["indicator_code", "indicator_ar", "indicator_en", "unit_ar", "unit_en", "country", "year", "value"]);
    CODES.forEach(function (c) {
      CTC.forEach(function (k) {
        years(c, k).forEach(function (y) { rows.push([c, IND[c].ar, IND[c].en, IND[c].unit_ar, IND[c].unit_en, k, y, val(c, k, y)]); });
      });
    });
    if (which === "overview") {
      var out = [["indicator_code", "indicator_ar", "indicator_en", "unit", "latest_year", "latest_value", "first_year", "years_with_value", "missing_years"]];
      CODES.forEach(function (c) {
        var L = latest(c, "EGY"), cv = coverage(c, "EGY");
        out.push([c, IND[c].ar, IND[c].en, IND[c].unit_en, L ? L.y : "", L ? L.v : "", cv.y0 === null ? "" : cv.y0, cv.n, cv.missing.length]);
      });
      return out;
    }
    return rows;
  }
  if (which === "series") {
    var from = state.from || IND[state.ind].y0;
    rows.push(["indicator_code", "indicator_en", "country", "year", "value"]);
    CTC.filter(function (c) { return state.sel[c]; }).forEach(function (k) {
      years(state.ind, k).forEach(function (y) { if (y >= from) rows.push([state.ind, IND[state.ind].en, k, y, val(state.ind, k, y)]); });
    });
    return rows;
  }
  if (which === "compare") {
    rows.push(["indicator_code", "indicator_en", "country", "latest_year", "latest_value", "years_available"]);
    rankAt(state.ind, 9999).forEach(function (r) { rows.push([state.ind, IND[state.ind].en, r.cty, r.y, r.v, coverage(state.ind, r.cty).n]); });
    return rows;
  }
  if (which.indexOf("model-") === 0) {
   var mk = which.slice(6), mm = null;
   MODELS.forEach(function (x) { if (x.key === mk) mm = x; });
   if (!mm) return rows;
   var mc = mm.code, mL = latest(mc, "EGY"), mRate2 = mRate(mm), mHz2 = mHz(mm);
   rows.push(["indicator_code", "indicator_en", "country", "year", "measured", "projection", "rate_per_year", "base_year"]);
   for (var y2 = IND[mc].y0; y2 <= mHz2; y2++) {
    var mv = val(mc, "EGY", y2);
    rows.push([mc, IND[mc].en, "EGY", y2, mv === null ? "" : mv, y2 <= mL.y ? "" : projAt(mc, mL.v, mL.y, mRate2, y2), isAdditive(mc) ? mRate2 : mRate2 * 100, mL.y]);
   }
   return rows;
  }
  if (which === "sim") {
    var code = state.sim.ind, cty = state.sim.cty, L = latest(code, cty);
    var hr2 = histRate(code, cty);
    var rate = state.sim.rate === null || state.sim.rate === undefined ? (hr2 ? hr2.r : 0) : state.sim.rate;
    var pr = project(code, cty, state.sim.horizon, rate);
    rows.push(["indicator_code", "indicator_en", "country", "year", "measured", "projection", "rate_per_year"]);
    pr.pts.forEach(function (p) {
      rows.push([code, IND[code].en, cty, p[0], val(code, cty, p[0]) === null ? "" : val(code, cty, p[0]), p[0] === L.y ? "" : p[1], isAdditive(code) ? rate : rate * 100]);
    });
    return rows;
  }
  return rows;
}
function view() {
  switch (state.screen) {
    case "series": return viewSeries();
    case "compare": return viewCompare();
    case "simulate": return viewSimulate();
    case "models": return viewModels();
    case "analyses": return viewAnalyses();
    case "sources": return viewSources();
    default: return viewOverview();
  }
}
/* ============================================================================
   The models screen: eight named models over the same stored snapshot. Each
   one prints its formula, keeps measured and projected apart, and runs the
   same formula backwards to the rate a target would need.
   ========================================================================== */
var MODELS = [
 { key: "le", code: "WHOSIS_000001", hz: [2040, 2050, 2060], hzDef: 2050, target: 78 },
 { key: "u5", code: "MDG_0000000007", hz: [2030, 2035, 2040], hzDef: 2030, target: 25 },
 { key: "diab", code: "NCD_DIABETES_PREVALENCE_AGESTD", hz: [2035, 2040, 2050], hzDef: 2040, target: 20 },
 { key: "obe", code: "NCD_BMI_30A", hz: [2035, 2040, 2050], hzDef: 2040, target: 35 },
 { key: "che", code: "GHED_CHE_pc_US_SHA2011", hz: [2030, 2035, 2040], hzDef: 2035, target: 250 },
 { key: "oop", code: "GHED_OOPSCHE_SHA2011", hz: [2030, 2035, 2040], hzDef: 2030, target: 30 },
 { key: "doc", code: "HWF_0001", hz: [2030, 2035, 2040], hzDef: 2030, target: 20 },
 { key: "mcv", code: "WHS8_110", hz: [2030, 2035, 2040], hzDef: 2030, target: 95 }
];
function mState(key) {
  if (!state.models) state.models = {};
  if (!state.models[key]) state.models[key] = { rate: null, target: null, horizon: null };
  return state.models[key];
}
function mHist(code) {
  var k = chg(code, "EGY", 2000, 9999);
  if (!k.ok) return null;
  return isAdditive(code) ? k.d / k.n : k.cagr;
}
function mRate(m) {
  var s = mState(m.key);
  if (s.rate === null || s.rate === undefined) { var h = mHist(m.code); s.rate = h === null ? 0 : h; }
  return s.rate;
}
function mHz(m) { var s = mState(m.key); return s.horizon || m.hzDef; }
function mTarget(m) { var s = mState(m.key); return s.target === null || s.target === undefined ? m.target : s.target; }
function modelCard(m) {
  var code = m.code, i = IND[code], L = latest(code, "EGY");
  if (!L) return '<div class="card"><h3>' + esc(iname(code)) + "</h3>" + note(t("لا توجد بيانات لهذا المؤشر.", "No data for this indicator.")) + "</div>";
  var rate = mRate(m), hz = mHz(m), target = mTarget(m);
  var shown = isAdditive(code) ? rate : rate * 100;
  var hist = [];
  for (var y = i.y0; y <= L.y; y++) hist.push([y, val(code, "EGY", y)]);
  var proj = [];
  for (var z = L.y; z <= hz; z++) proj.push([z, Math.round(projAt(code, L.v, L.y, rate, z) * 1000) / 1000]);
  var atHz = projAt(code, L.v, L.y, rate, hz);
  var need = reqRate(code, L.v, target, L.y, hz);
  var lines = [
   { label: t("مقاس", "Measured"), color: COLORS[0], pts: hist },
   { label: t("إسقاط", "Projection"), color: COLORS[2], pts: proj, dash: true }
  ];
  var rows = [];
  for (var yy = L.y; yy <= hz; yy += 5) {
   var meas = val(code, "EGY", yy);
   rows.push([String(yy), meas === null ? { html: "—", cls: "miss" } : { html: fmt(meas, i.dec), cls: "num" },
    yy === L.y ? { html: "—", cls: "miss" } : { html: fmt(projAt(code, L.v, L.y, rate, yy), i.dec), cls: "num" }]);
  }
  if ((hz - L.y) % 5 !== 0) rows.push([String(hz), val(code, "EGY", hz) === null ? { html: "—", cls: "miss" } : fmt(val(code, "EGY", hz), i.dec), fmt(atHz, i.dec)]);
  var fTxt = isAdditive(code)
   ? "value(t) = value(" + L.y + ") + g × (t − " + L.y + ")\nvalue(" + L.y + ") = " + fmt(L.v, i.dec) + "   g = " + rate.toFixed(3) + " years per year\nvalue(" + hz + ") = " + fmt(atHz, i.dec)
   : "value(t) = value(" + L.y + ") × (1 + r)^(t − " + L.y + ")\nvalue(" + L.y + ") = " + fmt(L.v, i.dec) + "   r = " + shown.toFixed(2) + "% per year\nvalue(" + hz + ") = " + fmt(atHz, i.dec);
  var revTxt = need === null ? "" : (isAdditive(code)
   ? "g = (target − value(" + L.y + ")) ÷ (" + hz + " − " + L.y + ") = (" + fmt(target, i.dec) + " − " + fmt(L.v, i.dec) + ") ÷ " + (hz - L.y) + " = " + need.toFixed(3)
   : "r = (target ÷ value(" + L.y + "))^(1 ÷ " + (hz - L.y) + ") − 1 = (" + fmt(target, i.dec) + " ÷ " + fmt(L.v, i.dec) + ")^(1 ÷ " + (hz - L.y) + ") − 1 = " + (need * 100).toFixed(2) + "%");
  return '<div class="card" id="model-' + m.key + '">' +
   "<h3>" + esc(iname(code)) + " · " + nd(code) + "</h3>" +
   '<div class="controls"><div class="ctl-h"><span class="ctl-i">▦</span>' + t("إعدادات النموذج", "Model settings") + "</div>" +
   '<div class="ctl-row">' +
   '<div class="fld"><label for="mr-' + m.key + '">' + t("المعدل السنوي", "Annual rate") + " (" + rateLabel(code) + ')</label><input id="mr-' + m.key + '" type="number" step="0.01" value="' + shown.toFixed(2) + '" style="width:120px" data-mrate="' + m.key + '"></div>' +
   '<div class="fld"><label for="mh-' + m.key + '">' + t("لسنة", "Until") + '</label><select id="mh-' + m.key + '" data-mhz="' + m.key + '">' +
   m.hz.map(function (x) { return '<option value="' + x + '"' + (x === hz ? " selected" : "") + ">" + x + "</option>"; }).join("") + "</select></div>" +
   '<div class="fld"><label for="mt-' + m.key + '">' + t("الهدف سنة " + hz, "Target in " + hz) + " (" + esc(iunit(code)) + ')</label><input id="mt-' + m.key + '" type="number" step="0.1" value="' + target + '" style="width:130px" data-mtarget="' + m.key + '"></div>' +
   '<div class="fld"><label>&nbsp;</label><button type="button" class="chip" data-mhist="' + m.key + '">' + t("الوتيرة التاريخية", "Historical pace") + "</button></div>" +
   '<div class="fld"><label>&nbsp;</label><button type="button" class="chip" data-mreset="' + m.key + '">' + t("إعادة الضبط", "Reset") + "</button></div>" +
   "</div></div>" +
   legend(lines) + svgLine(lines, { y0: i.y0, y1: hz, dec: i.dec, aria: t("نموذج", "model") }) +
   cap(t("الخط المتصل بيانات منشورة، والمتقطع حساب من المعدل في الخانة. سنة الأساس " + L.y + " هي آخر رقم مقاس.", "The solid line is published data; the dashed line is arithmetic from the rate in the box. The base year " + L.y + " is the last measured value.")) +
   "</div>" +
   '<div class="card"><div class="figs">' +
   '<div class="fig"><div class="fl">' + t("آخر قيمة مقاسة", "Latest measured") + '</div><div class="fv">' + fmt(L.v, i.dec) + '<span class="fu">' + esc(iunit(code)) + "</span></div><div class=\"fn\">" + nd(String(L.y)) + "</div></div>" +
   '<div class="fig"><div class="fl">' + t("إسقاط " + hz, "Projection " + hz) + '</div><div class="fv">' + fmt(atHz, i.dec) + '<span class="fu">' + esc(iunit(code)) + "</span></div><div class=\"fn\">" + t("حساب", "computed") + "</div></div>" +
   '<div class="fig"><div class="fl">' + t("الفرق", "Change") + '</div><div class="fv">' + sgn(atHz - L.v, i.dec) + '<span class="fu">' + esc(iunit(code)) + "</span></div><div class=\"fn\">" + t("عن الأساس", "from the base") + "</div></div>" +
   "</div>" +
   tbl([t("السنة", "Year"), t("مقاس", "Measured"), t("إسقاط", "Projection")], rows) +
   formula(fTxt) +
   (revTxt ? formula(revTxt) : "") +
   '<ul class="assump">' +
   '<li><span class="k">' + t("المعدل المستخدم", "Rate used") + '</span><span class="val">' + shown.toFixed(2) + " " + esc(rateLabel(code)) + "</span></li>" +
   '<li><span class="k">' + t("المطلوب للهدف", "Rate for the target") + '</span><span class="val">' + (need === null ? "—" : (isAdditive(code) ? need.toFixed(3) : (need * 100).toFixed(2)) + " " + esc(rateLabel(code))) + "</span></li>" +
   '<li><span class="k">' + t("الفرق عن المعدل الحالي", "Against the rate in the box") + '</span><span class="val">' + (need === null ? "—" : sgn((isAdditive(code) ? need - rate : (need - rate) * 100), 2)) + "</span></li>" +
   "</ul>" +
   note(t("<b>افتراضات صريحة:</b> المعدل ثابت طول المدة، ومفيش أوبئة ولا أزمات ولا تغيير في تعريف المؤشر. الرقم بعد سنة الأساس حساب البرنامج، مش إسقاط من منظمة الصحة العالمية.", "<b>Explicit assumptions:</b> the rate stays constant for the whole period, with no epidemics, crises or change in the indicator's definition. Every figure after the base year is the app's own arithmetic, not a WHO projection."), "proj") +
   '<div class="ctl-notes"><button type="button" class="dl" data-csv="model-' + m.key + '">' + t("تنزيل النموذج CSV", "Download model CSV") + "</button></div></div>";
}
function viewModels() {
  var h = "<h2>" + t("النماذج", "Models") + "</h2>" +
   '<p class="lede">' + t("ثمانية نماذج على نفس البيانات المخزّنة. كل نموذج بيعرض معادلته بالأرقام، ويفصل المقاس عن الإسقاط، ويحسب بالعكس المعدل المطلوب لهدف تحدده.",
    "Eight models over the same stored snapshot. Each one prints its formula with real numbers, keeps measured and projected apart, and runs the same formula backwards to the rate a target would need.") + "</p>" + ex("screen:models");
  MODELS.forEach(function (m) { h += modelCard(m); });
  return h;
}
document.addEventListener("click", function (ev) {
  var b = ev.target.closest ? ev.target.closest("[data-mreset],[data-mhist]") : null;
  if (!b) return;
  var key = b.getAttribute("data-mreset") || b.getAttribute("data-mhist");
  var s = mState(key);
  if (b.hasAttribute("data-mreset")) { s.rate = null; s.target = null; s.horizon = null; }
  else { s.rate = null; }
  render();
});
document.addEventListener("change", function (ev) {
  var x = ev.target;
  if (x.getAttribute && x.getAttribute("data-mrate")) {
   var k1 = x.getAttribute("data-mrate"), m1 = null;
   MODELS.forEach(function (m) { if (m.key === k1) m1 = m; });
   if (m1) mState(k1).rate = isAdditive(m1.code) ? Number(x.value) : Number(x.value) / 100;
   render(); return;
  }
  if (x.getAttribute && x.getAttribute("data-mhz")) { mState(x.getAttribute("data-mhz")).horizon = Number(x.value); render(); return; }
  if (x.getAttribute && x.getAttribute("data-mtarget")) { mState(x.getAttribute("data-mtarget")).target = Number(x.value); render(); return; }
});

var ERRORS = [];
window.addEventListener("error", function (e) { ERRORS.push(String(e.message || e.error || "error")); });

function render() {
  renderHead();
  renderTabs();
  var v = el("view");
  v.innerHTML = view();
  renderFoot();
  if (state.screen === "analyses") {
    applyAnaFilter();
    var q = el("anaQ");
    if (q) {
      q.addEventListener("input", function () { state.anaQ = q.value; applyAnaFilter(); });
    }
    if (state.jump) {
      var card = el("a" + state.jump);
      if (card) setTimeout(function () { card.scrollIntoView({ block: "start" }); }, 30);
      state.jump = null;
    }
  }
  setHash();
}

/* ---------------- events ---------------- */
document.addEventListener("click", function (ev) {
  var b = ev.target.closest ? ev.target.closest("[data-tab],[data-lang],[data-cty],[data-csv],[data-goto],[data-copy]") : null;
  if (!b) return;
  if (b.hasAttribute("data-tab")) { state.screen = b.getAttribute("data-tab"); render(); window.scrollTo(0, 0); return; }
  if (b.hasAttribute("data-lang")) { setLang(b.getAttribute("data-lang")); return; }
  if (b.hasAttribute("data-cty")) {
    var c = b.getAttribute("data-cty");
    if (c === "EGY") { state.sel.EGY = true; }
    else state.sel[c] = !state.sel[c];
    var any = CTC.some(function (k) { return k !== "EGY" && state.sel[k]; });
    if (!any) state.sel.EGY = true;
    render(); return;
  }
  if (b.hasAttribute("data-csv")) {
    var w = b.getAttribute("data-csv");
    var nm = "egy-health-" + w + "-" + new Date().toISOString().slice(0, 10) + ".csv";
    csvDownload(nm, csvRows(w));
    return;
  }
  if (b.hasAttribute("data-goto")) {
    var n = b.getAttribute("data-goto");
    var card2 = el("a" + n);
    if (card2) { card2.scrollIntoView({ block: "start" }); }
    return;
  }
  if (b.hasAttribute("data-copy")) {
    var nn = b.getAttribute("data-copy");
    var url = location.href.split("#")[0] + "#a" + nn;
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(function () { toast(t("تم نسخ الرابط", "Link copied")); }, function () { toast(url); });
    else toast(url);
    return;
  }
});
document.addEventListener("change", function (ev) {
  var x = ev.target;
  if (x.id === "indSel") { state.ind = x.value; state.from = undefined; render(); return; }
  if (x.id === "indSelC") { state.ind = x.value; render(); return; }
  if (x.id === "fromSel") { state.from = Number(x.value); render(); return; }
  if (x.id === "simInd") { state.sim.ind = x.value; state.sim.rate = null; state.sim.target = null; render(); return; }
  if (x.id === "simCty") { state.sim.cty = x.value; state.sim.rate = null; render(); return; }
  if (x.id === "simHz") { state.sim.horizon = Number(x.value); state.sim.target = null; render(); return; }
  if (x.id === "simRate") { state.sim.rate = isAdditive(state.sim.ind) ? Number(x.value) : Number(x.value) / 100; render(); return; }
  if (x.id === "simTarget") { state.sim.target = Number(x.value); render(); return; }
  if (x.hasAttribute("data-deflang")) { setDefLang(x.value); return; }
});
document.addEventListener("input", function (ev) {
  var x = ev.target;
  if (x.id === "simRate" || x.id === "simTarget") return; /* handled on change to avoid re-render on each keystroke */
});
window.addEventListener("hashchange", function () { readHash(); render(); });

/* ---------------- boot ---------------- */
function boot() {
  var m = /[?&]lang=(ar|en)/.exec(location.search);
  if (m) { LANG = m[1]; lsSet("egy.lang", LANG); }
  var dl = document.querySelector("[data-deflang]");
  if (dl) dl.value = DEFLANG;
  document.querySelectorAll("[data-lang]").forEach(function (b) {
    b.addEventListener("click", function () { setLang(b.getAttribute("data-lang")); });
  });
  if (dl) dl.addEventListener("change", function () { setDefLang(dl.value); });
  readHash();
  render();
  if (/[?&]selftest=1/.test(location.search)) selfTest();
}
function selfTest() {
  var rep = { errors: [], steps: 0, langs: {}, fail: null };
  function step() { rep.steps++; }
  try {
    var tabIds = TABS.map(function (x) { return x.id; });
    ["ar", "en"].forEach(function (lg) {
      LANG = lg; render();
      var r = { screens: {}, analyses: 0, withFormula: 0, withConcl: 0, withProv: 0, details: 0, charts: 0, tables: 0, controls: 0 };
      tabIds.forEach(function (id) {
        state.screen = id; render();
        var v = el("view");
        var txt = v.textContent || "";
        r.screens[id] = { chars: txt.length, charts: v.querySelectorAll("svg.chart").length, tables: v.querySelectorAll("table").length, expl: v.querySelectorAll("details.explain").length };
        r.charts += v.querySelectorAll("svg.chart").length;
        r.tables += v.querySelectorAll("table").length;
        var csv = v.querySelector("[data-csv]");
        if (csv) { csv.click(); step(); }
        rep.steps++;
      });
      state.screen = "series"; state.ind = CODES[0]; render();
      CODES.forEach(function (c) {
        var x = el("indSel"); if (!x) return;
        x.value = c; x.dispatchEvent(new Event("change", { bubbles: true })); step();
      });
      var fs = el("fromSel");
      if (fs) { fs.value = fs.options[fs.options.length - 1].value; fs.dispatchEvent(new Event("change", { bubbles: true })); step(); }
      var chip = document.querySelector('[data-cty="TUR"]');
      if (chip) { chip.click(); step(); var back = document.querySelector('[data-cty="TUR"]'); if (back) { back.click(); step(); } }
      state.screen = "compare"; render();
      [0, 7, 15, 23].forEach(function (i) {
        var x = el("indSelC"); if (!x) return;
        x.value = CODES[i]; x.dispatchEvent(new Event("change", { bubbles: true })); step();
      });
      state.screen = "simulate"; render();
      ["simCty", "simHz", "simInd"].forEach(function (id) {
        var x = el(id);
        if (x) { x.value = id === "simCty" ? "EGY" : x.options[x.options.length - 1].value; x.dispatchEvent(new Event("change", { bubbles: true })); step(); }
      });
      var rr = el("simRate");
      if (rr) { rr.value = "0.05"; rr.dispatchEvent(new Event("change", { bubbles: true })); step(); }
      var tg = el("simTarget");
      if (tg) { tg.value = "80"; tg.dispatchEvent(new Event("change", { bubbles: true })); step(); }
      var hb = el("simHist"); if (hb) { hb.click(); step(); }
      state.screen = "models"; render();
      MODELS.forEach(function (m) {
        var ri = document.getElementById("mr-" + m.key);
        if (ri) { ri.value = "0.5"; ri.dispatchEvent(new Event("change", { bubbles: true })); step(); }
        var hs = document.getElementById("mh-" + m.key);
        if (hs) { hs.value = hs.options[hs.options.length - 1].value; hs.dispatchEvent(new Event("change", { bubbles: true })); step(); }
        var ti = document.getElementById("mt-" + m.key);
        if (ti) { ti.value = "40"; ti.dispatchEvent(new Event("change", { bubbles: true })); step(); }
        var hh = document.querySelector('[data-mhist="' + m.key + '"]');
        if (hh) { hh.click(); step(); }
        var rs = document.querySelector('[data-mreset="' + m.key + '"]');
        if (rs) { rs.click(); step(); }
      });
      state.screen = "analyses"; render();
      ANA.forEach(function (a) {
        var card = el("a" + a.n);
        if (!card) return;
        if ((card.textContent || "").length > 120) r.analyses++;
        if (card.querySelector(".formula")) r.withFormula++;
        if (card.querySelector(".concl")) r.withConcl++;
        if (card.querySelector(".prov")) r.withProv++;
        r.details += card.querySelectorAll("details.explain").length;
        card.querySelectorAll("details.explain").forEach(function (x) { x.open = true; step(); });
        var lk = card.querySelector("[data-copy]");
        if (lk) { lk.click(); step(); }
      });
      var q = el("anaQ");
      if (q) {
        ["سكري", "diabetes", "عمر"].forEach(function (v) {
          q.value = v; q.dispatchEvent(new Event("input", { bubbles: true })); step();
        });
        q.value = ""; q.dispatchEvent(new Event("input", { bubbles: true })); step();
      }
      var toEn = document.querySelector('[data-lang="en"]'), toAr = document.querySelector('[data-lang="ar"]');
      if (toEn) { toEn.click(); step(); }
      if (toAr) { toAr.click(); step(); }
      LANG = lg; render();
      rep.langs[lg] = r;
    });
  } catch (e) {
    rep.fail = String(e && e.message || e);
  }
  rep.errors = ERRORS.slice();
  rep.counts = { analyses: ANA.length, sections: SECS.length, indicators: CODES.length, countries: CTC.length, models: MODELS.length };
  LANG = DEFLANG; render();
  var pre = document.createElement("pre");
  pre.id = "selftest";
  pre.textContent = "SELFTEST " + JSON.stringify(rep);
  document.body.appendChild(pre);
  window.__SELFTEST__ = rep;
}
boot();
})();
