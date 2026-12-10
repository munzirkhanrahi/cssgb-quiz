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
  // The numbers found so far, on one line in the free band just above the x axis (the plotted points never reach it).
  const tagRow = (fr, parts) => (parts.length ? V.tx(fr.L + 6, fr.B - 7, parts.join("  ·  "), { a: "start", b: 1, c: K.lim, s: 12, h: 1 }) : "");
  // Means and limits are printed with one more decimal than the data, and each step uses the printed number.
  const decs = (c) => (c.rbar[0] < 0.5 ? 3 : 2);
  const limits = (nn, xb, rs, D) => {
    const r = (v) => Math.round(v * Math.pow(10, D) + 1e-9) / Math.pow(10, D);
    const k = G.SPC_K[nn], xx = r(xb.reduce((a, v) => a + v, 0) / xb.length), rb = r(rs.reduce((a, v) => a + v, 0) / rs.length);
    return { k, xx, rb, xu: r(xx + k.A2 * rb), xl: r(xx - k.A2 * rb), ru: r(k.D4 * rb), rl: r(k.D3 * rb) };
  };
  // Answers are accepted within 2.5 units of the last printed digit (the width the X̄–s and I–MR cards use): wide enough for the table constants and the rounded steps, too narrow for a wrong constant.
  const limTol = (D) => 2.5 * Math.pow(10, -D);

  T.add({
    id: "xbarr", ch: 22, title: "X̄ and R chart control limits", pg: "pp. 403–417 and Appendix E",
    skill: "Grand mean, average range, the constants for your subgroup size, then the limits for either chart.",
    tab: "Tab Appendix E (the constants table) and mark A₂, D₃, D₄ for the subgroup sizes you expect.",
    ex: { ci: 0, nn: 5, xb: [499.4, 500.9, 501.2, 498.7, 500.3, 499.5], rs: [5.1, 6.4, 4.8, 7.0, 5.6, 6.2], want: "xucl" },
    gen: (R) => {
      const want = R.pick(["xucl", "xlcl", "rucl", "rlcl", "xucl", "rucl"]);
      for (let tries = 0; ; tries++) {
        const ci = R.int(0, CTX.length - 1), c = CTX[ci], nn = R.pick([3, 4, 4, 5, 5, 6, 7, 8]), M = R.pick(c.M), rbar = R.pick(c.rbar), d2 = G.SPC_K[nn].d2;
        const d = decs(c), sdx = rbar / d2 / Math.sqrt(nn);
        const xb = Array.from({ length: K_ }, () => +(M + R.norm(0, sdx)).toFixed(d)), rs = Array.from({ length: K_ }, () => +(rbar * (0.6 + 0.8 * R.f())).toFixed(d));
        const L = limits(nn, xb, rs, d + 1), inside = xb.every((v) => v < L.xu && v > L.xl) && rs.every((v) => v < L.ru && v > L.rl);
        // The typical wrong answers must lie clearly outside the tolerance (twice its width, so rounded or unrounded steps cannot bring one inside): the first subgroup alone on the X̄ chart, the s-chart constant B₄ in place of D₄ on the R chart.
        const far = (v, right) => Math.abs(v - right) > 2 * limTol(d + 1);
        const clear = want === "xucl" ? far(xb[0] + L.k.A2 * rs[0], L.xu) : want === "xlcl" ? far(xb[0] - L.k.A2 * rs[0], L.xl) : want === "rucl" ? far(L.k.B4 * L.rb, L.ru) : true;
        if ((inside && clear) || tries > 80) return { ci, nn, xb, rs, want };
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
        p, chk: { xx: L.xx, rb: L.rb, A2: kk.A2, D3: kk.D3, D4: kk.D4, xu: L.xu, xl: L.xl, ru: L.ru, rl: L.rl }, ans, dp: D, tol: limTol(D),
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
            over: (fr) => (showLim ? "" : tagRow(fr, isX ? [].concat(k >= 2 ? [`R̄ = ${g(L.rb)}`] : [], k >= 3 ? [`A₂ = ${n(kk.A2, 3)}`] : []) : k >= 2 ? [`D₃ = ${n(kk.D3, 3)}, D₄ = ${n(kk.D4, 3)}`] : [])),
          });
        },
      };
    },
  });

  /* ---------- attribute charts (p, np, c, u): shared pieces ---------- */
  const tx = V.tx, ln = V.ln, rd = T.r;
  const sum = (a) => a.reduce((s, v) => s + v, 0);
  const tieSafe = (x, d) => { const v = Math.abs(x) * Math.pow(10, d); return Math.abs(v - Math.floor(v) - 0.5) > 1e-6; }; // a value that sits on a rounding tie would print ambiguously
  const cap1 = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const natN = (v, nb) => n(v, nb % 4 === 0 ? 0 : 1); // the 25% band around an average size that is a multiple of 10 needs at most one decimal
  const draw1 = (R, mean, sd) => Math.max(0, Math.round(mean + sd * Math.max(-1.6, Math.min(1.6, R.norm(0, 1))))); // a stable-looking count
  // Six sample sizes written as tenths of the average: they add to zero and exactly m of them lie 3 or 4 tenths away (more than 25%); the rest at most 2 tenths.
  const SIZE_FALLBACK = [[1, -1, 2, -2, 0, 0], [3, -1, -2, 0, 1, -1], [3, -3, 1, -1, 0, 0], [3, -3, 4, -2, -2, 0]];
  const tenths = (R, m) => {
    for (let t = 0; t < 400; t++) {
      const at = R.shuffle([0, 1, 2, 3, 4, 5]).slice(0, m), u = [];
      for (let i = 0; i < 5; i++) u.push(at.includes(i) ? R.pick([-4, -3, 3, 4]) : R.int(-2, 2));
      const last = -sum(u);
      if ((Math.abs(last) >= 3) === at.includes(5) && Math.abs(last) <= 4) return R.shuffle(u.concat([last]));
    }
    return SIZE_FALLBACK[m];
  };
  // The classic trap: averaging the six sample rates instead of pooling the counts. Keep only draws where that wrong answer lies clearly outside the tolerance.
  const meanTrapFar = (want, ns, xs, C, mid, lcl, tolD) => {
    if (want !== "pbar" && want !== "ubar" && want !== "ucl" && want !== "lcl") return true;
    const mf = sum(xs.map((x, i) => x / ns[i])) / xs.length, h = 3 * Math.sqrt((C.kind === "p" ? mf * (1 - mf) : mf) / C.nb);
    const wrong = want === "ucl" ? mf + h : want === "lcl" ? mf - h : mf, right = want === "ucl" ? C.ucl : want === "lcl" ? lcl : mid;
    const tol = want === "ucl" || want === "lcl" ? tolD[0] : Math.max(tolD[1], 0.005 * mid);
    return Math.abs(wrong - right) > 1.5 * tol;
  };
  const outside = (ns, nb) => ns.map((x, i) => i).filter((i) => 4 * ns[i] < 3 * nb || 4 * ns[i] > 5 * nb);
  const bandStep = (nb) => [`The handbook draws one set of limits from the average size n̄. AIAG recommends separate limits for any sample more than 25% above or below n̄. Work out the edges of that band.`,
    `Lower edge = 0.75 n̄ = 0.75 × ${nb} = ${natN(0.75 * nb, nb)}<br>Upper edge = 1.25 n̄ = 1.25 × ${nb} = ${natN(1.25 * nb, nb)}`];
  const countStep = (ns, out) => [`Count the samples whose size lies outside that band. Each is one that needs its own limits.`, `Outside the band: ${out.length ? out.map((i) => `sample ${i + 1} (${ns[i]})`).join(", ") : "none"}<br>Samples that need their own limits: ${out.length}`,
    V.table({ head: ["Sample"].concat(ns.map((_, i) => String(i + 1))), rows: [["n"].concat(ns.map(String)), ["In the band?"].concat(ns.map((_, i) => (out.includes(i) ? "NO" : "yes")))], hi: out.map((i) => [0, i + 1]).concat(out.map((i) => [1, i + 1])) })];

  // Control chart with the centre line and limits revealed step by step. The axis reaches below zero so a negative lower limit can be shown where it falls.
  const attrPic = (o) => {
    const top = Math.max(o.ucl, ...o.y) * 1.12, neg = o.raw < 0;
    return V.chart({
      y: o.y, y0: -0.3 * top, y1: top, yticks: G.nice(0, top, 4), cl: o.showCL ? o.cl : undefined, ucl: o.showLim ? o.ucl : undefined, lcl: o.showLim && !neg ? o.lcl : undefined,
      fmt: o.fmt, yf: (v) => G.sig(v, 3), ylab: o.ylab, xlab: "Sample", label: o.label, H: 250, RM: 92,
      over: (fr) => {
        let s = ln(fr.L, fr.y(0), fr.R, fr.y(0), K.soft, 1.3);
        if (o.showLim && neg) {
          const yy = Math.min(fr.B - 3, fr.y(o.raw)), above = yy - fr.y(0) > 20; // the label sits on whichever side of the dashed line has room
          s += `<rect x="${fr.L}" y="${fr.y(0)}" width="${fr.R - fr.L}" height="${fr.B - fr.y(0)}" fill="${K.bad}" opacity=".1"/>` + ln(fr.L, yy, fr.R, yy, K.bad, 1.5, "3 4")
            + tx(fr.L + 6, above ? yy - 5 : yy + 15, `${(o.rawFmt || o.fmt)(o.raw)} is below 0: no LCL`, { a: "start", b: 1, c: K.bad, s: 12, h: 1 });
        }
        const tg = o.tags || []; tg.forEach((t, i) => { s += tx(fr.L + 6, fr.B - 8 - (tg.length - 1 - i) * 16, t[0], { a: "start", b: 1, c: t[1], s: 12 }); }); // the empty band below zero holds the working tags
        return s;
      },
    });
  };
  // Sample sizes against the band within 25% of their average.
  const bandPic = (o) => V.chart({
    y: o.vals, y0: 0, y1: Math.max(o.hi, ...o.vals) * 1.12, cl: o.kk >= 1 ? o.nb : undefined, ucl: o.kk >= 2 ? o.hi : undefined, lcl: o.kk >= 2 ? o.lo : undefined,
    ulab: "+25%", llab: "−25%", clab: "n̄", lc: K.lim, flag: o.kk >= 3 ? o.out : [], fmt: (v) => (v === o.nb ? String(o.nb) : natN(v, o.nb)), yf: (v) => G.sig(v, 3), ylab: "Sample size n", xlab: "Sample", label: o.label, H: 250, RM: 92,
  });

  /* ---------- p and np charts ---------- */
  const PCTX = [
    { u: "invoices", bad: "with an error", per: "day" },
    { u: "labels", bad: "misprinted", per: "shift" },
    { u: "orders", bad: "shipped late", per: "day" },
    { u: "welds", bad: "failing inspection", per: "lot" },
    { u: "loan files", bad: "returned incomplete", per: "week" },
    { u: "calls", bad: "abandoned before an answer", per: "hour" },
  ];
  // Every printed number is the rounded value the step before it prints; a limit is the centre line plus or minus the printed 3 SE.
  const pCalc = (kind, ns, ds) => {
    const k = ds.length, sd = sum(ds);
    if (kind === "p") {
      const sn = sum(ns), nb = sn / k, pb = rd(sd / sn, 4), root = Math.sqrt((pb * (1 - pb)) / nb), se = rd(root, 4), m3 = rd(3 * se, 4), ucl = rd(pb + m3, 4), raw = rd(pb - m3, 4);
      return { kind, k, sd, sn, nb, pb, se, m3, ucl, raw, lcl: raw > 0 ? raw : null, safe: Number.isInteger(nb) && tieSafe(sd / sn, 4) && tieSafe(root, 4) };
    }
    const nn = ns[0], npb = rd(sd / k, 2), pb = rd(npb / nn, 4), root = Math.sqrt(npb * (1 - pb)), se = rd(root, 3), m3 = rd(3 * se, 3), uclx = npb + m3, rawx = npb - m3, raw = rd(rawx, 3);
    return { kind, k, sd, nn, npb, pb, se, m3, ucl: rd(uclx, 2), raw, lcl: raw > 0 ? rd(raw, 2) : null, safe: tieSafe(sd / k, 2) && tieSafe(npb / nn, 4) && tieSafe(root, 3) && tieSafe(uclx, 2) && tieSafe(rawx, 2) };
  };
  const PASK = {
    p: { pbar: "the centre line p̄ of the p chart", ucl: "the upper control limit of the p chart", lcl: "the lower control limit of the p chart", nolcl: "the lower control limit of the p chart", recalc: "how many of the six samples are more than 25% from n̄ and so need limits of their own" },
    np: { npbar: "the centre line np̄ of the np chart", ucl: "the upper control limit of the np chart", lcl: "the lower control limit of the np chart", nolcl: "the lower control limit of the np chart" },
  };

  T.add({
    id: "pchart", ch: 22, title: "p and np chart control limits", pg: "pp. 403–417",
    skill: "Centre line, standard error and limits of a p or np chart, the rule for a negative lower limit, and when a sample is too far from the average size.",
    tab: "Tab Appendix D (the control-limit formulas) and write “lower limit negative: no LCL” and “AIAG: n more than 25% from n̄ gets its own limits” beside the p chart.",
    ex: { kind: "p", ci: 0, ns: [220, 180, 240, 180, 200, 180], ds: [14, 10, 15, 11, 12, 9], want: "ucl", perm: [0, 1, 2] },
    gen: (R) => {
      const kind = R.pick(["p", "p", "np"]);
      const want = kind === "p" ? R.pick(["pbar", "ucl", "ucl", "lcl", "nolcl", "recalc", "recalc"]) : R.pick(["npbar", "ucl", "lcl", "nolcl"]);
      const neg = want === "nolcl" ? true : want === "lcl" ? false : R.f() < 0.35, m = want === "recalc" ? R.pick([0, 1, 1, 2, 2, 3]) : 0;
      for (;;) {
        const ci = R.int(0, PCTX.length - 1), nb = neg ? R.pick([50, 60, 80, 100, 120]) : R.pick([150, 200, 250, 300, 400, 500]), pt = neg ? R.pick([0.02, 0.03, 0.04, 0.05, 0.06]) : R.pick([0.04, 0.05, 0.06, 0.08, 0.1, 0.12]);
        const ns = kind === "p" ? tenths(R, m).map((u) => nb + (u * nb) / 10) : Array(6).fill(nb), ds = ns.map((x) => draw1(R, x * pt, Math.sqrt(x * pt * (1 - pt))));
        const C = pCalc(kind, ns, ds), fine = kind === "p" ? 0.0004 : 0.1, v = (d, i) => (kind === "p" ? d / ns[i] : d);
        if (C.safe && sum(ds) >= 12 && (neg ? C.raw < 0 : C.raw >= fine) && (want === "recalc" || ds.every((d, i) => v(d, i) < C.ucl && (C.lcl === null || v(d, i) > C.lcl))) && (kind !== "p" || meanTrapFar(want, ns, ds, C, C.pb, C.raw, [3e-4, 1.5e-4]))) {
          const p = { kind, ci, ds, want, perm: R.shuffle([0, 1, 2]) };
          if (kind === "p") p.ns = ns; else p.nn = nb;
          return p;
        }
      }
    },
    solve(p) {
      const c = PCTX[p.ci], isP = p.kind === "p", want = p.want, k = 6, ns = isP ? p.ns : Array(k).fill(p.nn), ds = p.ds, C = pCalc(p.kind, ns, ds);
      const fp = (v) => n(v, 4), fC = (v) => n(v, isP ? 4 : 2), fS = (v) => n(v, isP ? 4 : 3), fL = (v) => n(v, isP ? 4 : 2), kind = isP ? "p" : "np";
      const out = isP ? outside(ns, C.nb) : [], lo = isP ? 0.75 * C.nb : 0, hi = isP ? 1.25 * C.nb : 0;
      const table = V.table({ head: ["Sample"].concat(ds.map((_, i) => String(i + 1))), rows: (isP ? [["n"].concat(ns.map(String))] : []).concat([["Defective"].concat(ds.map(String))]) });
      const story = isP
        ? `<p>${cap1(c.u)} are checked in samples, one per ${c.per}, and the number ${c.bad} is counted. The sample size changes from ${c.per} to ${c.per}. The first six ${c.per}s of a process that looks stable:</p>${table}`
        : `<p>Every ${c.per}, exactly ${p.nn} ${c.u} are checked and the number ${c.bad} is counted. The first six ${c.per}s of a process that looks stable:</p>${table}`;
      const sP = [`The centre line is the overall fraction defective: all the defectives divided by all the units inspected. Averaging the six sample fractions would give a small sample as much weight as a large one.`, `p̄ = Σd ÷ Σn = ${C.sd} ÷ ${C.sn} = ${fp(C.pb)}`];
      const sN = [`The limits use the average sample size.`, `n̄ = Σn ÷ k = ${C.sn} ÷ ${k} = ${C.nb}`];
      const sSE = [`The standard error of a proportion is √(p̄(1 − p̄) ÷ n̄), and the limits sit three standard errors either side of the centre line.`, `SE = √(p̄(1 − p̄) ÷ n̄) = √(${fp(C.pb)} × ${fp(1 - C.pb)} ÷ ${C.nb}) = ${fp(C.se)}<br>3 SE = 3 × ${fp(C.se)} = ${fp(C.m3)}`];
      const tP = [`With the same sample size every time, the centre line is the average number defective per sample: add up the defectives and divide by the number of samples.`, `np̄ = Σd ÷ k = ${C.sd} ÷ ${k} = ${n(C.npb, 2)}`];
      const tF = [`The fraction defective, which sits inside the standard error, is the average count divided by the sample size.`, `p̄ = np̄ ÷ n = ${n(C.npb, 2)} ÷ ${C.nn} = ${fp(C.pb)}`];
      const tSE = [`A count of defectives has standard deviation √(np̄(1 − p̄)), and the limits sit three of them either side of the centre line. No n̄ appears: the counts already scale with n.`, `SE = √(np̄(1 − p̄)) = √(${n(C.npb, 2)} × ${fp(1 - C.pb)}) = ${n(C.se, 3)}<br>3 SE = 3 × ${n(C.se, 3)} = ${n(C.m3, 3)}`];
      const mid = isP ? fp(C.pb) : n(C.npb, 2), m3s = isP ? fp(C.m3) : n(C.m3, 3), sym = isP ? "p̄" : "np̄", rawS = isP ? fp(C.raw) : n(C.raw, 3);
      const lim = [`Add and subtract 3 SE. ${C.raw < 0 ? "The lower result is negative, and a count or fraction cannot be below 0, so there is no lower control limit." : "Both results are above zero, so both limits are drawn."}`,
        `UCL = ${sym} + 3 SE = ${mid} + ${m3s} = ${fL(C.ucl)}<br>LCL = ${sym} − 3 SE = ${mid} − ${m3s} = ${C.raw < 0 ? `${rawS} → no lower limit` : fL(C.lcl)}`];
      const steps = want === "recalc" ? [sN, bandStep(C.nb), countStep(ns, out)] : want === "pbar" ? [sP] : want === "npbar" ? [tP] : isP ? [sP, sN, sSE, lim] : [tP, tF, tSE, lim];
      const base = [`There is no lower control limit`, `LCL = ${rawS}`, `LCL = ${rawS.replace("−", "")}`], choices = want === "nolcl" ? p.perm.map((i) => base[i]) : undefined;
      const ans = want === "pbar" ? C.pb : want === "npbar" ? C.npb : want === "ucl" ? C.ucl : want === "lcl" ? C.lcl : want === "nolcl" ? p.perm.indexOf(0) : out.length;
      const trapP = {
        pbar: `p̄ is total defectives over total units inspected. Averaging the sample fractions is right only when every n is equal. Keep p̄ (a fraction) apart from np̄ (a count).`,
        lim: `The p chart uses n̄ in the limits; AIAG gives a sample more than 25% above or below n̄ its own limits. The np chart is a different formula: counts, and no n̄. A negative lower result means there is no LCL: not the negative number, and not its absolute value.`,
        recalc: `The 25% is measured on the sample size, above and below n̄. It changes the limits of those samples only; the centre line p̄ stays the same.`,
      };
      const trapN = { npbar: `np̄ is a count: total defectives divided by the number of samples. It is not a fraction and not Σd ÷ Σn.`, lim: `The np chart needs the same n every time and plots counts, so its limits are counts and n̄ never appears; p̄ is only inside the square root. A negative lower result means there is no LCL.` };
      const yv = isP ? ds.map((d, i) => d / ns[i]) : ds;
      return {
        p, chk: { sd: C.sd, sn: C.sn, nb: C.nb, npb: C.npb, pb: C.pb, se: C.se, m3: C.m3, ucl: C.ucl, raw: C.raw, out: out.length }, ans,
        dp: want === "recalc" ? 0 : want === "pbar" ? 4 : want === "npbar" ? 2 : isP ? 4 : 2, ...(want === "recalc" ? { tol: 0.5, unit: "samples" } : want === "ucl" || want === "lcl" ? { tol: isP ? 3e-4 : 2.5e-2 } : {}), choices,
        story, ask: PASK[kind][want], hint: want === "recalc" ? "Count whole samples." : want === "nolcl" ? "Work out both limits first; the lower one tells you what to do." : `Round to ${isP ? 4 : 2} decimals.`,
        steps, note: want === "recalc" ? `Band ${natN(lo, C.nb)}–${natN(hi, C.nb)} around n̄ = ${C.nb}: ${out.length === 0 ? "every sample is inside, so the common limits stand" : `${out.length} outside`}`
          : `${isP ? `p̄ ${fp(C.pb)} · n̄ ${C.nb}` : `np̄ ${n(C.npb, 2)} · p̄ ${fp(C.pb)}`} · 3 SE ${m3s}${C.raw < 0 ? " · lower result negative, so no LCL" : ""}`,
        trap: want === "recalc" ? trapP.recalc : isP ? (want === "pbar" ? trapP.pbar : trapP.lim) : (want === "npbar" ? trapN.npbar : trapN.lim),
        draw(kk) {
          if (want === "recalc") return bandPic({ vals: ns, nb: C.nb, lo, hi, out, kk, label: `Sample sizes against the 25% band around n̄` });
          const last = steps.length, limits = want !== "pbar" && want !== "npbar", tags = [];
          if (limits && !(kk >= last)) { if (isP && kk >= 2) tags.push([`n̄ = ${C.nb}`, K.main]); if (kk >= last - 1) tags.push([`3 SE = ${m3s}`, K.lim]); }
          return attrPic({ y: yv, cl: isP ? C.pb : C.npb, ucl: C.ucl, lcl: C.lcl, raw: C.raw, showCL: kk >= 1, showLim: limits && kk >= last, fmt: isP ? fp : (v) => n(v, 2), rawFmt: isP ? fp : (v) => n(v, 3), ylab: isP ? "Fraction defective p" : "Number defective", label: `${kind} chart of ${ds.length} samples${limits && kk >= last ? " with control limits" : ""}`, tags });
        },
      };
    },
  });

  /* ---------- c and u charts ---------- */
  const CCTX = [
    { unit: "circuit board", defect: "solder defects" },
    { unit: "50 m roll of fabric", defect: "flaws" },
    { unit: "laminate sheet", defect: "scratches" },
    { unit: "car door", defect: "paint blemishes" },
    { unit: "10-page report", defect: "typing errors" },
  ];
  const UCTX = [
    { many: "circuit boards", defect: "solder defects" },
    { many: "rolls of fabric", defect: "flaws" },
    { many: "forms", defect: "errors" },
    { many: "laminate sheets", defect: "scratches" },
    { many: "pages", defect: "typing errors" },
  ];
  const cCalc = (cs) => {
    const k = cs.length, sc = sum(cs), cb = rd(sc / k, 2), root = Math.sqrt(cb), se = rd(root, 3), m3 = rd(3 * se, 3), uclx = cb + m3, rawx = cb - m3, raw = rd(rawx, 3);
    return { kind: "c", k, sc, cb, se, m3, ucl: rd(uclx, 2), raw, lcl: raw > 0 ? rd(raw, 2) : null, safe: tieSafe(sc / k, 2) && tieSafe(root, 3) && tieSafe(uclx, 2) && tieSafe(rawx, 2) };
  };
  const uCalc = (ns, cs) => {
    const k = cs.length, sc = sum(cs), sn = sum(ns), nb = sn / k, ub = rd(sc / sn, 3), root = Math.sqrt(ub / nb), se = rd(root, 3), m3 = rd(3 * se, 3), ucl = rd(ub + m3, 3), raw = rd(ub - m3, 3);
    return { kind: "u", k, sc, sn, nb, ub, se, m3, ucl, raw, lcl: raw > 0 ? raw : null, safe: Number.isInteger(nb) && tieSafe(sc / sn, 3) && tieSafe(root, 3) };
  };
  const CASK = {
    c: { cbar: "the centre line c̄ of the c chart", ucl: "the upper control limit of the c chart", lcl: "the lower control limit of the c chart", nolcl: "the lower control limit of the c chart" },
    u: { ubar: "the centre line ū of the u chart", ucl: "the upper control limit of the u chart", lcl: "the lower control limit of the u chart", nolcl: "the lower control limit of the u chart", recalc: "how many of the six samples are more than 25% from n̄ and so need limits of their own" },
  };

  T.add({
    id: "cuchart", ch: 22, title: "c and u chart control limits", pg: "pp. 403–417",
    skill: "Centre line, standard error and limits of a c or u chart, how the area of opportunity decides between them, and the negative lower limit rule.",
    tab: "Tab Appendix D and write “c: same area every time; u: area changes” and “lower limit negative: no LCL” beside the c and u formulas.",
    ex: { kind: "c", ci: 0, cs: [7, 9, 5, 8, 11, 6], want: "ucl", perm: [0, 1, 2] },
    gen: (R) => {
      const kind = R.pick(["c", "c", "u"]);
      const want = kind === "c" ? R.pick(["cbar", "ucl", "ucl", "lcl", "nolcl"]) : R.pick(["ubar", "ucl", "ucl", "lcl", "nolcl", "recalc", "recalc"]);
      const neg = want === "nolcl" ? true : want === "lcl" ? false : R.f() < 0.4, m = want === "recalc" ? R.pick([0, 1, 1, 2, 2, 3]) : 0;
      for (;;) {
        if (kind === "c") {
          const ci = R.int(0, CCTX.length - 1), lam = neg ? R.pick([3, 4, 5, 6, 7, 8]) : R.pick([12, 14, 16, 18, 20, 25, 30]);
          const cs = Array.from({ length: 6 }, () => draw1(R, lam, Math.sqrt(lam))), C = cCalc(cs);
          if (C.safe && sum(cs) >= 12 && (neg ? C.raw < 0 : C.raw >= 0.1) && cs.every((x) => x < C.ucl && (C.lcl === null || x > C.lcl))) return { kind, ci, cs, want, perm: R.shuffle([0, 1, 2]) };
        } else {
          const ci = R.int(0, UCTX.length - 1), nb = neg ? R.pick([10, 20, 30]) : R.pick([20, 30, 40, 50]), rate = neg ? R.pick([0.2, 0.3, 0.4, 0.5]) : R.pick([0.6, 0.8, 1, 1.5, 2]);
          const ns = tenths(R, m).map((u) => nb + (u * nb) / 10), cs = ns.map((x) => draw1(R, x * rate, Math.sqrt(x * rate))), C = uCalc(ns, cs);
          if (C.safe && sum(cs) >= 12 && (neg ? C.raw < 0 : C.raw >= 0.01) && (want === "recalc" || cs.every((x, i) => x / ns[i] < C.ucl && (C.lcl === null || x / ns[i] > C.lcl))) && meanTrapFar(want, ns, cs, C, C.ub, C.raw, [3e-3, 1.5e-3])) return { kind, ci, ns, cs, want, perm: R.shuffle([0, 1, 2]) };
        }
      }
    },
    solve(p) {
      const isC = p.kind === "c", want = p.want, k = 6, cs = p.cs, ns = isC ? null : p.ns, C = isC ? cCalc(cs) : uCalc(ns, cs), ctx = isC ? CCTX[p.ci] : UCTX[p.ci];
      const dpL = isC ? 2 : 3, fL = (v) => n(v, dpL), sym = isC ? "c̄" : "ū", mid = isC ? n(C.cb, 2) : n(C.ub, 3), m3s = n(C.m3, 3), rawS = n(C.raw, 3), kind = p.kind;
      const out = isC ? [] : outside(ns, C.nb), lo = isC ? 0 : 0.75 * C.nb, hi = isC ? 0 : 1.25 * C.nb;
      const table = V.table({ head: ["Sample"].concat(cs.map((_, i) => String(i + 1))), rows: (isC ? [] : [["n"].concat(ns.map(String))]).concat([["Defects"].concat(cs.map(String))]) });
      const story = isC
        ? `<p>Each sample is one ${ctx.unit}, the same size every time, and the number of ${ctx.defect} on it is counted. The first six samples of a process that looks stable:</p>${table}`
        : `<p>Each sample is a batch of ${ctx.many}, and the number of ${ctx.defect} in the batch is counted. The number of ${ctx.many} changes from sample to sample, so the area of opportunity changes. The first six samples of a process that looks stable:</p>${table}`;
      const cS1 = [`The centre line is the average number of defects per sample: add up the defects and divide by the number of samples.`, `c̄ = Σc ÷ k = ${C.sc} ÷ ${k} = ${mid}`];
      const cS2 = [`Defects counted on the same area every time follow a Poisson pattern, whose variance equals its mean. So the standard error is √c̄, and the limits sit three of them either side of the centre line.`, `SE = √c̄ = √${mid} = ${n(C.se, 3)}<br>3 SE = 3 × ${n(C.se, 3)} = ${m3s}`];
      const uS1 = [`The centre line is the average number of defects per unit: all the defects divided by all the units inspected.`, `ū = Σc ÷ Σn = ${C.sc} ÷ ${C.sn} = ${mid}`];
      const uS2 = [`The limits use the average number of units per sample.`, `n̄ = Σn ÷ k = ${C.sn} ÷ ${k} = ${C.nb}`];
      const uS3 = [`For defects per unit the standard error is √(ū ÷ n̄), and the limits sit three of them either side of the centre line.`, `SE = √(ū ÷ n̄) = √(${mid} ÷ ${C.nb}) = ${n(C.se, 3)}<br>3 SE = 3 × ${n(C.se, 3)} = ${m3s}`];
      const lim = [`Add and subtract 3 SE. ${C.raw < 0 ? "The lower result is negative, and a count of defects cannot be below 0, so there is no lower control limit." : "Both results are above zero, so both limits are drawn."}`,
        `UCL = ${sym} + 3 SE = ${mid} + ${m3s} = ${fL(C.ucl)}<br>LCL = ${sym} − 3 SE = ${mid} − ${m3s} = ${C.raw < 0 ? `${rawS} → no lower limit` : fL(C.lcl)}`];
      const steps = isC ? (want === "cbar" ? [cS1] : [cS1, cS2, lim]) : want === "ubar" ? [uS1] : want === "recalc" ? [uS2, bandStep(C.nb), countStep(ns, out)] : [uS1, uS2, uS3, lim];
      const base = [`There is no lower control limit`, `LCL = ${rawS}`, `LCL = ${rawS.replace("−", "")}`], choices = want === "nolcl" ? p.perm.map((i) => base[i]) : undefined;
      const ans = want === "cbar" ? C.cb : want === "ubar" ? C.ub : want === "ucl" ? C.ucl : want === "lcl" ? C.lcl : want === "nolcl" ? p.perm.indexOf(0) : out.length;
      const trap = want === "recalc" ? `The 25% is measured on the sample size, above and below n̄. It changes the limits of those samples only; the centre line ū stays the same.`
        : want === "cbar" ? `c̄ is the average number of defects per sample: a count, not a rate. c counts defects (one unit can have several); p and np count defective units.`
          : want === "ubar" ? `ū is total defects over total units inspected, not the average of the sample rates. The two agree only when every n is equal.`
            : isC ? `Use c only when every sample covers the same area of opportunity. The standard error is √c̄ and no n̄ appears. A negative lower result means no LCL: not the negative number, and not its absolute value.`
              : `Use u, not c, when the area of opportunity changes between samples; u limits use ū and n̄. AIAG gives a sample more than 25% from n̄ its own limits. A negative lower result means no LCL.`;
      const yv = isC ? cs : cs.map((x, i) => x / ns[i]), top = want === "cbar" || want === "ubar";
      return {
        p, chk: { sc: C.sc, sn: C.sn, nb: C.nb, cb: C.cb, ub: C.ub, se: C.se, m3: C.m3, ucl: C.ucl, raw: C.raw, out: out.length }, ans,
        dp: want === "recalc" ? 0 : dpL, ...(want === "recalc" ? { tol: 0.5, unit: "samples" } : want === "ucl" || want === "lcl" ? { tol: isC ? 2.5e-2 : 3e-3 } : {}), choices,
        story, ask: CASK[kind][want], hint: want === "recalc" ? "Count whole samples." : want === "nolcl" ? "Work out both limits first; the lower one tells you what to do." : `Round to ${dpL} decimals.`,
        steps, note: want === "recalc" ? `Band ${natN(lo, C.nb)}–${natN(hi, C.nb)} around n̄ = ${C.nb}: ${out.length === 0 ? "every sample is inside, so the common limits stand" : `${out.length} outside`}`
          : `${sym} ${mid}${isC ? "" : ` · n̄ ${C.nb}`} · 3 SE ${m3s}${C.raw < 0 ? " · lower result negative, so no LCL" : ""}`,
        trap,
        draw(kk) {
          if (want === "recalc") return bandPic({ vals: ns, nb: C.nb, lo, hi, out, kk, label: `Sample sizes against the 25% band around n̄` });
          const last = steps.length, tags = [];
          if (!top && !(kk >= last)) { if (!isC && kk >= 2) tags.push([`n̄ = ${C.nb}`, K.main]); if (kk >= last - 1) tags.push([`3 SE = ${m3s}`, K.lim]); }
          return attrPic({ y: yv, cl: isC ? C.cb : C.ub, ucl: C.ucl, lcl: C.lcl, raw: C.raw, showCL: kk >= 1, showLim: !top && kk >= last, fmt: fL, rawFmt: (v) => n(v, 3), ylab: isC ? "Defects per sample c" : "Defects per unit u", label: `${kind} chart of ${cs.length} samples${!top && kk >= last ? " with control limits" : ""}`, tags });
        },
      };
    },
  });

  /* ---------- individuals and moving range chart ---------- */
  const ICTX = [
    { w: "daily yield of a batch process", u: "%", M: [84, 88, 92], sd: [0.8, 1.2, 1.6], d: 1 },
    { w: "time to resolve a support ticket", u: "hours", M: [18, 24, 30], sd: [1.5, 2, 3], d: 1 },
    { w: "weight of one casting", u: "kg", M: [12, 15, 20], sd: [0.3, 0.4, 0.6], d: 1 },
    { w: "moisture of one batch of powder", u: "%", M: [2.4, 3.1, 4], sd: [0.12, 0.15, 0.2], d: 2 },
  ];
  // Limits use the printed X̄ and MR̄ and the constants 2.660 and 3.267 printed in the chapter; each limit is one expression rounded once.
  const imrCalc = (xs, d) => {
    const D = d + 1, k = xs.length, sx = rd(sum(xs), d), mr = xs.slice(1).map((v, i) => rd(Math.abs(v - xs[i]), d)), smr = rd(sum(mr), d);
    const xbx = sx / k, xb = rd(xbx, D), mrb = rd(smr / (k - 1), D), uclx = xb + 2.66 * mrb, lclx = xb - 2.66 * mrb, mrux = 3.267 * mrb;
    return { D, k, sx, mr, smr, xb, mrb, xu: rd(uclx, D), xl: rd(lclx, D), mru: rd(mrux, D), safe: smr > 0 && tieSafe(xbx, D) && tieSafe(uclx, D) && tieSafe(lclx, D) && tieSafe(mrux, D) };
  };
  const IASK = { xbar: "the centre line X̄ of the individuals chart", mrbar: "the average moving range MR̄", xucl: "the upper control limit of the individuals (X) chart", xlcl: "the lower control limit of the individuals (X) chart", mrucl: "the upper control limit of the moving-range chart" };

  T.add({
    id: "imr", ch: 22, title: "Individuals and moving range (I–MR) chart limits", pg: "pp. 403–417",
    skill: "Moving ranges from single readings, their average, and the limits for the individuals chart and the moving-range chart.",
    tab: "Tab Appendix D and write “X̄ ± 2.660 MR̄” and “MR chart: UCL = 3.267 MR̄” beside the I–MR chart. Divide ΣMR by k − 1.",
    ex: { ci: 2, xs: [12.4, 11.6, 12.9, 12.5, 13.1, 12.2], want: "xucl" },
    gen: (R) => {
      for (let tries = 0; ; tries++) {
        const ci = R.int(0, ICTX.length - 1), c = ICTX[ci], M = R.pick(c.M), sd = R.pick(c.sd);
        const xs = Array.from({ length: 6 }, () => +(M + sd * Math.max(-2.2, Math.min(2.2, R.norm(0, 1)))).toFixed(c.d)), C = imrCalc(xs, c.d);
        const inside = xs.every((v) => v < C.xu && v > C.xl) && C.mr.every((v) => v < C.mru);
        if (C.safe && inside) return { ci, xs, want: R.pick(["xbar", "mrbar", "xucl", "xucl", "xlcl", "mrucl"]) };
      }
    },
    solve(p) {
      const c = ICTX[p.ci], { xs, want } = p, d = c.d, C = imrCalc(xs, d), D = C.D, f = (v) => n(v, d), g = (v) => n(v, D), k = xs.length;
      const table = V.table({ head: ["Reading"].concat(xs.map((_, i) => String(i + 1))), rows: [["X"].concat(xs.map(f))] });
      const sMR = [`With one reading per sample there is no range inside a subgroup, so the range of two neighbouring readings stands in: the moving range, MR = |Xᵢ − Xᵢ₋₁|. Six readings give five moving ranges.`, `MR = ${C.mr.map(f).join(", ")}`,
        V.table({ head: ["Reading"].concat(xs.map((_, i) => String(i + 1))), rows: [["X"].concat(xs.map(f)), ["MR", "—"].concat(C.mr.map(f))], hi: C.mr.map((_, i) => [1, i + 2]) })];
      const sMRb = [`Average the moving ranges. There is one fewer moving range than readings, so divide by k − 1, not by k.`, `MR̄ = ΣMR ÷ (k − 1) = ${f(C.smr)} ÷ ${k - 1} = ${g(C.mrb)}`];
      const sX = [`The centre line of the individuals chart is the average of all the readings.`, `X̄ = ΣX ÷ k = ${f(C.sx)} ÷ ${k} = ${g(C.xb)}`];
      const sXL = [`For individual readings the limits sit 2.660 MR̄ either side of X̄ (the constant for moving ranges of two readings).`, `UCL = X̄ + 2.660 MR̄ = ${g(C.xb)} + 2.660 × ${g(C.mrb)} = ${g(C.xu)}<br>LCL = X̄ − 2.660 MR̄ = ${g(C.xb)} − 2.660 × ${g(C.mrb)} = ${g(C.xl)}`];
      const sML = [`The moving-range chart has an upper limit of 3.267 MR̄ (the D₄ for n = 2) and no lower limit, because D₃ = 0 for n = 2.`, `UCL = 3.267 MR̄ = 3.267 × ${g(C.mrb)} = ${g(C.mru)}<br>LCL = D₃MR̄ = 0 × ${g(C.mrb)} = 0`];
      const steps = want === "xbar" ? [sX] : want === "mrbar" ? [sMR, sMRb] : want === "mrucl" ? [sMR, sMRb, sML] : [sMR, sMRb, sX, sXL];
      const ans = { xbar: C.xb, mrbar: C.mrb, xucl: C.xu, xlcl: C.xl, mrucl: C.mru }[want];
      const trap = {
        xbar: `X̄ is the average of all k readings; MR̄ divides by k − 1. Keep the two counts apart.`,
        mrbar: `There is one fewer moving range than readings: divide ΣMR by k − 1. Dividing by k understates MR̄.`,
        xucl: `Use 2.660 × MR̄ for individual readings. Not A₂ (that is for subgroup averages with R̄), and not three times the standard deviation of all the readings, which would mix in slow drift.`,
        mrucl: `The MR chart has an upper limit only: 3.267 MR̄, and D₃ = 0 for n = 2. Do not use 2.660 on the MR chart.`,
      };
      trap.xlcl = trap.xucl;
      return {
        p, chk: { sx: C.sx, smr: C.smr, xb: C.xb, mrb: C.mrb, xu: C.xu, xl: C.xl, mru: C.mru }, ans, dp: D, tol: 2.5 * Math.pow(10, -D),
        story: `<p>One ${c.w} (${c.u}) is measured each time, so there are no subgroups. Here are the first ${k} readings of a process that looks stable.</p>${table}`,
        ask: IASK[want], hint: `Round to ${D} decimals.`,
        steps, note: `X̄ ${g(C.xb)} · MR̄ ${g(C.mrb)}${want === "mrucl" ? ` · 3.267 × MR̄ ${g(C.mru)}` : ""}`, trap: trap[want],
        draw(kk) {
          const n_ = steps.length, mrFirst = want !== "xbar", xLim = want === "xucl" || want === "xlcl", showXcl = want === "xbar" ? kk >= 1 : xLim && kk >= 3, showXlim = xLim && kk >= 4;
          const lo = Math.min(C.xl, ...xs), hi = Math.max(C.xu, ...xs), sp = hi - lo;
          let s = V.chart({ y: xs, y0: lo - 0.12 * sp, y1: hi + 0.12 * sp, cl: showXcl ? C.xb : undefined, ucl: showXlim ? C.xu : undefined, lcl: showXlim ? C.xl : undefined, fmt: g, yf: (v) => G.sig(v, 4), ylab: "Reading X", xlab: "Reading number", label: `Individuals chart of ${k} readings${showXlim ? " with control limits" : ""}`, H: 200, RM: 90 });
          if (mrFirst && kk >= 1) {
            const top = Math.max(C.mru, ...C.mr) * 1.12;
            s += V.chart({ y: C.mr, first: 2, y0: 0, y1: top, cl: kk >= 2 ? C.mrb : undefined, ucl: want === "mrucl" && kk >= n_ ? C.mru : undefined, fmt: g, yf: (v) => G.sig(v, 3), ylab: "Moving range MR", xlab: "Reading number", label: `Moving-range chart${want === "mrucl" && kk >= n_ ? " with its upper limit" : ""}`, H: 200, RM: 90 });
          }
          return s;
        },
      };
    },
  });

  /* ---------- X̄ and s chart ---------- */
  const sLimits = (nn, xb, ss, D) => {
    const r = (v) => Math.round(v * Math.pow(10, D) + 1e-9) / Math.pow(10, D);
    const k = G.SPC_K[nn], xx = r(sum(xb) / xb.length), sb = r(sum(ss) / ss.length);
    return { k, xx, sb, xu: r(xx + k.A3 * sb), xl: r(xx - k.A3 * sb), su: r(k.B4 * sb), sl: r(k.B3 * sb) };
  };
  const SASK = { xucl: "the upper control limit of the X̄ chart", xlcl: "the lower control limit of the X̄ chart", sucl: "the upper control limit of the s chart", slcl: "the lower control limit of the s chart" };

  T.add({
    id: "xbars", ch: 22, title: "X̄ and s chart control limits", pg: "pp. 403–417 and Appendix E",
    skill: "Grand mean, average standard deviation, the constants A₃, B₃ and B₄ for your subgroup size, then the limits for either chart.",
    tab: "Tab Appendix E (the constants table) and mark A₃, B₃, B₄ for the subgroup sizes you expect.",
    ex: { ci: 1, nn: 8, xb: [25.012, 24.995, 25.004, 24.989, 25.008, 25.001], ss: [0.031, 0.027, 0.034, 0.025, 0.029, 0.030], want: "xucl" },
    gen: (R) => {
      const nn = R.pick([4, 5, 5, 6, 7, 8, 9, 10]), want = R.pick(["xucl", "xlcl", "sucl", "slcl", "xucl", "sucl"]);
      for (let tries = 0; ; tries++) {
        const ci = R.int(0, CTX.length - 1), c = CTX[ci], M = R.pick(c.M), sbar = R.pick(c.rbar) / G.SPC_K[nn].d2, d = decs(c), sdx = sbar / Math.sqrt(nn);
        if (want === "slcl" && nn === 6 && d === 3) continue; // B₃ × s̄ would be too small to read at four decimals
        const xb = Array.from({ length: K_ }, () => +(M + R.norm(0, sdx)).toFixed(d)), ss = Array.from({ length: K_ }, () => +(sbar * (0.7 + 0.6 * R.f())).toFixed(d));
        const L = sLimits(nn, xb, ss, d + 1), inside = xb.every((v) => v < L.xu && v > L.xl) && ss.every((v) => v < L.su && v > L.sl) && ss.every((v) => v > 0);
        if (inside || tries > 80) return { ci, nn, xb, ss, want };
      }
    },
    solve(p) {
      const c = CTX[p.ci], { nn, xb, ss, want } = p, isX = want[0] === "x", d = decs(c), D = d + 1, f = (v) => n(v, d), g = (v) => n(v, D);
      const L = sLimits(nn, xb, ss, D), kk = L.k, sx = sum(xb), sS = sum(ss), ans = { xucl: L.xu, xlcl: L.xl, sucl: L.su, slcl: L.sl }[want];
      const table = V.table({ head: ["Subgroup"].concat(xb.map((_, i) => String(i + 1))), rows: [["X̄"].concat(xb.map(f)), ["s"].concat(ss.map(f))] });
      const stepGrand = [`The centre line of the X̄ chart is the grand mean: the average of the subgroup averages.`, `X̿ = ΣX̄ ÷ k = ${f(sx)} ÷ ${K_} = ${g(L.xx)}`];
      const stepSbar = [`${isX ? "The limits are built from how much the subgroups vary inside themselves, so you also need" : "The centre line of the s chart is"} the average standard deviation.`, `s̄ = Σs ÷ k = ${f(sS)} ÷ ${K_} = ${g(L.sb)}`];
      const stepK = isX
        ? [`Look up the constant for your subgroup size in the table of control-chart constants. On an X̄–s chart the multiplier that turns s̄ into three standard errors of the mean is A₃.`, `n = ${nn}: A₃ = ${n(kk.A3, 3)}`]
        : [`Look up the constants for your subgroup size. B₄ multiplies s̄ for the upper limit and B₃ for the lower limit.${kk.B3 === 0 ? " For small subgroups (n of 5 or fewer), B₃ is 0." : ""}`, `n = ${nn}: B₃ = ${n(kk.B3, 3)}, B₄ = ${n(kk.B4, 3)}`];
      const stepLim = isX
        ? [`The limits sit A₃s̄ above and below the centre line.`, `UCL = X̿ + A₃s̄ = ${g(L.xx)} + ${n(kk.A3, 3)} × ${g(L.sb)} = ${g(L.xu)}<br>LCL = X̿ − A₃s̄ = ${g(L.xx)} − ${n(kk.A3, 3)} × ${g(L.sb)} = ${g(L.xl)}`]
        : [`Multiply the average standard deviation by each constant.${kk.B3 === 0 ? " A lower limit of 0 means no point can fall below it: for small subgroups the s chart cannot signal a drop in variation." : ""}`, `UCL = B₄s̄ = ${n(kk.B4, 3)} × ${g(L.sb)} = ${g(L.su)}<br>LCL = B₃s̄ = ${n(kk.B3, 3)} × ${g(L.sb)} = ${g(L.sl)}`];
      const steps = isX ? [stepGrand, stepSbar, stepK, stepLim] : [stepSbar, stepK, stepLim];
      const ys = isX ? xb : ss, hiL = isX ? L.xu : L.su, loL = isX ? L.xl : Math.min(L.sl, 0), span = Math.max(hiL, ...ys) - Math.min(loL, ...ys);
      const y1 = Math.max(hiL, ...ys) + span * 0.12, y0 = isX ? Math.min(loL, ...ys) - span * 0.12 : 0;
      return {
        p, chk: { xx: L.xx, sb: L.sb, A3: kk.A3, B3: kk.B3, B4: kk.B4, xu: L.xu, xl: L.xl, su: L.su, sl: L.sl }, ans, dp: D, tol: 2.5 * Math.pow(10, -D),
        story: `<p>A ${c.w} (${c.u}) is sampled in subgroups of ${nn}. Here are the average and the standard deviation of the first ${K_} subgroups from a process that looks stable.</p>${table}`,
        ask: SASK[want], hint: `Round to ${D} decimals.`,
        steps, note: isX ? `X̿ ${g(L.xx)} · s̄ ${g(L.sb)} · A₃ ${n(kk.A3, 3)}` : `s̄ ${g(L.sb)} · B₃ ${n(kk.B3, 3)} · B₄ ${n(kk.B4, 3)}`,
        trap: isX ? `A₃ goes with s̄ on the X̄–s chart; A₂ goes with R̄ on the X̄–R chart. The formulas look alike but the constants and the chart differ. Control limits come from the process data, never from the specification.`
          : `B₃ and B₄ are the s-chart constants; D₃ and D₄ belong to the R chart. ${kk.B3 === 0 ? "B₃ = 0 for n ≤ 5, so the lower limit is 0: no point can fall below it, and 0 is the answer, not a missing value." : "B₃ is 0 only up to n = 5 (D₃ is 0 up to n = 6), so read the right column; here the lower limit is above 0."}`,
        draw(k) {
          const showCL = k >= 1, showLim = k >= steps.length;
          return V.chart({
            y: ys, y0, y1, cl: showCL ? (isX ? L.xx : L.sb) : undefined, ucl: showLim ? hiL : undefined, lcl: showLim ? (isX ? L.xl : L.sl) : undefined,
            fmt: g, yf: (v) => n(v, d), ylab: isX ? "Subgroup average X̄" : "Subgroup standard deviation s", label: `${isX ? "X̄" : "s"} chart of ${K_} subgroups${showLim ? " with control limits" : ""}`,
            over: (fr) => (showLim ? "" : tagRow(fr, isX ? [].concat(k >= 2 ? [`s̄ = ${g(L.sb)}`] : [], k >= 3 ? [`A₃ = ${n(kk.A3, 3)}`] : []) : k >= 2 ? [`B₃ = ${n(kk.B3, 3)}, B₄ = ${n(kk.B4, 3)}`] : [])),
          });
        },
      };
    },
  });
})();
