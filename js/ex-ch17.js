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
          const marks = [];
          if (k >= 4) (tail === "two" ? [-tc, tc] : tail === "left" ? [-tc] : [tc]).forEach((x) => marks.push({ x, label: n(x, 3), c: K.lim, a: x < 0 ? "end" : "start" }));
          if (k >= 3) marks.push({ x: t, label: `t = ${n(t)}`, c: K.ink, row: 1, dash: true, a: (t < 0) === (Math.abs(t) > tc) ? "end" : "start" }); // the label sits on the side away from the critical line
          const shade = [];
          if (k >= 4) { if (tail !== "right") shade.push({ a: -lim, b: -tc, c: K.bad, op: 0.5 }); if (tail !== "left") shade.push({ a: tc, b: lim, c: K.bad, op: 0.5 }); }
          return V.dens({
            x0: -lim, x1: lim, pdf: (x) => st.tpdf(x, df), H: 250, B: 50, xticks: [-3, -2, -1, 0, 1, 2, 3], xf: (v) => String(v).replace("-", "−"), xlab: "t (standard errors from the claimed mean)",
            label: `t curve with ${df} degrees of freedom, rejection regions and the test statistic`,
            shade, marks,
            labels: k === 0 ? [{ x: -lim * 0.62, y: 0.36, t: `If H₀ is true, t follows this curve (df = ${df})`, c: K.main, b: 1, s: 11.5 }] : [],
            over: (fr) => (k >= 5 ? V.tx(fr.x(lim * 0.52), fr.T + 70, rej ? "reject H₀" : "fail to reject H₀", { b: 1, s: 14, c: rej ? K.bad : K.ok }) : ""),
          });
        },
      };
    },
  });
})();
