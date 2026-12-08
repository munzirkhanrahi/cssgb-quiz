/* Trainer families for Chapter 16: regression. See ex-ch15.js for the family format. */
(function () {
  "use strict";
  const T = G.tr, V = T.V, K = V.K;

  const CTX = [
    { xn: "Machine speed (parts/min)", yn: "Defects per 1,000", sign: 1, xs: [10, 20, 30, 40], dx: [5, 10] },
    { xn: "Training hours", yn: "Errors per shift", sign: -1, xs: [2, 4, 6, 8], dx: [1, 2] },
    { xn: "Ad spend ($ thousands)", yn: "Units sold (hundreds)", sign: 1, xs: [1, 2, 3, 5], dx: [1, 2] },
    { xn: "Curing time (hours)", yn: "Residual moisture (%)", sign: -1, xs: [2, 4, 6, 10], dx: [1, 2] },
  ];
  const t4 = (v) => String(+v.toFixed(4)).replace("-", "−"); // short decimals, no trailing zeros
  const ASK = { b1: "the slope b₁", b0: "the intercept b₀", pred: "the predicted y (ŷ)" };

  T.add({
    id: "regress", ch: 16, title: "Least-squares line: slope, intercept, prediction", pg: "pp. 286–292",
    skill: "Fit y = b₀ + b₁x by hand from five points: means, the two sums, the slope, the intercept, then predict.",
    tab: "Tab the regression formulas page. Keep r and r² (p. 279–285) on the next tab so you can find both quickly.",
    ex: { ci: 0, x: [10, 20, 30, 40, 50], y: [6, 9, 12, 16, 19], ask: "pred", xnew: 35 },
    gen: (R) => {
      for (;;) {
        const ci = R.int(0, CTX.length - 1), c = CTX[ci], dx = R.pick(c.dx), x1 = R.pick(c.xs), x = [0, 1, 2, 3, 4].map((i) => x1 + i * dx);
        const slope = (c.sign * R.pick([1.5, 2, 3, 4, 5])) / dx, a = R.int(8, 30) + (c.sign < 0 ? 14 : 0);
        const y = x.map((xi) => Math.round(a + slope * (xi - x1) + R.int(-2, 2)));
        const xbar = x[2], xnew = xbar + dx * R.pick([-2.5, -1.5, -0.5, 0.5, 1.5, 2.5]);
        if (new Set(y).size >= 4 && y.every((v) => v > 0)) return { ci, x, y, ask: R.pick(["b1", "b1", "b0", "pred", "pred"]), xnew };
      }
    },
    solve(p) {
      const c = CTX[p.ci], { x, y, xnew } = p, nn = x.length, sx = x.reduce((a, v) => a + v, 0), sy = y.reduce((a, v) => a + v, 0);
      const xbar = sx / nn, ybar = sy / nn, dxs = x.map((v) => v - xbar), dys = y.map((v) => v - ybar);
      const sxy = dxs.reduce((a, d, i) => a + d * dys[i], 0), sxx = dxs.reduce((a, d) => a + d * d, 0);
      const b1 = sxy / sxx, b0 = ybar - b1 * xbar, yhat = b0 + b1 * xnew, ans = p.ask === "b1" ? b1 : p.ask === "b0" ? b0 : yhat;
      const table = V.table({
        head: ["x", "y", "x − x̄", "y − ȳ", "(x − x̄)(y − ȳ)", "(x − x̄)²"],
        rows: x.map((v, i) => [t4(v), t4(y[i]), t4(dxs[i]), t4(dys[i]), t4(dxs[i] * dys[i]), t4(dxs[i] * dxs[i])]).concat([["Σ", t4(sy), "0", "0", `<b>${t4(sxy)}</b>`, `<b>${t4(sxx)}</b>`]]),
      });
      const steps = [
        [`Find the mean of each variable. The fitted line always passes through the point (x̄, ȳ).`, `x̄ = Σx ÷ n = ${t4(sx)} ÷ ${nn} = ${t4(xbar)}&nbsp;&nbsp; ȳ = Σy ÷ n = ${t4(sy)} ÷ ${nn} = ${t4(ybar)}`],
        [`Measure each point's distance from the means. Multiply the two distances for each point and add them up (S<sub>xy</sub>), and square the x distances and add them up (S<sub>xx</sub>).`, `S<sub>xy</sub> = ${t4(sxy)}&nbsp;&nbsp; S<sub>xx</sub> = ${t4(sxx)}`, table],
        [`The slope is the change in ${c.yn.toLowerCase()} for one more unit of ${c.xn.toLowerCase()}.`, `b₁ = S<sub>xy</sub> ÷ S<sub>xx</sub> = ${t4(sxy)} ÷ ${t4(sxx)} = ${t4(b1)}`],
      ];
      if (p.ask !== "b1") steps.push([`The intercept is where the line meets x = 0. Slide back from the means along the slope.`, `b₀ = ȳ − b₁x̄ = ${t4(ybar)} − ${t4(b1)} × ${t4(xbar)} = ${t4(b0)}`]);
      if (p.ask === "pred") steps.push([`Put the new x into the equation of the line.`, `ŷ = b₀ + b₁x = ${t4(b0)} + ${t4(b1)} × ${t4(xnew)} = ${t4(yhat)}`]);
      const x1 = Math.max(...x) + (x[1] - x[0]) * 0.8, ys = y.concat([b0, b0 + b1 * x1, yhat]), y0 = Math.min(0, ...ys), y1 = Math.max(...ys) * 1.1;
      const outside = xnew < x[0] || xnew > x[nn - 1];
      return {
        p, chk: { xbar, ybar, sxy, sxx, b1, b0, yhat }, ans, dp: 2,
        story: `<p>An engineer records ${c.yn.toLowerCase()} at five levels of ${c.xn.toLowerCase()}.</p>${V.table({ head: [c.xn].concat(x.map((v) => t4(v))), rows: [[c.yn].concat(y.map((v) => t4(v)))] })}`,
        ask: ASK[p.ask], hint: p.ask === "pred" ? `Predict at x = ${t4(xnew)}. Round to 2 decimals.` : "Round to 2 decimals.",
        steps,
        note: `ŷ = ${t4(b0)} + ${t4(b1)}x`,
        trap: p.ask === "pred" && outside ? `x = ${t4(xnew)} lies outside the data (${t4(x[0])} to ${t4(x[nn - 1])}). That is extrapolation: the line is only supported where you have data, so exam answers call it unreliable.`
          : `Slope and intercept are not interchangeable: b₁ is divided by S<sub>xx</sub> (the x distances), and b₀ comes last, from the means. A positive slope means positive correlation, but r and b₁ are different numbers (r has no units; b₁ has units of y per x).`,
        draw(k) {
          const dev = k >= 2 ? (f) => dxs.map((_, i) => V.ln(f.x(x[i]), f.y(y[i]), f.x(xbar), f.y(y[i]), K.lim, 1.3, "3 3") + V.ln(f.x(x[i]), f.y(y[i]), f.x(x[i]), f.y(ybar), K.lim, 1.3, "3 3")).join("") : null;
          return V.scatter({
            pts: x.map((v, i) => [v, y[i]]), x0: 0, x1, y0, y1, means: k >= 1, line: k >= 3 ? [b0, b1] : null, xlab: c.xn, ylab: c.yn,
            xf: (v) => String(+v.toFixed(2)), yf: (v) => String(+v.toFixed(2)), H: 270, label: `Scatter plot of ${c.yn.toLowerCase()} against ${c.xn.toLowerCase()}`,
            over: (f) => {
              let s = dev ? dev(f) : "";
              if (k >= 1) s += V.tx(f.x(xbar), f.T - 5, `x̄ = ${t4(xbar)}`, { b: 1, s: 11.5, h: 1 }) + V.tx(f.R - 2, f.y(ybar) - 5, `ȳ = ${t4(ybar)}`, { a: "end", b: 1, s: 11.5, h: 1 });
              const up = b1 > 0; // the line climbs for a positive slope, so labels go below it; for a negative slope, above
              if (p.ask !== "b1" && k >= 4) s += `<circle cx="${f.x(0)}" cy="${f.y(b0)}" r="6" fill="${K.bad}" stroke="#fff" stroke-width="1.5"/>` + V.tx(f.x(0) + 11, f.y(b0) + (up ? 20 : -10), `b₀ = ${t4(b0)}`, { a: "start", b: 1, c: K.bad, s: 12, h: 1 });
              if (p.ask === "pred" && k >= 5) s += V.ln(f.x(xnew), f.B, f.x(xnew), f.y(yhat), K.bad, 1.4, "4 3") + V.ln(f.x(0), f.y(yhat), f.x(xnew), f.y(yhat), K.bad, 1.4, "4 3") + `<circle cx="${f.x(xnew)}" cy="${f.y(yhat)}" r="6.5" fill="${K.bad}" stroke="#fff" stroke-width="1.5"/>` + V.tx(f.x(xnew) + (up ? -10 : 10), f.y(yhat) - 11, `ŷ = ${t4(yhat)}`, { a: up ? "end" : "start", b: 1, c: K.bad, s: 12, h: 1 });
              return s;
            },
          });
        },
      };
    },
  });
})();
