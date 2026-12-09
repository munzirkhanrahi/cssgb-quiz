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

  /* ---------- the correlation coefficient r, and the t test of r ---------- */
  const n = T.n, st = G.st, sum = (a) => a.reduce((s, v) => s + v, 0);
  const CC = [
    { xn: "machine speed (parts per minute)", yn: "defects per 1,000", sign: 1 },
    { xn: "training hours", yn: "errors per shift", sign: -1 },
    { xn: "ad spend ($ thousands)", yn: "units sold (hundreds)", sign: 1 },
    { xn: "curing time (hours)", yn: "residual moisture (%)", sign: -1 },
  ];
  const totalsOf = (x, y) => ({ sx: sum(x), sy: sum(y), sxy: sum(x.map((v, i) => v * y[i])), sxx: sum(x.map((v) => v * v)), syy: sum(y.map((v) => v * v)) });
  const ccalc = (p) => {
    const S = p.kind === "pairs" ? Object.assign({ n: p.x.length }, totalsOf(p.x, p.y)) : { n: p.n, sx: p.sx, sy: p.sy, sxy: p.sxy, sxx: p.sxx, syy: p.syy };
    const num = S.n * S.sxy - S.sx * S.sy, A = S.n * S.sxx - S.sx * S.sx, B = S.n * S.syy - S.sy * S.sy, AB = A * B, root = T.r(Math.sqrt(AB), 2), rx = num / Math.sqrt(AB), r = T.r(rx, 3);
    const df = S.n - 2, r2 = T.r(r * r, 4), one = T.r(1 - r2, 4), q = T.r(one / df, 5), sq = T.r(Math.sqrt(q), 4), t = T.r(r / sq, 2), tx = rx / Math.sqrt((1 - rx * rx) / df);
    const tc = +st.tinv(0.975, df).toFixed(3);
    return { S, num, A, B, AB, root, rx, r, rchain: T.r(num / root, 3), df, r2, one, q, sq, t, tx, tc, rej: Math.abs(t) > tc };
  };
  const CASK = { r: "the correlation coefficient r", t: "the test statistic t for H₀: ρ = 0", sig: "the conclusion of the two-sided test of H₀: ρ = 0 at α = 0.05" };
  const CCH = ["Reject H₀: r is significantly different from 0", "Fail to reject H₀: r is not significantly different from 0"];
  T.add({
    id: "corr", ch: 16, title: "The correlation coefficient r and its t test", pg: "pp. 279–285",
    skill: "Build r from the five totals (n, Σx, Σy, Σxy, Σx², Σy²), then test it with t on n − 2 degrees of freedom.",
    tab: "Tab the r formula (the computational form with nΣxy − ΣxΣy) and write “t test of r: df = n − 2” beside it.",
    ex: { kind: "sums", hb: true, ci: 0, n: 6, sx: 38, sy: 24, sxy: 217, sxx: 372, syy: 130, want: "sig" },
    gen: (R) => {
      const pool = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];
      // everything that shapes the mix is chosen once, before the search, so the loop below cannot favour the easier outcome
      const ci = R.int(0, 3), c = CC[ci], nn = R.pick([6, 7, 8]), want = R.pick(["r", "r", "r", "t", "sig", "sig"]), kind = R.pick(["pairs", "pairs", "pairs", "sums", "sums"]), target = R.pick([true, false]);
      const weak = want === "sig" && !target, strong = want === "sig" && target;
      for (;;) {
        const x = R.shuffle(pool).slice(0, nn).sort((a, b) => a - b), slope = R.pick(weak ? [0.5, 0.75, 1] : strong ? [1, 1.5, 2] : [0.5, 0.75, 1, 1.5, 2]), noise = R.pick(weak ? [3, 4, 5, 6] : strong ? [1, 2] : [1, 2, 3, 4]);
        const base = c.sign > 0 ? R.int(2, 5) : Math.round(slope * Math.max(...x)) + R.int(3, 6), y = x.map((v) => Math.max(1, Math.round(base + c.sign * slope * v + R.int(-noise, noise))));
        const p = kind === "pairs" ? { kind, ci, want, x, y } : Object.assign({ kind, ci, want, n: nn }, totalsOf(x, y)), q = ccalc(p);
        if (!isFinite(q.rx) || new Set(y).size < 4 || Math.abs(q.rx) < 0.3 || Math.abs(q.rx) > 0.97 || Math.sign(q.rx) !== c.sign) continue;
        if (q.rchain !== q.r) continue; // dividing by the printed root must give the printed r
        if (want === "t" && (Math.abs(q.t) > 12 || Math.abs(q.t - q.tx) > 0.02 * Math.abs(q.t))) continue; // r rounded to three places must not move t by more than the tolerance
        if (want === "sig" && (q.rej !== target || Math.abs(Math.abs(q.t) - q.tc) < 0.6)) continue; // both verdicts occur, and neither is a close call
        return p;
      }
    },
    solve(p) {
      const q = ccalc(p), c = CC[p.ci], S = q.S, nn = S.n, pairs = p.kind === "pairs", want = p.want, f = (v) => n(v, 0), sg = (v) => n(v, 3), neg = q.r < 0;
      const rs = neg ? `(${n(q.r, 3)})` : n(q.r, 3);
      const steps = [];
      if (pairs) steps.push([`Add up x, y, the product xy and the squares x² and y² for every pair. Those totals are all the formula needs.`,
        `n = ${nn}<br>Σx = ${f(S.sx)} &nbsp; Σy = ${f(S.sy)}<br>Σxy = ${f(S.sxy)} &nbsp; Σx² = ${f(S.sxx)} &nbsp; Σy² = ${f(S.syy)}`,
        V.table({ head: ["x", "y", "xy", "x²", "y²"], rows: p.x.map((v, i) => [f(v), f(p.y[i]), f(v * p.y[i]), f(v * v), f(p.y[i] * p.y[i])]).concat([[`<b>Σx = ${f(S.sx)}</b>`, `<b>Σy = ${f(S.sy)}</b>`, `<b>Σxy = ${f(S.sxy)}</b>`, `<b>Σx² = ${f(S.sxx)}</b>`, `<b>Σy² = ${f(S.syy)}</b>`]]) })]);
      steps.push([`Build the three pieces under the formula. The top says how x and y move together. Each piece under the root is one variable's own spread: n times its sum of squares, less the square of its total.`,
        `nΣxy − ΣxΣy = ${nn} × ${f(S.sxy)} − ${f(S.sx)} × ${f(S.sy)} = ${f(nn * S.sxy)} − ${f(S.sx * S.sy)} = ${f(q.num)}<br>nΣx² − (Σx)² = ${nn} × ${f(S.sxx)} − ${f(S.sx)}² = ${f(nn * S.sxx)} − ${f(S.sx * S.sx)} = ${f(q.A)}<br>nΣy² − (Σy)² = ${nn} × ${f(S.syy)} − ${f(S.sy)}² = ${f(nn * S.syy)} − ${f(S.sy * S.sy)} = ${f(q.B)}`]);
      steps.push([`Divide the top by the square root of the two spreads multiplied together. The answer is always between −1 and +1, and its sign is the sign of the top.`,
        `r = ${f(q.num)} ÷ √(${f(q.A)} × ${f(q.B)}) = ${f(q.num)} ÷ √${f(q.AB)} = ${f(q.num)} ÷ ${n(q.root, 2)} = ${sg(q.r)}`]);
      if (want !== "r") steps.push([`Test H₀: ρ = 0, no linear relationship in the population. The test statistic is t = r ÷ √[(1 − r²) ÷ (n − 2)], with n − 2 degrees of freedom.`,
        `r² = ${rs}² = ${n(q.r2, 4)}<br>(1 − r²) ÷ (n − 2) = (1 − ${n(q.r2, 4)}) ÷ ${q.df} = ${n(q.one, 4)} ÷ ${q.df} = ${n(q.q, 5)}<br>t = r ÷ √${n(q.q, 5)} = ${n(q.r, 3)} ÷ ${n(q.sq, 4)} = ${n(q.t, 2)}`]);
      if (want === "sig") steps.push([`Compare |t| with the critical value in the t table: two-sided, α = 0.05 (0.025 in each tail), degrees of freedom n − 2. If |t| is beyond it, reject H₀.`,
        `df = n − 2 = ${nn} − 2 = ${q.df}<br>critical t = ${n(q.tc, 3)}<br>|t| = ${n(Math.abs(q.t), 2)} ${q.rej ? "&gt;" : "&lt;"} ${n(q.tc, 3)} → ${q.rej ? "reject" : "fail to reject"} H₀`]);
      const iR = pairs ? 3 : 2, iT = iR + 1, iS = iR + 2, last = steps.length, ans = want === "r" ? q.r : want === "t" ? q.t : q.rej ? 0 : 1;
      const rcrit = q.tc / Math.sqrt(q.tc * q.tc + q.df);
      const totalsTable = V.table({ head: ["n", "Σx", "Σy", "Σxy", "Σx²", "Σy²"], rows: [[String(nn), f(S.sx), f(S.sy), f(S.sxy), f(S.sxx), f(S.syy)]] });
      return {
        p, chk: { n: nn, sx: S.sx, sy: S.sy, sxy: S.sxy, sxx: S.sxx, syy: S.syy, num: q.num, A: q.A, B: q.B, root: q.root, r: q.r, rx: q.rx, df: q.df, r2: q.r2, q: q.q, sq: q.sq, t: q.t, tx: q.tx, tc: q.tc, rej: q.rej }, ans, dp: want === "t" ? 2 : 3, tol: want === "r" ? Math.max(0.002, 0.004 * Math.abs(q.r)) : Math.max(0.05, 0.025 * Math.abs(q.t)),
        choices: want === "sig" ? CCH : undefined,
        story: pairs
          ? `<p>A team recorded ${c.yn} at ${nn} levels of ${c.xn}.</p>${V.table({ head: [c.xn].concat(p.x.map((v) => f(v))), rows: [[c.yn].concat(p.y.map((v) => f(v)))] })}`
          : p.hb ? `<p>The handbook's exercise (Table 16.6) has ${nn} pairs of data. Its totals:</p>${totalsTable}`
            : `<p>A study of ${c.yn} against ${c.xn} has ${nn} pairs of data. Its totals:</p>${totalsTable}`,
        ask: CASK[want], hint: want === "r" ? "Round to 3 decimals. r is always between −1 and +1." : want === "t" ? "Round to 2 decimals. Use r rounded to 3 decimals, with n − 2 degrees of freedom." : "Two-sided test, α = 0.05, H₀: ρ = 0. Choose the conclusion.", steps,
        note: `r = ${sg(q.r)}, r² = ${n(q.r2, 4)}${want !== "r" ? `, t = ${n(q.t, 2)} on ${q.df} df` : ""}.${p.hb ? " The handbook prints r = 0.972: the exact value is 0.972717 (the CORREL result), which rounds to 0.973. Its t = 8.27 comes from r = 0.972; with r unrounded t = 8.39, and with r = 0.973 it is 8.42. Rounding r moves t a little, never the decision. Its test is one-tailed (critical value 2.132 for df 4); a two-sided test at the same α uses 2.776, and both reject." : ""}`,
        trap: want === "r" ? `Under the root go the two spreads, nΣx² − (Σx)² and nΣy² − (Σy)², multiplied together and then square-rooted. Forgetting the root, or using Σx² alone, are the usual slips. Check the sign: the top is ${f(q.num)}, so r must be ${neg ? "negative" : "positive"}, and |r| can never exceed 1.`
          : want === "t" ? `The test of r uses n − 2 = ${q.df} degrees of freedom: a line has two estimated parameters. The handbook's step 4 (p. 284) says n − 1, but its own worked example uses n − 2. Keep r to three decimals: when r is near ±1 the small 1 − r² makes t sensitive to rounding.`
            : `Compare t, not r, with the t table. A small sample needs a large |r|: with ${nn} pairs the cutoff is about |r| = ${n(rcrit, 2)} (the critical t = ${n(q.tc, 3)} turned back into r). ${q.rej ? "Here r clears it." : "Here r, though it looks strong, does not."}`,
        draw(k) {
          if (want !== "r" && k >= iT) {
            const crit = want === "sig" && k >= iS, X = Math.max(4, Math.abs(q.t) + 1.2), tf = (x) => st.tpdf(x, q.df);
            return V.dens({
              x0: -X, x1: X, pdf: tf, H: 250, B: want === "sig" ? 52 : 34, xticks: [], xlab: `t curve, ${q.df} degrees of freedom`, label: "The t curve with the rejection regions and the observed t",
              shade: crit ? [{ a: q.tc, b: X, c: K.bad, op: 0.6 }, { a: -X, b: -q.tc, c: K.bad, op: 0.6 }] : [],
              marks: [{ x: q.t, label: `t = ${n(q.t, 2)}`, c: K.main, w: 2.4, row: 1 }].concat(crit ? [{ x: -q.tc, label: `−${n(q.tc, 3)}`, c: K.lim, a: "end" }, { x: q.tc, label: n(q.tc, 3), c: K.lim, a: "start" }] : []),
              over: (fr) => (crit ? V.tx(fr.W / 2, fr.B + 21, `|t| ${q.rej ? "&gt;" : "&lt;"} critical: ${q.rej ? "reject" : "fail to reject"} H₀`, { b: 1, c: q.rej ? K.bad : K.ink, s: 12.5 }) : ""),
            });
          }
          if (!pairs) {
            const X = (v) => 230 + 200 * v, show = k >= iR;
            let g = V.ln(X(-1), 80, X(1), 80, K.ink, 2);
            [-1, -0.5, 0, 0.5, 1].forEach((v) => { g += V.ln(X(v), 74, X(v), 86, K.ink, 1.6) + V.tx(X(v), 103, v === 0 ? "0" : n(v, v % 1 ? 1 : 0), { s: 12, t: 1 }); });
            g += V.tx(X(-1), 128, "negative", { a: "start", s: 12, t: 1 }) + V.tx(X(0), 128, "none", { s: 12, t: 1 }) + V.tx(X(1), 128, "positive", { a: "end", s: 12, t: 1 });
            if (show) g += `<path d="M${X(q.r)},76 l-7,-12 h14 z" fill="${K.main}"/>` + V.tx(Math.min(Math.max(X(q.r), 60), 400), 54, `r = ${sg(q.r)}`, { b: 1, c: K.main, s: 13.5 });
            return V.svg(460, 150, "The correlation scale from −1 to +1", g);
          }
          const mx = S.sx / nn, my = S.sy / nn, x1 = Math.max(...p.x) + 1, y1 = Math.max(...p.y) * 1.12, quad = k >= 2;
          const prod = p.x.map((v, i) => (nn * v - S.sx) * (nn * p.y[i] - S.sy)); // sign of (x − x̄)(y − ȳ), in whole numbers so a dot on a dashed line is exactly 0
          return V.scatter({
            pts: p.x.map((v, i) => [v, p.y[i]]), x0: 0, x1, y0: 0, y1, means: quad, xlab: c.xn, ylab: c.yn, xf: (v) => String(+v.toFixed(2)), yf: (v) => String(+v.toFixed(2)), H: 250, T: 40, label: `Scatter plot of ${c.yn} against ${c.xn}`,
            over: (f) => {
              let g = V.tx(f.L, 13, quad ? `filled dot: (x − x̄)(y − ȳ) &gt; 0 · hollow dot: &lt; 0${prod.includes(0) ? " · grey: 0" : ""}` : "Each dot is one pair (x, y).", { a: "start", s: 11.5, t: 1 });
              if (quad) {
                const X0 = f.x(mx), Y0 = f.y(my), box = (xa, ya, xb, yb, col) => `<rect x="${xa}" y="${ya}" width="${xb - xa}" height="${yb - ya}" fill="${col}" opacity="0.11"/>`;
                g += box(X0, f.T, f.R, Y0, K.ok) + box(f.L, Y0, X0, f.B, K.ok) + box(f.L, f.T, X0, Y0, K.bad) + box(X0, Y0, f.R, f.B, K.bad);
                p.x.forEach((v, i) => {
                  const cx = f.x(v).toFixed(1), cy = f.y(p.y[i]).toFixed(1);
                  g += prod[i] < 0 ? `<circle cx="${cx}" cy="${cy}" r="4.8" fill="var(--sheet)" stroke="${K.bad}" stroke-width="2.2"/>` : `<circle cx="${cx}" cy="${cy}" r="5.2" fill="${prod[i] > 0 ? K.ok : K.soft}" stroke="#fff" stroke-width="1.4"/>`;
                });
                g += V.tx(X0 + 4, f.T + 12, "x̄", { a: "start", s: 12, b: 1, h: 1 }) + V.tx(f.R - 4, Y0 - 5, "ȳ", { a: "end", s: 12, b: 1, h: 1 });
              }
              if (k >= iR) g += V.tx(neg ? f.R - 6 : f.L + 8, f.T + 22, `r = ${sg(q.r)}`, { a: neg ? "end" : "start", b: 1, c: K.main, s: 15, h: 1 });
              return g;
            },
          });
        },
      };
    },
  });
})();
