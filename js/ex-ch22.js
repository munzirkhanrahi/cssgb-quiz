/* Trainer families for Chapter 22: control charts. See ex-ch15.js for the family format. */
(function () {
  "use strict";
  const T = G.tr, V = T.V, K = V.K, n = T.n;

  const CTX = [
    { w: "fill volume of a bottle", u: "ml", M: [250, 330, 500], rbar: [3, 4, 6] },
    { w: "shaft diameter", u: "mm", M: [20, 25, 40], rbar: [0.06, 0.08, 0.12] },
    { w: "order cycle time", u: "min", M: [12, 15, 20], rbar: [1.5, 2, 3] },
    { w: "coating thickness", u: "µm", M: [50, 75, 120], rbar: [4, 6, 9] },
  ];
  const ASK = { xucl: "the upper control limit of the X̄ chart", xlcl: "the lower control limit of the X̄ chart", rucl: "the upper control limit of the R chart", rlcl: "the lower control limit of the R chart" };
  const SHORT = { xucl: "UCL (X̄ chart)", xlcl: "LCL (X̄ chart)", rucl: "UCL (R chart)", rlcl: "LCL (R chart)" };
  const K_ = 6; // subgroups
  // Means and limits are printed with one more decimal than the data, and each step uses the printed number.
  const decs = (c) => (c.rbar[0] < 0.5 ? 3 : 2);
  const limits = (nn, xb, rs, D) => {
    const r = (v) => Math.round(v * Math.pow(10, D) + 1e-9) / Math.pow(10, D);
    const k = G.SPC_K[nn], xx = r(xb.reduce((a, v) => a + v, 0) / xb.length), rb = r(rs.reduce((a, v) => a + v, 0) / rs.length);
    return { k, xx, rb, xu: r(xx + k.A2 * rb), xl: r(xx - k.A2 * rb), ru: r(k.D4 * rb), rl: r(k.D3 * rb) };
  };

  T.add({
    id: "xbarr", ch: 22, title: "X̄ and R chart control limits", pg: "pp. 403–417 and Appendix E",
    skill: "Grand mean, average range, the constants for your subgroup size, then the limits for either chart.",
    tab: "Tab Appendix E (the constants table) and mark A₂, D₃, D₄ for the subgroup sizes you expect.",
    ex: { ci: 0, nn: 5, xb: [499.4, 500.9, 501.2, 498.7, 500.3, 499.5], rs: [5.1, 6.4, 4.8, 7.0, 5.6, 6.2], want: "xucl" },
    gen: (R) => {
      for (let tries = 0; ; tries++) {
        const ci = R.int(0, CTX.length - 1), c = CTX[ci], nn = R.pick([3, 4, 4, 5, 5, 6, 7, 8]), M = R.pick(c.M), rbar = R.pick(c.rbar), d2 = G.SPC_K[nn].d2;
        const d = decs(c), sdx = rbar / d2 / Math.sqrt(nn);
        const xb = Array.from({ length: K_ }, () => +(M + R.norm(0, sdx)).toFixed(d)), rs = Array.from({ length: K_ }, () => +(rbar * (0.6 + 0.8 * R.f())).toFixed(d));
        const L = limits(nn, xb, rs, d + 1), inside = xb.every((v) => v < L.xu && v > L.xl) && rs.every((v) => v < L.ru && v > L.rl);
        if (inside || tries > 80) return { ci, nn, xb, rs, want: R.pick(["xucl", "xlcl", "rucl", "rlcl", "xucl", "rucl"]) };
      }
    },
    solve(p) {
      const c = CTX[p.ci], { nn, xb, rs, want } = p, isX = want[0] === "x", d = decs(c), D = d + 1, f = (v) => n(v, d), g = (v) => n(v, D);
      const L = limits(nn, xb, rs, D), kk = L.k, sx = xb.reduce((a, v) => a + v, 0), sr = rs.reduce((a, v) => a + v, 0);
      const ans = { xucl: L.xu, xlcl: L.xl, rucl: L.ru, rlcl: L.rl }[want];
      const table = V.table({ head: ["Subgroup"].concat(xb.map((_, i) => String(i + 1))), rows: [["X̄"].concat(xb.map(f)), ["R"].concat(rs.map(f))] });
      const stepGrand = [`The centre line of the X̄ chart is the grand mean: the average of the subgroup averages.`, `X̿ = ΣX̄ ÷ k = ${f(sx)} ÷ ${K_} = ${g(L.xx)}`];
      const stepRbar = [`${isX ? "The limits are built from how much the subgroups vary inside themselves, so you also need" : "The centre line of the R chart is"} the average range.`, `R̄ = ΣR ÷ k = ${f(sr)} ÷ ${K_} = ${g(L.rb)}`];
      const stepK = isX
        ? [`Look up the constant for the subgroup size in the table of control-chart constants. With n = ${nn} the multiplier that turns R̄ into three standard errors of the mean is A₂.`, `n = ${nn}: A₂ = ${n(kk.A2, 3)}`]
        : [`Look up the constants for subgroup size n = ${nn}. D₄ multiplies R̄ for the upper limit and D₃ for the lower limit.${kk.D3 === 0 ? " For n of 6 or fewer, D₃ is 0." : ""}`, `n = ${nn}: D₃ = ${n(kk.D3, 3)}, D₄ = ${n(kk.D4, 3)}`];
      const stepLim = isX
        ? [`The limits sit A₂R̄ above and below the centre line.`, `UCL = X̿ + A₂R̄ = ${g(L.xx)} + ${n(kk.A2, 3)} × ${g(L.rb)} = ${g(L.xu)}<br>LCL = X̿ − A₂R̄ = ${g(L.xx)} − ${n(kk.A2, 3)} × ${g(L.rb)} = ${g(L.xl)}`]
        : [`Multiply the average range by each constant.${kk.D3 === 0 ? " A lower limit of 0 means no point can fall below it: the R chart cannot signal a drop in variation for small subgroups." : ""}`, `UCL = D₄R̄ = ${n(kk.D4, 3)} × ${g(L.rb)} = ${g(L.ru)}<br>LCL = D₃R̄ = ${n(kk.D3, 3)} × ${g(L.rb)} = ${g(L.rl)}`];
      const steps = isX ? [stepGrand, stepRbar, stepK, stepLim] : [stepRbar, stepK, stepLim];
      const ys = isX ? xb : rs, hiL = isX ? L.xu : L.ru, loL = isX ? L.xl : Math.min(L.rl, 0), span = Math.max(hiL, ...ys) - Math.min(loL, ...ys);
      const y1 = Math.max(hiL, ...ys) + span * 0.12, y0 = isX ? Math.min(loL, ...ys) - span * 0.12 : 0;
      return {
        p, chk: { xx: L.xx, rb: L.rb, A2: kk.A2, D3: kk.D3, D4: kk.D4, xu: L.xu, xl: L.xl, ru: L.ru, rl: L.rl }, ans, dp: D, tol: 1.5 * Math.pow(10, -d),
        story: `<p>A ${c.w} (${c.u}) is sampled in subgroups of ${nn}. Here are the average and the range of the first ${K_} subgroups from a process that looks stable.</p>${table}`,
        ask: ASK[want], hint: `Round to ${D} decimals.`,
        steps, note: `X̿ ${g(L.xx)} · R̄ ${g(L.rb)} · ${isX ? `A₂ ${n(kk.A2, 3)}` : `D₃ ${n(kk.D3, 3)} · D₄ ${n(kk.D4, 3)}`}`,
        trap: isX ? `Use A₂ with R̄ on the X̄ chart; D₃ and D₄ belong to the R chart. Control limits come from the process data, specification limits from the customer. Never draw a spec limit on this chart or compare one to the other.`
          : `Constants come in sets: A₂ for the X̄ chart, D₃ and D₄ for the R chart (and A₃, B₃, B₄ for X̄–s charts). ${kk.D3 === 0 ? "D₃ = 0 for n ≤ 6, so the R chart has no lower limit; the answer 0 is correct, not a missing value." : "Check you took D₃, not D₄, for the lower limit."}`,
        draw(k) {
          const showCL = k >= 1, showLim = k >= steps.length;
          return V.chart({
            y: ys, y0, y1, cl: showCL ? (isX ? L.xx : L.rb) : undefined, ucl: showLim ? hiL : undefined, lcl: showLim ? (isX ? L.xl : L.rl) : undefined,
            fmt: g, yf: (v) => n(v, d), ylab: isX ? "Subgroup average X̄" : "Subgroup range R", label: `${isX ? "X̄" : "R"} chart of ${K_} subgroups${showLim ? " with control limits" : ""}`,
            over: (fr) => (k >= (isX ? 2 : 1) && !showLim ? V.tx(fr.L + 6, fr.T + 12, isX ? `R̄ = ${g(L.rb)}` : "", { a: "start", b: 1, c: K.main, s: 12 }) + (k >= (isX ? 3 : 2) ? V.tx(fr.L + 6, fr.T + 28, isX ? `A₂ = ${n(kk.A2, 3)}` : `D₃ = ${n(kk.D3, 3)}, D₄ = ${n(kk.D4, 3)}`, { a: "start", b: 1, c: K.lim, s: 12 }) : "") : ""),
          });
        },
      };
    },
  });
})();
