/* Trainer families for Chapter 17: hypothesis tests. See ex-ch15.js for the family format. */
(function () {
  "use strict";
  const T = G.tr, V = T.V, K = V.K, n = T.n, st = G.st;

  const CTX = [
    { what: "breaking strength of a cable", u: "N", mu0: [450, 500, 600], s: [18, 24, 30], d: 1 },
    { what: "fill volume of a bottle", u: "ml", mu0: [330, 500, 750], s: [2.5, 4, 6], d: 1 },
    { what: "cycle time of an order", u: "min", mu0: [12, 15, 20], s: [1.5, 2, 3], d: 2 },
    { what: "tensile strength of a weld", u: "MPa", mu0: [350, 420, 480], s: [12, 15, 20], d: 1 },
  ];
  const TAILS = {
    two: { h1: (m) => `μ ≠ ${m}`, word: "differs from", area: (a) => a / 2 },
    left: { h1: (m) => `μ &lt; ${m}`, word: "is lower than", area: (a) => a },
    right: { h1: (m) => `μ &gt; ${m}`, word: "is higher than", area: (a) => a },
  };
  // A dashed vertical line that stops short of every label it would cross. boxes: [{ x, y, s, t }] = centre, baseline, font size, text.
  // The width is a generous estimate, because the phone scales picture text up by as much as 1.35.
  const GAPLN = (x, y0, y1, boxes, c, w) => {
    const cut = boxes.filter((b) => Math.abs(b.x - x) < (b.t.length * 0.72 * b.s) / 2 + 4).map((b) => [b.y - 0.85 * b.s - 2, b.y + 0.3 * b.s + 2]).sort((a, b) => a[0] - b[0]);
    let s = "", y = y0;
    cut.forEach(([a, b]) => { if (a - y > 4) s += V.ln(x, y, x, a, c, w, "5 4"); y = Math.max(y, b); });
    return s + (y1 - y > 4 ? V.ln(x, y, x, y1, c, w, "5 4") : "");
  };
  const reject = (tail, t, tc) => (tail === "two" ? Math.abs(t) > tc : tail === "left" ? t < -tc : t > tc);

  T.add({
    id: "ttest1", ch: 17, title: "One-sample t test", pg: "pp. 302–307",
    skill: "Standard error, the t statistic, the critical value from the table, and the reject / fail-to-reject decision.",
    tab: "Tab Appendix L (the t table) and write “df = n − 1” on the tab.",
    ex: { ci: 0, mu0: 500, nn: 16, xbar: 487, s: 24, tail: "two", alpha: 0.05 },
    gen: (R) => {
      for (let tries = 0; ; tries++) {
        const ci = R.int(0, CTX.length - 1), c = CTX[ci], nn = R.pick([8, 10, 12, 15, 16, 20, 25]), s = R.pick(c.s), mu0 = R.pick(c.mu0);
        const tt = R.pick([-3.2, -2.6, -2.1, -1.7, -1.2, -0.6, 0.5, 1.0, 1.5, 1.9, 2.4, 2.9]);
        const xbar = +(mu0 + (tt * s) / Math.sqrt(nn)).toFixed(c.d), tail = R.pick(["two", "two", "left", "right"]), alpha = R.pick([0.05, 0.05, 0.05, 0.01, 0.1]);
        const se = +(s / Math.sqrt(nn)).toFixed(3), t = (xbar - mu0) / se, tc = +st.tinv(1 - TAILS[tail].area(alpha), nn - 1).toFixed(3);
        const tight = tail === "two" ? Math.abs(Math.abs(t) - tc) : Math.min(Math.abs(t - tc), Math.abs(t + tc));
        if ((tight > 0.08 && Math.abs(t) > 0.15) || tries > 60) return { ci, mu0, nn, xbar, s, tail, alpha };
      }
    },
    solve(p) {
      const c = CTX[p.ci], { mu0, nn, xbar, s, tail, alpha } = p, f = (v) => String(+v.toFixed(c.d)).replace("-", "−"), df = nn - 1, a = TAILS[tail].area(alpha);
      const se = +(s / Math.sqrt(nn)).toFixed(3), t = (xbar - mu0) / se, tc = +st.tinv(1 - a, df).toFixed(3), rej = reject(tail, t, tc);
      const crit = tail === "two" ? `±${n(tc, 3)}` : tail === "left" ? `−${n(tc, 3)}` : n(tc, 3);
      const cmp = tail === "two" ? `|t| = ${n(Math.abs(t))} ${Math.abs(t) > tc ? ">" : "≤"} ${n(tc, 3)}` : tail === "left" ? `t = ${n(t)} ${t < -tc ? "<" : "≥"} −${n(tc, 3)}` : `t = ${n(t)} ${t > tc ? ">" : "≤"} ${n(tc, 3)}`;
      const lim = Math.max(4.5, Math.ceil(Math.abs(t) + 1));
      return {
        p, chk: { se, t, tc, rej, df }, ans: t, dp: 2,
        story: `A supplier says the ${c.what} averages ${f(mu0)} ${c.u}. You measure ${nn} units: the sample mean is ${f(xbar)} ${c.u} and the sample standard deviation is ${f(s)} ${c.u}. You want to know whether the true mean ${TAILS[tail].word} the claim, at α = ${alpha}. The population σ is unknown.`,
        ask: "the test statistic t", hint: "Round to 2 decimals.",
        steps: [
          [`Write the claim as the null hypothesis, and the question as the alternative. The ${tail === "two" ? "word “differs” means both tails" : tail === "left" ? "word “lower” puts all of α in the left tail" : "word “higher” puts all of α in the right tail"}.`, `H₀: μ = ${f(mu0)}&nbsp;&nbsp; H₁: ${TAILS[tail].h1(f(mu0))}&nbsp;&nbsp; α = ${alpha}`],
          [`The standard error measures how far a sample mean of ${nn} typically lands from the true mean.`, `SE = s ÷ √n = ${f(s)} ÷ √${nn} = ${n(se, 3)}`],
          [`The t statistic counts how many standard errors the sample mean is from the claim.`, `t = (x̄ − μ₀) ÷ SE = (${f(xbar)} − ${f(mu0)}) ÷ ${n(se, 3)} = ${n(t)}`],
          [`Find the critical value in the t table. With σ unknown the degrees of freedom are n − 1, and the table is entered with the tail area ${tail === "two" ? "α ÷ 2 = " + a : "α = " + a}.`, `df = ${nn} − 1 = ${df}&nbsp;&nbsp; t<sub>${a}, ${df}</sub> = ${n(tc, 3)}&nbsp;&nbsp; rejection region: t ${tail === "two" ? "&lt; −" + n(tc, 3) + " or t &gt; " + n(tc, 3) : tail === "left" ? "&lt; −" + n(tc, 3) : "&gt; " + n(tc, 3)}`],
          [rej ? `The statistic falls inside the rejection region, so the sample is too unusual if H₀ were true. Reject H₀: at α = ${alpha} the mean ${TAILS[tail].word} ${f(mu0)} ${c.u}.`
            : `The statistic is not in the rejection region. Fail to reject H₀: at α = ${alpha} this sample does not show that the mean ${TAILS[tail].word} ${f(mu0)} ${c.u}.`, `${cmp} → ${rej ? "reject" : "fail to reject"} H₀`],
        ],
        note: `df ${df} · critical ${crit} · ${rej ? "reject H₀" : "fail to reject H₀"}`,
        trap: `“Fail to reject H₀” is not “H₀ is true”: the sample just did not give enough evidence. Also check the table's header: some t tables are labelled by one-tail area, others by two-tail area. Two-tailed tests at α = ${alpha} need the column for ${a} in one tail.`,
        draw(k) {
          return testPic({
            pdf: (x) => st.tpdf(x, df), x0: -lim, x1: lim, xticks: TICKS(lim), xf: sg, xlab: "t (standard errors from the claimed mean)",
            label: `t curve with ${df} degrees of freedom, rejection regions and the test statistic`,
            hint: `If H₀ is true, t follows\nthis curve (df = ${df})`,
            cuts: k >= 4 ? cutsOf(tail, tc).map((x) => ({ x, label: n(x, 3), a: x < 0 ? "end" : "start" })) : [], shade: k >= 4 ? shadeOf(tail, tc, lim) : [],
            stat: k >= 3 ? t : undefined, statLabel: `t = ${n(t)}`, verdict: k >= 5 ? VERD(rej) : null,
          });
        },
      };
    },
  });

  /* =================== Batch 2b: intervals, the Z test, paired and two-sample tests, F =================== */
  const sig3 = (x) => { const dp = Math.max(0, 2 - Math.floor(Math.log10(Math.abs(x)))); return [T.r(x, dp), dp]; }; // a value to three significant figures, with the decimals that takes
  const zc = (a) => +T.zinv(a).toFixed(3); // normal table: the z with upper-tail area a
  const tc3 = (a, df) => +st.tinv(1 - a, df).toFixed(3);
  const sg = (v) => String(v).replace("-", "−");
  const TICKS = (lim) => (lim > 6 ? [-9, -6, -3, 0, 3, 6, 9] : [-3, -2, -1, 0, 1, 2, 3]).filter((v) => Math.abs(v) <= lim); // only the ticks the axis reaches
  // The picture of a test: the curve the statistic follows if H₀ is true, the rejection regions once the critical values are known, the statistic once it is computed.
  // o: { pdf, x0, x1, cuts:[{x, label, a}], shade:[{a, b}], stat, statLabel, verdict:{text, c}, hint, xticks, xf, xlab, label }
  const testPic = (o) => {
    const marks = (o.cuts || []).map((c) => ({ x: c.x, label: c.label, c: K.lim, a: c.a }));
    if (o.stat !== undefined) {
      // the statistic's label goes where no critical line runs through it: centred if it can be, else to the side that is clear (the frame is 460 wide with 14 px margins)
      const ppu = 432 / (o.x1 - o.x0), px = (v) => 14 + (v - o.x0) * ppu, sx = px(o.stat), w = 6 * String(o.statLabel).replace(/<[^>]*>/g, "").length;
      const span = (an) => (an === "start" ? [sx - 3, sx + w + 3] : an === "end" ? [sx - w - 3, sx + 3] : [sx - w / 2 - 3, sx + w / 2 + 3]);
      const clear = (an) => { const [l, r] = span(an); return l >= 2 && r <= 458 && !(o.cuts || []).some((c) => px(c.x) >= l && px(c.x) <= r); };
      marks.push({ x: o.stat, label: o.statLabel, c: K.ink, row: 1, dy: 3, dash: true, a: ["middle", "start", "end"].find(clear) || "middle", h: true });
    }
    return V.dens({
      x0: o.x0, x1: o.x1, pdf: o.pdf, H: 256, B: 58, T: 42, xticks: o.xticks, xf: o.xf, xlab: o.xlab, label: o.label, shade: o.shade || [], marks,
      over: (fr) => (o.verdict ? V.tx(fr.W / 2, fr.B + 31, o.verdict.text, { b: 1, c: o.verdict.c, s: 12.5 }) : "") + (o.hint && !marks.length ? o.hint.split("\n").map((h, i) => V.tx(o.hintEnd ? fr.R - 6 : fr.L + 6, fr.T + 14 + i * 14, h, { a: o.hintEnd ? "end" : "start", s: 11.5, b: 1, c: K.main })).join("") : ""), // the verdict sits between the axis numbers and the axis title
    });
  };
  const VERD = (rej) => ({ text: rej ? "reject H₀" : "fail to reject H₀", c: rej ? K.bad : K.ink });

  /* ---------- confidence interval for a mean ---------- */
  const CIC = [
    { what: "cost per order", pre: "$", u: "", d: 2, mu: [62.5, 78.25, 95], s: [25, 37.5, 45] },
    { what: "breaking strength of a cable", pre: "", u: "N", d: 1, mu: [450, 500, 600], s: [18, 24, 30] },
    { what: "fill volume of a bottle", pre: "", u: "ml", d: 1, mu: [330, 500, 750], s: [2.5, 4, 6] },
    { what: "cycle time of an order", pre: "", u: "min", d: 2, mu: [12, 15, 20], s: [1.5, 2, 3] },
  ];
  const cf = (c, v) => c.pre + n(v, c.d) + (c.u ? "&nbsp;" + c.u : "");
  const cical = (p) => {
    const c = CIC[p.ci], z = p.kind === "z", [se, sdp] = sig3(p.s / Math.sqrt(p.nn)), a = T.r((1 - p.conf) / 2, 4), df = p.nn - 1;
    const crit = z ? zc(a) : tc3(a, df), E = T.r(crit * se, c.d);
    return { se, sdp, a, df, crit, E, lo: T.r(p.xbar - E, c.d), hi: T.r(p.xbar + E, c.d) };
  };
  const CIASK = { lower: "the lower limit of the confidence interval", upper: "the upper limit of the confidence interval", margin: "the margin of error E" };
  const CICH = ["Reject H₀: the claimed mean lies outside the interval", "Fail to reject H₀: the claimed mean lies inside the interval"];
  T.add({
    id: "cimean", ch: 17, title: "Confidence interval for a mean", pg: "pp. 302–307",
    skill: "Standard error, the Z or t value, the margin of error and the two limits; then read the interval as a two-sided test.",
    tab: "Tab the two interval formulas side by side (σ known: Z; σ unknown: t with n − 1 degrees of freedom) and note which table each one uses.",
    ex: { ci: 0, kind: "z", nn: 32, xbar: 78.25, s: 37.5, conf: 0.95, want: "lower", hb: true },
    gen: (R) => {
      for (;;) {
        const ci = R.int(0, CIC.length - 1), c = CIC[ci], kind = R.pick(["z", "t", "t"]), nn = kind === "z" ? R.pick([16, 25, 36, 49, 64]) : R.pick([8, 10, 12, 15, 20, 25]);
        const s = R.pick(c.s), mu = R.pick(c.mu), conf = R.pick([0.9, 0.95, 0.95, 0.99]), want = R.pick(["lower", "upper", "margin", "decision", "decision"]);
        const xbar = T.r(mu + R.pick([-0.9, -0.5, 0.4, 0.8, 1.2]) * s / Math.sqrt(nn), c.d), p = { ci, kind, nn, xbar, s, conf, want }, q = cical(p);
        if (want !== "decision") return p;
        const inside = R.pick([true, false]);
        p.mu0 = T.r(xbar + (inside ? R.pick([-0.6, -0.3, 0.2, 0.5]) : R.pick([-2, -1.5, 1.4, 1.9])) * q.E, c.d);
        if (Math.abs(p.mu0 - q.lo) >= 0.1 * q.E && Math.abs(p.mu0 - q.hi) >= 0.1 * q.E && (p.mu0 > q.lo && p.mu0 < q.hi) === inside) return p; // never a close call
      }
    },
    solve(p) {
      const c = CIC[p.ci], q = cical(p), z = p.kind === "z", f = (v) => cf(c, v), conf = Math.round(p.conf * 100), nn = p.nn, want = p.want, dec = want === "decision", alpha = T.r(1 - p.conf, 2);
      const inside = dec && p.mu0 > q.lo && p.mu0 < q.hi, nd = (v) => n(v, c.d), sym = z ? "σ" : "s", crit = z ? "Z" : "t";
      const steps = [
        [z ? "The population standard deviation σ is known, so the interval uses the normal (Z) table." : "Only the sample standard deviation s is known, not σ, so the interval uses the t table, with n − 1 degrees of freedom.",
          z ? "σ known → Z" : `σ unknown → t&nbsp;&nbsp; df = n − 1 = ${nn} − 1 = ${q.df}`],
        [`The standard error says how far a sample mean of ${nn} typically lands from the true mean.`, `SE = ${sym} ÷ √n = ${nd(p.s)} ÷ √${nn} = ${n(q.se, q.sdp)}`],
        [`${conf}% confidence leaves α = ${alpha} outside the interval, split into α ÷ 2 = ${q.a} in each tail. Look up the ${z ? "Z" : "t"} value for that tail area${z ? "" : " and " + q.df + " degrees of freedom"}.`, z ? `${crit}<sub>${q.a}</sub> = ${n(q.crit, 3)}` : `${crit}<sub>${q.a}, ${q.df}</sub> = ${n(q.crit, 3)}`],
        [`The margin of error is that many standard errors.`, `E = ${crit} × SE = ${n(q.crit, 3)} × ${n(q.se, q.sdp)} = ${nd(q.E)}`],
        [`Go one margin either side of the sample mean.`, `x̄ − E = ${nd(p.xbar)} − ${nd(q.E)} = ${nd(q.lo)}<br>x̄ + E = ${nd(p.xbar)} + ${nd(q.E)} = ${nd(q.hi)}`],
      ];
      if (dec) steps.push([inside ? `The claimed mean ${f(p.mu0)} lies inside the interval, so the data do not rule it out. A two-sided test at α = ${alpha} fails to reject H₀: μ = ${f(p.mu0)}.` : `The claimed mean ${f(p.mu0)} lies outside the interval, so the data rule it out. A two-sided test at α = ${alpha} rejects H₀: μ = ${f(p.mu0)}.`,
        `${nd(p.mu0)} is ${inside ? "inside" : "outside"} (${nd(q.lo)}, ${nd(q.hi)}) → ${inside ? "fail to reject" : "reject"} H₀`]);
      const ans = want === "lower" ? q.lo : want === "upper" ? q.hi : want === "margin" ? q.E : inside ? 1 : 0;
      return {
        p, chk: { se: q.se, sdp: q.sdp, a: q.a, crit: q.crit, df: q.df, E: q.E, lo: q.lo, hi: q.hi, inside }, ans, dp: c.d, choices: dec ? CICH : undefined,
        story: `From ${nn} measurements of the ${c.what}, the sample mean is ${f(p.xbar)} and ${z ? `the population standard deviation is known: σ = ${f(p.s)}` : `the sample standard deviation is s = ${f(p.s)}`}. ${dec ? `Build the ${conf}% confidence interval and use it to test the claim that the true mean is ${f(p.mu0)} (two-sided, α = ${alpha}).` : `Build the ${conf}% confidence interval for the true mean.`}`,
        ask: dec ? `the conclusion of the two-sided test of H₀: μ = ${f(p.mu0)} at α = ${alpha}` : CIASK[want], hint: dec ? "Choose the conclusion that the interval supports." : `Round to ${c.d} decimals.`, steps,
        note: `${crit} ${n(q.crit, 3)} · E = ${nd(q.E)} · interval ${nd(q.lo)} to ${nd(q.hi)}.${p.hb ? " The handbook prints $65.25 to $91.25: it rounds the margin to $13.00 first. With the margin kept at $12.99 the limits are $65.26 and $91.24. With σ unknown and n = 25 (s = 37.50) the same layout uses t = 2.064 on 24 df: E = 15.48, so $62.77 to $93.73, a wider interval." : ""}`,
        trap: z ? "Z is for a known σ. If only s is known, use t with n − 1 degrees of freedom: the interval comes out wider. A 95% confidence level describes the method, not a 95% chance that this one interval holds μ."
          : "With only s known, use t with n − 1 degrees of freedom, not Z: the interval is wider, most of all for small n. More confidence (99% rather than 95%) widens the interval; four times the sample halves it.",
        draw(k) {
          const E = q.E; let xa = p.xbar - 1.75 * E, xb = p.xbar + 1.75 * E;
          if (dec) { xa = Math.min(xa, p.mu0 - 0.5 * E); xb = Math.max(xb, p.mu0 + 0.5 * E); }
          const f2 = G.frame({ W: 460, H: 204, L: 20, R: 20, T: 46, B: 38, x0: xa, x1: xb, y0: 0, y1: 1, yticks: [], xf: (v) => sg(+v.toFixed(c.d)), xlab: c.what + (c.u ? ` (${c.u})` : c.pre ? " ($)" : ""), label: `Confidence interval for the mean ${c.what}`, wide: false });
          const X = f2.x, yA = 74, yB = 118, yC = 146, edge = (x, half) => (x - half < 6 ? "start" : x + half > f2.W - 6 ? "end" : "middle");
          let s = f2.open + f2.axes;
          if (dec) { // the claimed mean: a line drawn first, so every label after it can sit on a white halo; its verdict appears with the last step
            const lab = [{ x: X(p.xbar), y: yA - 15, s: 11.5, t: `x̄ = ${nd(p.xbar)}` }]; // the labels the claim line must not run through
            if (k >= 5) lab.push({ x: X(q.lo), y: yA + 24, s: 12.5, t: nd(q.lo) }, { x: X(q.hi), y: yA + 24, s: 12.5, t: nd(q.hi) });
            if (k >= 2) lab.push({ x: X(p.xbar), y: yB - 6, s: 12, t: `SE = ${n(q.se, q.sdp)}` });
            if (k >= 4) lab.push({ x: X(p.xbar), y: yC - 6, s: 12, t: `E = ${n(q.crit, 3)} × SE = ${nd(E)}` });
            const xm = X(p.mu0);
            s += GAPLN(xm, f2.T - 10, f2.B, lab, K.lim, 1.8) + V.tx(xm, f2.T - 30, `claim μ₀ = ${nd(p.mu0)}`, { c: K.lim, b: 1, s: 12, a: edge(xm, 76) });
            if (k >= 6) s += V.tx(xm, f2.T - 16, inside ? "inside → fail to reject H₀" : "outside → reject H₀", { c: inside ? K.ink : K.bad, b: 1, s: 12, a: edge(xm, 76) }); // both lines share one anchor so they stay aligned
          }
          if (k >= 5) s += `<rect x="${X(q.lo).toFixed(1)}" y="${yA - 7}" width="${(X(q.hi) - X(q.lo)).toFixed(1)}" height="14" rx="7" fill="${K.main}" opacity=".3" stroke="${K.main}" stroke-width="2"/>` + V.ln(X(q.lo), yA - 11, X(q.lo), yA + 11, K.main, 2.4) + V.ln(X(q.hi), yA - 11, X(q.hi), yA + 11, K.main, 2.4) + V.tx(X(q.lo), yA + 24, nd(q.lo), { b: 1, c: K.main, s: 12.5, h: true }) + V.tx(X(q.hi), yA + 24, nd(q.hi), { b: 1, c: K.main, s: 12.5, h: true });
          s += `<circle cx="${X(p.xbar).toFixed(1)}" cy="${yA}" r="5.5" fill="${K.ink}"/>` + V.tx(X(p.xbar), yA - 15, `x̄ = ${nd(p.xbar)}`, { s: 11.5, b: 1, h: true });
          if (k >= 2) s += V.hspan(f2, p.xbar - q.se, p.xbar + q.se, yB, `SE = ${n(q.se, q.sdp)}`, K.soft, 1.9, { h: true });
          if (k >= 4) s += V.hspan(f2, p.xbar - E, p.xbar + E, yC, `E = ${n(q.crit, 3)} × SE = ${nd(E)}`, K.lim, 1.9, { h: true });
          return s + f2.close;
        },
      };
    },
  });

  /* ---------- one-sample Z test (σ known) ---------- */
  const ZCTX = CTX.concat([{ what: "weight of a part", u: "", mu0: [1.84], s: [0.03], d: 2 }]); // the last one is the handbook's vendor example
  const zcalc = (p) => {
    const a = TAILS[p.tail].area(p.alpha), [se, sdp] = sig3(p.sigma / Math.sqrt(p.nn)), z = (p.xbar - p.mu0) / se, zcrit = zc(a);
    return { a, se, sdp, z, zcrit, rej: reject(p.tail, z, zcrit), ztrue: (p.xbar - p.mu0) / (p.sigma / Math.sqrt(p.nn)) };
  };
  T.add({
    id: "ztest", ch: 17, title: "One-sample Z test (σ known)", pg: "pp. 302–307",
    skill: "Standard error from a known σ, the Z statistic, the critical value from the normal table, and the decision.",
    tab: "Tab the normal table and write the two common critical values beside it: 1.645 (one tail, α 0.05) and 1.96 (two tails, α 0.05).",
    ex: { ci: 4, mu0: 1.84, nn: 64, xbar: 1.88, sigma: 0.03, tail: "two", alpha: 0.05, want: "z", hb: true },
    gen: (R) => {
      const tail = R.pick(["two", "two", "left", "right"]), alpha = R.pick([0.05, 0.05, 0.05, 0.01, 0.1]), want = R.pick(["z", "z", "decision"]), target = R.pick([true, false]); // the outcome is chosen first, so reject and fail to reject are equally likely whatever the tail
      for (;;) {
        const ci = R.int(0, 3), c = ZCTX[ci], nn = R.pick([9, 16, 25, 36, 49, 64]), sigma = R.pick(c.s), mu0 = R.pick(c.mu0), zt = R.pick([-3.2, -2.6, -2.1, -1.7, -1.2, -0.6, 0.5, 1.0, 1.5, 1.9, 2.4, 2.9]);
        const xbar = T.r(mu0 + (zt * sigma) / Math.sqrt(nn), c.d);
        const p = { ci, mu0, nn, xbar, sigma, tail, alpha, want }, q = zcalc(p);
        if (q.rej !== target) continue;
        const cuts = tail === "two" ? [-q.zcrit, q.zcrit] : tail === "left" ? [-q.zcrit] : [q.zcrit], tight = Math.min(...cuts.map((x) => Math.abs(q.z - x)));
        if (tight > 0.1 && Math.abs(q.z) > 0.15 && Math.abs(q.z - q.ztrue) <= 0.4 * Math.max(0.015, 0.005 * Math.abs(q.z))) return p; // not a close call, and the rounded SE does not move the answer
      }
    },
    solve(p) {
      const c = ZCTX[p.ci], { mu0, nn, xbar, sigma, tail, alpha } = p, f = (v) => sg(+v.toFixed(c.d)), q = zcalc(p), a = q.a, tc = q.zcrit, rej = q.rej, z = q.z, zr = T.r(z, 2), want = p.want; // zr: z as a person rounds it (an exact tie such as 2.375 goes up)
      const unit = c.u ? "&nbsp;" + c.u : "";
      const crit = tail === "two" ? `±${n(tc, 3)}` : tail === "left" ? `−${n(tc, 3)}` : n(tc, 3);
      const cmp = tail === "two" ? `|z| = ${n(Math.abs(zr))} ${Math.abs(z) > tc ? ">" : "≤"} ${n(tc, 3)}` : tail === "left" ? `z = ${n(zr)} ${z < -tc ? "<" : "≥"} −${n(tc, 3)}` : `z = ${n(zr)} ${z > tc ? ">" : "≤"} ${n(tc, 3)}`;
      const lim = Math.max(4.5, Math.ceil(Math.abs(z) + 1)), cuts = tail === "two" ? [-tc, tc] : tail === "left" ? [-tc] : [tc];
      return {
        p, chk: { se: q.se, sdp: q.sdp, z, zcrit: tc, rej, a }, ans: want === "z" ? z : rej ? 0 : 1, dp: 2, choices: want === "decision" ? ["Reject H₀", "Fail to reject H₀"] : undefined,
        story: `A supplier says the ${c.what} averages ${f(mu0)}${unit}. You measure ${nn} units and the sample mean is ${f(xbar)}${unit}. From long experience the population standard deviation is known: σ = ${f(sigma)}${unit}. You want to know whether the true mean ${TAILS[tail].word} the claim, at α = ${alpha}.`,
        ask: want === "z" ? "the test statistic z" : "the conclusion of the test", hint: want === "z" ? "Round to 2 decimals." : "Reject H₀ or fail to reject H₀.",
        steps: [
          [`Write the claim as the null hypothesis, and the question as the alternative. The ${tail === "two" ? "word “differs” means both tails" : tail === "left" ? "word “lower” puts all of α in the left tail" : "word “higher” puts all of α in the right tail"}.`, `H₀: μ = ${f(mu0)}&nbsp;&nbsp; H₁: ${TAILS[tail].h1(f(mu0))}&nbsp;&nbsp; α = ${alpha}`],
          [`σ is known, so the standard error uses σ itself, not a sample estimate.`, `SE = σ ÷ √n = ${f(sigma)} ÷ √${nn} = ${n(q.se, q.sdp)}`],
          [`The z statistic counts how many standard errors the sample mean is from the claim.`, `z = (x̄ − μ₀) ÷ SE = (${f(xbar)} − ${f(mu0)}) ÷ ${n(q.se, q.sdp)} = ${n(zr)}`],
          [`Find the critical value in the normal table. There are no degrees of freedom, because σ is known. The tail area is ${tail === "two" ? "α ÷ 2 = " + a : "α = " + a}.`, `z<sub>${a}</sub> = ${n(tc, 3)}&nbsp;&nbsp; rejection region: z ${tail === "two" ? "&lt; −" + n(tc, 3) + " or z &gt; " + n(tc, 3) : tail === "left" ? "&lt; −" + n(tc, 3) : "&gt; " + n(tc, 3)}`],
          [rej ? `The statistic falls inside the rejection region. Reject H₀: at α = ${alpha} the mean ${TAILS[tail].word} ${f(mu0)}${unit}.` : `The statistic is not in the rejection region. Fail to reject H₀: at α = ${alpha} this sample does not show that the mean ${TAILS[tail].word} ${f(mu0)}${unit}.`, `${cmp} → ${rej ? "reject" : "fail to reject"} H₀`],
        ],
        note: `critical ${crit} · ${rej ? "reject H₀" : "fail to reject H₀"}.${p.hb ? " The handbook's 95% interval agrees: 1.88 ± 1.960 × 0.00375 gives 1.8727 to 1.8874, which excludes 1.84." : ""}`,
        trap: `σ known means Z; σ unknown means t, even for a large n (the two are nearly the same from about n = 30). Common critical values: 1.645 for one tail and 1.96 for two tails at α = 0.05. “Fail to reject H₀” is not “H₀ is true”.`,
        draw(k) {
          return testPic({
            pdf: (x) => st.npdf(x), x0: -lim, x1: lim, xticks: TICKS(lim), xf: sg, xlab: "z (standard errors from the claimed mean)", label: "Standard normal curve with rejection regions and the test statistic",
            hint: "If H₀ is true,\nz follows this curve",
            cuts: k >= 4 ? cuts.map((x) => ({ x, label: n(x, 3), a: x < 0 ? "end" : "start" })) : [], shade: k >= 4 ? cuts.map((x) => (x < 0 ? { a: -lim, b: x, c: K.bad, op: 0.5 } : { a: x, b: lim, c: K.bad, op: 0.5 })) : [],
            stat: k >= 3 ? z : undefined, statLabel: `z = ${n(zr)}`, verdict: k >= 5 ? VERD(rej) : null,
          });
        },
      };
    },
  });

  const sum = (a) => a.reduce((x, y) => x + y, 0);
  const sigf = (x, N) => { const dp = Math.max(0, N - 1 - Math.floor(Math.log10(Math.abs(x)))); return [T.r(x, dp), dp]; }; // a value to N significant figures, with the decimals that takes
  const cap1 = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const DECIDE = ["Reject H₀", "Fail to reject H₀"];
  const TAILSAY = {
    two: "“Changed” means either direction, so both tails count.",
    right: "A decrease makes before − after positive, so “decreased” is a right-tailed test on μ<sub>d</sub>.",
    left: "An increase makes before − after negative, so “increased” is a left-tailed test on μ<sub>d</sub>.",
  };
  const cutsOf = (tail, tc) => (tail === "two" ? [-tc, tc] : tail === "left" ? [-tc] : [tc]);
  const shadeOf = (tail, tc, lim) => cutsOf(tail, tc).map((x) => (x < 0 ? { a: -lim, b: x, c: K.bad, op: 0.5 } : { a: x, b: lim, c: K.bad, op: 0.5 }));
  const cmpOf = (tail, t, tc, sym) => { const tr = T.r(t, 2); return tail === "two" ? `|${sym}| = ${n(Math.abs(tr))} ${Math.abs(t) > tc ? "&gt;" : "≤"} ${n(tc, 3)}` : tail === "left" ? `${sym} = ${n(tr)} ${t < -tc ? "&lt;" : "≥"} −${n(tc, 3)}` : `${sym} = ${n(tr)} ${t > tc ? "&gt;" : "≤"} ${n(tc, 3)}`; };
  const regionOf = (tail, tc, sym) => (tail === "two" ? `${sym} &lt; −${n(tc, 3)} or ${sym} &gt; ${n(tc, 3)}` : tail === "left" ? `${sym} &lt; −${n(tc, 3)}` : `${sym} &gt; ${n(tc, 3)}`);

  /* ---------- paired t test ---------- */
  // Each reading has a partner; d = before − after. Data are whole numbers, so every total is exact.
  const PC = [
    { subj: "operator", what: "time to pack a pallet", u: "min", lo: 34, hi: 66, ev: "the new pallet layout" },
    { subj: "part", what: "length of a machined part", u: "µm", lo: 5200, hi: 5280, ev: "the gage was recalibrated" },
    { subj: "trainee", what: "quiz score", u: "points", lo: 52, hi: 88, ev: "the refresher course" },
    { subj: "line", what: "defects per 1,000 units", u: "", lo: 16, hi: 44, ev: "the process change" },
  ];
  const PH1 = { two: "μ<sub>d</sub> ≠ 0", right: "μ<sub>d</sub> &gt; 0", left: "μ<sub>d</sub> &lt; 0" };
  const PWORD = { two: "changed", right: "decreased", left: "increased" };
  const pcalc = (p) => {
    const nn = p.b.length, d = p.b.map((v, i) => v - p.a[i]), S1 = sum(d), S2 = sum(d.map((v) => v * v));
    if (!S1) return null;
    const q1 = T.r((S1 * S1) / nn, 2), SS = T.r(S2 - q1, 2);
    if (SS <= 0) return null;
    const [dbar, ddp] = sig3(S1 / nn), [sd, sdp] = sig3(Math.sqrt(SS / (nn - 1))), [se, sep] = sig3(sd / Math.sqrt(nn)), t = dbar / se;
    const df = nn - 1, a = TAILS[p.tail].area(p.alpha), tc = tc3(a, df), texact = S1 / nn / (Math.sqrt((S2 - (S1 * S1) / nn) / (nn - 1)) / Math.sqrt(nn));
    const mb = sum(p.b) / nn, ma = sum(p.a) / nn, vb = sum(p.b.map((v) => (v - mb) ** 2)) / (nn - 1), va = sum(p.a.map((v) => (v - ma) ** 2)) / (nn - 1);
    const tp = (mb - ma) / (Math.sqrt((vb + va) / 2) * Math.sqrt(2 / nn)); // the same readings, wrongly run as two independent samples
    return { nn, d, S1, S2, q1, SS, dbar, ddp, sd, sdp, se, sep, t, texact, df, a, tc, rej: reject(p.tail, t, tc), tp };
  };
  // Phase 1 of the picture: one row per pair, the before reading (hollow) joined to the after reading (filled).
  const dumbbells = (p, c, q, k) => {
    const nn = q.nn, rh = 24, all = p.b.concat(p.a), lo = Math.min(...all), hi = Math.max(...all), pad = Math.max(1, (hi - lo) * 0.1);
    const f = G.frame({ W: 460, H: 96 + nn * rh, L: 80, R: 70, T: 34, B: 44, x0: lo - pad, x1: hi + pad, y0: 0, y1: 1, yticks: [], xf: (v) => String(Math.round(v)), xlab: c.what + (c.u ? ` (${c.u})` : ""), label: `Each ${c.subj} measured before and after`, wide: false });
    let s = f.open + f.axes + `<circle cx="${f.L + 4}" cy="14" r="5" fill="var(--sheet)" stroke="${K.ink}" stroke-width="2"/>` + V.tx(f.L + 14, 18, "before", { a: "start", s: 12, b: 1 }) + `<circle cx="${f.L + 82}" cy="14" r="5.5" fill="${K.ink}"/>` + V.tx(f.L + 92, 18, "after", { a: "start", s: 12, b: 1 });
    p.b.forEach((bv, i) => {
      const y = f.T + 12 + i * rh, dv = q.d[i], col = k < 1 || dv === 0 ? K.soft : dv > 0 ? K.main : K.bad;
      s += V.tx(f.L - 10, y + 4, `${cap1(c.subj)} ${i + 1}`, { a: "end", s: 11.5, t: 1 }) + V.ln(f.x(bv), y, f.x(p.a[i]), y, col, 3) + `<circle cx="${f.x(bv).toFixed(1)}" cy="${y}" r="5" fill="var(--sheet)" stroke="${K.ink}" stroke-width="2"/><circle cx="${f.x(p.a[i]).toFixed(1)}" cy="${y}" r="5.5" fill="${K.ink}"/>`;
      if (k >= 1) s += V.tx(f.W - 8, y + 4, `d = ${dv > 0 ? "+" : ""}${sg(dv)}`, { a: "end", s: 12, b: 1, c: col === K.soft ? K.ink : col });
    });
    return s + f.close;
  };
  T.add({
    id: "pairedt", ch: 17, title: "Paired t test", pg: "pp. 312–317",
    skill: "Differences, their mean and standard deviation, the t statistic on n − 1 degrees of freedom, and the decision.",
    tab: "Tab the paired-t formulas (d̄, s<sub>d</sub>, t = d̄ ÷ (s<sub>d</sub> ÷ √n)) and write “df = n − 1, not 2n − 2” beside them.",
    ex: { ci: 1, b: [5257, 5220, 5235, 5230, 5225], a: [5243, 5193, 5225, 5220, 5223], tail: "two", alpha: 0.05, want: "t", hb: true },
    gen: (R) => {
      const tail = R.pick(["two", "two", "right", "left"]), alpha = R.pick([0.05, 0.05, 0.05, 0.01, 0.1]), want = R.pick(["t", "t", "decision"]), target = R.pick([true, false]);
      for (let tries = 0; ; tries++) {
        const ci = R.int(0, PC.length - 1), c = PC[ci], nn = R.int(5, 8), md = R.pick([-3, -2, -1, 0, 1, 2, 3, 4]), sdd = R.pick([1.5, 2, 3]), b = [], d = [];
        for (let i = 0; i < nn; i++) { b.push(R.int(c.lo, c.hi)); d.push(Math.round(md + R.norm(0, sdd))); }
        const p = { ci, b, a: b.map((v, i) => v - d[i]), tail, alpha, want }, q = pcalc(p);
        if (!q) continue;
        const tight = Math.min(...cutsOf(tail, q.tc).map((x) => Math.abs(q.t - x)));
        if (q.rej === target && tight > 0.1 && Math.abs(q.t) > 0.15 && Math.abs(q.t - q.texact) <= 0.4 * Math.max(0.015, 0.005 * Math.abs(q.t)) && Math.abs(q.tp) <= 0.6 * Math.abs(q.t)) return p;
        if (tries > 400) return p;
      }
    },
    solve(p) {
      const c = PC[p.ci], q = pcalc(p), { nn, d, S1, S2, q1, SS, dbar, ddp, sd, sdp, se, sep, t, df, a, tc, rej } = q, { tail, alpha, want } = p, dec = want === "decision", t2 = T.r(t, 2);
      const lim = Math.max(4.5, Math.ceil(Math.abs(t) + 1)), unit = c.u ? "&nbsp;" + c.u : "", sq = (v) => (v < 0 ? `(${sg(v)})` : String(v));
      const tbl = V.table({ head: [cap1(c.subj), "Before", "After", "d = before − after", "d²"], rows: d.map((dv, i) => [String(i + 1), String(p.b[i]), String(p.a[i]), sg(dv), String(dv * dv)]).concat([["Total", "", "", sg(S1), String(S2)]]), hi: [[nn, 3], [nn, 4]] });
      return {
        p, chk: { d, S1, S2, q1, SS, dbar, sd, se, t, texact: q.texact, df, a, tc, rej, tp: q.tp }, ans: dec ? (rej ? 0 : 1) : t, dp: 2, choices: dec ? DECIDE : undefined,
        story: `<p>${nn} ${c.subj}s were measured twice, before and after ${c.ev}. Each ${c.subj} gives a pair of readings (${c.what}${c.u ? ", " + c.u : ""}).</p>${V.table({ head: [cap1(c.subj), "Before", "After"], rows: d.map((_, i) => [String(i + 1), String(p.b[i]), String(p.a[i])]) })}<p>You want to know whether the mean ${PWORD[tail]} after ${c.ev}, at α = ${alpha}.</p>`,
        ask: dec ? "the conclusion of the test" : "the test statistic t", hint: dec ? "Reject H₀ or fail to reject H₀." : "Round to 2 decimals. Use d̄, s<sub>d</sub> and SE as rounded in the working (three significant figures).",
        steps: [
          [`The readings are paired, so work with one number per pair: d = before − after. ${TAILSAY[tail]} The null hypothesis says the mean difference is zero.`, `H₀: μ<sub>d</sub> = 0&nbsp;&nbsp; H₁: ${PH1[tail]}&nbsp;&nbsp; α = ${alpha}`, tbl],
          [`The mean difference is the total of d divided by the number of pairs.`, `d̄ = Σd ÷ n = ${sg(S1)} ÷ ${nn} = ${n(dbar, ddp)}`],
          [`The standard deviation of the differences, by the shortcut: square each d and total (done in the table), then subtract (Σd)² ÷ n.`, `(Σd)<sup>2</sup> ÷ n = ${sq(S1)}<sup>2</sup> ÷ ${nn} = ${n(q1, 2)}<br>SS = Σd² − (Σd)² ÷ n = ${S2} − ${n(q1, 2)} = ${n(SS, 2)}<br>s<sub>d</sub> = √[SS ÷ (n − 1)] = √(${n(SS, 2)} ÷ ${nn - 1}) = ${n(sd, sdp)}`],
          [`The standard error of the mean difference, then t: how many standard errors d̄ lies from zero.`, `SE = s<sub>d</sub> ÷ √n = ${n(sd, sdp)} ÷ √${nn} = ${n(se, q.sep)}<br>t = d̄ ÷ SE = ${n(dbar, ddp)} ÷ ${n(se, q.sep)} = ${n(t2)}`],
          [`Find the critical value in the t table. The test uses one set of ${nn} differences, so the degrees of freedom are n − 1 (not 2n − 2). The table is entered with the tail area ${tail === "two" ? "α ÷ 2 = " + a : "α = " + a}.`, `df = ${nn} − 1 = ${df}&nbsp;&nbsp; t<sub>${a}, ${df}</sub> = ${n(tc, 3)}&nbsp;&nbsp; rejection region: ${regionOf(tail, tc, "t")}`],
          [rej ? `The statistic falls inside the rejection region. Reject H₀: at α = ${alpha} the mean ${PWORD[tail]} after ${c.ev}.` : `The statistic is not in the rejection region. Fail to reject H₀: at α = ${alpha} the data do not show that the mean ${PWORD[tail]} after ${c.ev}.`, `${cmpOf(tail, t, tc, "t")} → ${rej ? "reject" : "fail to reject"} H₀`],
        ],
        note: `d̄ = ${n(dbar, ddp)}${unit}, s<sub>d</sub> = ${n(sd, sdp)}, t = ${n(t2)} on ${df} df · critical ${tail === "two" ? "±" : tail === "left" ? "−" : ""}${n(tc, 3)} · ${rej ? "reject H₀" : "fail to reject H₀"}. Run (wrongly) as two independent samples, the same readings give a smaller t = ${n(q.tp)} on ${2 * nn - 2} df: the spread between ${c.subj}s hides the change, and pairing removes it.${p.hb ? " The handbook's CNC example works in mm: the same differences are d̄ = 0.0126 and s<sub>d</sub> = 0.00915, and t is the same 3.08 (unrounded 3.078), p = 0.037. The same readings as two independent samples give 1.23, the handbook's pooled result." : ""}`,
        trap: `Use a paired test only when each reading in one set is tied to one reading in the other (the same part, person or unit). Then the test is a one-sample t on the n differences, with n − 1 df. Subtract in the same direction for every pair: here before − after, so a decrease is a positive d. A paired test can be one-tailed when H₁ names a direction.`,
        draw(k) {
          if (k < 2) return dumbbells(p, c, q, k);
          if (k < 4) {
            const m = S1 / nn, x0 = Math.floor(Math.min(0, ...d, m - sd) - 1), x1 = Math.ceil(Math.max(0, ...d, m + sd) + 1);
            return V.dots({
              vals: d, x0, x1, xticks: G.nice(x0, x1, 8), xf: sg, xlab: "d = before − after", mean: m, meanLabel: `d̄ = ${n(dbar, ddp)}`, meanRow: true, marks: [{ x: 0, label: "0: no change", c: K.ink }],
              label: "The differences d, their mean and spread",
              over: (f) => (k >= 3 ? V.hspan(f, m - sd, m + sd, f.T + 24, `± 1 SD of d = ${n(sd, sdp)}`, K.lim, 1.9, { h: true }) : ""),
            });
          }
          return testPic({
            pdf: (x) => st.tpdf(x, df), x0: -lim, x1: lim, xticks: TICKS(lim), xf: sg, xlab: "t (standard errors from zero)", label: `t curve with ${df} degrees of freedom, rejection regions and the test statistic`,
            cuts: k >= 5 ? cutsOf(tail, tc).map((x) => ({ x, label: n(x, 3), a: x < 0 ? "end" : "start" })) : [], shade: k >= 5 ? shadeOf(tail, tc, lim) : [],
            stat: t, statLabel: `t = ${n(t2)}`, verdict: k >= 6 ? VERD(rej) : null,
          });
        },
      };
    },
  });

  /* ---------- two-sample t test: pooled or Welch, from summary statistics ---------- */
  const TCX = [
    { what: "cycle time per order", u: "min", d: 1, mu: [38, 52, 64], s: [2.4, 3.1, 4.2] },
    { what: "tensile strength of a weld", u: "MPa", d: 1, mu: [410, 450, 520], s: [6, 9, 12] },
    { what: "fill volume of a bottle", u: "ml", d: 1, mu: [330, 500, 750], s: [1.5, 2.5, 4] },
    { what: "time to resolve a ticket", u: "h", d: 1, mu: [6.5, 8.5, 11], s: [1.1, 1.6, 2.2] },
    { what: "length of a machined part", u: "µm", d: 1, mu: [5233.4], s: [14.3] }, // the handbook's CNC example, in µm (only the worked example uses it)
  ];
  const tmcalc = (p) => {
    const c = TCX[p.ci], { n1, n2, m1, m2, s1, s2, kind, tail } = p, diff = T.r(m1 - m2, c.d), a = TAILS[tail].area(p.alpha), r = { diff, a };
    if (kind === "pooled") {
      r.num = T.r((n1 - 1) * s1 * s1 + (n2 - 1) * s2 * s2, 2); r.den = n1 + n2 - 2;
      [r.vp, r.vpd] = sigf(r.num / r.den, 4); [r.sp, r.spd] = sig3(Math.sqrt(r.vp));
      [r.rf, r.rfd] = sig3(Math.sqrt(1 / n1 + 1 / n2)); [r.se, r.sed] = sig3(r.sp * r.rf);
      r.df = r.den; r.dfi = r.df;
      r.texact = (m1 - m2) / (Math.sqrt(r.num / r.den) * Math.sqrt(1 / n1 + 1 / n2));
    } else {
      [r.A, r.Ad] = sigf((s1 * s1) / n1, 4); [r.B, r.Bd] = sigf((s2 * s2) / n2, 4);
      [r.vs, r.vsd] = sigf(r.A + r.B, 4); [r.se, r.sed] = sig3(Math.sqrt(r.vs));
      r.dfraw = T.r((r.A + r.B) ** 2 / ((r.A * r.A) / (n1 - 1) + (r.B * r.B) / (n2 - 1)), 2); r.dfi = Math.floor(r.dfraw); r.df = r.dfi;
      const A = (s1 * s1) / n1, B = (s2 * s2) / n2; r.dfx = (A + B) ** 2 / ((A * A) / (n1 - 1) + (B * B) / (n2 - 1)); r.texact = (m1 - m2) / Math.sqrt(A + B);
    }
    r.t = diff / r.se; r.tc = tc3(a, r.dfi); r.rej = reject(tail, r.t, r.tc);
    return r;
  };
  // Phase 1 of the picture: the quantities in one ladder, to one scale, so the difference can be compared with its standard error.
  const ladder = (p, c, q, k) => {
    const { s1, s2, n1, n2 } = p, pooled = p.kind === "pooled", d = c.d, bar = (label, v, col, dp) => ({ label, v, c: col, text: n(v, dp) });
    const given = [bar("s₁", s1, K.main, d), bar("s₂", s2, K.main, d), bar("|x̄₁ − x̄₂|", Math.abs(q.diff), K.ink, d)]; // the data, then what the steps add underneath
    const rows = pooled ? given.concat([k >= 2 ? bar("pooled s", q.sp, K.lim, q.spd) : null, k >= 3 ? bar("SE of the difference", q.se, K.lim, q.sed) : null])
      : given.concat([k >= 2 ? bar("s₁ ÷ √n₁", s1 / Math.sqrt(n1), K.soft, 2) : null, k >= 2 ? bar("s₂ ÷ √n₂", s2 / Math.sqrt(n2), K.soft, 2) : null, k >= 2 ? bar("SE of the difference", q.se, K.lim, q.sed) : null]);
    const max = Math.max(s1, s2, Math.abs(q.diff)) * 1.12;
    return V.hbars({ rows, max, L: 140, R: 56, label: "The spreads and the difference of the means, to one scale" });
  };
  const TMASK = { pooled: ["t", "t", "decision", "sp"], welch: ["t", "t", "decision", "df"] };
  T.add({
    id: "twomean", ch: 17, title: "Two-sample t test (pooled or Welch)", pg: "pp. 312–317",
    skill: "Choose pooled or Welch from the variances, find the standard error of the difference, t and the degrees of freedom (Welch: round down), then decide.",
    tab: "Tab both two-sample formulas side by side: pooled (s<sub>p</sub>, df = n₁ + n₂ − 2) and Welch (SE = √(s₁²/n₁ + s₂²/n₂), the long df formula, rounded down).",
    ex: { ci: 4, kind: "pooled", n1: 5, n2: 5, m1: 5233.4, s1: 14.3, m2: 5220.8, s2: 17.9, tail: "two", alpha: 0.05, want: "t", hb: true },
    gen: (R) => {
      const kind = R.pick(["pooled", "welch"]), want = R.pick(TMASK[kind]), tail = R.pick(["two", "two", "right", "left"]), alpha = R.pick([0.05, 0.05, 0.05, 0.01, 0.1]), target = R.pick([true, false]);
      for (let tries = 0; ; tries++) {
        const ci = R.int(0, 3), c = TCX[ci], n1 = R.pick([6, 8, 10, 12, 15]), n2 = R.pick([6, 8, 10, 12, 15]), s1 = R.pick(c.s), m1 = R.pick(c.mu);
        const s2 = +(s1 * (kind === "pooled" ? R.pick([0.8, 0.9, 1, 1.1, 1.25]) : R.pick([0.4, 0.5, 2, 2.5]))).toFixed(c.d);
        const se0 = kind === "pooled" ? Math.sqrt(((n1 - 1) * s1 * s1 + (n2 - 1) * s2 * s2) / (n1 + n2 - 2)) * Math.sqrt(1 / n1 + 1 / n2) : Math.sqrt((s1 * s1) / n1 + (s2 * s2) / n2);
        const m2 = T.r(m1 - R.pick([-3.2, -2.5, -1.9, -1.4, -0.8, 0.5, 1, 1.5, 2, 2.7, 3.4]) * se0, c.d), p = { ci, kind, n1, n2, m1, s1, m2, s2, tail, alpha, want }, q = tmcalc(p);
        const tight = Math.min(...cutsOf(tail, q.tc).map((x) => Math.abs(q.t - x)));
        let ok = q.rej === target && tight > 0.1 && Math.abs(q.t) > 0.15 && Math.abs(q.t - q.texact) <= 0.4 * Math.max(0.015, 0.005 * Math.abs(q.t)) && s2 > 0 && Math.abs(q.diff) > 0;
        if (ok && kind === "welch") { const fr = q.dfraw - Math.floor(q.dfraw); ok = fr >= 0.08 && fr <= 0.92 && Math.floor(q.dfx) === q.dfi && q.dfi >= 5; }
        if (ok || tries > 600) return p;
      }
    },
    solve(p) {
      const c = TCX[p.ci], q = tmcalc(p), { n1, n2, m1, m2, s1, s2, tail, alpha, want, kind } = p, pooled = kind === "pooled", d = c.d, { diff, a, t, tc, rej } = q, dec = want === "decision", t2 = T.r(t, 2);
      const lim = Math.max(4.5, Math.ceil(Math.abs(t) + 1)), mean = (v) => n(v, d), unit = c.u ? "&nbsp;" + c.u : "", s12 = [s1, s2].map((v) => n(v, d));
      const ans = want === "t" ? t : want === "sp" ? q.sp : want === "df" ? q.dfi : rej ? 0 : 1, dpA = want === "sp" ? q.spd : want === "df" ? 0 : 2;
      const hyp = [`H₀: μ₁ = μ₂&nbsp;&nbsp; H₁: μ₁ ${tail === "two" ? "≠" : tail === "left" ? "&lt;" : "&gt;"} μ₂&nbsp;&nbsp; α = ${alpha}`];
      const choose = pooled ? `The two sample variances are about equal (s₁ = ${s12[0]}, s₂ = ${s12[1]}), so the pooled test applies: it combines both samples into one estimate of the common σ.` : `The two sample standard deviations are far apart (s₁ = ${s12[0]}, s₂ = ${s12[1]}), so the variances cannot be pooled. Use the Welch test, which keeps them separate.`;
      const s1sq = n(s1 * s1, 2), s2sq = n(s2 * s2, 2);
      const steps = [[`${choose} ${TAILS[tail].word === "differs from" ? "“Differs” puts α in both tails." : tail === "left" ? "“Lower” puts all of α in the left tail." : "“Higher” puts all of α in the right tail."}`, hyp[0]]];
      if (pooled) {
        steps.push([`Pool the two variances, each weighted by its degrees of freedom (n − 1), and take the root.`, `s<sub>p</sub><sup>2</sup> = [(n₁ − 1)s₁² + (n₂ − 1)s₂²] ÷ (n₁ + n₂ − 2)<br>numerator = ${n1 - 1} × ${s1sq} + ${n2 - 1} × ${s2sq} = ${n(q.num, 2)}<br>s<sub>p</sub><sup>2</sup> = ${n(q.num, 2)} ÷ ${q.den} = ${n(q.vp, q.vpd)}<br>s<sub>p</sub> = √${n(q.vp, q.vpd)} = ${n(q.sp, q.spd)}`]);
        steps.push([`The standard error of the difference between two means uses both sample sizes.`, `√(1/n₁ + 1/n₂) = √(1/${n1} + 1/${n2}) = ${n(q.rf, q.rfd)}<br>SE = s<sub>p</sub> × ${n(q.rf, q.rfd)} = ${n(q.sp, q.spd)} × ${n(q.rf, q.rfd)} = ${n(q.se, q.sed)}`]);
        steps.push([`t counts how many standard errors the two sample means are apart.`, `x̄₁ − x̄₂ = ${mean(m1)} − ${mean(m2)} = ${n(diff, d)}<br>t = (x̄₁ − x̄₂) ÷ SE = ${n(diff, d)} ÷ ${n(q.se, q.sed)} = ${n(t2)}`]);
        steps.push([`Pooling uses all ${n1 + n2} readings and estimates one σ, so df = n₁ + n₂ − 2. Look up the critical value with the tail area ${tail === "two" ? "α ÷ 2 = " + a : "α = " + a}.`, `df = ${n1} + ${n2} − 2 = ${q.df}&nbsp;&nbsp; t<sub>${a}, ${q.df}</sub> = ${n(tc, 3)}&nbsp;&nbsp; rejection region: ${regionOf(tail, tc, "t")}`]);
      } else {
        steps.push([`Each sample gets its own variance of the mean, s² ÷ n. Add them (the variances of two independent means add) and take the root.`, `s₁² ÷ n₁ = ${s1sq} ÷ ${n1} = ${n(q.A, q.Ad)}<br>s₂² ÷ n₂ = ${s2sq} ÷ ${n2} = ${n(q.B, q.Bd)}<br>a + b = ${n(q.A, q.Ad)} + ${n(q.B, q.Bd)} = ${n(q.vs, q.vsd)}<br>SE = √(a + b) = √${n(q.vs, q.vsd)} = ${n(q.se, q.sed)}`]);
        steps.push([`t counts how many standard errors the two sample means are apart.`, `x̄₁ − x̄₂ = ${mean(m1)} − ${mean(m2)} = ${n(diff, d)}<br>t = (x̄₁ − x̄₂) ÷ SE = ${n(diff, d)} ÷ ${n(q.se, q.sed)} = ${n(t2)}`]);
        steps.push([`Welch's degrees of freedom come from the two variances of the mean, a and b. The result is almost never a whole number: round it <b>down</b>, which gives the larger, more cautious critical value.`, `df = (a + b)² ÷ [a² ÷ (n₁ − 1) + b² ÷ (n₂ − 1)]<br>= (${n(q.A, q.Ad)} + ${n(q.B, q.Bd)})<sup>2</sup> ÷ (${n(q.A, q.Ad)}<sup>2</sup> ÷ ${n1 - 1} + ${n(q.B, q.Bd)}<sup>2</sup> ÷ ${n2 - 1}) = ${n(q.dfraw, 2)}<br>${n(q.dfraw, 2)} → ${q.dfi} (rounded down)`]);
        steps.push([`Look up the critical value with ${q.dfi} degrees of freedom and the tail area ${tail === "two" ? "α ÷ 2 = " + a : "α = " + a}.`, `t<sub>${a}, ${q.dfi}</sub> = ${n(tc, 3)}&nbsp;&nbsp; rejection region: ${regionOf(tail, tc, "t")}`]);
      }
      steps.push([rej ? `The statistic falls inside the rejection region. Reject H₀: at α = ${alpha} the mean of population 1 ${TAILS[tail].word} the mean of population 2.` : `The statistic is not in the rejection region. Fail to reject H₀: at α = ${alpha} the data do not show that the mean of population 1 ${TAILS[tail].word} the mean of population 2.`, `${cmpOf(tail, t, tc, "t")} → ${rej ? "reject" : "fail to reject"} H₀`]);
      const kt = pooled ? 4 : 3, kc = 5; // the steps that bring in t and the critical value
      return {
        p, chk: pooled ? { diff, num: q.num, den: q.den, vp: q.vp, sp: q.sp, rf: q.rf, se: q.se, t, texact: q.texact, df: q.df, a, tc, rej } : { diff, A: q.A, B: q.B, vs: q.vs, se: q.se, t, texact: q.texact, dfraw: q.dfraw, dfx: q.dfx, df: q.dfi, a, tc, rej },
        ans, dp: dpA, tol: want === "df" ? 0.4 : undefined, choices: dec ? DECIDE : undefined,
        story: `Two independent samples of the ${c.what} are taken. Sample 1: n₁ = ${n1}, x̄₁ = ${mean(m1)}${unit}, s₁ = ${s12[0]}${unit}. Sample 2: n₂ = ${n2}, x̄₂ = ${mean(m2)}${unit}, s₂ = ${s12[1]}${unit}. ${pooled ? "An F test shows the two variances can be treated as equal." : "An F test shows the two variances are clearly unequal."} You want to know whether the mean of population 1 ${TAILS[tail].word} the mean of population 2, at α = ${alpha}.`,
        ask: want === "t" ? "the test statistic t" : want === "sp" ? "the pooled standard deviation s<sub>p</sub>" : want === "df" ? "the degrees of freedom to use with the t table" : "the conclusion of the test",
        hint: want === "t" ? "Round to 2 decimals. Use the rounded values from the working (three significant figures)." : want === "sp" ? "Three significant figures." : want === "df" ? "A whole number." : "Reject H₀ or fail to reject H₀.", steps,
        note: `${pooled ? `s<sub>p</sub> = ${n(q.sp, q.spd)}, ` : ""}SE = ${n(q.se, q.sed)}, t = ${n(t2)}, df ${q.dfi}${pooled ? "" : ` (from ${n(q.dfraw, 2)})`} · critical ${tail === "two" ? "±" : tail === "left" ? "−" : ""}${n(tc, 3)} · ${rej ? "reject H₀" : "fail to reject H₀"}.${p.hb ? " The handbook's CNC example works in mm (x̄₁ = 5.2334, s₁ = 0.0143, x̄₂ = 5.2208, s₂ = 0.0179; s<sub>p</sub> = 0.0162) and prints t = 1.23 on 8 df, p = 0.255. Here the rounded SE (10.2) gives 1.24; unrounded it is 1.23. Treated as paired, the same numbers give t = 3.08 and reject: pairing removes the part-to-part variation. Welch on these numbers gives df = 7.63, rounded down to 7 (critical 2.365); the handbook rounds up to 8, which is not the cautious choice." : ""}`,
        trap: pooled ? `Pooling assumes equal variances: check with an F test first, and when in doubt use Welch. Pooled df = n₁ + n₂ − 2; Welch's df is smaller and not a whole number, so round it down. A p-value above α means fail to reject, not “the variances are equal”.`
          : `Do not pool when the variances differ. Welch's df comes from a long formula and is rounded <b>down</b> (the handbook rounds 7.63 up to 8, which is not conservative). Welch's df is never larger than n₁ + n₂ − 2.`,
        draw(k) {
          if (k < kt) return ladder(p, c, q, k);
          return testPic({
            pdf: (x) => st.tpdf(x, q.dfi), x0: -lim, x1: lim, xticks: TICKS(lim), xf: sg, xlab: "t (standard errors between the sample means)", label: `t curve with ${q.dfi} degrees of freedom, rejection regions and the test statistic`,
            cuts: k >= kc ? cutsOf(tail, tc).map((x) => ({ x, label: n(x, 3), a: x < 0 ? "end" : "start" })) : [], shade: k >= kc ? shadeOf(tail, tc, lim) : [],
            stat: t, statLabel: `t = ${n(t2)}`, verdict: k >= 6 ? VERD(rej) : null,
          });
        },
      };
    },
  });

  /* ---------- F test for two variances ---------- */
  const FCX = [
    { what: "fill volume", u: "ml", d: 1, s: [1.5, 2, 2.5, 3, 4, 5], A: "the old filler", B: "the new filler" },
    { what: "cycle time", u: "min", d: 1, s: [2.1, 2.8, 3.5, 4.2, 5.6], A: "day shift", B: "night shift" },
    { what: "shaft diameter", u: "µm", d: 0, s: [6, 8, 10, 12, 15], A: "supplier A", B: "supplier B" },
    { what: "seal strength", u: "N", d: 1, s: [1.2, 1.8, 2.4, 3.1, 4.5], A: "the old process", B: "the new process" },
  ];
  const fcalc = (p) => {
    const { s1, s2, n1, n2, tail } = p, top1 = tail === "right" ? true : s1 >= s2, sT = top1 ? s1 : s2, sB = top1 ? s2 : s1, nT = top1 ? n1 : n2, nB = top1 ? n2 : n1;
    const vT = T.r(sT * sT, 4), vB = T.r(sB * sB, 4), F = T.r(vT / vB, 2), a = tail === "two" ? T.r(p.alpha / 2, 4) : p.alpha, dfT = nT - 1, dfB = nB - 1, fc = T.r(st.finv(1 - a, dfT, dfB), 2);
    return { top1, sT, sB, nT, nB, vT, vB, F, Fx: vT / vB, a, dfT, dfB, fc, rej: F > fc };
  };
  T.add({
    id: "ftest", ch: 17, title: "F test for two variances", pg: "pp. 312–317",
    skill: "Variance ratio with the larger variance on top, the two degrees of freedom, the critical F from the table, and the decision.",
    tab: "Tab the F table for α = 0.05 and 0.025 and write “numerator df across, denominator df down; larger variance on top” beside it.",
    ex: { ci: 3, n1: 8, s1: 1800, n2: 6, s2: 600, tail: "right", alpha: 0.05, want: "F", hb: true },
    gen: (R) => {
      const tail = R.pick(["right", "right", "two"]), alpha = R.pick([0.05, 0.05, 0.1, 0.01]), want = R.pick(["F", "F", "crit", "decision"]), target = R.pick([true, false]);
      for (let tries = 0; ; tries++) {
        const ci = R.int(0, 3), c = FCX[ci], n1 = R.int(6, 16), n2 = R.int(6, 16), s1 = R.pick(c.s), ratio = R.pick([0.6, 0.8, 1.15, 1.4, 1.8, 2.5, 3.5, 5, 7, 10]);
        const s2 = Math.max(c.d ? 0.5 : 2, +(s1 / Math.sqrt(ratio)).toFixed(c.d)), p = { ci, n1, s1, n2, s2, tail, alpha, want }, q = fcalc(p);
        if (q.rej === target && Math.abs(q.F - q.fc) >= Math.max(0.15, 0.06 * q.fc) && Math.abs(q.F - q.Fx) <= 0.003 && q.vT !== q.vB && (tail === "two" || q.F >= 1 || !target)) return p;
        if (tries > 600) return p;
      }
    },
    solve(p) {
      const c = FCX[p.ci], q = fcalc(p), { n1, n2, s1, s2, tail, alpha, want } = p, { F, fc, rej, a, dfT, dfB } = q, dec = want === "decision", d = c.d, unit = c.u ? "&nbsp;" + c.u : "";
      const sx = (v) => n(v, p.hb ? 0 : d), vx = (v) => n(v, p.hb || d === 0 ? 0 : 2 * d), xmax = Math.max(F * 1.2, fc * 1.7, 4);
      const ans = want === "F" ? F : want === "crit" ? fc : rej ? 0 : 1;
      const nameT = p.hb ? "the before-aging sample" : q.top1 ? c.A : c.B;
      const why = tail === "right" ? `H₁ says population 1 is more variable, so its variance goes on top and the test is right-tailed.` : `The test is two-sided, so put the larger sample variance on top (${nameT}); then only the upper tail is needed, with α ÷ 2 = ${a} in it.`;
      return {
        p, chk: { vT: q.vT, vB: q.vB, F, Fx: q.Fx, a, dfT, dfB, fc, rej, top1: q.top1 }, ans, dp: 2, choices: dec ? DECIDE : undefined,
        story: p.hb ? `A food scientist measures pickle crispness. Before aging: s = ${n(s1, 0)} (n₁ = ${n1}). After one month: s = ${n(s2, 0)} (n₂ = ${n2}). You want to know whether the variance decreased with aging, at α = ${alpha}.`
          : `${cap1(c.what)} is measured for ${c.A} (population 1: n₁ = ${n1}, s₁ = ${sx(s1)}${unit}) and for ${c.B} (population 2: n₂ = ${n2}, s₂ = ${sx(s2)}${unit}). You want to know whether ${tail === "right" ? `the variance for ${c.A} is larger than for ${c.B}` : "the two variances differ"}, at α = ${alpha}.`,
        ask: want === "F" ? "the test statistic F" : want === "crit" ? "the critical value of F from the table" : "the conclusion of the test", hint: want === "F" ? "Round to 2 decimals." : want === "crit" ? "Two decimals, as the table prints it." : "Reject H₀ or fail to reject H₀.",
        steps: [
          [`${why} F compares two variances, so work with s², not s.`, `H₀: σ₁² = σ₂²&nbsp;&nbsp; H₁: σ₁² ${tail === "two" ? "≠" : "&gt;"} σ₂²&nbsp;&nbsp; α = ${alpha}${tail === "two" ? `<br>top: ${nameT} (s = ${sx(q.sT)})` : ""}`],
          [`The degrees of freedom are n − 1 for each sample: the numerator's first, then the denominator's.`, `df<sub>top</sub> = ${q.nT} − 1 = ${dfT}&nbsp;&nbsp; df<sub>bottom</sub> = ${q.nB} − 1 = ${dfB}`],
          [`F is the ratio of the two sample variances, larger on top.`, `F = s<sub>top</sub>² ÷ s<sub>bottom</sub>² = ${sx(q.sT)}<sup>2</sup> ÷ ${sx(q.sB)}<sup>2</sup> = ${vx(q.vT)} ÷ ${vx(q.vB)} = ${n(F)}`],
          [`Find the critical value in the F table for the upper-tail area ${tail === "two" ? "α ÷ 2 = " + a : "α = " + a}, with ${dfT} across and ${dfB} down. Tables print it to two decimals.`, `F<sub>${a}; ${dfT}, ${dfB}</sub> = ${n(fc, 2)}&nbsp;&nbsp; rejection region: F &gt; ${n(fc, 2)}`],
          [rej ? `F is beyond the critical value. Reject H₀: the variances differ${tail === "right" ? ", and population 1 is the more variable" : ""}.` : (F < 1 ? `F is below 1, and every critical F is above 1, so it cannot be in the rejection region. Fail to reject H₀.` : `F is not beyond the critical value. Fail to reject H₀: the data do not show a difference in variance.`), `F = ${n(F)} ${rej ? "&gt;" : "≤"} ${n(fc, 2)} → ${rej ? "reject" : "fail to reject"} H₀`],
        ],
        note: `F = ${n(F)} on (${dfT}, ${dfB}) df · critical ${n(fc, 2)} (exact ${n(st.finv(1 - a, dfT, dfB), 3)}) · ${rej ? "reject H₀" : "fail to reject H₀"}.${p.hb ? " The handbook's pickle example: 1,800² ÷ 600² = 9.0 &gt; F(0.05; 7, 5) = 4.88, so the variance fell with aging." : ""}`,
        trap: `Put the larger variance on top, so the table's upper tail is all you need; with a two-sided test the table column is α ÷ 2 (0.025 for α = 0.05). The F test compares variances, not means, and it is sensitive to non-normal data. Numerator df goes across the table, denominator df down: swapping them gives a different critical value.`,
        draw(k) {
          if (k < 2) {
            const hi = Math.max(q.vT, q.vB) * 1.12;
            return V.hbars({ rows: [{ label: "s² (top)", v: q.vT, c: K.main, text: vx(q.vT) }, { label: "s² (bottom)", v: q.vB, c: K.soft, text: vx(q.vB) }], max: hi, L: 104, R: 90, label: "The two sample variances, to one scale" });
          }
          return testPic({
            pdf: (x) => (x <= 0 ? 0 : st.fpdf(x, dfT, dfB)), x0: 0, x1: xmax, xticks: G.nice(0, xmax, 7), xf: (v) => String(v), xlab: `F curve, ${dfT} and ${dfB} degrees of freedom`, label: "F curve with the rejection region and the test statistic",
            cuts: k >= 4 ? [{ x: fc, label: n(fc, 2), a: "start" }] : [], shade: k >= 4 ? [{ a: fc, b: xmax, c: K.bad, op: 0.5 }] : [],
            stat: k >= 3 ? F : undefined, statLabel: `F = ${n(F)}`, verdict: k >= 5 ? VERD(rej) : null, hint: "If H₀ is true, F follows this curve", hintEnd: true, // the F curve peaks at the left, so the hint goes on the right
          });
        },
      };
    },
  });

  /* =================== Batch 2b-2: ANOVA and chi-square =================== */
  const fcrit = (a, d1, d2) => T.r(st.finv(1 - a, d1, d2), 2); // the F table prints two decimals
  const xcrit = (a, df) => T.r(st.chi2inv(1 - a, df), 3); // the chi-square table prints three
  const x2 = (v) => n(v, 2);
  const r1 = (v) => Math.round(v * 10) / 10;
  // A right-tailed test picture (F or χ²): the curve, then the critical value, then the statistic.
  // o: { pdf, xmax, xlab, label, k (steps shown), ks (step that shows the statistic), kc (the critical value), kv (the verdict), crit, cd (its decimals), stat, statLabel, rej }
  const rightPic = (o) => testPic({
    pdf: o.pdf, x0: 0, x1: o.xmax, xticks: G.nice(0, o.xmax, 7), xf: (v) => String(v), xlab: o.xlab, label: o.label,
    cuts: o.k >= o.kc ? [{ x: o.crit, label: n(o.crit, o.cd), a: "start" }] : [], shade: o.k >= o.kc ? [{ a: o.crit, b: o.xmax, c: K.bad, op: 0.5 }] : [],
    stat: o.k >= o.ks ? o.stat : undefined, statLabel: o.statLabel, verdict: o.k >= o.kv ? VERD(o.rej) : null,
  });

  /* ---------- one-way ANOVA: complete the table ---------- */
  const ACX = [
    { gs: "machines", one: "machine", what: "the mean hole diameter", per: "parts" },
    { gs: "suppliers", one: "supplier", what: "the mean tensile strength", per: "samples" },
    { gs: "shifts", one: "shift", what: "the mean number of units packed per hour", per: "hours" },
    { gs: "training methods", one: "training method", what: "the mean quiz score", per: "trainees" },
    { gs: "oven temperatures", one: "oven temperature", what: "the mean moisture content", per: "castings" },
  ];
  const acalc = (p) => {
    const { k, nn, ssb, ssw, alpha } = p, N = k * nn, dfB = k - 1, dfW = N - k, [msb, mbd] = sigf(ssb / dfB, 4), [msw, mwd] = sigf(ssw / dfW, 4), F = T.r(msb / msw, 2), fc = fcrit(alpha, dfB, dfW);
    return { N, dfB, dfW, dfT: N - 1, sst: T.r(ssb + ssw, 2), msb, mbd, msw, mwd, F, Fx: ssb / dfB / (ssw / dfW), fc, rej: F > fc };
  };
  T.add({
    id: "anovatab", ch: 17, title: "ANOVA: complete the table", pg: "pp. 317–323",
    skill: "Sums of squares that add up, degrees of freedom, mean squares, the F ratio, the critical F from the table, and the decision.",
    tab: "Tab the F tables for α = 0.05 and 0.01 and copy the ANOVA layout beside them: SS, df, MS and F for between, within and total.",
    ex: { ci: 4, k: 3, nn: 4, ssb: 17.69, ssw: 3.34, given: "bw", alpha: 0.05, want: "F", hb: true },
    gen: (R) => {
      const alpha = R.pick([0.05, 0.05, 0.05, 0.01]), target = R.pick([true, false]), given = R.pick(["bw", "bw", "tw", "tb"]);
      let want = R.pick(["F", "F", "crit", "decision", "decision", "miss"]);
      if (want === "miss" && given === "bw") want = "F"; // with both parts given there is nothing missing but the total
      for (let tries = 0; ; tries++) {
        const ci = R.int(0, ACX.length - 1), k = R.pick([3, 3, 4, 4, 5]), nn = R.pick([4, 5, 6, 8]), dfB = k - 1, dfW = k * nn - k, fc = fcrit(alpha, dfB, dfW);
        const msw = R.pick([2.4, 3.6, 5.2, 7.5, 11.4, 16.8]), F0 = fc * (target ? R.pick([1.3, 1.6, 2.1, 2.8, 3.6]) : R.pick([0.2, 0.4, 0.6, 0.8]));
        const p = { ci, k, nn, ssb: T.r(F0 * msw * dfB, 2), ssw: T.r(msw * dfW, 2), given, alpha, want }, q = acalc(p);
        if (q.rej === target && Math.abs(q.F - q.fc) >= Math.max(0.15, 0.06 * q.fc) && Math.abs(q.F - q.Fx) <= 0.4 * Math.max(0.015, 0.005 * q.F) && p.ssb > 0) return p; // not a close call, and the rounded mean squares do not move F
        if (tries > 400) return p;
      }
    },
    solve(p) {
      const c = ACX[p.ci], { k, nn, ssb, ssw, given, alpha, want } = p, q = acalc(p), { N, dfB, dfW, dfT, sst, msb, mbd, msw, mwd, F, fc, rej } = q, dec = want === "decision", xmax = Math.max(F * 1.2, fc * 1.7, 4);
      const miss = given === "tw" ? ssb : given === "tb" ? ssw : sst, missName = given === "tw" ? "between-groups sum of squares, SS<sub>B</sub>" : given === "tb" ? "within-groups sum of squares, SS<sub>W</sub>" : "total sum of squares, SS<sub>T</sub>";
      const lead = p.hb ? `Polyurethane castings are poured at three temperatures (240, 220 and 200 °F), four batches at each (N = ${N}); the response is the moisture content (% H₂O).` : `A one-way ANOVA compares ${c.what} across ${k} ${c.gs}, with ${nn} ${c.per} from each (N = ${N}).`;
      const known = given === "bw" ? `The sums of squares are ${x2(ssb)} between groups and ${x2(ssw)} within groups.` : given === "tw" ? `The total sum of squares is ${x2(sst)} and the within-groups sum of squares is ${x2(ssw)}.` : `The total sum of squares is ${x2(sst)} and the between-groups sum of squares is ${x2(ssb)}.`;
      const fill = given === "bw" ? [`The total variation is the between-groups variation plus the within-groups variation, so the sums of squares add up. Fill in the total.`, `SS<sub>T</sub> = SS<sub>B</sub> + SS<sub>W</sub> = ${x2(ssb)} + ${x2(ssw)} = ${x2(sst)}`]
        : given === "tw" ? [`The sums of squares add up (total = between + within), so the between-groups part is what is left of the total after the within part is taken out.`, `SS<sub>B</sub> = SS<sub>T</sub> − SS<sub>W</sub> = ${x2(sst)} − ${x2(ssw)} = ${x2(ssb)}`]
          : [`The sums of squares add up (total = between + within), so the within-groups part is what is left of the total after the between part is taken out.`, `SS<sub>W</sub> = SS<sub>T</sub> − SS<sub>B</sub> = ${x2(sst)} − ${x2(ssb)} = ${x2(ssw)}`];
      return {
        p, chk: { N, dfB, dfW, dfT, sst, msb, msw, F, Fx: q.Fx, fc, rej, miss }, ans: { F, crit: fc, decision: rej ? 0 : 1, miss }[want], dp: 2, choices: dec ? DECIDE : undefined,
        story: `${lead} ${known} Complete the ANOVA table and test, at α = ${alpha}, ${p.hb ? "whether temperature changes the mean moisture content" : `whether the ${c.gs} all have the same mean`}.`,
        ask: { F: "the test statistic F", crit: "the critical value of F from the table", decision: "the conclusion of the test", miss: `the ${missName}` }[want],
        hint: { F: "Round to 2 decimals. Use the mean squares as rounded in the working (four significant figures).", crit: "Two decimals, as the table prints it.", decision: "Reject H₀ or fail to reject H₀.", miss: "Two decimals." }[want],
        steps: [
          [`The null hypothesis says every group has the same mean; the alternative says at least one differs. ANOVA is always right-tailed: only a large F is evidence against H₀.`, `H₀: all ${k} means are equal&nbsp;&nbsp; H₁: at least one mean differs&nbsp;&nbsp; α = ${alpha}`],
          fill,
          [`Degrees of freedom: groups − 1 between, N − groups within, N − 1 in total (they add up). A mean square is a sum of squares divided by its own df.`, `df<sub>B</sub> = ${k} − 1 = ${dfB}&nbsp;&nbsp; df<sub>W</sub> = ${N} − ${k} = ${dfW}&nbsp;&nbsp; df<sub>T</sub> = ${N} − 1 = ${dfT}<br>MS<sub>B</sub> = ${x2(ssb)} ÷ ${dfB} = ${n(msb, mbd)}&nbsp;&nbsp; MS<sub>W</sub> = ${x2(ssw)} ÷ ${dfW} = ${n(msw, mwd)}`],
          [`F is the between-groups mean square over the within-groups (error) mean square.`, `F = MS<sub>B</sub> ÷ MS<sub>W</sub> = ${n(msb, mbd)} ÷ ${n(msw, mwd)} = ${n(F)}`],
          [`Find the critical value in the F table: ${dfB} across (between), ${dfW} down (within), upper-tail area α = ${alpha}. Tables print it to two decimals.`, `F<sub>${alpha}; ${dfB}, ${dfW}</sub> = ${x2(fc)}&nbsp;&nbsp; rejection region: F &gt; ${x2(fc)}`],
          [rej ? `F is beyond the critical value. Reject H₀: at α = ${alpha} the ${c.gs} do not all have the same mean. ANOVA does not say which ones differ.` : (F < 1 ? `F is below 1: the groups differ less than the scatter inside a group, so there is nothing to reject. Fail to reject H₀.` : `F is not beyond the critical value. Fail to reject H₀: the data do not show that the ${c.gs} differ.`), `F = ${n(F)} ${rej ? "&gt;" : "≤"} ${x2(fc)} → ${rej ? "reject" : "fail to reject"} H₀`],
        ],
        note: `F = ${n(F)} on (${dfB}, ${dfW}) df · critical ${x2(fc)} (exact ${n(st.finv(1 - alpha, dfB, dfW), 3)}) · ${rej ? "reject H₀" : "fail to reject H₀"}.${p.hb ? " The handbook prints F = 23.8. Its table shows 23.92 because it divides the rounded mean squares 8.85 ÷ 0.37; unrounded, software gives 23.81 (23.83 here comes from the rounded sums of squares). Critical F(0.05; 2, 9) = 4.26." : ""}`,
        trap: `The F table needs both df: between across, within down. Swapping them gives a different critical value. MS = SS ÷ df; dividing by the sample size or by the number of groups is the usual slip. A significant F says at least one mean differs, not which one.`,
        draw(k) {
          const Q = "?", sB = given !== "tw" || k >= 2 ? x2(ssb) : Q, sW = given !== "tb" || k >= 2 ? x2(ssw) : Q, sT = given !== "bw" || k >= 2 ? x2(sst) : Q;
          const hi = k === 2 ? [[given === "tw" ? 0 : given === "tb" ? 1 : 2, 1]] : k === 3 ? [[0, 2], [1, 2], [2, 2], [0, 3], [1, 3]] : k === 4 ? [[0, 4]] : [];
          const tab = V.table({ head: ["Source", "SS", "df", "MS", "F"], rows: [["Between groups", sB, k >= 3 ? dfB : Q, k >= 3 ? n(msb, mbd) : Q, k >= 4 ? n(F) : Q], ["Within groups", sW, k >= 3 ? dfW : Q, k >= 3 ? n(msw, mwd) : Q, ""], ["Total", sT, k >= 3 ? dfT : Q, "", ""]], hi, cap: hi.length ? "Amber: the cells the latest step filled in." : k < 2 ? "? marks what is still to be found." : "" });
          return tab + (k >= 4 ? rightPic({ pdf: (x) => (x <= 0 ? 0 : st.fpdf(x, dfB, dfW)), xmax, xlab: `F curve if H₀ is true: ${dfB} and ${dfW} degrees of freedom`, label: "F curve with the rejection region and the test statistic", k, ks: 4, kc: 5, kv: 6, crit: fc, cd: 2, stat: F, statLabel: `F = ${n(F)}`, rej }) : "");
        },
      };
    },
  });

  /* ---------- one-way ANOVA from the data ---------- */
  const AFC = [
    { gs: "machines", resp: "defects per 1,000 units", lo: 20 },
    { gs: "training methods", resp: "quiz score (points)", lo: 55 },
    { gs: "shifts", resp: "units packed per hour", lo: 40 },
    { gs: "suppliers", resp: "pull-off force (N)", lo: 90 },
  ];
  const AL = ["A", "B", "C", "D"];
  // The groups are whole numbers with 4 or 5 readings each, so every total and every ΣT² ÷ n is exact; only C = T² ÷ N needs rounding (two decimals).
  const afcalc = (p) => {
    const { y, alpha } = p, kk = y.length, nn = y[0].length, N = kk * nn, Ti = y.map(sum), Tt = sum(Ti), Qg = y.map((g) => sum(g.map((v) => v * v))), Sy2 = sum(Qg), ST2 = sum(Ti.map((t) => t * t));
    const C = T.r((Tt * Tt) / N, 2), SST = T.r(Sy2 - C, 2), BN = T.r(ST2 / nn, 2), SSB = T.r(BN - C, 2), SSW = T.r(SST - SSB, 2), dfB = kk - 1, dfW = N - kk;
    const [msb, mbd] = sigf(SSB / dfB, 4), [msw, mwd] = sigf(SSW / dfW, 4), F = T.r(msb / msw, 2), fc = fcrit(alpha, dfB, dfW);
    return { kk, nn, N, Ti, Tt, Qg, Sy2, ST2, C, SST, BN, SSB, SSW, dfB, dfW, msb, mbd, msw, mwd, F, Fx: ((ST2 / nn - (Tt * Tt) / N) / dfB) / ((Sy2 - ST2 / nn) / dfW), fc, rej: F > fc, means: Ti.map((t) => t / nn), grand: Tt / N };
  };
  // The readings of each group as dots, then the three kinds of distance that the sums of squares add up: grey (to the grand mean), amber (group mean to grand mean), blue (to the group mean).
  const stripPic = (c, p, q, k) => {
    const y = p.y, kk = q.kk, all = y.flat(), lo = Math.min(...all), hi = Math.max(...all), pad = Math.max(3, (hi - lo) * 0.16), y0 = lo - pad, y1 = hi + pad;
    const cap = k < 3 ? "each dot is one reading" : k === 3 ? "Grey: each reading to the grand mean (SS total)" : k === 4 ? "Amber: each group mean to the grand mean (SS between)" : "Blue: each reading to its group mean (SS within)";
    const f = G.frame({ W: 460, H: 276, L: 46, R: 22, T: 44, B: 58, x0: 0, x1: kk, y0, y1, xticks: [], yticks: G.nice(y0, y1, 5), yf: (v) => String(v), ylab: c.resp, xlab: cap, label: "Readings for each group, with the group means and the grand mean", wide: false });
    const cx = (i) => f.x(i + 0.5), py = (v) => f.y(v), gy = py(q.grand);
    const lab = (i) => { const my = py(q.means[i]); return (Math.abs(my - gy) < 10 ? (my <= gy ? gy - 10 : gy + 10) : my) + 4; }; // a mean label never sits on the grand-mean line
    const px = (i, j) => { const v = y[i][j], same = y[i].reduce((a, w, jj) => (w === v ? a.concat(jj) : a), []); return cx(i) + (same.indexOf(j) - (same.length - 1) / 2) * 11; }; // equal readings sit side by side
    let s = f.open + f.axes;
    if (k >= 3 && k <= 4) s += `<g${k === 4 ? ' opacity=".3"' : ""}>` + y.map((g, i) => g.map((v, j) => V.ln(px(i, j), py(v), px(i, j), gy, K.soft, 1.8)).join("")).join("") + "</g>";
    if (k >= 4) s += y.map((g, i) => V.ln(cx(i) + 20, py(q.means[i]), cx(i) + 20, gy, K.lim, 3.4)).join("");
    if (k >= 5) s += y.map((g, i) => g.map((v, j) => V.ln(px(i, j), py(v), px(i, j), py(q.means[i]), K.main, 2)).join("")).join("");
    if (k >= 1) {
      s += V.ln(f.L, gy, f.R, gy, K.ink, 1.6, "6 4") + y.map((g, i) => V.ln(cx(i) - 28, py(q.means[i]), cx(i) + 28, py(q.means[i]), K.lim, 3.4) + V.tx(cx(i) + 32, lab(i), x2(q.means[i]), { a: "start", s: 11, b: 1, c: K.lim, h: true })).join("");
      s += V.ln(f.R - 22, 12, f.R, 12, K.lim, 3.4) + V.tx(f.R - 28, 16, "group mean", { a: "end", s: 11.5, b: 1 }) + V.ln(f.R - 22, 27, f.R, 27, K.ink, 1.6, "6 4") + V.tx(f.R - 28, 31, `grand mean ${x2(q.grand)}`, { a: "end", s: 11.5, b: 1 });
    }
    y.forEach((g, i) => { g.forEach((v, j) => { s += `<circle cx="${r1(px(i, j))}" cy="${r1(py(v))}" r="4.6" fill="${K.main}" stroke="#fff" stroke-width="1.3"/>`; }); s += V.tx(cx(i), f.B + 17, AL[i], { b: 1, s: 12.5 }); });
    return s + f.close;
  };
  T.add({
    id: "anovaf", ch: 17, title: "One-way ANOVA from the data", pg: "pp. 317–323",
    skill: "The correction factor, the three sums of squares by the shortcut formulas, the mean squares, F, and the decision.",
    tab: "Tab the shortcut formulas together: C = T² ÷ N, SS<sub>T</sub> = Σy² − C, SS<sub>B</sub> = ΣT<sub>i</sub>² ÷ n − C, SS<sub>W</sub> = SS<sub>T</sub> − SS<sub>B</sub>. Add the F table with “between across, within down”.",
    ex: { ci: 0, y: [[12, 15, 14, 13], [18, 20, 17, 21], [14, 16, 15, 17]], alpha: 0.05, want: "F" },
    gen: (R) => {
      const target = R.pick([true, false]), alpha = R.pick([0.05, 0.05, 0.05, 0.01]), want = R.pick(["F", "F", "F", "decision", "decision", "ssb", "ssw"]);
      for (let tries = 0; ; tries++) {
        const ci = R.int(0, AFC.length - 1), c = AFC[ci], kk = R.pick([3, 3, 4]), nn = R.pick([4, 5]), sd = R.pick([2, 3, 4]), gap = target ? R.pick([4, 5, 6, 8]) : R.pick([0, 1, 2]);
        const lev = R.shuffle(Array.from({ length: kk }, (_, i) => i)), base = c.lo + R.int(0, 12);
        const y = lev.map((l) => Array.from({ length: nn }, () => base + l * gap + R.int(-sd, sd)));
        const p = { ci, y, alpha, want }, q = afcalc(p);
        if (q.rej === target && q.SSB > 0 && q.SSW > 0 && Math.abs(q.F - q.fc) >= Math.max(0.3, 0.08 * q.fc) && Math.abs(q.F - q.Fx) <= 0.4 * Math.max(0.015, 0.005 * q.F)) return p;
        if (tries > 600) return p;
      }
    },
    solve(p) {
      const c = AFC[p.ci], { y, alpha, want } = p, q = afcalc(p), { kk, nn, N, Ti, Tt, Qg, Sy2, ST2, C, SST, BN, SSB, SSW, dfB, dfW, msb, mbd, msw, mwd, F, fc, rej } = q, dec = want === "decision";
      const xmax = Math.max(F * 1.2, fc * 1.7, 4), names = AL.slice(0, kk), mu = names.map((g) => `μ<sub>${g}</sub>`).join(" = ");
      const head = (extra) => ["Group", ...y[0].map((_, j) => `y<sub>${j + 1}</sub>`), ...extra];
      const tbl = V.table({ head: head(["T<sub>i</sub>", "mean", "Σy²"]), rows: y.map((g, i) => [names[i], ...g.map(String), String(Ti[i]), x2(Ti[i] / nn), n(Qg[i], 0)]) });
      return {
        p, chk: { kk, nn, N, Ti, Tt, Qg, Sy2, ST2, C, SST, BN, SSB, SSW, dfB, dfW, msb, msw, F, Fx: q.Fx, fc, rej }, ans: { F, decision: rej ? 0 : 1, ssb: SSB, ssw: SSW }[want], dp: 2, choices: dec ? DECIDE : undefined,
        story: `<p>A plant compares ${kk} ${c.gs} (${names.join(", ")}), with ${nn} readings from each; the response is ${c.resp}. Use a one-way ANOVA, at α = ${alpha}, to decide whether the ${c.gs} all have the same mean.</p>${V.table({ head: head([]), rows: y.map((g, i) => [names[i], ...g.map(String)]) })}`,
        ask: { F: "the test statistic F", decision: "the conclusion of the test", ssb: "the between-groups sum of squares, SS<sub>B</sub>", ssw: "the within-groups sum of squares, SS<sub>W</sub>" }[want],
        hint: { F: "Round to 2 decimals. Use the mean squares as rounded in the working (four significant figures).", decision: "Reject H₀ or fail to reject H₀.", ssb: "Two decimals.", ssw: "Two decimals." }[want],
        steps: [
          [`The null hypothesis says every group has the same mean; the alternative says at least one differs. First add up each group and its squared readings.`, `H₀: ${mu}&nbsp;&nbsp; H₁: at least one mean differs&nbsp;&nbsp; α = ${alpha}`, tbl],
          [`The correction factor C is the grand total squared over N. It is the baseline that the sums of squares are measured from.`, `T = ${Ti.join(" + ")} = ${Tt}<br>C = T² ÷ N = ${Tt}² ÷ ${N} = ${n(Tt * Tt, 0)} ÷ ${N} = ${x2(C)}`],
          [`Total variation: add the squares of every reading, then subtract C.`, `Σy² = ${Qg.map((v) => n(v, 0)).join(" + ")} = ${n(Sy2, 0)}<br>SS<sub>T</sub> = Σy² − C = ${n(Sy2, 0)} − ${x2(C)} = ${x2(SST)}`],
          [`Between-groups variation: square each group total, add them, divide by the readings per group, then subtract C.`, `ΣT<sub>i</sub>² = ${Ti.map((t) => n(t * t, 0)).join(" + ")} = ${n(ST2, 0)}<br>SS<sub>B</sub> = ΣT<sub>i</sub>² ÷ n − C = ${n(ST2, 0)} ÷ ${nn} − ${x2(C)} = ${x2(BN)} − ${x2(C)} = ${x2(SSB)}`],
          [`Within-groups variation is what the total has left after the between part is taken out.`, `SS<sub>W</sub> = SS<sub>T</sub> − SS<sub>B</sub> = ${x2(SST)} − ${x2(SSB)} = ${x2(SSW)}`],
          [`Degrees of freedom are groups − 1 between and N − groups within. Each mean square is a sum of squares over its df, and F is their ratio.`, `df<sub>B</sub> = ${kk} − 1 = ${dfB}&nbsp;&nbsp; df<sub>W</sub> = ${N} − ${kk} = ${dfW}<br>MS<sub>B</sub> = ${x2(SSB)} ÷ ${dfB} = ${n(msb, mbd)}&nbsp;&nbsp; MS<sub>W</sub> = ${x2(SSW)} ÷ ${dfW} = ${n(msw, mwd)}<br>F = MS<sub>B</sub> ÷ MS<sub>W</sub> = ${n(msb, mbd)} ÷ ${n(msw, mwd)} = ${n(F)}`],
          [rej ? `The critical value comes from the F table (${dfB} across, ${dfW} down, upper-tail area ${alpha}). F is beyond it, so reject H₀: the ${c.gs} do not all have the same mean. ANOVA does not say which ones differ.` : (F < 1 ? `The critical value comes from the F table (${dfB} across, ${dfW} down, upper-tail area ${alpha}). F is below 1: the groups differ less than the scatter inside a group. Fail to reject H₀.` : `The critical value comes from the F table (${dfB} across, ${dfW} down, upper-tail area ${alpha}). F is not beyond it, so fail to reject H₀: the data do not show that the ${c.gs} differ.`), `F<sub>${alpha}; ${dfB}, ${dfW}</sub> = ${x2(fc)}<br>F = ${n(F)} ${rej ? "&gt;" : "≤"} ${x2(fc)} → ${rej ? "reject" : "fail to reject"} H₀`],
        ],
        note: `F = ${n(F)} on (${dfB}, ${dfW}) df · critical ${x2(fc)} (exact ${n(st.finv(1 - alpha, dfB, dfW), 3)}) · ${rej ? "reject H₀" : "fail to reject H₀"}. Check: SS<sub>B</sub> + SS<sub>W</sub> = ${x2(SSB)} + ${x2(SSW)} = ${x2(SST)} = SS<sub>T</sub>.`,
        trap: `SS<sub>W</sub> is found by subtraction, so one slip in C, Σy² or ΣT<sub>i</sub>² moves it: always check that SS<sub>B</sub> + SS<sub>W</sub> = SS<sub>T</sub>. Divide ΣT<sub>i</sub>² by the readings per group (n), not by N. A significant F says at least one mean differs, not which one.`,
        draw(k) {
          return k < 6 ? stripPic(c, p, q, k) : rightPic({ pdf: (x) => (x <= 0 ? 0 : st.fpdf(x, dfB, dfW)), xmax, xlab: `F curve if H₀ is true: ${dfB} and ${dfW} degrees of freedom`, label: "F curve with the rejection region and the test statistic", k, ks: 6, kc: 7, kv: 7, crit: fc, cd: 2, stat: F, statLabel: `F = ${n(F)}`, rej });
        },
      };
    },
  });

  /* ---------- chi-square goodness of fit ---------- */
  const GFC = [
    { lead: "A factory classifies each rejected door by its main defect. Historically the mix is", names: ["Paint run", "Blister", "Decal crooked", "Door cracked"], pp: [0.16, 0.28, 0.42, 0.14], tail: "this week's rejects" },
    { lead: "A help desk logs the reason for every call. Last year's mix of reasons was", names: ["Billing", "Delivery", "Quality", "Other"], pp: [0.35, 0.3, 0.2, 0.15], tail: "this year's calls" },
    { lead: "A returns centre records why items come back. The usual mix is", names: ["Damaged", "Wrong item", "Late", "No reason"], pp: [0.4, 0.25, 0.2, 0.15], tail: "this month's returns" },
    { lead: "A plant manager believes defects are equally likely on every weekday:", names: ["Mon", "Tue", "Wed", "Thu", "Fri"], pp: [0.2, 0.2, 0.2, 0.2, 0.2], tail: "the defects logged last month" },
    { lead: "Damage reports on a pallet are expected to be located as follows:", names: ["Top", "Side", "Bottom"], pp: [0.5, 0.3, 0.2], tail: "a new batch of reports" },
    { lead: "A survey has always rated service this way:", names: ["Excellent", "Good", "Fair", "Poor"], pp: [0.3, 0.4, 0.2, 0.1], tail: "this quarter's survey" },
  ];
  const gcalc = (p) => {
    const c = GFC[p.ci], O = p.O, nn = sum(O), kk = O.length, E = c.pp.map((q) => T.r(nn * q, 2)), cs = O.map((o, i) => T.r(((o - E[i]) * (o - E[i])) / E[i], 3)), chi = T.r(sum(cs), 2);
    const chx = sum(O.map((o, i) => ((o - nn * c.pp[i]) * (o - nn * c.pp[i])) / (nn * c.pp[i]))), df = kk - 1, fc = xcrit(p.alpha, df);
    return { nn, kk, E, cs, chi, chx, df, fc, rej: chi > fc };
  };
  const pct = (q) => `${n(q * 100, 0)}%`;
  // Observed bars with the expected count marked on each, then how much each category adds to χ².
  const gofPic = (c, p, q, k) => {
    const O = p.O, kk = O.length, ymax = Math.max(...O, ...q.E) * 1.16;
    const f = G.frame({ W: 460, H: 262, L: 46, R: 18, T: 34, B: 76, x0: 0, x1: kk, y0: 0, y1: ymax, xticks: [], yticks: G.nice(0, ymax, 4), yf: (v) => String(v), label: "Observed counts against the expected counts", wide: false });
    const bw = (f.R - f.L) / kk;
    let s = f.open + f.axes;
    O.forEach((o, i) => {
      const cx = f.L + (i + 0.5) * bw, w = bw * 0.46;
      s += `<rect x="${r1(cx - w / 2)}" y="${r1(f.y(o))}" width="${r1(w)}" height="${r1(f.B - f.y(o))}" rx="2" fill="${K.main}"/>`;
      if (k >= 2) s += V.ln(cx - bw * 0.36, f.y(q.E[i]), cx + bw * 0.36, f.y(q.E[i]), K.lim, 3.6);
      s += V.tx(cx, f.B + 15, c.names[i], { s: 10.5, t: 1 }) + V.tx(cx, f.B + 30, `O = ${o}`, { s: 10.5, b: 1, c: K.main }) + (k >= 2 ? V.tx(cx, f.B + 45, `E = ${x2(q.E[i])}`, { s: 10.5, b: 1, c: K.lim }) : "");
    });
    s += `<rect x="${f.L}" y="8" width="12" height="12" rx="2" fill="${K.main}"/>` + V.tx(f.L + 17, 18, "observed O", { a: "start", s: 11.5, b: 1 });
    if (k >= 2) s += V.ln(f.R - 22, 14, f.R, 14, K.lim, 3.6) + V.tx(f.R - 28, 18, "expected E if H₀ is true", { a: "end", s: 11.5, b: 1 });
    return s + f.close;
  };
  T.add({
    id: "chigof", ch: 17, title: "Chi-square goodness of fit", pg: "pp. 324–328",
    skill: "Expected counts from the claimed proportions, the contribution of each category, χ², the degrees of freedom, the critical value and the decision.",
    tab: "Tab the chi-square table and write “goodness of fit: df = categories − 1; E = n × p” beside it.",
    ex: { ci: 0, O: [27, 60, 100, 21], alpha: 0.05, want: "chi", hb: true },
    gen: (R) => {
      const target = R.pick([true, false]), alpha = R.pick([0.05, 0.05, 0.05, 0.01, 0.1]), want = R.pick(["chi", "chi", "decision", "decision", "crit", "df"]);
      for (let tries = 0; ; tries++) {
        const ci = R.int(0, GFC.length - 1), c = GFC[ci], kk = c.pp.length, nn = R.step(100, 400, 10), E = c.pp.map((q) => T.r(nn * q, 2)), sd = target ? 1.7 : 0.8;
        const O = E.map((e) => Math.max(1, Math.round(e + R.norm(0, sd) * Math.sqrt(e))));
        O[kk - 1] = nn - sum(O.slice(0, kk - 1)); // the counts must add up to the sample size
        if (O[kk - 1] < 1) continue;
        const p = { ci, O, alpha, want }, q = gcalc(p);
        if (q.rej === target && Math.abs(q.chi - q.fc) >= Math.max(0.4, 0.06 * q.fc) && Math.abs(q.chi - q.chx) <= 0.006 && q.chi > 0.2 && Math.abs(O[kk - 1] - E[kk - 1]) <= 3.5 * Math.sqrt(E[kk - 1])) return p;
        if (tries > 800) return p;
      }
    },
    solve(p) {
      const c = GFC[p.ci], { O, alpha, want } = p, q = gcalc(p), { nn, kk, E, cs, chi, df, fc, rej } = q, dec = want === "decision", xmax = Math.max(chi * 1.25, fc * 1.6, df + 4), sub = (i) => `<sub>${i + 1}</sub>`;
      const list = (f) => c.names.map((m, i) => `${m} ${f(i)}`).join(", ");
      return {
        p, chk: { nn, kk, E, cs, chi, chx: q.chx, df, fc, rej }, ans: { chi, crit: fc, decision: rej ? 0 : 1, df }[want], dp: want === "crit" ? 3 : want === "df" ? 0 : 2, tol: want === "df" ? 0.4 : undefined, choices: dec ? DECIDE : undefined,
        story: `${c.lead} ${list((i) => pct(c.pp[i]))}. In ${c.tail} (${nn} in all) the counts are ${list((i) => O[i])}. Test, at α = ${alpha}, whether the mix has changed.`,
        ask: { chi: "the chi-square statistic χ²", crit: "the critical value of χ² from the table", decision: "the conclusion of the test", df: "the degrees of freedom of the test" }[want],
        hint: { chi: "Round to 2 decimals. Use the contributions as rounded in the working (three decimals).", crit: "Three decimals, as the table prints it.", decision: "Reject H₀ or fail to reject H₀.", df: "A whole number." }[want],
        steps: [
          [`The null hypothesis says the counts follow the claimed proportions; the alternative says at least one proportion is different. Goodness of fit is always right-tailed.`, `H₀: ${c.pp.map((q2, i) => `p${sub(i)} = ${n(q2, 2)}`).join(", ")}<br>H₁: at least one proportion differs&nbsp;&nbsp; α = ${alpha}`],
          [`Each expected count is the sample size times the claimed proportion. The test needs no expected count below 1 and at most 20% of them below 5.`, c.pp.map((q2, i) => `E${sub(i)} = ${nn} × ${n(q2, 2)} = ${x2(E[i])}`).join("<br>")],
          [`Each category contributes (O − E)² ÷ E. Squaring stops surpluses and shortfalls from cancelling; dividing by E puts big and small categories on one scale.`, O.map((o, i) => `(${o} − ${x2(E[i])})² ÷ ${x2(E[i])} = ${n(cs[i], 3)}`).join("<br>")],
          [`The test statistic is the sum of the contributions.`, `χ² = ${cs.map((v) => n(v, 3)).join(" + ")} = ${n(chi)}`],
          [`Degrees of freedom: the number of categories minus 1 (the counts must add up to n, so the last one is not free). Find the critical value in the chi-square table.`, `df = ${kk} − 1 = ${df}&nbsp;&nbsp; χ²<sub>${alpha}, ${df}</sub> = ${n(fc, 3)}&nbsp;&nbsp; rejection region: χ² &gt; ${n(fc, 3)}`],
          [rej ? `χ² is beyond the critical value. Reject H₀: at α = ${alpha} the mix is not what was claimed.` : `χ² is not beyond the critical value. Fail to reject H₀: this sample is consistent with the claimed mix.`, `χ² = ${n(chi)} ${rej ? "&gt;" : "≤"} ${n(fc, 3)} → ${rej ? "reject" : "fail to reject"} H₀`],
        ],
        note: `χ² = ${n(chi)} on ${df} df · critical ${n(fc, 3)} · ${rej ? "reject H₀" : "fail to reject H₀"}.${p.hb ? " The handbook’s table sums to 5.33 (software: 5.331); its step 5 on p. 326 prints 4.9, a slip. Critical value 7.815, so fail to reject." : ""}`,
        trap: `Goodness-of-fit df is categories − 1, not n − 1. The expected counts come from the claimed proportions times n, never from the observed counts. The test is right-tailed only: a small χ² means a close fit, not a problem.`,
        draw(k) {
          if (k < 3) return gofPic(c, p, q, k);
          if (k === 3) return V.hbars({ rows: c.names.map((m, i) => ({ label: m, v: cs[i], c: K.lim, text: n(cs[i], 3) })), max: Math.max(...cs) * 1.15, L: 138, R: 64, label: "How much each category adds to chi-square" }) + `<p class="trn-cap">Each bar is (O − E)² ÷ E for one category; together they make up χ².</p>`;
          return rightPic({ pdf: (x) => st.chi2pdf(x, df), xmax, xlab: `χ² curve if H₀ is true: ${df} degrees of freedom`, label: "Chi-square curve with the rejection region and the test statistic", k, ks: 4, kc: 5, kv: 6, crit: fc, cd: 3, stat: chi, statLabel: `χ² = ${n(chi)}`, rej });
        },
      };
    },
  });

  /* ---------- chi-square test of independence (contingency table) ---------- */
  const CCX = [
    { rows: ["Day", "Evening", "Night"], cols: ["Scratch", "Dent", "Crack"], by: "Shift", what: "the type of defect", lead: "Rejected parts were classified by shift and by type of defect.", q: "whether the type of defect depends on the shift" },
    { rows: ["Line 1", "Line 2"], cols: ["Pass", "Rework", "Scrap"], by: "Line", what: "the inspection result", lead: "Final inspection results were recorded for two production lines.", q: "whether the inspection result depends on the line" },
    { rows: ["Online", "Phone", "In person"], cols: ["Satisfied", "Not satisfied"], by: "Channel", what: "satisfaction", lead: "Customers were asked how they contacted support and whether they were satisfied.", q: "whether satisfaction depends on the contact channel" },
    { rows: ["Supplier A", "Supplier B"], cols: ["None", "Minor", "Major", "Critical"], by: "Supplier", what: "the defect grade", lead: "Incoming lots from two suppliers were graded by their worst defect.", q: "whether the defect grade depends on the supplier" },
  ];
  const ccalc = (p) => {
    const O = p.O, r = O.length, cc = O[0].length, Ri = O.map(sum), Cj = O[0].map((_, j) => sum(O.map((row) => row[j]))), N = sum(Ri);
    const E = O.map((row, i) => row.map((_, j) => T.r((Ri[i] * Cj[j]) / N, 2))), cs = O.map((row, i) => row.map((o, j) => T.r(((o - E[i][j]) * (o - E[i][j])) / E[i][j], 3)));
    const chi = T.r(sum(cs.map(sum)), 2), chx = sum(O.map((row, i) => sum(row.map((o, j) => { const e = (Ri[i] * Cj[j]) / N; return ((o - e) * (o - e)) / e; })))), df = (r - 1) * (cc - 1), fc = xcrit(p.alpha, df);
    return { r, cc, Ri, Cj, N, E, cs, chi, chx, df, fc, rej: chi > fc, minE: Math.min(...E.flat()) };
  };
  const CPAL = [K.main, K.lim, K.bad, K.ok];
  // Each row's mix across the columns as a 100% bar, with the mix of all rows (the expected mix if the two classifications are independent) underneath.
  const pctPic = (c, p, q, k) => {
    const rows = c.rows.length, L = 112, R = 446, bw = R - L, rh = 30, y0 = 30, step = 38, H = y0 + rows * step + 8 + rh + 14;
    const bar = (shares, y, mid) => { let x = L, rect = "", lab = ""; shares.forEach((sh, j) => { const w = sh * bw; rect += `<rect x="${r1(x)}" y="${y}" width="${r1(Math.max(0, w - 1.5))}" height="${rh}" fill="${CPAL[j]}"/>`; lab += w >= 34 ? V.tx(x + w / 2, y + rh / 2 + 4.5, pct(sh), { c: "#fff", b: 1, s: 12 }) : ""; x += w; }); return rect + (mid || "") + lab; }; // the dashed lines sit between the bars and their labels
    const all = q.Cj.map((v) => v / q.N), cum = all.slice(0, -1).map((_, j) => sum(all.slice(0, j + 1)));
    let s = "", kx = 14;
    c.cols.forEach((m, j) => { s += `<rect x="${r1(kx)}" y="5" width="11" height="11" rx="2" fill="${CPAL[j]}"/>` + V.tx(kx + 15, 15, m, { a: "start", s: 11.5, b: 1 }); kx += 15 + m.length * 9.2 + 14; }); // room for the text at its enlarged phone size
    p.O.forEach((row, i) => {
      const y = y0 + i * step;
      s += V.tx(L - 8, y + 13, c.rows[i], { a: "end", s: 12, b: 1 }) + V.tx(L - 8, y + 26, `n = ${q.Ri[i]}`, { a: "end", s: 10.5, t: 1 }) + bar(row.map((o) => o / q.Ri[i]), y, k >= 2 ? cum.map((cu) => V.ln(L + cu * bw, y - 3, L + cu * bw, y + rh + 3, K.ink, 1.6, "3 3")).join("") : "");
    });
    const ya = y0 + rows * step + 8;
    s += V.ln(L, ya - 5, R, ya - 5, K.soft, 1) + V.tx(L - 8, ya + 13, "All", { a: "end", s: 12.5, b: 1 }) + V.tx(L - 8, ya + 26, k >= 2 ? "expected mix" : `n = ${q.N}`, { a: "end", s: 10.5, t: 1 }) + bar(all, ya);
    return V.svg(460, H, "Share of each column in every row, against the overall mix", s);
  };
  T.add({
    id: "chicont", ch: 17, title: "Chi-square test of independence", pg: "pp. 324–328",
    skill: "Expected counts from the row and column totals, the cell contributions, χ², df = (rows − 1)(columns − 1), the critical value and the decision.",
    tab: "Tab the chi-square table and write “independence: E = row total × column total ÷ grand total; df = (rows − 1)(columns − 1)” beside it.",
    ex: { ci: 0, O: [[30, 40, 10], [20, 30, 20], [10, 20, 20]], alpha: 0.05, want: "chi", cell: [0, 0] },
    gen: (R) => {
      const target = R.pick([true, false]), alpha = R.pick([0.05, 0.05, 0.05, 0.01, 0.1]), want = R.pick(["chi", "chi", "decision", "decision", "crit", "df", "exp"]);
      for (let tries = 0; ; tries++) {
        const ci = R.int(0, CCX.length - 1), c = CCX[ci], r = c.rows.length, cc = c.cols.length, N0 = R.step(120, 360, 20), rw = c.rows.map(() => R.int(2, 5)), cw = c.cols.map(() => R.int(2, 6)), rs = sum(rw), cs = sum(cw), s = target ? R.pick([0.35, 0.5, 0.65]) : R.pick([0.06, 0.1, 0.15]);
        const O = rw.map((a) => cw.map((b) => Math.max(2, Math.round(((N0 * a * b) / (rs * cs)) * (1 + R.pick([-1, 1]) * R.f() * s)))));
        const p = { ci, O, alpha, want, cell: [R.int(0, r - 1), R.int(0, cc - 1)] }, q = ccalc(p);
        if (q.rej === target && q.minE >= 5 && Math.abs(q.chi - q.fc) >= Math.max(0.4, 0.06 * q.fc) && Math.abs(q.chi - q.chx) <= 0.006 && q.chi > 0.3) return p;
        if (tries > 800) return p;
      }
    },
    solve(p) {
      const c = CCX[p.ci], { O, alpha, want } = p, q = ccalc(p), { r, cc, Ri, Cj, N, E, cs, chi, df, fc, rej } = q, dec = want === "decision", xmax = Math.max(chi * 1.25, fc * 1.6, df + 4), [ei, ej] = want === "exp" ? p.cell : [0, 0];
      const head = (more) => [c.by, ...c.cols, ...more];
      const obs = V.table({ head: head(["Total"]), rows: [...O.map((row, i) => [c.rows[i], ...row.map(String), String(Ri[i])]), ["Total", ...Cj.map(String), String(N)]] });
      const exp = V.table({ head: head([]), rows: E.map((row, i) => [c.rows[i], ...row.map(x2)]), hi: [[ei, ej + 1]], cap: "Amber: the cell worked out above." });
      const con = V.table({ head: head([]), rows: cs.map((row, i) => [c.rows[i], ...row.map((v) => n(v, 3))]) });
      return {
        p, chk: { r, cc, Ri, Cj, N, E, cs, chi, chx: q.chx, df, fc, rej, minE: q.minE, cell: p.cell }, ans: { chi, crit: fc, decision: rej ? 0 : 1, df, exp: E[ei][ej] }[want], dp: want === "crit" ? 3 : want === "df" ? 0 : 2, tol: want === "df" ? 0.4 : undefined, choices: dec ? DECIDE : undefined,
        story: `<p>${c.lead} The counts are below. Test, at α = ${alpha}, ${c.q}.</p>${V.table({ head: head([]), rows: O.map((row, i) => [c.rows[i], ...row.map(String)]) })}`,
        ask: { chi: "the chi-square statistic χ²", crit: "the critical value of χ² from the table", decision: "the conclusion of the test", df: "the degrees of freedom of the test", exp: `the expected count for ${c.rows[ei]} and ${c.cols[ej]}` }[want],
        hint: { chi: "Round to 2 decimals. Use the contributions as rounded in the working (three decimals).", crit: "Three decimals, as the table prints it.", decision: "Reject H₀ or fail to reject H₀.", df: "A whole number.", exp: "Two decimals." }[want],
        steps: [
          [`The null hypothesis says the two classifications are independent: every row has the same mix across the columns. The alternative says they are associated. First add up the rows and columns.`, `H₀: ${c.what} is independent of ${c.by.toLowerCase()}&nbsp;&nbsp; H₁: they are associated&nbsp;&nbsp; α = ${alpha}`, obs],
          [`If they were independent, a cell would get its row’s share of its column’s total: E = row total × column total ÷ grand total. Every expected count should be at least 1, with no more than 20% below 5; the smallest here is ${x2(q.minE)}.`, `E<sub>${ei + 1}${ej + 1}</sub> = ${Ri[ei]} × ${Cj[ej]} ÷ ${N} = ${x2(E[ei][ej])}`, exp],
          [`Each cell contributes (O − E)² ÷ E. Squaring stops surpluses and shortfalls from cancelling; dividing by E puts big and small cells on one scale.`, `(${O[0][0]} − ${x2(E[0][0])})² ÷ ${x2(E[0][0])} = ${n(cs[0][0], 3)} (first cell)`, con],
          [`Add the ${r * cc} contributions.`, `χ² = ${cs.flat().map((v) => n(v, 3)).join(" + ")} = ${n(chi)}`],
          [`Degrees of freedom: (rows − 1) × (columns − 1). Find the critical value in the chi-square table.`, `df = (${r} − 1)(${cc} − 1) = ${df}&nbsp;&nbsp; χ²<sub>${alpha}, ${df}</sub> = ${n(fc, 3)}&nbsp;&nbsp; rejection region: χ² &gt; ${n(fc, 3)}`],
          [rej ? `χ² is beyond the critical value. Reject H₀: at α = ${alpha} the two classifications are associated.` : `χ² is not beyond the critical value. Fail to reject H₀: the data do not show an association.`, `χ² = ${n(chi)} ${rej ? "&gt;" : "≤"} ${n(fc, 3)} → ${rej ? "reject" : "fail to reject"} H₀`],
        ],
        note: `χ² = ${n(chi)} on ${df} df · critical ${n(fc, 3)} · ${rej ? "reject H₀" : "fail to reject H₀"}. A significant χ² shows an association, not its cause, and not how strong it is.`,
        trap: `Contingency df is (rows − 1)(columns − 1), not the number of cells − 1. Each expected count is row total × column total ÷ grand total, never taken from the observed cell itself. The test is right-tailed only.`,
        draw(k) {
          return k < 4 ? pctPic(c, p, q, k) : rightPic({ pdf: (x) => st.chi2pdf(x, df), xmax, xlab: `χ² curve if H₀ is true: ${df} degrees of freedom`, label: "Chi-square curve with the rejection region and the test statistic", k, ks: 4, kc: 5, kv: 6, crit: fc, cd: 3, stat: chi, statLabel: `χ² = ${n(chi)}`, rej });
        },
      };
    },
  });
  /* =================== Batch 2b-3: proportions, variances, sample size =================== */
  const pa = (v) => String(+v.toFixed(4)); // a tail area as a table prints it: 0.025, 0.95
  const dec = (v, m = 4) => n(v, (String(+v.toFixed(m)).split(".")[1] || "").length); // at most m decimals, no trailing zeros
  const pc = (v) => Math.round(v * 100) + "%";

  /* ---------- one proportion: the z test ---------- */
  const PCX = [
    { n: "parts", adj: "defective", who: "A vendor" },
    { n: "orders", adj: "shipped late", who: "A carrier" },
    { n: "customers", adj: "satisfied", who: "A survey firm" },
    { n: "units", adj: "returned", who: "A retailer" },
    { n: "welds", adj: "rejected at inspection", who: "A fabricator" },
    { n: "shoppers", adj: "women", who: "A store" }, // the handbook's interval example
  ];
  const PPH = { two: "≠", left: "&lt;", right: "&gt;" };
  const P0S = [0.02, 0.05, 0.08, 0.1, 0.15, 0.2, 0.25, 0.3, 0.4, 0.5, 0.6, 0.75, 0.9, 0.95];
  const PCH = ["Yes: both expected counts are at least 5, so the z test applies", "No: an expected count is below 5, so use the exact binomial test"];
  const zpcalc = (p) => {
    const ph = T.r(p.x / p.nn, 3), [se, sdp] = sig3(Math.sqrt((p.p0 * (1 - p.p0)) / p.nn)), a = TAILS[p.tail].area(p.alpha), z = (ph - p.p0) / se;
    return { ph, se, sdp, a, z, zcrit: zc(a), rej: reject(p.tail, z, zc(a)), ztrue: (p.x / p.nn - p.p0) / Math.sqrt((p.p0 * (1 - p.p0)) / p.nn) };
  };
  T.add({
    id: "prop1", ch: 17, title: "One-proportion z test", pg: "pp. 307–311",
    skill: "Check the np₀ and n(1 − p₀) condition, build the standard error from p₀, compute z and decide.",
    tab: "Tab the one-proportion statistic with p₀ (not p̂) under the root, and write the np₀ and n(1 − p₀) ≥ 5 rule beside it.",
    ex: { ci: 0, nn: 500, x: 15, p0: 0.02, tail: "right", alpha: 0.05, want: "z", hb: true },
    gen: (R) => {
      const want = R.pick(["z", "z", "decision", "decision", "cond"]);
      if (want === "cond") {
        const ok = R.pick([true, false]); // the outcome first, so "use the exact test" turns up as often as "the z test is fine"
        for (;;) {
          const ci = R.int(0, 4), p0 = R.pick(P0S), nn = R.pick([20, 25, 30, 40, 50, 60, 80, 100, 125, 200, 250]), m = Math.min(nn * p0, nn * (1 - p0));
          if (ok ? m >= 8 : m <= 3.5) return { ci, nn, p0, want }; // never a close call at 5
        }
      }
      const tail = R.pick(["two", "two", "left", "right"]), alpha = R.pick([0.05, 0.05, 0.05, 0.01, 0.1]), target = R.pick([true, false]);
      for (;;) {
        const ci = R.int(0, 4), p0 = R.pick(P0S), nn = R.pick([100, 125, 200, 250, 500, 1000]); // sizes for which x ÷ n has at most three decimals
        if (Math.min(nn * p0, nn * (1 - p0)) < 10) continue;
        const x = Math.round(nn * p0 + R.pick([-3.2, -2.6, -2.1, -1.7, -1.2, -0.6, 0.5, 1.0, 1.5, 1.9, 2.4, 2.9]) * Math.sqrt(nn * p0 * (1 - p0)));
        if (x < 1 || x > nn - 1) continue;
        const p = { ci, nn, x, p0, tail, alpha, want }, q = zpcalc(p);
        if (q.rej !== target) continue;
        const tight = Math.min(...cutsOf(tail, q.zcrit).map((c) => Math.abs(q.z - c)));
        if (tight > 0.1 && Math.abs(q.z) > 0.15 && Math.abs(q.z - q.ztrue) <= 0.4 * Math.max(0.015, 0.005 * Math.abs(q.z))) return p; // not a close call, and the rounded SE does not move z
      }
    },
    solve(p) {
      const c = PCX[p.ci], { nn, p0, want } = p, f2 = (v) => n(v, 2), q0 = T.r(1 - p0, 2), e1 = T.r(nn * p0, 4), e2 = T.r(nn * q0, 4);
      if (want === "cond") {
        const ok = e1 >= 5 && e2 >= 5, small = Math.min(e1, e2);
        return {
          p, chk: { e1, e2, ok }, ans: ok ? 0 : 1, dp: 0, choices: PCH,
          story: `You plan a z test of a proportion. ${c.who} says that ${pc(p0)} of its ${c.n} are ${c.adj}, and you can inspect a random sample of ${nn}. Before testing, decide whether the normal approximation behind the z test is acceptable.`,
          ask: "whether the z test for a proportion can be used", hint: "Choose the statement that matches the check.",
          steps: [
            [`The z test treats the count of ${c.adj} ${c.n} as approximately normal. That works only when the expected number of successes and the expected number of failures are each at least 5. Both are counted with the claimed proportion p₀, the value in H₀.`, `np₀ = ${nn} × ${f2(p0)} = ${dec(e1)}`],
            [`The expected number of failures is the rest of the sample.`, `n(1 − p₀) = ${nn} × ${f2(q0)} = ${dec(e2)}`],
            [ok ? `Both expected counts are at least 5, so the normal approximation is acceptable and the z test applies.` : `The smaller expected count is below 5, so the normal approximation is not safe. Use the exact binomial test instead.`, `smaller count = ${dec(small)} ${ok ? "≥" : "&lt;"} 5 → ${ok ? "z test applies" : "use the exact binomial test"}`],
          ],
          note: `np₀ = ${dec(e1)} · n(1 − p₀) = ${dec(e2)} · ${ok ? "the z test applies" : "use the exact binomial test"}.`,
          trap: `Count with p₀, the claimed value, not with the sample counts. If either expected count is below 5 the z test is unsafe and the exact binomial test is used. A small p₀ or a p₀ near 1 needs a large sample.`,
          draw(k) {
            const cap = 12, big = (v) => `${dec(v)}${v > cap ? " →" : ""}`;
            const rows = [{ label: "np₀", v: k >= 1 ? Math.min(e1, cap) : null, c: e1 >= 5 ? K.main : K.bad, text: k >= 1 ? big(e1) : undefined }, { label: "n(1 − p₀)", v: k >= 2 ? Math.min(e2, cap) : null, c: e2 >= 5 ? K.main : K.bad, text: k >= 2 ? big(e2) : undefined }];
            return V.hbars({ rows, max: cap * 1.15, L: 104, R: 70, H: 108, label: "Expected successes and failures against the minimum of 5", over: (g) => V.ln(g.x(5), 6, g.x(5), 84, K.lim, 1.8, "5 4") + V.tx(g.x(5), 102, "minimum 5", { c: K.lim, b: 1, s: 12 }) })
              + `<p class="trn-cap">${k >= 3 ? (ok ? "Both bars reach the dashed line: the z test applies." : "A bar stops short of the dashed line: use the exact binomial test.") : "Each bar is an expected count if H₀ is true; both must reach the dashed line."}</p>`;
          },
        };
      }
      const { x, tail, alpha } = p, q = zpcalc(p), { ph, se, sdp, a, z, zcrit: tc, rej } = q, zr = T.r(z, 2);
      const lim = Math.max(4.5, Math.ceil(Math.abs(z) + 1)), crit = tail === "two" ? `±${n(tc, 3)}` : tail === "left" ? `−${n(tc, 3)}` : n(tc, 3);
      return {
        p, chk: { ph, se, sdp, z, zcrit: tc, rej, a, e1, e2 }, ans: want === "z" ? z : rej ? 0 : 1, dp: 2, choices: want === "decision" ? DECIDE : undefined,
        story: `${c.who} says that ${pc(p0)} of its ${c.n} are ${c.adj}. In a random sample of ${nn}, ${x} are ${c.adj}. You want to know whether the true proportion ${TAILS[tail].word} ${pc(p0)}, at α = ${alpha}.`,
        ask: want === "z" ? "the test statistic z" : "the conclusion of the test", hint: want === "z" ? "Round to 2 decimals." : "Reject H₀ or fail to reject H₀.",
        steps: [
          [`Write the claim as the null hypothesis and the question as the alternative. The ${tail === "two" ? "word “differs” means both tails" : tail === "left" ? "word “lower” puts all of α in the left tail" : "word “higher” puts all of α in the right tail"}.`, `H₀: p = ${f2(p0)}&nbsp;&nbsp; H₁: p ${PPH[tail]} ${f2(p0)}&nbsp;&nbsp; α = ${alpha}`],
          [`The z test approximates the binomial with a normal curve. That needs at least 5 expected successes and at least 5 expected failures, counted with the claimed p₀.`, `np₀ = ${nn} × ${f2(p0)} = ${dec(e1)} ≥ 5&nbsp;&nbsp; n(1 − p₀) = ${nn} × ${f2(q0)} = ${dec(e2)} ≥ 5`],
          [`The sample proportion is the count divided by the sample size.`, `p̂ = x ÷ n = ${x} ÷ ${nn} = ${n(ph, 3)}`],
          [`The standard error is built from the claimed p₀, because the test assumes H₀ is true. (An interval has no claim to use, so it uses p̂.)`, `SE = √(p₀(1 − p₀) ÷ n) = √(${f2(p0)} × ${f2(q0)} ÷ ${nn}) = ${n(se, sdp)}`],
          [`The z statistic counts how many standard errors the sample proportion is from the claim.`, `z = (p̂ − p₀) ÷ SE = (${n(ph, 3)} − ${f2(p0)}) ÷ ${n(se, sdp)} = ${n(zr)}`],
          [`Find the critical value in the normal table. There are no degrees of freedom. The tail area is ${tail === "two" ? "α ÷ 2 = " + a : "α = " + a}.`, `z<sub>${a}</sub> = ${n(tc, 3)}&nbsp;&nbsp; rejection region: ${regionOf(tail, tc, "z")}`],
          [rej ? `The statistic falls inside the rejection region. Reject H₀: at α = ${alpha} the true proportion ${TAILS[tail].word} ${pc(p0)}.` : `The statistic is not in the rejection region. Fail to reject H₀: at α = ${alpha} this sample does not show that the true proportion ${TAILS[tail].word} ${pc(p0)}.`, `${cmpOf(tail, z, tc, "z")} → ${rej ? "reject" : "fail to reject"} H₀`],
        ],
        note: `critical ${crit} · ${rej ? "reject H₀" : "fail to reject H₀"}.${p.hb ? " The handbook reaches the same z = 1.60 and a one-tailed p = 0.055. On p. 311 it writes the sample proportion as 15/300; the count is out of 500, so p̂ = 15 ÷ 500 = 0.030." : ""}`,
        trap: `The test's standard error uses p₀, the claimed value; a confidence interval uses p̂. Check np₀ and n(1 − p₀) with p₀ too: if either is below 5, use the exact binomial test. “Fail to reject H₀” is not “the claim is true”.`,
        draw(k) {
          return testPic({
            pdf: (v) => st.npdf(v), x0: -lim, x1: lim, xticks: TICKS(lim), xf: sg, xlab: "z (standard errors from p₀)", label: "Standard normal curve with the rejection region and the test statistic",
            hint: "If H₀ is true,\nz follows this curve",
            cuts: k >= 6 ? cutsOf(tail, tc).map((v) => ({ x: v, label: n(v, 3), a: v < 0 ? "end" : "start" })) : [], shade: k >= 6 ? shadeOf(tail, tc, lim) : [],
            stat: k >= 5 ? z : undefined, statLabel: `z = ${n(zr)}`, verdict: k >= 7 ? VERD(rej) : null,
          });
        },
      };
    },
  });

  /* ---------- one proportion: the confidence interval ---------- */
  const picalc = (p) => {
    const ph = T.r(p.x / p.nn, 3), qh = T.r(1 - ph, 3), [se, sdp] = sig3(Math.sqrt((ph * qh) / p.nn)), a = T.r((1 - p.conf) / 2, 4), crit = zc(a), E = T.r(crit * se, 4);
    return { ph, qh, se, sdp, a, crit, E, lo: T.r(ph - E, 3), hi: T.r(ph + E, 3) };
  };
  const PIASK = { lower: "the lower limit of the confidence interval", upper: "the upper limit of the confidence interval", margin: "the margin of error E" };
  T.add({
    id: "propci", ch: 17, title: "Confidence interval for a proportion", pg: "pp. 307–311",
    skill: "Sample proportion, standard error from p̂, the Z value, the margin of error and the two limits.",
    tab: "Tab the interval p̂ ± Z√[p̂(1 − p̂)/n], and write beside it that the interval uses p̂ where the test uses p₀.",
    ex: { ci: 5, nn: 175, x: 110, conf: 0.9, want: "lower", hb: true },
    gen: (R) => {
      for (;;) {
        const nn = R.pick([60, 80, 100, 120, 150, 175, 200, 250, 300, 400, 500, 800]), x = Math.round(nn * R.pick([0.08, 0.12, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9]) * R.pick([0.9, 1, 1.1]));
        const p = { ci: R.int(0, 5), nn, x, conf: R.pick([0.9, 0.95, 0.95, 0.99]), want: R.pick(["lower", "upper", "margin"]) };
        if (x < 10 || nn - x < 10) continue;
        const q = picalc(p);
        if (q.lo > 0.005 && q.hi < 0.995) return p;
      }
    },
    solve(p) {
      const c = PCX[p.ci], { nn, x, conf, want } = p, q = picalc(p), { ph, qh, se, sdp, a, crit, E, lo, hi } = q, alpha = T.r(1 - conf, 2), cf = Math.round(conf * 100), dp = want === "margin" ? 4 : 3;
      return {
        p, chk: { ph, qh, se, sdp, a, crit, E, lo, hi }, ans: { lower: lo, upper: hi, margin: E }[want], dp,
        story: `In a random sample of ${nn} ${c.n}, ${x} are ${c.adj}. Build the ${cf}% confidence interval for the true proportion of ${c.n} that are ${c.adj}.`,
        ask: PIASK[want], hint: `Round to ${dp} decimals.`,
        steps: [
          [`The interval is centred on the sample proportion, the count divided by the sample size. ${x} and ${nn - x} are both well above 5, so the normal approximation is reasonable.`, `p̂ = x ÷ n = ${x} ÷ ${nn} = ${n(ph, 3)}`],
          [`The standard error uses p̂ itself, because an interval has no claimed value. (A test would use p₀.)`, `SE = √(p̂(1 − p̂) ÷ n) = √(${n(ph, 3)} × ${n(qh, 3)} ÷ ${nn}) = ${n(se, sdp)}`],
          [`${cf}% confidence leaves α = ${alpha} outside the interval, split into α ÷ 2 = ${a} in each tail. Look up the Z value for that tail area.`, `Z<sub>${a}</sub> = ${n(crit, 3)}`],
          [`The margin of error is that many standard errors.`, `E = Z × SE = ${n(crit, 3)} × ${n(se, sdp)} = ${n(E, 4)}`],
          [`Go one margin either side of the sample proportion.`, `p̂ − E = ${n(ph, 3)} − ${n(E, 4)} = ${n(lo, 3)}<br>p̂ + E = ${n(ph, 3)} + ${n(E, 4)} = ${n(hi, 3)}`],
        ],
        note: `Z ${n(crit, 3)} · E = ${n(E, 4)} · interval ${n(lo, 3)} to ${n(hi, 3)}.${p.hb ? " The handbook prints 0.629 ± 1.645 × 0.0365 = 0.569 to 0.689, the same numbers. Keeping p̂ unrounded (0.62857) gives 0.568 to 0.689: rounding p̂ first moves the lower limit by 0.001." : ""}`,
        trap: `The interval uses p̂ in the standard error; the test of a claim uses p₀. More confidence or a smaller sample widens the interval, and four times the sample halves it. A 95% interval describes the method, not a 95% chance that this one interval holds p.`,
        draw(k) {
          const f2 = G.frame({ W: 460, H: 204, L: 20, R: 20, T: 46, B: 38, x0: Math.max(0, ph - 1.75 * E), x1: Math.min(1, ph + 1.75 * E), y0: 0, y1: 1, yticks: [], xf: (v) => String(+v.toFixed(3)), xlab: "proportion", label: "Confidence interval for a proportion", wide: false });
          const X = f2.x, yA = 74, yB = 118, yC = 146;
          let s = f2.open + f2.axes;
          if (k >= 5) s += `<rect x="${X(lo).toFixed(1)}" y="${yA - 7}" width="${(X(hi) - X(lo)).toFixed(1)}" height="14" rx="7" fill="${K.main}" opacity=".3" stroke="${K.main}" stroke-width="2"/>` + V.ln(X(lo), yA - 11, X(lo), yA + 11, K.main, 2.4) + V.ln(X(hi), yA - 11, X(hi), yA + 11, K.main, 2.4) + V.tx(X(lo), yA + 24, n(lo, 3), { b: 1, c: K.main, s: 12.5, h: true }) + V.tx(X(hi), yA + 24, n(hi, 3), { b: 1, c: K.main, s: 12.5, h: true });
          s += `<circle cx="${X(ph).toFixed(1)}" cy="${yA}" r="5.5" fill="${K.ink}"/>` + V.tx(X(ph), yA - 15, `p̂ = ${n(ph, 3)}`, { s: 11.5, b: 1, h: true });
          if (k >= 2) s += V.hspan(f2, ph - se, ph + se, yB, `SE = ${n(se, sdp)}`, K.soft, 1.9, { h: true });
          if (k >= 4) s += V.hspan(f2, ph - E, ph + E, yC, `E = ${n(crit, 3)} × SE = ${n(E, 4)}`, K.lim, 1.9, { h: true });
          return s + f2.close;
        },
      };
    },
  });

  /* ---------- one variance: the χ² test and the interval ---------- */
  const VCX = [
    { what: "fill weight of a pouch", u: "g", s0: [0.5, 0.8, 1.2] },
    { what: "length of a machined shaft", u: "mm", s0: [0.05, 0.08, 0.12] },
    { what: "handling time of a call", u: "min", s0: [1.5, 2, 2.5] },
    { what: "thickness of a coating", u: "μm", s0: [2, 3, 4] },
  ];
  const VN = [6, 8, 10, 12, 15, 16, 18, 20, 21, 25, 26, 31]; // sample sizes, so df runs from 5 to 30
  const VM = [0.6, 0.7, 0.8, 0.9, 1.1, 1.2, 1.3, 1.5, 1.7, 2]; // the sample sd as a multiple of the claimed sd
  const V0S = [4, 9, 16, 25, 36, 49, 64, 100], VR = [0.3, 0.4, 0.5, 0.65, 0.8, 0.9, 1.1, 1.25, 1.5, 1.8, 2.2, 2.6, 3];
  const VW = { two: "differs from", right: "is larger than", left: "is smaller than" };
  const CICH2 = ["Reject H₀: the claimed variance lies outside the interval", "Fail to reject H₀: the claimed variance lies inside the interval"];
  const vsq = (p) => ({ s2: p.form === "sd" ? T.r(p.s * p.s, 4) : p.s2, v0: p.form === "sd" ? (p.s0 === undefined ? undefined : T.r(p.s0 * p.s0, 4)) : p.v0 }); // the variances, squared from the sds where those are given
  const vcalc = (p) => {
    const { s2, v0 } = vsq(p), df = p.nn - 1, chi = (df * s2) / v0, hiA = p.tail === "two" ? p.alpha / 2 : p.alpha, hi = xcrit(hiA, df), lo = xcrit(1 - hiA, df);
    return { s2, v0, df, chi, hiA, hi, lo, rej: p.tail === "two" ? chi > hi || chi < lo : p.tail === "right" ? chi > hi : chi < lo };
  };
  const vgen = (R, ci, form) => { // the sample and claimed spread, in the form the problem is stated in
    if (form === "sd") { const s0 = R.pick(VCX[ci].s0), s = T.r(s0 * R.pick(VM), 2); return s === s0 ? null : { s0, s }; }
    const v0 = R.pick(V0S), s2 = Math.round(v0 * R.pick(VR));
    return s2 < 1 || s2 === v0 ? null : { v0, s2 };
  };
  const chiCuts = (lo, hi, xmax, tail) => { // the critical lines of a χ² picture; the left label goes outside its line only when there is room
    const ppu = 432 / xmax, cuts = [];
    if (tail !== "right") cuts.push({ x: lo, label: n(lo, 3), a: 14 + lo * ppu > 62 ? "end" : "start" });
    if (tail !== "left") cuts.push({ x: hi, label: n(hi, 3), a: "start" });
    return cuts;
  };
  const chiShade = (lo, hi, xmax, tail, c) => (tail !== "right" ? [{ a: 0, b: lo, c, op: 0.5 }] : []).concat(tail !== "left" ? [{ a: hi, b: xmax, c, op: 0.5 }] : []);

  T.add({
    id: "var1", ch: 17, title: "Chi-square test for one variance", pg: "pp. 307–311",
    skill: "Square the standard deviations if needed, compute χ², look up the right table value for the tail, and decide.",
    tab: "Tab the statistic (n − 1)s² ÷ σ₀² and the χ² table; mark which column is the area above the value and the df rows you use.",
    ex: { ci: 0, form: "var", nn: 35, v0: 36, s2: 46, tail: "two", alpha: 0.05, want: "chi", hb: true },
    gen: (R) => {
      const want = R.pick(["chi", "chi", "decision", "decision"]), tail = R.pick(["two", "two", "right", "left"]), alpha = R.pick([0.05, 0.05, 0.05, 0.01, 0.1]), target = R.pick([true, false]);
      for (;;) {
        const ci = R.int(0, 3), form = R.pick(["var", "sd"]), g = vgen(R, ci, form);
        if (!g) continue;
        const p = Object.assign({ ci, form, nn: R.pick(VN), tail, alpha, want }, g), q = vcalc(p);
        if (q.rej !== target) continue;
        if ((tail === "two" ? [q.lo, q.hi] : tail === "left" ? [q.lo] : [q.hi]).every((c) => Math.abs(q.chi - c) >= 0.04 * c)) return p; // never a close call
      }
    },
    solve(p) {
      const c = VCX[p.ci], { nn, tail, alpha, want } = p, sd = p.form === "sd", q = vcalc(p), { s2, v0, df, chi, hiA, hi, lo, rej } = q, off = sd ? 1 : 0, f = (v) => dec(v, 2), u = c.u ? "&nbsp;" + c.u : "";
      const word = VW[tail], chiS = x2(T.r(chi, 2)), tw = tail === "two"; // chi as a person rounds it: an exact tie such as 91.875 goes up
      const cmp = tw ? (chi > hi ? `χ² = ${chiS} &gt; ${n(hi, 3)}` : chi < lo ? `χ² = ${chiS} &lt; ${n(lo, 3)}` : `${n(lo, 3)} ≤ χ² = ${chiS} ≤ ${n(hi, 3)}`) : tail === "right" ? `χ² = ${chiS} ${chi > hi ? "&gt;" : "≤"} ${n(hi, 3)}` : `χ² = ${chiS} ${chi < lo ? "&lt;" : "≥"} ${n(lo, 3)}`;
      const claim = sd ? `H₀: σ = ${f(p.s0)}${u}&nbsp;&nbsp; H₁: σ ${PPH[tail]} ${f(p.s0)}${u}&nbsp;&nbsp; α = ${alpha}` : `H₀: σ² = ${v0}&nbsp;&nbsp; H₁: σ² ${PPH[tail]} ${v0}&nbsp;&nbsp; α = ${alpha}`;
      const steps = [[`The claim is about spread, so the test is a χ² test on the variance. ${tw ? "The word “differs” means both tails." : tail === "right" ? "“Larger” puts all of α in the right tail." : "“Smaller” puts all of α in the left tail."}`, claim]];
      if (sd) steps.push([`The formula works on variances, not standard deviations. Square both.`, `s² = ${f(p.s)}² = ${dec(s2)}&nbsp;&nbsp; σ₀² = ${f(p.s0)}² = ${dec(v0)}`]);
      steps.push([`The degrees of freedom are one less than the sample size.`, `df = n − 1 = ${nn} − 1 = ${df}`]);
      steps.push([`The statistic compares the sample variance with the claimed one, scaled by the degrees of freedom.`, `χ² = (n − 1)s² ÷ σ₀² = ${df} × ${dec(s2)} ÷ ${dec(v0)} = ${chiS}`]);
      steps.push(tw ? [`Both tails count, and the χ² curve is not symmetric, so two different table values are needed: the one with area α ÷ 2 = ${pa(hiA)} above it (upper) and the one with area 1 − α ÷ 2 = ${pa(1 - hiA)} above it (lower).`, `χ²<sub>${pa(1 - hiA)}, ${df}</sub> = ${n(lo, 3)}&nbsp;&nbsp; χ²<sub>${pa(hiA)}, ${df}</sub> = ${n(hi, 3)}<br>rejection region: χ² &lt; ${n(lo, 3)} or χ² &gt; ${n(hi, 3)}`]
        : tail === "right" ? [`Only a large χ² counts against H₀. Look up the value with area α = ${pa(hiA)} above it, on ${df} degrees of freedom.`, `χ²<sub>${pa(hiA)}, ${df}</sub> = ${n(hi, 3)}&nbsp;&nbsp; rejection region: χ² &gt; ${n(hi, 3)}`]
        : [`Only a small χ² counts against H₀. The table gives areas to the right, so look up the value with area 1 − α = ${pa(1 - hiA)} above it.`, `χ²<sub>${pa(1 - hiA)}, ${df}</sub> = ${n(lo, 3)}&nbsp;&nbsp; rejection region: χ² &lt; ${n(lo, 3)}`]);
      steps.push([rej ? `The statistic falls inside the rejection region. Reject H₀: at α = ${alpha} the true ${sd ? "standard deviation" : "variance"} ${word} the claim.` : `The statistic is not in the rejection region. Fail to reject H₀: at α = ${alpha} this sample does not show that the true ${sd ? "standard deviation" : "variance"} ${word} the claim.`, `${cmp} → ${rej ? "reject" : "fail to reject"} H₀`]);
      const ks = 3 + off, kc = 4 + off, kv = 5 + off;
      return {
        p, chk: { s2, v0, df, chi, hiA, hi, lo, rej }, ans: want === "chi" ? chi : rej ? 0 : 1, dp: 2, choices: want === "decision" ? DECIDE : undefined,
        story: sd ? `A process for the ${c.what} is claimed to have a standard deviation of ${f(p.s0)}${u}. A random sample of ${nn} gives a sample standard deviation of ${f(p.s)}${u}. At α = ${alpha}, test whether the true standard deviation ${word} the claim.`
          : `The variance of the ${c.what} is claimed to be σ₀² = ${v0}. A random sample of ${nn} gives s² = ${s2}. At α = ${alpha}, test whether the true variance ${word} the claim.`,
        ask: want === "chi" ? "the test statistic χ²" : "the conclusion of the test", hint: want === "chi" ? "Round to 2 decimals." : "Reject H₀ or fail to reject H₀.", steps,
        note: `χ² = ${chiS} on ${df} df · ${tw ? `critical ${n(lo, 3)} and ${n(hi, 3)}` : tail === "left" ? `critical ${n(lo, 3)}` : `critical ${n(hi, 3)}`} · ${rej ? "reject H₀" : "fail to reject H₀"}.${p.hb ? " The handbook’s p = 0.257 is the two-sided p-value (2 × 0.1286), which agrees with this decision." : ""}`,
        trap: `The χ² curve is not symmetric, so a two-sided test needs two different table values. The formula uses variances: if you are given s, square it (and σ₀) first. A left-tailed test looks up the area 1 − α, because the table lists areas to the right.`,
        draw(k) {
          const xmax = Math.max(chi * 1.2, (tail === "left" ? lo : hi) * 1.3, df + 3.5 * Math.sqrt(2 * df));
          return testPic({
            pdf: (v) => (v <= 0 ? 0 : st.chi2pdf(v, df)), x0: 0, x1: xmax, xticks: G.nice(0, xmax, 7), xf: (v) => String(v), xlab: `χ² curve if H₀ is true: ${df} degrees of freedom`, label: "Chi-square curve with the rejection regions and the test statistic",
            cuts: k >= kc ? chiCuts(lo, hi, xmax, tail) : [], shade: k >= kc ? chiShade(lo, hi, xmax, tail, K.bad) : [],
            stat: k >= ks ? chi : undefined, statLabel: `χ² = ${chiS}`, verdict: k >= kv ? VERD(rej) : null,
          });
        },
      };
    },
  });

  const vicalc = (p) => {
    const { s2, v0 } = vsq(p), df = p.nn - 1, a = T.r((1 - p.conf) / 2, 4), xu = xcrit(a, df), xl = xcrit(1 - a, df), num = T.r(df * s2, 4), L = sigf(num / xu, 4), H = sigf(num / xl, 4);
    return { s2, v0, df, a, xu, xl, num, lo: L[0], lod: L[1], hi: H[0], hid: H[1] };
  };
  T.add({
    id: "varci", ch: 17, title: "Confidence interval for a variance", pg: "pp. 307–311",
    skill: "The two χ² table values, the numerator (n − 1)s², and the two limits of an interval that is not symmetric.",
    tab: "Tab the two limits: (n − 1)s² ÷ χ²(upper) is the lower limit and (n − 1)s² ÷ χ²(lower) is the upper limit; note the table lists areas to the right.",
    ex: { ci: 0, form: "var", nn: 35, s2: 46, conf: 0.9, want: "lower", hb: true },
    gen: (R) => {
      const want = R.pick(["lower", "upper", "decision", "decision"]), inside = R.pick([true, false]);
      for (;;) {
        const ci = R.int(0, 3), form = R.pick(["var", "sd"]), conf = R.pick([0.9, 0.95, 0.95, 0.99]), nn = R.pick(VN);
        let p;
        if (form === "sd") { const s = T.r(R.pick(VCX[ci].s0) * R.pick(VM), 2); p = { ci, form, nn, conf, want, s }; if (want === "decision") p.s0 = T.r(s * R.pick([0.55, 0.65, 0.8, 0.9, 1.1, 1.25, 1.4, 1.6, 1.9, 2.2]), 2); }
        else { p = { ci, form, nn, conf, want, s2: R.pick([12, 18, 25, 30, 40, 46, 55, 72, 90]) }; if (want === "decision") p.v0 = Math.round(p.s2 * R.pick([0.3, 0.4, 0.5, 0.6, 0.8, 0.9, 1.1, 1.3, 1.6, 2, 2.5, 3.2, 4])); }
        if (want !== "decision") return p;
        const q = vicalc(p);
        if (!(q.v0 > 0) || (q.v0 > q.lo && q.v0 < q.hi) !== inside) continue;
        if (Math.abs(q.v0 - q.lo) >= 0.06 * q.lo && Math.abs(q.v0 - q.hi) >= 0.06 * q.hi) return p; // never a close call
      }
    },
    solve(p) {
      const c = VCX[p.ci], { nn, conf, want } = p, sd = p.form === "sd", dc = want === "decision", q = vicalc(p), { s2, v0, df, a, xu, xl, num, lo, lod, hi, hid } = q, off = sd ? 1 : 0, f = (v) => dec(v, 2), u = c.u ? "&nbsp;" + c.u : "";
      const alpha = T.r(1 - conf, 2), cf = Math.round(conf * 100), inside = dc && v0 > lo && v0 < hi, sq = (v) => { const [r, d] = sigf(Math.sqrt(v), 3); return n(r, d); };
      const steps = [];
      if (sd) steps.push([`The formula works on variances, not standard deviations. Square ${dc ? "both" : "it"}.`, `s² = ${f(p.s)}² = ${dec(s2)}${dc ? `&nbsp;&nbsp; σ₀² = ${f(p.s0)}² = ${dec(v0)}` : ""}`]);
      steps.push([`The degrees of freedom are one less than the sample size.`, `df = n − 1 = ${nn} − 1 = ${df}`]);
      steps.push([`${cf}% confidence leaves α = ${alpha}, split into α ÷ 2 = ${pa(a)} in each tail. The χ² curve is not symmetric, so the table gives two different values: the larger has area ${pa(a)} above it, the smaller has area ${pa(1 - a)} above it.`, `χ²<sub>${pa(a)}, ${df}</sub> = ${n(xu, 3)}&nbsp;&nbsp; χ²<sub>${pa(1 - a)}, ${df}</sub> = ${n(xl, 3)}`]);
      steps.push([`Both limits share the same numerator.`, `(n − 1)s² = ${df} × ${dec(s2)} = ${dec(num)}`]);
      steps.push([`Divide by the larger χ² value to get the lower limit.`, `lower = ${dec(num)} ÷ ${n(xu, 3)} = ${n(lo, lod)}`]);
      steps.push([`Divide by the smaller χ² value to get the upper limit. The interval is not symmetric around s².`, `upper = ${dec(num)} ÷ ${n(xl, 3)} = ${n(hi, hid)}`]);
      if (dc) steps.push([inside ? `The claimed variance ${dec(v0)} lies inside the interval, so the data do not rule it out. A two-sided test at α = ${alpha} fails to reject H₀: σ² = ${dec(v0)}.` : `The claimed variance ${dec(v0)} lies outside the interval, so the data rule it out. A two-sided test at α = ${alpha} rejects H₀: σ² = ${dec(v0)}.`, `${dec(v0)} is ${inside ? "inside" : "outside"} (${n(lo, lod)}, ${n(hi, hid)}) → ${inside ? "fail to reject" : "reject"} H₀`]);
      const kT = 2 + off, kI = 3 + off, kL = 4 + off, kU = 5 + off, kV = 6 + off;
      return {
        p, chk: { s2, v0, df, a, xu, xl, num, lo, hi, inside }, ans: dc ? (inside ? 1 : 0) : want === "lower" ? lo : hi, dp: want === "lower" ? lod : hid, choices: dc ? CICH2 : undefined,
        story: sd ? `From ${nn} measurements of the ${c.what}, the sample standard deviation is ${f(p.s)}${u}. ${dc ? `Build the ${cf}% confidence interval for the variance and use it to test the claim that the true standard deviation is ${f(p.s0)}${u}.` : `Build the ${cf}% confidence interval for the variance.`}`
          : `From ${nn} measurements of the ${c.what}, the sample variance is s² = ${s2}. ${dc ? `Build the ${cf}% confidence interval for σ² and use it to test the claim that σ² = ${v0}.` : `Build the ${cf}% confidence interval for the variance σ².`}`,
        ask: dc ? `the conclusion of the two-sided test at α = ${alpha}` : `the ${want} limit of the ${cf}% confidence interval for σ²`, hint: dc ? "Choose the conclusion that the interval supports." : `Round to ${want === "lower" ? lod : hid} decimals.`, steps,
        note: `χ² ${n(xu, 3)} and ${n(xl, 3)} · (n − 1)s² = ${dec(num)} · interval ${n(lo, lod)} to ${n(hi, hid)}. For limits on σ itself, take square roots: ${sq(lo)} to ${sq(hi)}${sd ? u : ""}.${p.hb ? " The handbook’s 90% interval is 32.18 to 72.21: it uses the table values 48.60 and 21.66. With 21.664 the upper limit is 72.19. At 95% the limits are 30.10 and 78.97, which the handbook rounds to 30.1 and 79.0; 36 is inside every one of them." : ""}`,
        trap: `The larger χ² value goes under the lower limit and the smaller χ² value under the upper limit, so the interval is not symmetric around s². Use variances in the formula (square s first), and take square roots only at the end for σ.`,
        draw(k) {
          if (k < kI) {
            const xmax = Math.max(xu * 1.3, df + 3.5 * Math.sqrt(2 * df));
            return testPic({
              pdf: (v) => (v <= 0 ? 0 : st.chi2pdf(v, df)), x0: 0, x1: xmax, xticks: G.nice(0, xmax, 7), xf: (v) => String(v), xlab: `χ² curve: ${df} degrees of freedom`, label: "Chi-square curve with the two table values for the interval",
              hint: `The two table values cut\n${pa(a)} off each tail`, cuts: k >= kT ? chiCuts(xl, xu, xmax, "two") : [], shade: k >= kT ? chiShade(xl, xu, xmax, "two", K.lim) : [],
            });
          }
          const lo0 = dc ? Math.min(lo, v0) : lo, hi0 = dc ? Math.max(hi, v0) : hi, x0 = Math.max(0, lo0 * 0.6), x1 = hi0 * 1.12;
          const f2 = G.frame({ W: 460, H: 190, L: 20, R: 20, T: 46, B: 38, x0, x1, y0: 0, y1: 1, yticks: [], xticks: G.nice(x0, x1, 6), xf: (v) => String(+v.toPrecision(3)), xlab: "variance σ²", label: "Confidence interval for a variance", wide: false });
          const X = f2.x, yA = 80, edge = (x, half) => (x - half < 6 ? "start" : x + half > f2.W - 6 ? "end" : "middle");
          let s = f2.open + f2.axes;
          if (dc) {
            const lab = [{ x: X(s2), y: yA - 15, s: 11.5, t: `s² = ${dec(s2)}` }]; // the labels the claim line must not run through
            if (k >= kL) lab.push({ x: X(lo), y: yA + 24, s: 12.5, t: n(lo, lod) });
            if (k >= kU) lab.push({ x: X(hi), y: yA + 24, s: 12.5, t: n(hi, hid) });
            const xm = X(v0);
            s += GAPLN(xm, f2.T - 10, f2.B, lab, K.lim, 1.8) + V.tx(xm, f2.T - 30, `claim σ₀² = ${dec(v0)}`, { c: K.lim, b: 1, s: 12, a: edge(xm, 76) });
            if (k >= kV) s += V.tx(xm, f2.T - 16, inside ? "inside → fail to reject H₀" : "outside → reject H₀", { c: inside ? K.ink : K.bad, b: 1, s: 12, a: edge(xm, 76) });
          }
          if (k >= kU) s += `<rect x="${X(lo).toFixed(1)}" y="${yA - 7}" width="${(X(hi) - X(lo)).toFixed(1)}" height="14" rx="7" fill="${K.main}" opacity=".3" stroke="${K.main}" stroke-width="2"/>`;
          if (k >= kL) s += V.ln(X(lo), yA - 11, X(lo), yA + 11, K.main, 2.4) + V.tx(X(lo), yA + 24, n(lo, lod), { b: 1, c: K.main, s: 12.5, h: true });
          if (k >= kU) s += V.ln(X(hi), yA - 11, X(hi), yA + 11, K.main, 2.4) + V.tx(X(hi), yA + 24, n(hi, hid), { b: 1, c: K.main, s: 12.5, h: true });
          return s + `<circle cx="${X(s2).toFixed(1)}" cy="${yA}" r="5.5" fill="${K.ink}"/>` + V.tx(X(s2), yA - 15, `s² = ${dec(s2)}`, { s: 11.5, b: 1, h: true }) + f2.close;
        },
      };
    },
  });

  /* ---------- sample size ---------- */
  const NCX = [
    { what: "hourly load handled at a shipyard", u: "tons", s: [25, 30, 35, 40], E: [5, 8, 10], d: [15, 20, 25] }, // the handbook’s σ = 35 tons
    { what: "breaking strength of a cable", u: "N", s: [18, 24, 30], E: [4, 6, 8], d: [12, 15, 20] },
    { what: "fill volume of a bottle", u: "ml", s: [2.5, 4, 6], E: [0.5, 1, 1.5], d: [2, 3, 4] },
    { what: "cycle time of an order", u: "min", s: [1.5, 2, 3], E: [0.25, 0.5, 1], d: [1, 1.5, 2] },
    { what: "tensile strength of a weld", u: "MPa", s: [12, 15, 20], E: [3, 4, 5], d: [8, 10, 12] },
  ];
  const nsg = (v) => { const r = +v.toFixed(4); return n(r, Math.max(2, (String(r).split(".")[1] || "").length)); }; // up to four decimals, at least two
  const nscalc = (p) => {
    const est = p.kind === "est", a = est ? T.r((1 - p.conf) / 2, 4) : T.r(p.alpha / 2, 4), za = zc(a), beta = est ? 0 : T.r(1 - p.power, 4), zb = est ? 0 : zc(beta), zs = T.r(za + zb, 3), g = est ? p.E : p.delta;
    const ratio = T.r((zs * p.sigma) / g, 4), raw = ratio * ratio, rawx = ((zs * p.sigma) / g) ** 2;
    return { a, za, beta, zb, zs, g, ratio, raw, nup: Math.ceil(raw - 1e-9), nupx: Math.ceil(rawx - 1e-9) };
  };
  T.add({
    id: "nsize", ch: 17, title: "Sample size", pg: "pp. 299–302",
    skill: "Z from the confidence level (or Z for α and for power), the ratio, the square, and always rounding up.",
    tab: "Tab n = (Zσ ÷ E)² with Z for 90%, 95% and 99% written beside it (1.645, 1.960, 2.576), and write “round UP” in the margin.",
    ex: { ci: 0, kind: "est", conf: 0.95, sigma: 35, E: 10, hb: true },
    gen: (R) => {
      const kind = R.pick(["est", "est", "pow"]), low = R.pick([true, true, false]); // most draws have a decimal below .5, where rounding to the nearest would go wrong
      for (;;) {
        const ci = R.int(0, 4), c = NCX[ci];
        const p = kind === "est" ? { ci, kind, conf: R.pick([0.9, 0.95, 0.95, 0.99]), sigma: R.pick(c.s), E: R.pick(c.E) } : { ci, kind, alpha: R.pick([0.05, 0.05, 0.01]), power: R.pick([0.8, 0.9, 0.9, 0.95]), sigma: R.pick(c.s), delta: R.pick(c.d) };
        const q = nscalc(p), fr = q.raw - Math.floor(q.raw);
        if (q.nup >= 4 && q.nup <= (kind === "est" ? 160 : 90) && q.nup === q.nupx && fr >= 0.05 && fr <= 0.95 && fr < 0.5 === low) return p; // the integer is the same whether or not the ratio is rounded
      }
    },
    solve(p) {
      const c = NCX[p.ci], est = p.kind === "est", q = nscalc(p), { a, za, beta, zb, zs, g, ratio, raw, nup } = q, f = (v) => dec(v, 2), u = "&nbsp;" + c.u, sigma = p.sigma, down = Math.floor(raw), nearer = raw - down < 0.5, raw2 = T.r(raw, 2);
      const cf = est ? Math.round(p.conf * 100) : 0, alpha = est ? T.r(1 - p.conf, 2) : p.alpha, gs = est ? "E" : "δ";
      const steps = [
        [est ? `The sample size comes from the margin of error you can tolerate: E = Zσ ÷ √n, solved for n. σ is the process standard deviation and E is the half-width you want (or the shift to detect), not the process mean.` : `The sample size must protect against false alarms (α) and still detect the shift you care about (power). σ is the process standard deviation and δ is the smallest shift worth detecting.`, `σ = ${f(sigma)}${u}&nbsp;&nbsp; ${gs} = ${f(g)}${u}`],
        [est ? `${cf}% confidence leaves α = ${alpha} in the two tails, ${pa(a)} in each. Look up Z for that tail area.` : `A two-sided test at α = ${alpha} puts ${pa(a)} in each tail. Look up Z for that tail area.`, `Z<sub>${pa(a)}</sub> = ${n(za, 3)}`],
      ];
      if (!est) steps.push([`A power of ${p.power} means β = 1 − power = ${pa(beta)} is the chance of missing the shift. Look up Z for the tail area β.`, `β = 1 − ${p.power} = ${pa(beta)}&nbsp;&nbsp; Z<sub>${pa(beta)}</sub> = ${n(zb, 3)}`]);
      steps.push([est ? `Multiply Z by σ and divide by E.` : `Add the two Z values, multiply by σ and divide by δ.`, est ? `Zσ ÷ E = ${n(za, 3)} × ${f(sigma)} ÷ ${f(g)} = ${nsg(ratio)}` : `(Z<sub>${pa(a)}</sub> + Z<sub>${pa(beta)}</sub>)σ ÷ δ = (${n(za, 3)} + ${n(zb, 3)}) × ${f(sigma)} ÷ ${f(g)} = ${nsg(ratio)}`]);
      steps.push([`Square the ratio. This is the sample size before rounding.`, `n = (${est ? "Zσ ÷ E" : "(Z + Z)σ ÷ δ"})² = ${nsg(ratio)}² = ${n(raw2, 2)}`]);
      steps.push([nearer ? `Always round up. Rounding to the nearest whole number would give ${down}, which is too small: with ${down} readings the margin would still be wider than the target.` : `Always round up to the next whole number. Here ordinary rounding gives the same answer, but the rule is “up”, never “nearest”.`, `${n(raw2, 2)} → n = ${nup}`]);
      const kt = 1, kc = est ? 2 : 3, kr = est ? 4 : 5, ku = est ? 5 : 6; // the steps at which the target, the curve, the unrounded n and the rounded n appear
      return {
        p, chk: { a, za, beta, zb, zs, ratio, raw, nup }, ans: nup, dp: 0, tol: 0.4,
        story: est ? `You will take readings of the ${c.what} to estimate its mean. From long experience σ = ${f(sigma)}${u}. How many readings are needed to estimate the mean to within ±${f(g)}${u} with ${cf}% confidence?`
          : `You will test whether the mean ${c.what} has shifted. From long experience σ = ${f(sigma)}${u}. The test is two-sided at α = ${alpha}, and you want a power of ${p.power} to detect a shift of ${f(g)}${u}. How many readings are needed?`,
        ask: "the number of readings needed", hint: "Round up to a whole number.", steps,
        note: est ? `Z ${n(za, 3)} · (Zσ ÷ E)² = ${n(raw2, 2)} → ${nup} readings.${p.hb ? " The handbook prints 470.59; that is an arithmetic slip, since 3.8416 × 1225 ÷ 100 = 47.06. Its text then switches to 8 tons, which would need (1.96 × 35 ÷ 8)² = 73.5, so 74." : ""}`
          : `Z ${n(za, 3)} + Z ${n(zb, 3)} = ${n(zs, 3)} · [(Z + Z)σ ÷ δ]² = ${n(raw2, 2)} → ${nup} readings.`,
        trap: est ? `Always round up: 47.06 means 48, because 47 readings leave the margin slightly too wide. E is the margin you can tolerate, not the process mean, and it is squared: halving E means four times the readings.`
          : `Both Z values go in: Z for α ÷ 2 (two-sided) and Z for β. Always round up. A higher power or a smaller shift δ needs more readings; halving δ means four times the readings.`,
        draw(k) {
          const yv = est ? (v) => (za * sigma) / Math.sqrt(v) : (v) => st.ncdf((g * Math.sqrt(v)) / sigma - za), tk = G.nice(0, 2 * nup, 6), nmax = tk[tk.length - 1], target = est ? g : p.power;
          const ymax = est ? 2.4 * g : 1, yt = est ? G.nice(0, ymax, 4).filter((v) => v <= ymax) : [0, 0.2, 0.4, 0.6, 0.8, 1];
          const f2 = G.frame({ W: 460, H: 236, L: 46, R: 22, T: 40, B: 46, x0: 0, x1: nmax, y0: 0, y1: ymax, xticks: tk, yticks: yt, xf: (v) => String(v), yf: (v) => String(v), xlab: "sample size n", ylab: est ? `margin of error E (${c.u})` : "power", label: est ? "Margin of error against sample size" : "Power against sample size", wide: false });
          const X = f2.x, Y = f2.y;
          let s = f2.open + f2.axes;
          if (k >= kt) s += V.ln(f2.L, Y(target), f2.R, Y(target), K.lim, 1.8, "5 4") + V.tx(f2.R - 4, Y(target) + (est ? -7 : 16), est ? `target E = ${f(g)}` : `target power ${p.power}`, { c: K.lim, b: 1, s: 12, a: "end", h: true });
          if (k >= kc) {
            let d = "";
            for (let i = 0; i <= 120; i++) { const v = 0.05 + (i / 120) * (nmax - 0.05), y = yv(v); if (y <= ymax * 1.001) d += `${d ? "L" : "M"}${X(v).toFixed(1)},${Y(y).toFixed(1)}`; }
            s += `<path d="${d}" fill="none" stroke="${K.main}" stroke-width="2.4"/>`;
          }
          const ly = est ? f2.T + 12 : f2.B - 40, lx = f2.R - 124;
          if (k >= kr) s += `<circle cx="${X(raw).toFixed(1)}" cy="${Y(target).toFixed(1)}" r="7.2" fill="#fff" stroke="${K.ink}" stroke-width="2.2"/><circle cx="${lx}" cy="${ly}" r="6" fill="#fff" stroke="${K.ink}" stroke-width="2.2"/>` + V.tx(lx + 11, ly + 4, `n = ${n(raw2, 2)}`, { s: 12, b: 1, a: "start", h: true });
          if (k >= ku) s += `<circle cx="${X(nup).toFixed(1)}" cy="${Y(yv(nup)).toFixed(1)}" r="4.6" fill="${K.ink}"/><circle cx="${lx}" cy="${ly + 18}" r="4.2" fill="${K.ink}"/>` + V.tx(lx + 11, ly + 22, `round up: ${nup}`, { s: 12, b: 1, a: "start", h: true });
          return s + f2.close;
        },
      };
    },
  });
})();
