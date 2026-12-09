/* Trainer families for Chapter 13: describing a data set (median, mean, standard deviation with a deviation table) and quartiles,
   the IQR and the 1.5 × IQR fences drawn as a box plot. Format: see ex-ch15.js. Every number shown is computed from the data, and each
   step uses the numbers as printed, so redoing the arithmetic from the page gives the same result. */
(function () {
  "use strict";
  const T = G.tr, V = T.V, K = V.K, n = T.n, r = T.r;
  const sum = (a) => a.reduce((x, y) => x + y, 0), up = (a) => [...a].sort((x, y) => x - y);
  const lit = (x, d = 4) => { const t = n(x, d); return t.includes(".") ? t.replace(/0+$/, "").replace(/\.$/, "") : t; }; // a number without trailing zeros
  const ints = (a) => a.map((x) => n(x, 0)).join(", ");
  // A number line for some values: tick spacing from a short list, with a little room either side
  const axisFor = (vals) => {
    const lo = Math.min(...vals), hi = Math.max(...vals), span = hi - lo || 1, raw = span / 6;
    const step = [1, 2, 5, 10, 20, 25, 50, 100, 200].find((s) => s >= raw) || 200;
    const x0 = Math.floor((lo - span * 0.1) / step) * step, x1 = Math.ceil((hi + span * 0.1) / step) * step, xticks = [];
    for (let t = x0; t <= x1 + 1e-9; t += step) xticks.push(t);
    return { x0, x1, xticks };
  };

  /* ---------- median, mean and standard deviation of a small data set ---------- */
  const DC = [
    { pl: "cycle times", unit: " (seconds)", lo: 40, span: 30 },
    { pl: "fill volumes", unit: " (ml)", lo: 490, span: 20 },
    { pl: "waiting times", unit: " (minutes)", lo: 8, span: 22 },
    { pl: "pallet weights", unit: " (kg)", lo: 600, span: 80 },
    { pl: "daily defect counts", unit: "", lo: 3, span: 12 },
  ];

  T.add({
    id: "desc", ch: 13, title: "Median and standard deviation by hand", pg: "pp. 213–216",
    skill: "Median of unsorted data, then s versus σ from a deviation table: the divisor (n − 1 or N) is the whole difference.",
    tab: "Tab the summary of descriptive measures (p. 216) and write your calculator's s and σ keys on it.",
    ex: { ci: 0, kind: "s", d: [54, 61, 49, 58, 52, 56] },
    gen: (R) => {
      const kind = R.pick(["s", "s", "sigma", "median", "median"]), ci = R.int(0, DC.length - 1), c = DC[ci];
      if (kind === "median") {
        const nn = R.pick([5, 6, 7, 8, 9]);
        for (let t = 0; t < 200; t++) {
          const v = Array.from({ length: nn }, () => R.int(c.lo, c.lo + c.span));
          if (R.f() < 0.5) v[R.int(0, nn - 1)] = c.lo + c.span + R.int(Math.round(c.span * 0.5), c.span); // one extreme value drags the mean
          const sd = up(v);
          if (sd[0] === sd[nn - 1]) continue;
          if (nn % 2 && v[(nn - 1) / 2] === sd[(nn - 1) / 2]) continue; // the middle of the list as recorded must differ from the median, or the trap does not bite
          if (nn % 2 === 0 && sd[nn / 2 - 1] === sd[nn / 2]) continue; // two different middle values, so averaging matters
          return { ci, kind, d: v };
        }
      }
      const nn = R.pick([5, 6, 7, 8]);
      for (let t = 0; t < 300; t++) {
        const mu = R.int(c.lo + 6, c.lo + c.span - 6), dv = Array.from({ length: nn - 1 }, () => R.int(-7, 7));
        dv.push(-sum(dv));
        if (Math.abs(dv[nn - 1]) > 9 || sum(dv.map((x) => x * x)) < 24 || new Set(dv).size < 3) continue; // an integer mean, a visible spread
        return { ci, kind: kind === "median" ? "s" : kind, d: R.shuffle(dv.map((x) => mu + x)) };
      }
      return { ci, kind: "s", d: [54, 61, 49, 58, 52, 56] };
    },
    solve(p) {
      const c = DC[p.ci], d = p.d, nn = d.length, S = sum(d), kind = p.kind, srt = up(d), ax = axisFor(d), unit = `${c.pl}${c.unit}`;
      const dots = (extra) => V.dots(Object.assign({ vals: d, x0: ax.x0, x1: ax.x1, xticks: ax.xticks, xf: (v) => n(v, 0), xlab: unit, label: `Dot plot of the ${nn} values`, noMean: true, meanRow: true }, extra));
      if (kind === "median") {
        const odd = nn % 2 === 1, mid = srt[(nn - 1) / 2], a = srt[Math.floor(nn / 2) - 1], b = srt[Math.floor(nn / 2)], ans = odd ? mid : (a + b) / 2, mean2 = r(S / nn, 2);
        const raw = odd ? d[(nn - 1) / 2] : null;
        return {
          p, chk: { srt, ans, mean2, raw }, ans, dp: 1, tol: 0.051,
          story: `${nn} ${unit} were recorded in this order: ${ints(d)}.`,
          ask: "the median", hint: "Give 1 decimal.",
          steps: [
            [`Sort the data from smallest to largest. The median is the middle of the sorted list, never of the list as it was recorded.`, ints(srt)],
            odd ? [`n = ${nn} is odd, so there is one middle value, in position (n + 1) ÷ 2 = ${(nn + 1) / 2}.`, `median = ${n(mid, 0)}`]
              : [`n = ${nn} is even, so there are two middle values, in positions ${nn / 2} and ${nn / 2 + 1}. The median is their average.`, `median = (${n(a, 0)} + ${n(b, 0)}) ÷ 2 = ${lit(ans, 1)}`],
            [`For comparison, the mean. An extreme value drags the mean toward it; the median only cares about the order.`, `x̄ = Σx ÷ n = ${n(S, 0)} ÷ ${nn} = ${lit(mean2, 2)}`],
          ],
          note: `median ${lit(ans, 1)} · mean ${lit(mean2, 2)}`,
          trap: odd ? `The middle of the list as recorded is ${n(raw, 0)}, which is not the median. Sort first, then count in from either end.`
            : `Neither ${n(a, 0)} nor ${n(b, 0)} alone is the median: with an even n it is the average of both middle values. Sort first.`,
          draw: (k) => dots(k >= 3 ? { mean: mean2, noMean: false, meanLabel: `mean ${lit(mean2, 2)}`, median: ans, medianLabel: `median ${lit(ans, 1)}` } : k >= 2 ? { median: ans, medianLabel: `median ${lit(ans, 1)}` } : {}),
        };
      }
      // standard deviation: the data have an integer mean, so every deviation is exact
      const mu = S / nn, dev = d.map((x) => x - mu), sq = dev.map((x) => x * x), SS = sum(sq), pop = kind === "sigma", div = pop ? nn : nn - 1, sym = pop ? "σ" : "s";
      const v4 = r(SS / div, 4), ans = r(Math.sqrt(v4), 2), altV = r(SS / (pop ? nn - 1 : nn), 4), alt = r(Math.sqrt(altV), 2);
      const table = V.table({ head: ["x", "x − x̄", "(x − x̄)²"], rows: d.map((x, i) => [n(x, 0), n(dev[i], 0), n(sq[i], 0)]).concat([["Total", n(sum(dev), 0), n(SS, 0)]]), hi: [[nn, 2]] });
      return {
        p, chk: { mu, SS, v4, ans, alt, dev, S }, ans, dp: 2,
        story: pop ? `These ${nn} ${unit} are the entire population, not a sample: ${ints(d)}.` : `A random sample of ${nn} ${unit}: ${ints(d)}.`,
        ask: pop ? "the population standard deviation, σ" : "the sample standard deviation, s", hint: "Give 2 decimals.",
        steps: [
          [`First the center, the mean: x̄ = Σx ÷ n.`, `Σx = ${d.map((x) => n(x, 0)).join(" + ")} = ${n(S, 0)}<br>x̄ = ${n(S, 0)} ÷ ${nn} = ${n(mu, 0)}`],
          [`Then each value's deviation from the mean, squared so the pluses and minuses cannot cancel. The deviations themselves must add to zero: a check on the mean.`, `Σ(x − x̄)² = ${sq.map((x) => n(x, 0)).join(" + ")} = ${n(SS, 0)}`, table],
          pop ? [`These are all ${nn} values, so the data are the population: divide by N = ${nn}. The result is the population variance.`, `σ² = ${n(SS, 0)} ÷ ${nn} = ${lit(v4)}`]
            : [`This is a sample, so divide by n − 1 = ${nn - 1}, not by n. The result is the sample variance.`, `s² = ${n(SS, 0)} ÷ ${nn - 1} = ${lit(v4)}`],
          [`Take the square root to get back to the units of the data.`, `${sym} = √${lit(v4)} = ${n(ans, 2)}`],
        ],
        note: `x̄ = ${n(mu, 0)} · Σ(x − x̄)² = ${n(SS, 0)} · ${sym}² = ${lit(v4)}`,
        trap: pop ? `Dividing by n − 1 instead of N gives ${n(alt, 2)}, which is the sample value s. When the data are the whole population, divide by N.`
          : `Dividing by n instead of n − 1 gives ${n(alt, 2)}, which is the population value σ. Use n − 1 for a sample. Calculators label the keys differently (σₙ₋₁ and σₙ, or s and σ).`,
        draw: (k) => dots({ mean: mu, noMean: k < 1, meanLabel: `mean ${n(mu, 0)}`, devs: k >= 2, marks: k >= 4 ? [{ x: mu - ans, label: `x̄ − ${sym}`, c: K.lim }, { x: mu + ans, label: `x̄ + ${sym}`, c: K.lim }] : [] }),
      };
    },
  });

  /* ---------- quartiles, the IQR and the outlier fences (the handbook's quartile rule), drawn as a box plot ---------- */
  const QC = [
    { pl: "inspection times", unit: " (minutes)" },
    { pl: "order sizes", unit: " (units)" },
    { pl: "repair costs", unit: " ($)" },
    { pl: "daily defect counts", unit: "" },
    { pl: "queue lengths", unit: " (people)" },
  ];
  const med = (a) => { const m = a.length; return m % 2 ? a[(m - 1) / 2] : (a[m / 2 - 1] + a[m / 2]) / 2; };
  // the handbook's rule: Q1 is the median of the values at or below Q2, Q3 the median of the values at or above it (an odd n puts Q2 in both halves)
  const quar = (d) => {
    const s = up(d), m = s.length, lower = m % 2 ? s.slice(0, (m + 1) / 2) : s.slice(0, m / 2), upper = m % 2 ? s.slice((m - 1) / 2) : s.slice(m / 2);
    const q2 = med(s), q1 = med(lower), q3 = med(upper), iqr = q3 - q1, f = 1.5 * iqr, lf = q1 - f, uf = q3 + f;
    const out = s.filter((x) => x < lf || x > uf), inside = s.filter((x) => x >= lf && x <= uf);
    return { s, lower, upper, q2, q1, q3, iqr, f, lf, uf, out, lo: inside[0], hi: inside[inside.length - 1] };
  };
  // the (n + 1)p interpolation used by Minitab, for the trap
  const interp = (s, pr) => { const m = s.length, pos = (m + 1) * pr, i = Math.floor(pos), fr = pos - i; return i < 1 ? s[0] : i >= m ? s[m - 1] : s[i - 1] + fr * (s[i] - s[i - 1]); };

  T.add({
    id: "quart", ch: 13, title: "Quartiles, IQR and outlier fences", pg: "pp. 217–227",
    skill: "Quartiles by the handbook's rule, the IQR, and the 1.5 × IQR fences that decide which points the box plot marks as outliers.",
    tab: "Tab the box-plot definitions (p. 220) and write the quartile rule “median of the values at or below Q2 (or at or above Q2)” and the fence rule “1.5 × IQR beyond Q1 and Q3” beside them.",
    ex: { ci: 0, kind: "fence", side: "upper", d: [24, 45, 17, 12, 30, 21, 15, 26, 18] },
    gen: (R) => {
      const kind = R.pick(["q1", "q3", "iqr", "fence", "fence"]), ci = R.int(0, QC.length - 1), nn = R.pick([7, 8, 9, 10, 11, 12]);
      for (let t = 0; t < 200; t++) {
        const v = up(Array.from({ length: nn }, () => R.int(18, 62)));
        if (new Set(v).size < nn) continue; // distinct values, so “at or below Q2” is never ambiguous
        const side = R.pick(["upper", "lower"]);
        if (kind === "fence" && R.f() < 0.65) { // one value beyond a fence (the extreme value is never part of a quartile when n ≥ 7, so the quartiles do not move)
          const q = quar(v), hiSide = side === "upper" || q.lf < 6;
          if (hiSide) v[nn - 1] = Math.ceil(q.uf) + R.int(2, 9); else v[0] = Math.max(1, Math.floor(q.lf) - R.int(2, 9));
          if (!hiSide && v[0] < 1) continue;
        }
        return { ci, kind, side: kind === "fence" ? side : undefined, d: R.shuffle(v) };
      }
      return { ci, kind: "iqr", d: [24, 45, 17, 12, 30, 21, 15, 26, 18] };
    },
    solve(p) {
      const c = QC[p.ci], d = p.d, nn = d.length, kind = p.kind, side = p.side || "upper", unit = `${c.pl}${c.unit}`, Q = quar(d), { s: srt } = Q;
      const L = (x) => lit(x, 2), list = (a) => a.map((x) => n(x, 0)).join(", ");
      const half = (a, nm, qv) => a.length % 2 ? `${nm} = ${n(qv, 0)}` : `${nm} = (${n(a[a.length / 2 - 1], 0)} + ${n(a[a.length / 2], 0)}) ÷ 2 = ${L(qv)}`;
      const m2 = nn % 2 ? `Q2 = ${n(Q.q2, 0)}` : `Q2 = (${n(srt[nn / 2 - 1], 0)} + ${n(srt[nn / 2], 0)}) ÷ 2 = ${L(Q.q2)}`;
      const S1 = [`Sort the data, then find the median, Q2: the middle value, or with an even n the average of the two middle values.`, `${list(srt)}<br>${m2}`];
      const S2 = [`Q1 is the median of the values at or below Q2${nn % 2 ? ` (with an odd n, Q2 itself belongs to both halves)` : ""}.`, `lower half: ${list(Q.lower)}<br>${half(Q.lower, "Q1", Q.q1)}`];
      const S3 = [`Q3 is the median of the values at or above Q2.`, `upper half: ${list(Q.upper)}<br>${half(Q.upper, "Q3", Q.q3)}`];
      const S4 = [`The interquartile range is the width of the box.`, `IQR = Q3 − Q1 = ${L(Q.q3)} − ${L(Q.q1)} = ${L(Q.iqr)}`];
      const S5 = [`The fences sit 1.5 × IQR beyond the quartiles. A value outside a fence is an outlier; each whisker stops at the last value inside.`, `1.5 × IQR = 1.5 × ${L(Q.iqr)} = ${L(Q.f)}<br>lower fence = ${L(Q.q1)} − ${L(Q.f)} = ${L(Q.lf)}<br>upper fence = ${L(Q.q3)} + ${L(Q.f)} = ${L(Q.uf)}`];
      const steps = { q1: [S1, S2], q3: [S1, S3], iqr: [S1, S2, S3, S4], fence: [S1, S2, S3, S4, S5] }[kind];
      const stages = { q1: ["med", "q1"], q3: ["med", "q3"], iqr: ["med", "q1", "q3", "iqr"], fence: ["med", "q1", "q3", "iqr", "fence"] }[kind];
      const ans = { q1: Q.q1, q3: Q.q3, iqr: Q.iqr, fence: side === "upper" ? Q.uf : Q.lf }[kind];
      // the same statistic by the (n + 1)p method
      const aq1 = interp(srt, 0.25), aq3 = interp(srt, 0.75), aiqr = aq3 - aq1, alt = { q1: aq1, q3: aq3, iqr: aiqr, fence: side === "upper" ? aq3 + 1.5 * aiqr : aq1 - 1.5 * aiqr }[kind];
      const aout = srt.filter((x) => x < aq1 - 1.5 * aiqr || x > aq3 + 1.5 * aiqr), sameAlt = Math.abs(alt - ans) < 1e-9;
      const base = { q1: `Quartiles come from the median of each half, not from “a quarter of the way along the list”. For an odd n the median itself belongs to both halves.`, q3: `Quartiles come from the median of each half, not from “three quarters of the way along the list”. For an odd n the median itself belongs to both halves.`,
        iqr: `The IQR is the width of the box, Q3 − Q1. It is not the range (highest − lowest), and it is not the median.`,
        fence: `The fences are 1.5 × IQR beyond the quartiles, not beyond the extreme values, and a whisker ends at the last value inside the fence, not at the fence.` }[kind];
      const diff = kind === "fence" && JSON.stringify(aout) !== JSON.stringify(Q.out) ? ` With it, ${aout.length ? `the outlier${aout.length > 1 ? "s would be" : " would be"} ${list(aout)}` : "no value would be flagged as an outlier"}.` : "";
      const colorFor = (k) => { // dots outside the half being worked on fade while Q1 or Q3 is the current step
        const cur = stages[k - 1], idx = d.map((_, i) => i).sort((a, b) => d[a] - d[b] || a - b), rank = []; idx.forEach((i, j) => { rank[i] = j; });
        if (cur === "q1") return d.map((_, i) => (rank[i] < Q.lower.length ? K.main : "var(--rule)"));
        if (cur === "q3") return d.map((_, i) => (rank[i] >= nn - Q.upper.length ? K.main : "var(--rule)"));
        return undefined;
      };
      const ax = axisFor(kind === "fence" ? d.concat([Q.lf, Q.uf]) : d);
      return {
        p, chk: { Q: { q1: Q.q1, q2: Q.q2, q3: Q.q3, iqr: Q.iqr, lf: Q.lf, uf: Q.uf, out: Q.out, lo: Q.lo, hi: Q.hi }, alt, sameAlt, aout },
        ans, dp: 2, tol: 0.0051,
        story: `${nn} ${unit} were recorded: ${list(d)}. Use the handbook's quartile rule: Q1 is the median of the values at or below Q2, and Q3 the median of the values at or above Q2.`,
        ask: { q1: "Q1, the first quartile", q3: "Q3, the third quartile", iqr: "the interquartile range, Q3 − Q1", fence: side === "upper" ? "the upper outlier fence, Q3 + 1.5 × IQR" : "the lower outlier fence, Q1 − 1.5 × IQR" }[kind],
        hint: "Up to 2 decimals.",
        steps,
        note: `Q1 ${L(Q.q1)} · median ${L(Q.q2)} · Q3 ${L(Q.q3)} · IQR ${L(Q.iqr)}${kind === "fence" ? ` · ${Q.out.length ? `outlier${Q.out.length > 1 ? "s" : ""}: ${list(Q.out)}` : "no outliers"}` : ""}`,
        trap: `${base}${sameAlt ? "" : ` The (n + 1)p interpolation that Minitab uses gives ${lit(alt, 3)} for this question instead; both are legitimate methods, so follow the one the question names. This card uses the handbook's rule.${diff}`}`,
        draw: (k) => {
          const sh = new Set(stages.slice(0, k)), o = { vals: d, x0: ax.x0, x1: ax.x1, xticks: ax.xticks, xf: L, xlab: unit, colors: colorFor(k), label: "Box plot of the data" };
          if (sh.has("med")) o.med = Q.q2;
          if (sh.has("q1")) o.q1 = Q.q1;
          if (sh.has("q3")) o.q3 = Q.q3;
          if (sh.has("iqr")) o.iqr = true;
          if (sh.has("fence")) { o.fence = { lo: Q.lf, hi: Q.uf }; o.whisk = { lo: Q.lo, hi: Q.hi }; o.out = Q.out; }
          return V.box(o);
        },
      };
    },
  });
})();
