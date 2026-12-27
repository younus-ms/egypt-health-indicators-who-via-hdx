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
