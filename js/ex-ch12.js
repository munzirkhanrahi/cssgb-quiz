/* Trainer families for Chapter 12: normal-curve areas and the binomial. See ex-ch15.js for the family format. */
(function () {
  "use strict";
  const T = G.tr, V = T.V, K = V.K, n = T.n, st = G.st;

  /* ---------- area under the normal curve, read the way Appendix F is read (area to the right of z) ---------- */
  const r2 = (v) => (Math.sign(v) * Math.round(Math.abs(v) * 100 + 1e-9)) / 100; // z to 2 decimals, halves away from zero
  const right = (z) => T.sf(z); // P(Z > z)
  const NCTX = [
    { name: "delivery time of a pizza", u: "min", mu: [25, 30, 35, 45], sd: [3, 4, 5, 6] },
    { name: "battery life", u: "hours", mu: [40, 48, 60, 72], sd: [3, 4, 5, 6] },
    { name: "weight of a machined bracket", u: "g", mu: [200, 250, 340], sd: [10, 12, 15, 25] },
    { name: "call-handling time", u: "seconds", mu: [180, 240, 300], sd: [20, 30, 50] },
  ];
  const r4 = (v) => Math.round(v * 1e4 + 1e-9) / 1e4; // what is printed is what the next step uses
  const P4 = (v) => r4(v).toFixed(4);
  const r5 = (v) => Math.round(v * 1e5 + 1e-9) / 1e5; // table areas are read to five decimals
  const P5 = (v) => r5(v).toFixed(5);

  T.add({
    id: "zarea", ch: 12, title: "Area under the normal curve", pg: "pp. 199–201",
    skill: "Turn an x value into z, read the area from the table, then add or subtract to get the probability you were asked for.",
    tab: "Tab Appendix F and check, at the picture on top of the table, whether it gives the area to the right of Z, to the left, or from the mean.",
    ex: { ci: 0, mu: 30, sd: 5, kind: "btw", x1: 20, x2: 35 },
    gen: (R) => {
      const ci = R.int(0, NCTX.length - 1), c = NCTX[ci], mu = R.pick(c.mu), sd = R.pick(c.sd), lim = Math.round(2.4 * sd);
      const x = () => { let d = 0; while (d === 0) d = R.int(-lim, lim); return mu + d; };
      const kind = R.pick(["gt", "lt", "btw"]);
      let x1 = x(), x2 = x();
      while (kind === "btw" && Math.abs(x1 - x2) < 0.6 * sd) x2 = x();
      if (x1 > x2) [x1, x2] = [x2, x1];
      return { ci, mu, sd, kind, x1, x2 };
    },
    solve(p) {
      const c = NCTX[p.ci], { mu, sd, kind } = p, btw = kind === "btw", x1 = p.x1, x2 = p.x2;
      const z1 = (x1 - mu) / sd, z2 = (x2 - mu) / sd, zr1 = r2(z1), zr2 = r2(z2), A1 = r5(right(zr1)), A2 = r5(right(zr2));
      const ans = kind === "gt" ? r4(A1) : kind === "lt" ? r4(1 - A1) : r4(A1 - A2);
      const ask = kind === "gt" ? `P(X > ${x1})` : kind === "lt" ? `P(X < ${x1})` : `P(${x1} < X < ${x2})`;
      const lo = mu - 3.6 * sd, hi = mu + 3.6 * sd, zs = (v) => (v >= 0 ? "" : "−") + Math.abs(v).toFixed(2);
      const zline = (xv, zv, zrv) => `z = (${xv} − ${mu}) ÷ ${sd} = ${T.n(zv, 3)} → ${zs(zrv)}`;
      const steps = [
        [`Convert ${btw ? "each x value" : "the x value"} to a z-score: how many standard deviations it sits from the mean. Round z to 2 decimals, because the table is built in steps of 0.01.`,
          btw ? `${zline(x1, z1, zr1)}<br>${zline(x2, z2, zr2)}` : zline(x1, z1, zr1)],
        [`Look up each z in the standard normal table. Here it is read the way the handbook's worked examples read it: the area to the <b>right</b> of z, P(Z > z). Your table's sketch says which side it measures. A negative z has more than half the curve to its right.`,
          btw ? `P(Z > ${zs(zr1)}) = ${P5(A1)}<br>P(Z > ${zs(zr2)}) = ${P5(A2)}` : `P(Z > ${zs(zr1)}) = ${P5(A1)}`],
        kind === "gt" ? [`“Greater than” is exactly the right-hand tail, so the table value is the answer, rounded to 4 decimals.`, `${ask} = P(Z > ${zs(zr1)}) = ${P5(A1)} ≈ ${P4(ans)}`]
          : kind === "lt" ? [`“Less than” is everything except that right-hand tail, so take it away from 1 (the whole curve).`, `${ask} = 1 − ${P5(A1)} = ${P4(ans)}`]
            : [`Between two values: the area right of the lower value includes everything above the upper value too, so subtract that part.`, `${ask} = ${P5(A1)} − ${P5(A2)} = ${P4(ans)}`],
      ];
      const tail = (fr, a, b, c, op) => {
        const lo2 = Math.max(a, lo), hi2 = Math.min(b, hi), seg = [[lo2, st.npdf((lo2 - mu) / sd) / sd]];
        for (let i = 1; i < 40; i++) { const xx = lo2 + (i / 40) * (hi2 - lo2); seg.push([xx, st.npdf((xx - mu) / sd) / sd]); }
        seg.push([hi2, st.npdf((hi2 - mu) / sd) / sd]);
        return `<path d="M${fr.x(lo2)},${fr.B} ${seg.map(([xx, yy]) => `L${fr.x(xx)},${fr.y(yy)}`).join("")} L${fr.x(hi2)},${fr.B} Z" fill="${c}" opacity="${op}"/>`;
      };
      return {
        // tolerance: what rounding z to 2 decimals can move the answer, so an exact-z solver is accepted too
        p, chk: { z1, z2, zr1, zr2, A1, A2 }, ans, dp: 4, tol: 0.0003 + 0.005 * (st.npdf(z1) + (btw ? st.npdf(z2) : 0)),
        story: `The ${c.name} is normally distributed with mean μ = ${mu} ${c.u} and standard deviation σ = ${sd} ${c.u}.`,
        ask, hint: "Give the probability to 4 decimals (0 to 1).",
        steps,
        note: `z = ${zs(zr1)}${btw ? " and " + zs(zr2) : ""} · about ${(ans * 100).toFixed(1)}% of all values fall in the shaded area`,
        trap: kind === "lt" && zr1 < 0 ? `A table of right-hand areas shows more than 0.5 for a negative z. Sketch the curve and ask whether your answer should be small or large before you trust it.`
          : `Sketch the bell and shade what the question asks about before you open the table. If your answer disagrees with the picture (a “tail” bigger than 0.5, a middle slice bigger than the whole), the table's direction is the likely culprit.`,
        draw(k) {
          const marks = btw ? [{ x: x1, label: `x = ${x1}`, a: "end" }, { x: x2, label: `x = ${x2}`, a: "start" }] : [{ x: x1, label: `x = ${x1}` }];
          const final = k >= 3, target = kind === "gt" ? [x1, hi] : kind === "lt" ? [lo, x1] : [x1, x2];
          const tickX = [-3, -2, -1, 0, 1, 2, 3].map((j) => mu + j * sd);
          return V.dens({
            x0: lo, x1: hi, pdf: (xx) => st.npdf((xx - mu) / sd) / sd, H: 292, B: 100, L: 26, xticks: tickX, xf: (v) => G.sig(v, 4),
            label: `Normal curve, mean ${mu}, with the asked-for area shaded`,
            shade: [{ a: target[0], b: target[1], c: K.main, op: final ? 0.6 : k >= 2 ? 0.2 : 0.4 }],
            marks: marks.map((m) => (k >= 1 ? Object.assign({}, m, { label: `${m.label}, z = ${zs(m === marks[0] ? zr1 : zr2)}` }) : m)),
            over: (fr) => {
              let s = V.tx(fr.L - 4, fr.B + 31, "z", { a: "end", t: 1, s: 11.5 });
              [-3, -2, -1, 0, 1, 2, 3].forEach((j) => { s += V.tx(fr.x(mu + j * sd), fr.B + 31, String(j).replace("-", "−"), { t: 1, s: 11.5 }); });
              if (k === 2) {
                s += tail(fr, x1, hi, K.bad, 0.4) + (btw ? tail(fr, x2, hi, K.bad, 0.4) : "");
                s += V.hspan(fr, x1, hi, fr.B + 56, `P(Z > ${zs(zr1)}) = ${P5(A1)}`, K.bad);
                if (btw) s += V.hspan(fr, x2, hi, fr.B + 80, `P(Z > ${zs(zr2)}) = ${P5(A2)}`, K.bad);
              }
              if (final) s += V.hspan(fr, target[0], target[1], fr.B + 56, `${ask} = ${P4(ans)}`, K.main, 2.6);
              return s;
            },
          });
        },
      };
    },
  });

  /* ---------- binomial ---------- */
  const BCTX = [
    { each: "part", bad: "defective", noun: "parts" },
    { each: "invoice", bad: "wrong", noun: "invoices" },
    { each: "caller", bad: "put on hold longer than 5 minutes", noun: "callers" },
    { each: "unit", bad: "returned within a month", noun: "units" },
  ];
  const ch = (nn, k) => st.choose(nn, k);
  const pw = (b, e) => Math.pow(b, e);
  T.add({
    id: "binom", ch: 12, title: "Binomial probability", pg: "pp. 193–196",
    skill: "Exactly k, at most k, and at least k out of n, with the pieces added or subtracted in the right order.",
    tab: "Tab Table 12.1 (p. 193) where the binomial formula and its mean np are listed.",
    ex: { ci: 0, nn: 8, pp: 0.1, kind: "eq", k: 2 },
    gen: (R) => {
      for (let tries = 0; ; tries++) {
        const kind = R.pick(["eq", "eq", "le", "ge"]), nn = R.pick([5, 6, 8, 10]), pp = R.pick([0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.4, 0.5]);
        const k = kind === "eq" ? R.int(1, Math.min(4, nn - 1)) : kind === "le" ? R.int(1, 2) : R.int(1, 3);
        const f = (j) => st.binompmf(j, nn, pp), upTo = (m) => { let a = 0; for (let j = 0; j <= m; j++) a += f(j); return a; };
        const exact = kind === "eq" ? f(k) : kind === "le" ? upTo(k) : 1 - upTo(k - 1);
        if ((exact >= 0.03 && exact <= 0.97) || tries > 50) return { ci: R.int(0, BCTX.length - 1), nn, pp, kind, k };
      }
    },
    solve(p) {
      const c = BCTX[p.ci], { nn, pp, kind, k } = p, q = 1 - pp;
      const pmf = Array.from({ length: nn + 1 }, (_, j) => ch(nn, j) * pw(pp, j) * pw(q, nn - j));
      const arr = (j) => +(pw(pp, j) * pw(q, nn - j)).toFixed(8), t4 = (j) => r4(ch(nn, j) * arr(j)); // one arrangement, and the printed term
      const term = (j) => `P(X = ${j}) = C(${nn},${j}) × ${pp}<sup>${j}</sup> × ${T.n(q, 2)}<sup>${nn - j}</sup> = ${ch(nn, j)} × ${arr(j).toFixed(8)} = ${t4(j).toFixed(4)}`;
      let ans, ask, tgt, steps, comp = [];
      const cond = [`Check the binomial conditions: a fixed number of trials (n = ${nn}), two outcomes (${c.bad} or not), the same probability p = ${pp} every time, and independent trials. Then X = the number of ${c.noun} that are ${c.bad}.`, `P(X = k) = C(n, k) · p<sup>k</sup> · (1 − p)<sup>n − k</sup>`];
      if (kind === "eq") {
        ans = t4(k); ask = `P(X = ${k})`; tgt = [k];
        steps = [cond,
          [`Count the ways to choose which ${k} of the ${nn} are ${c.bad}.`, `C(${nn},${k}) = ${nn}! ÷ (${k}! × ${nn - k}!) = ${ch(nn, k)}`],
          [`Probability of any one such arrangement: ${k} “hits” and ${nn - k} “misses” in a row.`, `${pp}<sup>${k}</sup> × ${T.n(q, 2)}<sup>${nn - k}</sup> = ${arr(k).toFixed(8)}`],
          [`Multiply the number of arrangements by the probability of each.`, `${ask} = ${ch(nn, k)} × ${arr(k).toFixed(8)} = ${P4(ans)}`]];
      } else if (kind === "le") {
        const js = Array.from({ length: k + 1 }, (_, j) => j);
        ans = r4(js.reduce((a, j) => a + t4(j), 0)); ask = `P(X ≤ ${k})`; tgt = js;
        steps = [cond, ...js.map((j) => [`Work out the probability of exactly ${j}.`, term(j)]),
          [`“At most ${k}” means ${js.join(", ")} all count, so add those probabilities.`, `${ask} = ${js.map((j) => t4(j).toFixed(4)).join(" + ")} = ${P4(ans)}`]];
      } else {
        const js = Array.from({ length: k }, (_, j) => j);
        comp = js; ans = r4(1 - r4(js.reduce((a, j) => a + t4(j), 0))); ask = `P(X ≥ ${k})`; tgt = Array.from({ length: nn - k + 1 }, (_, j) => j + k);
        steps = [cond,
          [`“At least ${k}” covers ${k} through ${nn}: far too many terms. Use the complement: everything except “fewer than ${k}”.`, `P(X ≥ ${k}) = 1 − P(X ≤ ${k - 1})`],
          ...js.map((j) => [`Work out the probability of exactly ${j}.`, term(j)]),
          [`Add the pieces you do not want, then take them away from 1.`, `${ask} = 1 − (${js.map((j) => t4(j).toFixed(4)).join(" + ")}) = 1 − ${P4(js.reduce((a, j) => a + t4(j), 0))} = ${P4(ans)}`]];
      }
      return {
        p, chk: { pmf }, ans, dp: 4, tol: 0.0015,
        story: `Each ${c.each} is ${c.bad} with probability ${pp}, independently of the others. A sample of ${nn} ${c.noun} is taken. Let X be the number that are ${c.bad}.`,
        ask, hint: "Give the probability to 4 decimals.",
        steps, note: `mean np = ${T.n(nn * pp, 2)} · σ = √(npq) = ${T.n(Math.sqrt(nn * pp * q), 3)}`,
        trap: kind === "ge" ? `“At least” is the trap: P(X ≥ ${k}) is not P(X ≤ ${k}) and not P(X = ${k}). Two words decide it: “at least” = ${k} or more, “at most” = ${k} or fewer.`
          : kind === "le" ? `“At most ${k}” includes zero. Forgetting P(X = 0) is the usual slip, and it is the biggest piece when p is small.`
            : `The coefficient C(${nn},${k}) counts arrangements. Leaving it out gives the probability of one particular order, not of “exactly ${k}”.`,
        draw(j) {
          const done = new Set(); // bars whose value has been worked out so far
          steps.slice(0, j).forEach((s) => { const m = /P\(X = (\d+)\) = /.exec(s[1] || ""); if (m) done.add(+m[1]); });
          if (kind === "eq" && j >= 2) done.add(k);
          const fin = j >= steps.length;
          if (fin) tgt.forEach((t) => done.add(t));
          const colors = pmf.map((_, i) => (comp.includes(i) && done.has(i) ? K.bad : undefined));
          return V.bars({
            labels: pmf.map((_, i) => String(i)), vals: pmf, hi: tgt.concat(comp.filter((i) => done.has(i))), colors,
            show: [...done], fmt: (v) => v.toFixed(4), yf: (v) => G.sig(v, 2), ylab: "probability", xlab: `number of ${c.noun} that are ${c.bad}, X`,
            label: `Bar chart of the binomial distribution with n = ${nn} and p = ${pp}`,
            over: (fr, bw) => (fin ? V.tx(fr.R - 4, fr.T + 10, `${ask} = ${P4(ans)}`, { a: "end", b: 1, c: K.main, s: 13 }) : ""),
          });
        },
      };
    },
  });
})();
