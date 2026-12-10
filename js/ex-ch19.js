/* Trainer families for Chapter 19: design of experiments. See ex-ch15.js for the family format. */
(function () {
  "use strict";
  const T = G.tr, V = T.V, K = V.K, n = T.n, tx = V.tx, ln = V.ln;
  const AMBER = K.lim, GREEN = K.ok;
  const sum = (a) => a.reduce((s, v) => s + v, 0);
  const pw = (d) => Math.pow(10, d);
  const LET = ["A", "B", "C"];
  const sg = (i, j) => ((i >> j) & 1 ? 1 : -1); // sign of factor j (0 = A) in run i, standard order: A changes fastest
  const pm = (s) => (s > 0 ? "+" : "−");
  // Answers are exact to D decimals. From two decimals up, rounding the last digit still passes; with fewer the answer must be exact.
  const tolD = (D) => (D >= 2 ? 0.0505 : D === 1 ? 0.15 : 0.45);
  const idxOf = (t) => [...t].map((ch) => ch.charCodeAt(0) - 65);
  const colOf = (k, idx) => Array.from({ length: 1 << k }, (_, i) => idx.reduce((s, j) => s * sg(i, j), 1));
  // The runs split by a column of signs. Data are whole numbers of 10^-d, so every sum is an integer and the averages come out exact.
  const split = (Y, col) => { const P = [], M = []; col.forEach((s, i) => (s > 0 ? P : M).push(i)); return { P, M, sp: sum(P.map((i) => Y[i])), sm: sum(M.map((i) => Y[i])) }; };
  const withSign = (s) => (s[0] === "−" ? `(${s})` : s); // a negative number inside a sum or a difference

  // dd: the decimals the data may carry in a two-factor experiment (three-factor data are whole numbers). M: usual mean. E: size of a main effect. lim: range the responses stay inside.
  const CTX = [
    { w: "the surface finish of a machined part", r: "surface-finish score", u: "points", good: "lower is better", dd: [0], M: [8, 12], E: [2, 6], lim: [1, 20],
      f: [["feed rate", "0.01", "0.04", "in/rev"], ["spindle speed", "1300", "1800", "rev/min"], ["coolant temperature", "100", "140", "°F"]] },
    { w: "the yield of a chemical reaction", r: "yield", u: "%", eu: "% points", good: "higher is better", dd: [0, 1], M: [58, 80], E: [3, 12], lim: [30, 99],
      f: [["reaction temperature", "150", "180", "°C"], ["catalyst loading", "1", "2", "%"], ["stirring speed", "200", "400", "rpm"]] },
    { w: "the strength of a heat-sealed pack", r: "seal strength", u: "N", good: "higher is better", dd: [0, 1], M: [18, 30], E: [2, 8], lim: [5, 50],
      f: [["sealing temperature", "140", "170", "°C"], ["dwell time", "0.5", "1.0", "s"], ["jaw pressure", "2", "3", "bar"]] },
    { w: "customer satisfaction after a support call", r: "satisfaction score", u: "points", good: "higher is better", dd: [0], M: [62, 80], E: [3, 12], lim: [30, 99],
      f: [["call script", "old", "new", ""], ["agent training", "none", "2-day", ""], ["hold music", "off", "on", ""]] },
    { w: "the height of a baked cake", r: "cake height", u: "mm", good: "higher is better", dd: [0, 1], M: [44, 60], E: [2, 9], lim: [20, 90],
      f: [["oven temperature", "170", "190", "°C"], ["baking time", "30", "40", "min"], ["sugar", "80", "100", "g"]] },
    { w: "the time to build a software release", r: "build time", u: "min", good: "lower is better", dd: [0], M: [16, 30], E: [2, 9], lim: [4, 60],
      f: [["build cache", "off", "on", ""], ["parallel threads", "4", "8", ""], ["compression", "off", "on", ""]] },
  ];
  const lvl = (f) => `${f[1]} → ${f[2]}${f[3] ? " " + f[3] : ""}`;
  const fdesc = (c, j) => `${c.f[j][0]} (${lvl(c.f[j])})`;

  /* ---------- the runs as the corners of a square (two factors) or a cube (three) ---------- */
  // col: the sign of each run in the column being studied (null before the runs are split). term: the factor numbers in that column.
  // lines: [text, colour, bold] rows in the free band at the top; keys: one line per three factors under the picture.
  const cubePic = (o) => {
    const { k, vals, col, term, lines, keys } = o, N = 1 << k, r = k === 2 ? 21 : 19, H = k === 2 ? 270 : 334;
    const pos = (i) => (k === 2
      ? [sg(i, 0) > 0 ? 310 : 150, sg(i, 1) > 0 ? 120 : 208]
      : [118 + (sg(i, 0) > 0 ? 140 : 0) + (sg(i, 2) > 0 ? 70 : 0), (sg(i, 1) > 0 ? 146 : 246) - (sg(i, 2) > 0 ? 46 : 0)]);
    let s = "";
    if (col) {
      [[1, AMBER], [-1, GREEN]].forEach(([sn, c]) => {
        const ids = [...Array(N).keys()].filter((i) => col[i] === sn), P = ids.map(pos);
        if (term.length === 1 && k === 3) { // a main effect on the cube: one face against the opposite face
          const cx = sum(P.map((q) => q[0])) / 4, cy = sum(P.map((q) => q[1])) / 4;
          P.sort((a, b) => Math.atan2(a[1] - cy, a[0] - cx) - Math.atan2(b[1] - cy, b[0] - cx));
          s += `<polygon points="${P.map((q) => q.join(",")).join(" ")}" fill="${c}" opacity=".16"/>`;
        } else { // a side or a diagonal of the square, or an edge of the cube: a band from corner to corner
          const l = k === 3 ? [0, 1, 2].find((j) => !term.includes(j)) : -1;
          const pairs = k === 2 ? [[P[0], P[1]]] : ids.filter((i) => !((i >> l) & 1)).map((i) => [pos(i), pos(i | (1 << l))]);
          pairs.forEach(([a, b]) => { s += `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${c}" stroke-width="${2 * r + 8}" stroke-linecap="round" opacity=".18"/>`; });
        }
      });
    }
    if (k === 2) s += `<rect x="150" y="120" width="160" height="88" fill="none" stroke="var(--rule-strong)" stroke-width="2"/>`;
    else {
      s += `<rect x="188" y="100" width="140" height="100" fill="none" stroke="var(--rule-strong)" stroke-width="1.4" stroke-dasharray="5 4"/>`
        + [[118, 146, 188, 100], [258, 146, 328, 100], [118, 246, 188, 200], [258, 246, 328, 200]].map(([a, b, c, d]) => ln(a, b, c, d, "var(--rule-strong)", 1.4, "5 4")).join("")
        + `<rect x="118" y="146" width="140" height="100" fill="none" stroke="var(--rule-strong)" stroke-width="2"/>`;
    }
    for (let i = 0; i < N; i++) {
      const [x, y] = pos(i), c = col ? (col[i] > 0 ? AMBER : GREEN) : null;
      s += `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke="${c || "var(--rule-strong)"}" stroke-width="${c ? 3 : 1.8}"/>` + tx(x, y + (vals[i].length > 3 ? 4.5 : 5), vals[i], { b: 1, s: vals[i].length > 3 ? 12 : 14 })
        + (c ? tx(x - r + 1, y - r + 4, pm(col[i]), { a: "end", b: 1, c, s: 13, h: 1 }) : "");
    }
    // the sign of each factor along the edges
    if (k === 2) s += tx(150, 244, "A −", { t: 1, b: 1 }) + tx(310, 244, "A +", { t: 1, b: 1 }) + tx(116, 125, "B +", { a: "end", t: 1, b: 1 }) + tx(116, 213, "B −", { a: "end", t: 1, b: 1 });
    else {
      s += tx(118, 286, "A −", { t: 1, b: 1 }) + tx(258, 286, "A +", { t: 1, b: 1 }) + tx(86, 151, "B +", { a: "end", t: 1, b: 1 }) + tx(86, 251, "B −", { a: "end", t: 1, b: 1 })
        + tx(358, 105, "C +", { a: "start", t: 1, b: 1 }) + tx(284, 251, "C −", { a: "start", t: 1, b: 1 });
    }
    lines.forEach(([text, c, bold], i) => {
      const y = 17 + i * 19;
      s += c ? `<circle cx="20" cy="${y - 4}" r="5.5" fill="${c}"/>` + tx(32, y, text, { a: "start", s: 12.5, b: bold }) : tx(14, y, text, { a: "start", s: 12.5, b: bold });
    });
    keys.forEach((t, i) => { s += tx(14, H - 8 - (keys.length - 1 - i) * 15, t, { a: "start", t: 1, s: 11.5 }); });
    return V.svg(460, H, `${k === 2 ? "Square" : "Cube"} plot of the ${N} runs${col ? ", the + group and the − group marked" : ""}`, s);
  };
  const keyLines = (c, k) => { const a = LET.slice(0, k).map((l, j) => `${l} = ${c.f[j][0]}`); return k === 2 ? [a.join(" · ")] : [a.slice(0, 2).join(" · "), a[2]]; };

  /* ---------- main effects and interactions from the sign table ---------- */
  const EXPLAIN = { main: "main effect", inter: "interaction effect" };
  T.add({
    id: "doeeff", ch: 19, title: "Main effects and interactions from a two-level experiment", pg: "pp. 345–348, 352–356",
    skill: "Write the sign column, average the runs at + and at −, and subtract: a main effect, or an interaction from the product of two sign columns.",
    tab: "Tab the surface-finish example and write “effect = avg(+) − avg(−)” and the sign rule (same signs +, different signs −) in the margin.",
    ex: { ci: 0, k: 3, d: 0, want: "B", y: [9, 7, 7, 4, 8, 6, 2, 2] },
    gen: (R) => {
      const k = R.pick([2, 3]), terms = k === 2 ? ["A", "B", "AB"] : ["A", "B", "C", "AB", "AC", "BC"], want = R.pick(terms), masked = want.length === 1 && R.f() < 0.4;
      for (;;) {
        const ci = R.int(0, CTX.length - 1), c = CTX[ci], d = k === 2 ? R.pick(c.dd) : 0, D = d + (k === 2 ? 1 : 2), N = 1 << k, s = c.E[1];
        const mu = d ? R.dec(c.M[0], c.M[1], 1) : R.int(c.M[0], c.M[1]), e = {}, cols = terms.map((t) => colOf(k, idxOf(t)));
        terms.forEach((t) => { e[t] = R.pick([-1, 1]) * (t.length === 1 ? R.dec(c.E[0], c.E[1], 1) : R.dec(0.05 * s, 0.4 * s, 1)); });
        if (masked) { // a small main effect that sits beside a large interaction with the same factor
          e[want] = R.pick([-1, 1]) * R.dec(0.03 * s, 0.07 * s, 1);
          e[R.pick(terms.filter((t) => t.length === 2 && t.includes(want)))] = R.pick([-1, 1]) * R.dec(0.6 * s, 0.9 * s, 1);
        }
        const y = Array.from({ length: N }, (_, i) => +(mu + sum(terms.map((t, ti) => (e[t] / 2) * cols[ti][i])) + (d ? R.pick([-0.2, -0.1, 0, 0, 0.1, 0.2]) : R.pick([-1, 0, 0, 1]))).toFixed(d));
        if (!y.every((v) => v >= c.lim[0] && v <= c.lim[1])) continue;
        const Y = y.map((v) => Math.round(v * pw(d))), up = pw(D - d) / (N / 2), tolI = tolD(D) * pw(D), E = {};
        terms.forEach((t) => { const S = split(Y, colOf(k, idxOf(t))); E[t] = (S.sp - S.sm) * up; });
        let ok = Math.abs(E[want]) >= 4 * tolI;
        for (let a = 0; ok && a < terms.length; a++) for (let b = a + 1; b < terms.length; b++) if (Math.abs(Math.abs(E[terms[a]]) - Math.abs(E[terms[b]])) < 3 * tolI) ok = false; // every effect stands apart from every other
        if (!ok) continue;
        const S0 = split(Y, colOf(k, idxOf(want)));
        if ([S0.sp * up, S0.sm * up, (sum(Y) * pw(D - d)) / N].some((v) => Math.abs(E[want] - v) < 1.5 * tolI)) continue; // not mistakable for a group average or the grand mean
        if (masked) { const big = Math.max(...terms.filter((t) => t.length === 2 && t.includes(want)).map((t) => Math.abs(E[t]))); if (!(5 * Math.abs(E[want]) <= big && big >= 0.45 * s * pw(D))) continue; }
        return { ci, k, d, want, y };
      }
    },
    solve(p) {
      const c = CTX[p.ci], { k, d, want } = p, N = 1 << k, m = N / 2, D = d + (k === 2 ? 1 : 2), idx = idxOf(want), inter = want.length === 2, name = inter ? `${want[0]}×${want[1]}` : want;
      const up = pw(D - d) / m, Y = p.y.map((v) => Math.round(v * pw(d))), col = colOf(k, idx), S = split(Y, col), AP = S.sp * up, AM = S.sm * up, E = AP - AM;
      const g = (X) => n(X / pw(D), D), f = (i) => n(p.y[i], d), plusV = S.P.map(f), minusV = S.M.map(f), runs = (a) => a.map((i) => i + 1).join(", ");
      const terms = k === 2 ? ["A", "B", "AB"] : ["A", "B", "C", "AB", "AC", "BC"], Eall = {};
      terms.forEach((t) => { const q = split(Y, colOf(k, idxOf(t))); Eall[t] = (q.sp - q.sm) * up; });
      const rows = Array.from({ length: N }, (_, i) => [String(i + 1)].concat(Array.from({ length: k }, (__, j) => pm(sg(i, j))), [f(i)]));
      const table = V.table({ head: ["Run"].concat(LET.slice(0, k), ["Response"]), rows, cap: LET.slice(0, k).map((l, j) => `${l} = ${fdesc(c, j)}`).join("<br>") });
      const s1 = inter
        ? [`Multiply the two factor signs in each run to make the ${name} column: the same signs give +, different signs give −. Its + and − entries split the runs into a + group and a − group.`, "",
          V.table({ head: ["Run", LET[idx[0]], LET[idx[1]], name, "Response"], rows: Array.from({ length: N }, (_, i) => [String(i + 1), pm(sg(i, idx[0])), pm(sg(i, idx[1])), pm(col[i]), f(i)]), hi: S.P.map((i) => [i, 3]), hi2: S.M.map((i) => [i, 3]) })]
        : [`Sort the runs by the setting of ${c.f[idx[0]][0]}. The runs where its column shows + form the + group (set high); the runs showing − form the − group (set low).`, "",
          V.table({ head: ["Group", "Runs", "Responses"], rows: [["+ group", runs(S.P), plusV.join(", ")], ["− group", runs(S.M), minusV.join(", ")]], hi: [[0, 0], [0, 1], [0, 2]], hi2: [[1, 0], [1, 1], [1, 2]] })];
      const s2 = [`Average each group: add its responses and divide by the number of runs in the group. That is a mean, not a total.`, `ȳ(+) = (${plusV.join(" + ")}) ÷ ${m} = ${g(AP)}<br>ȳ(−) = (${minusV.join(" + ")}) ÷ ${m} = ${g(AM)}`];
      const s3 = [`Subtract the average of the − group from the average of the + group, in that order.`, `${name} effect = ȳ(+) − ȳ(−) = ${g(AP)} − ${g(AM)} = ${g(E)}`];
      const steps = [s1, s2, s3], ans = E / pw(D);
      const bigI = inter ? 0 : Math.max(...terms.filter((t) => t.length === 2 && t.includes(want)).map((t) => Math.abs(Eall[t]))), bigT = inter ? "" : terms.filter((t) => t.length === 2 && t.includes(want)).find((t) => Math.abs(Eall[t]) === bigI);
      const masked = !inter && bigI >= 2.5 * Math.abs(E);
      const trap = inter
        ? `Multiply the signs, not the responses: the new column only decides which runs count as + and which as −. From there it is the same recipe as a main effect: average at +, minus average at −. The interaction is not the product of the two main effects.`
        : `High minus low, and averages, not totals: each group has ${m} runs, so divide its total by ${m} before subtracting. A positive effect means the response is higher at the high setting, a negative one lower.${masked ? ` Notice how small the ${name} effect is beside the ${bigT[0]}×${bigT[1]} interaction (${g(Eall[bigT])}): a factor can look unimportant on its own and still matter through an interaction, so check the interactions before dropping it.` : ""}`;
      return {
        p, chk: { D, up, sp: S.sp, sm: S.sm, AP, AM, E, Eall }, ans, dp: D, tol: tolD(D), unit: c.eu || c.u,
        story: `<p>A team studies ${c.w} in a two-level experiment: each of ${k} factors is set low (−) or high (+), and every combination is run once. The response is the ${c.r} (${c.u}); ${c.good}.</p>${table}`,
        ask: inter ? `the ${name} interaction effect (${c.f[idx[0]][0]} × ${c.f[idx[1]][0]})` : `the main effect of ${c.f[idx[0]][0]} (factor ${want})`,
        hint: `Give the answer to ${D} decimal${D > 1 ? "s" : ""}; the averages come out exact.`,
        steps, note: `ȳ(+) ${g(AP)} · ȳ(−) ${g(AM)}`, trap,
        draw(kk) {
          const lines = [];
          if (kk >= 1) lines.push([`+ group${kk >= 2 ? `: average ${g(AP)}` : ""}`, AMBER], [`− group${kk >= 2 ? `: average ${g(AM)}` : ""}`, GREEN]);
          if (kk >= 3) lines.push([`${name} effect = ${g(AP)} − ${g(AM)} = ${g(E)}`, null, 1]);
          return cubePic({ k, vals: p.y.map((v) => n(v, d)), col: kk >= 1 ? col : null, term: idx, lines, keys: keyLines(c, k) });
        },
      };
    },
  });

  /* ---------- reading an interaction plot ---------- */
  const PASK = {
    slopeLo: "how much the mean changes when A goes from low to high with B held low",
    slopeHi: "how much the mean changes when A goes from low to high with B held high",
    mainA: "the main effect of A", int: "the A×B interaction effect", verdict: "which statement fits the plot of the four means",
  };
  const PCHOICES = ["No interaction: the lines are parallel", "An interaction: the lines are not parallel, but they do not cross", "A strong interaction: the lines cross, so the better setting of B depends on A"];
  // A and B at low or high: the four means as an interaction plot. v: { mm, pm, mp, pp } (first letter A, second B). Rises are drawn on the B-low (green) and B-high (amber) lines.
  const r1 = (v) => Math.round(v * 10) / 10;
  const plotPic = (o) => {
    const { v, d, lines: showLines, rises, result, xl, xlab } = o, all = [v.mm, v.pm, v.mp, v.pp], lo = Math.min(...all), hi = Math.max(...all), pad = (hi - lo) * 0.3 || 1;
    const f = G.frame({ W: 460, H: 296, L: 56, R: 26, T: 62, B: 74, x0: 0, x1: 1, y0: lo - pad, y1: hi + pad, xticks: [], yf: (x) => n(x, d), xlab, ylab: o.ylab, label: o.label, wide: false });
    const X = [f.x(0.14), f.x(0.86)], Y = f.y;
    let s = f.open + f.axes + tx(X[0], f.B + 17, "A low (−)", { t: 1, s: 12, b: 1 }) + tx(X[1], f.B + 17, "A high (+)", { t: 1, s: 12, b: 1 }) + tx(X[0], f.B + 33, xl[0], { t: 1, s: 12 }) + tx(X[1], f.B + 33, xl[1], { t: 1, s: 12 });
    const Ls = [{ c: AMBER, a: v.mp, b: v.pp, k: "hi" }, { c: GREEN, a: v.mm, b: v.pm, k: "lo" }];
    if (showLines) Ls.forEach((l) => { s += ln(X[0], Y(l.a), X[1], Y(l.b), l.c, 3); });
    [[0, "mp", "mm"], [1, "pp", "pm"]].forEach(([ci, hk, lk]) => { // the two means above each other in one column: the higher label goes above its point, the lower below
      const up = v[hk] >= v[lk];
      s += `<circle cx="${r1(X[ci])}" cy="${r1(Y(v[hk]))}" r="6" fill="${AMBER}"/><circle cx="${r1(X[ci])}" cy="${r1(Y(v[lk]))}" r="6" fill="${GREEN}"/>`
        + tx(X[ci], Y(v[hk]) + (up ? -11 : 21), n(v[hk], d), { b: 1, s: 12.5, h: 1 }) + tx(X[ci], Y(v[lk]) + (up ? 21 : -11), n(v[lk], d), { b: 1, s: 12.5, h: 1 });
    });
    // A rise label sits at the middle of its line: above it when it is the upper line there, below it otherwise. Lines that cross near the middle would crowd it, so each
    // label then moves to the stretch where its own line is the upper one (halfway to the crossing, or halfway from the crossing to the far end) and goes above the line.
    const midHi = (v.mp + v.pp) / 2, midLo = (v.mm + v.pm) / 2, g1 = Math.round((v.mp - v.mm) * pw(d)), g2 = Math.round((v.pp - v.pm) * pw(d)), tc = g1 * g2 < 0 ? g1 / (g1 - g2) : null; // whole numbers of 10^-d, so the position of the crossing is not at the mercy of rounding
    Ls.forEach((l) => {
      if (!rises[l.k]) return;
      let t = 0.5, above = l.k === "hi" ? midHi >= midLo : midLo > midHi;
      if (tc !== null && tc >= 0.3 && tc <= 0.7) { above = true; t = Math.min(0.8, Math.max(0.2, (l.k === "hi") === (g1 > 0) ? tc / 2 : (1 + tc) / 2)); } // kept clear of the value labels at the two ends
      const txt = `rise ${n(l.b - l.a, d)}`, hw = 4 + 3.9 * txt.length, steep = Math.abs((Y(l.b) - Y(l.a)) / (X[1] - X[0])) * hw; // the line climbs this far over half the label: lift the label clear of it
      s += tx(X[0] + t * (X[1] - X[0]), Y(l.a) + t * (Y(l.b) - Y(l.a)) + (above ? -Math.max(12, steep + 8) : Math.max(22, steep + 16)), txt, { b: 1, c: l.c, s: 12.5, h: 1 });
    });
    s += `<circle cx="20" cy="13" r="5.5" fill="${AMBER}"/>` + tx(32, 17, "B high (+)", { a: "start", s: 12.5, b: 1 }) + `<circle cx="150" cy="13" r="5.5" fill="${GREEN}"/>` + tx(162, 17, "B low (−)", { a: "start", s: 12.5, b: 1 });
    if (result) s += tx(14, 38, result, { a: "start", s: 12.5, b: 1 });
    return s + f.close;
  };

  T.add({
    id: "doeplot", ch: 19, title: "Reading an interaction plot", pg: "pp. 345–348, 352–356",
    skill: "Plot the four means, find how far each line rises from A low to A high, then use the two rises: their average and half their difference.",
    tab: "Tab the interaction plots and write “parallel lines: no interaction; lines that cross: the best setting of one factor depends on the other” beside them.",
    ex: { ci: 1, d: 1, want: "int", y: [62.4, 70.3, 69.8, 60.1] },
    gen: (R) => {
      const pat = R.pick([0, 1, 2]), want = R.pick(["slopeLo", "slopeHi", "mainA", "int", "int", "verdict", "verdict", "verdict"]);
      for (;;) {
        const ci = R.int(0, CTX.length - 1), c = CTX[ci], d = R.pick(c.dd), st = d ? 0.1 : 1, S = c.E[1], unit = pw(d);
        const grid = (a, b) => (d ? R.step(+a.toFixed(1), +b.toFixed(1), 0.1) : R.step(Math.ceil(a), Math.floor(b), 1)), mag = () => grid(0.2 * S, 0.9 * S), sgn = () => R.pick([-1, 1]);
        let rl, rh;
        if (pat === 0) { rl = rh = sgn() * mag(); } else if (pat === 1) { const a = mag(), b = +(a * R.pick([1.8, 2.2, 2.7])).toFixed(d), z = sgn(); rl = z * a; rh = z * b; if (R.f() < 0.5) [rl, rh] = [rh, rl]; } else { rl = sgn() * mag(); rh = R.f() < 0.5 ? -rl : sgn() * mag(); }
        const gap1 = sgn() * grid(0.15 * S, 0.9 * S), mm = d ? R.dec(c.M[0], c.M[1], 1) : R.int(c.M[0], c.M[1]);
        const y = [mm, +(mm + rl).toFixed(d), +(mm + gap1).toFixed(d), +(mm + gap1 + rh).toFixed(d)];
        if (!y.every((q) => q >= c.lim[0] && q <= c.lim[1])) continue;
        const Y = y.map((q) => Math.round(q * unit)), Rl = Y[1] - Y[0], Rh = Y[3] - Y[2], G1 = Y[2] - Y[0], G2 = Y[3] - Y[1], span = (Math.max(...Y) - Math.min(...Y)) || 1;
        const kind = Rl === Rh ? 0 : G1 * G2 < 0 ? 2 : 1; // equal rises: parallel; gap changes sign: the lines cross; otherwise not parallel
        if (kind !== pat || Math.min(Math.abs(G1), Math.abs(G2)) < 0.14 * span) continue; // the ends of the two lines stay clear of each other
        if (pat === 1 && Math.abs(Rh - Rl) < Math.max(2 * unit * st, 0.4 * Math.max(Math.abs(Rl), Math.abs(Rh)))) continue; // clearly unequal
        if (pat === 2 && Math.min(Math.abs(Rl), Math.abs(Rh)) < 0.1 * span) continue;
        const D = d + (want === "slopeLo" || want === "slopeHi" ? 0 : 1), tolI = tolD(D) * pw(D), ans = { slopeLo: Rl * pw(D - d), slopeHi: Rh * pw(D - d), mainA: (Rl + Rh) / 2 * pw(D - d), int: (Rh - Rl) / 2 * pw(D - d) }[want];
        if (want !== "verdict" && !(want === "int" && pat === 0) && Math.abs(ans) < 4 * tolI) continue;
        if (want !== "verdict") { // no typical wrong answer lands within 1.5 tolerances of the right one. Combinations of the two rises may equal it (equal rises, or a symmetric cross); a difference taken across the lines, or the effect of B, may not.
          const sc = pw(D - d), rise = (a, b) => (a === 1 && b === 0) || (a === 0 && b === 1) || (a === 3 && b === 2) || (a === 2 && b === 3);
          const near = [(Rl + Rh) / 2, (Rh - Rl) / 2, Rh - Rl, Rl + Rh], across = [(G1 + G2) / 2];
          for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) if (a !== b) (rise(a, b) ? near : across).push(Y[a] - Y[b]);
          if (near.some((t) => t * sc !== ans && Math.abs(t * sc - ans) < 1.5 * tolI) || across.some((t) => Math.abs(t * sc - ans) < 1.5 * tolI)) continue;
        }
        return { ci, d, want, y };
      }
    },
    solve(p) {
      const c = CTX[p.ci], { d, want } = p, [ymm, ypm, ymp, ypp] = p.y, one = want === "slopeLo" || want === "slopeHi", D = d + (one ? 0 : 1), unit = pw(d);
      const Y = p.y.map((q) => Math.round(q * unit)), Rl = Y[1] - Y[0], Rh = Y[3] - Y[2], G1 = Y[2] - Y[0], G2 = Y[3] - Y[1];
      const f = (q) => n(q, d), r = (X) => n(X / unit, d), h = (X) => n(X / unit, d + 1), pat = Rl === Rh ? 0 : G1 * G2 < 0 ? 2 : 1;
      const rl = r(Rl), rh = r(Rh), mainA = h((Rl + Rh) / 2), inter = h((Rh - Rl) / 2);
      const table = V.table({ head: ["Mean", "A low (−)", "A high (+)"], rows: [["B high (+)", f(ymp), f(ypp)], ["B low (−)", f(ymm), f(ypm)]], cap: `A = ${fdesc(c, 0)}<br>B = ${fdesc(c, 1)}` });
      const s1 = [`Plot the four means with factor A along the horizontal axis. Join the two means that share a setting of B: one line for B high (+), one for B low (−).`, ""];
      const sLo = [`The effect of A at the low setting of B is the rise of the B-low line: its mean at A high minus its mean at A low. A drop is a negative rise.`, `Rise (B low) = ${f(ypm)} − ${f(ymm)} = ${rl}`];
      const sHi = [`The effect of A at the high setting of B is the rise of the B-high line: its mean at A high minus its mean at A low. A drop is a negative rise.`, `Rise (B high) = ${f(ypp)} − ${f(ymp)} = ${rh}`];
      const sBoth = [`Find the rise of each line: the mean at A high minus the mean at A low, once with B low and once with B high. A drop is a negative rise.`, `Rise (B low) = ${f(ypm)} − ${f(ymm)} = ${rl}<br>Rise (B high) = ${f(ypp)} − ${f(ymp)} = ${rh}`];
      const sMain = [`The main effect of A is the average of the two rises, because it averages the effect of A over both settings of B.`, `A effect = (${rl} + ${withSign(rh)}) ÷ 2 = ${mainA}`];
      const sInt = [`The interaction effect is half the difference between the two rises (B high minus B low). When the lines are parallel the rises match and it is zero.`, `A×B = (${rh} − ${withSign(rl)}) ÷ 2 = ${inter}`];
      const sVer = [`Compare the lines. Equal rises mean parallel lines and no interaction. Unequal rises mean the lines are not parallel, which is an interaction; if the gap between the lines (B high minus B low) also changes sign from A low to A high, the lines cross.`,
        `Rises: ${rl} (B low) and ${rh} (B high): ${pat === 0 ? "equal, so parallel" : "unequal, so not parallel"}${pat ? `<br>Gap (B high − B low): ${r(G1)} at A low, ${r(G2)} at A high: ${pat === 2 ? "the sign changes, so the lines cross" : "the same sign, so the lines do not cross"}` : ""}`];
      const steps = one ? [s1, want === "slopeLo" ? sLo : sHi] : want === "mainA" ? [s1, sBoth, sMain] : want === "int" ? [s1, sBoth, sInt] : [s1, sBoth, sVer];
      const trap = {
        slopeLo: `Subtract within one line: the same setting of B, A high minus A low. Do not subtract across the two lines. A drop is a negative number.`,
        slopeHi: `Subtract within one line: the same setting of B, A high minus A low. Do not subtract across the two lines. A drop is a negative number.`,
        mainA: `The main effect averages the two rises, so it can be small even when each rise is large: opposite slopes cancel. Here the rises are ${rl} and ${rh}.${Rl * Rh < 0 ? " They have opposite signs, so a factor can look unimportant on its own while the interaction is large. Look at the interaction plot before dropping a factor." : ""}`,
        int: `Half the difference of the rises, not their average: the average is the main effect. An answer of zero means parallel lines.${pat === 0 ? " Here the rises are equal, so the lines are parallel." : ""}`,
        verdict: `Parallel means equal rises, not just rises in the same direction: two lines that both rise at different rates are not parallel, and that is an interaction. Lines that cross show the strongest kind: the better setting of one factor depends on the other. Whether it is statistically significant is settled with ANOVA, not by eye.`,
      }[want];
      const ans = want === "verdict" ? pat : { slopeLo: Rl / unit, slopeHi: Rh / unit, mainA: (Rl + Rh) / 2 / unit, int: (Rh - Rl) / 2 / unit }[want];
      const nS = steps.length, res = { mainA: `A effect = ${mainA}`, int: `A×B = ${inter}`, verdict: ["parallel: no interaction", "not parallel: an interaction", "lines cross: a strong interaction"][pat] }[want];
      return {
        p, chk: { Rl, Rh, G1, G2, pat, D, unit }, ans, dp: D, tol: tolD(D), unit: want === "verdict" ? undefined : c.eu || c.u,
        choices: want === "verdict" ? PCHOICES : undefined,
        story: `<p>A team studies ${c.w}. Each of two factors is set low (−) or high (+), and the table gives the mean ${c.r} (${c.u}) of the four combinations; ${c.good}.</p>${table}`,
        ask: PASK[want], hint: want === "verdict" ? "" : `A drop is negative. Give the answer to ${D} decimal${D > 1 ? "s" : ""}.`,
        steps, note: `Rise B low ${rl} · rise B high ${rh}`, trap,
        draw(kk) {
          return plotPic({
            v: { mm: ymm, pm: ypm, mp: ymp, pp: ypp }, d, lines: kk >= 1, rises: { lo: want !== "slopeHi" && kk >= 2, hi: want !== "slopeLo" && kk >= 2 }, result: kk >= nS ? res : null,
            xl: [c.f[0][1], c.f[0][2]], xlab: `A = ${c.f[0][0]}${c.f[0][3] ? " (" + c.f[0][3] + ")" : ""}`, ylab: `Mean ${c.r} (${c.u})`, label: `Interaction plot of the four means${kk >= 1 ? ", one line for each setting of B" : ""}`,
          });
        },
      };
    },
  });

  /* ---------- how many runs ---------- */
  const PW = (b, e) => `${b}<sup>${e}</sup>`;
  T.add({
    id: "doeruns", ch: 19, title: "How many runs? Full and fractional designs", pg: "pp. 348–350, 353–359",
    skill: "Levels raised to the number of factors for a full factorial, one run in every 2ᵖ for a fraction, then the replicates.",
    tab: "Tab the page that defines the full factorial and the 2<sup>F−p</sup> fraction, and write “runs = L<sup>F</sup>” and “fraction = full ÷ 2<sup>p</sup>” beside it.",
    ex: { want: "frac", L: 2, F: 7, pf: 4, r: 2 },
    gen: (R) => {
      const want = R.pick(["full", "full", "frac", "frac", "saved"]);
      if (want === "full") { const L = R.pick([2, 2, 2, 3, 3, 4]), F = L === 2 ? R.int(3, 7) : L === 3 ? R.int(2, 5) : R.int(2, 4); return { want, L, F, pf: 0, r: R.pick([1, 2, 2, 3, 4]) }; }
      const F = R.int(4, 8), pf = R.int(1, Math.min(4, F - 3));
      return { want, L: 2, F, pf, r: want === "saved" ? 1 : R.pick([1, 2, 2, 3]) };
    },
    solve(p) {
      const { want, L, F, pf, r } = p, full = Math.pow(L, F), frac = Math.pow(2, F - pf), base = want === "full" ? full : frac, rep = want !== "saved" && r > 1;
      const ans = want === "saved" ? full - frac : base * r, top = want === "full" ? full * r : Math.max(full, frac * r);
      const seq = Array.from({ length: F }, (_, i) => `${i + 1} factor${i ? "s" : ""}: ${Math.pow(L, i + 1)}`).join(" → ");
      const sFull = want === "full"
        ? [[`Start with one factor: its levels give that many runs. Each further factor multiplies the count by the number of levels, because every existing combination is run at every level of the new factor.`, seq],
          [`So the count is the number of levels raised to the number of factors.`, `${PW(L, F)} = ${Array(F).fill(L).join(" × ")} = ${full}`]]
        : [[`With two levels per factor, each added factor doubles the number of runs. Start with the full factorial, 2 raised to the number of factors.`, `${PW(2, F)} = ${Array(F).fill(2).join(" × ")} = ${full}`]];
      const sFrac = [`A 2<sup>F−p</sup> fraction runs 1 in every 2<sup>p</sup> of the full set. Drop p from the exponent, or divide the full factorial by 2<sup>p</sup>: both give the same count.`, `${PW(2, `${F}−${pf}`)} = ${PW(2, F - pf)} = ${frac}<br>Check: ${full} ÷ ${PW(2, pf)} = ${full} ÷ ${Math.pow(2, pf)} = ${frac}`];
      const steps = want === "full" ? sFull.concat(rep ? [[`A replicate repeats the whole set of runs, so multiply the runs in one replicate by the number of replicates.`, `${full} × ${r} = ${full * r}`]] : [])
        : want === "frac" ? sFull.concat([sFrac], rep ? [[`A replicate repeats the whole set of runs, so multiply the runs in one replicate by the number of replicates.`, `${frac} × ${r} = ${frac * r}`]] : [])
          : sFull.concat([sFrac], [[`The fraction saves the runs it leaves out: the full factorial minus the fraction.`, `${full} − ${frac} = ${full - frac} runs saved`]]);
      // the wrong answers the trap names must differ from the right count (2<sup>4</sup> and 4<sup>2</sup> are both 16)
      const wrongs = [[PW(F, L), Math.pow(F, L)], [`${L} × ${F}`, L * F]].filter((w) => w[1] !== full);
      const swapNote = Math.pow(F, L) === full && F !== L ? ` Here ${PW(F, L)} is also ${full}, so a swap would not change the number; the base is still the number of levels.` : "";
      const trap = want === "full"
        ? `Levels to the power of factors: L<sup>F</sup>, not F<sup>L</sup> and not L × F. ${F} factors at ${L} levels is ${PW(L, F)} = ${full}${wrongs.length ? `, not ${wrongs.map((w) => `${w[0]} = ${w[1]}`).join(" and not ")}` : ""}.${swapNote} Replicates multiply the whole set.`
        : `Subtracting p from the exponent is not subtracting p from the runs. Here ${F} − ${pf} = ${F - pf} is the exponent, so the runs are ${PW(2, F - pf)} = ${frac}, not ${F - pf} and not ${full} − ${pf}. A fraction trades runs for confounding: a main effect can be mixed up with an interaction.`;
      const nS = steps.length;
      return {
        p, chk: { full, frac, ans }, ans, dp: 0, tol: 0.5, unit: "runs",
        story: want === "full" ? `<p>An experiment studies ${F} factors, each at ${L} levels, and runs every combination${r > 1 ? `, replicating the whole set ${r} times` : ""}.</p>`
          : want === "frac" ? `<p>A screening experiment studies ${F} two-level factors with a ${PW(2, `${F}−${pf}`)} fractional factorial${r > 1 ? `, replicated ${r} times` : ""}.</p>`
            : `<p>A team could run the full factorial of ${F} two-level factors, but chooses a ${PW(2, `${F}−${pf}`)} fraction instead.</p>`,
        ask: want === "saved" ? "how many runs the fraction saves compared with the full factorial" : `the total number of runs${r > 1 ? " (tests) over all the replicates" : ""}`,
        hint: "A whole number.", steps,
        note: want === "full" ? `${PW(L, F)} = ${full} per replicate` : want === "frac" ? `${PW(2, F - pf)} = ${frac} per replicate` : `full ${full} · fraction ${frac}`, trap,
        draw(kk) {
          const rows = [], seqDone = kk >= 1;
          for (let q = 1; q <= F; q++) rows.push({ label: `${q} factor${q > 1 ? "s" : ""}`, v: seqDone ? Math.pow(L, q) : null, text: String(Math.pow(L, q)), c: q === F ? K.main : "var(--rule-strong)" });
          if (want !== "full" && kk >= 2) rows.push({ label: "fraction", v: frac, text: String(frac), c: GREEN });
          if (want === "full" && rep && kk >= nS) rows.push({ label: `${r} replicates`, v: full * r, text: String(full * r), c: K.ink });
          if (want === "frac" && rep && kk >= nS) rows.push({ label: `${r} replicates`, v: frac * r, text: String(frac * r), c: K.ink });
          if (want === "saved" && kk >= nS) rows.push({ label: "saved", v: full - frac, text: String(full - frac), c: K.ink });
          return V.hbars({ rows, max: top, L: 108, R: 66, label: `Number of runs for 1 to ${F} factors${want === "full" ? "" : " and the fraction"}` });
        },
      };
    },
  });

  /* ---------- which effects are confounded in a half fraction ---------- */
  // The handbook's half fraction (Table 19.3): the four runs of the full 2³ where A×B×C is + (runs 2, 3, 5 and 8 in standard order). In it every column of signs belongs to
  // two effects at once, a main effect and the interaction of the other two factors, so the four runs can report only the sum of the two.
  const HALF = [1, 2, 4, 7];
  const T7 = ["A", "B", "C", "AB", "AC", "BC", "ABC"];
  const PART = { A: "BC", B: "AC", C: "AB", AB: "C", AC: "B", BC: "A" }; // the effect that shares its column
  const nm = (t) => [...t].join("×");
  const COL = {};
  T7.forEach((q) => { COL[q] = colOf(3, idxOf(q)); }); // each effect's column over the eight runs of the full experiment
  // The handbook's steak experiment (pp. 353–356). It sits beside CTX, not in it, so the other cards keep drawing the problems they drew before.
  const STEAK = {
    w: "the approval rating of a steak dish", r: "approval rating", u: "%", eu: "% points", good: "higher is better",
    src: "These are the handbook’s steak data (pp. 353–356); the four runs below are its experiments 2, 3, 5 and 8.",
    f: [["cooking method", "fry", "grill", ""], ["meat", "rib eye", "sirloin", ""], ["marinade", "soy sauce and garlic", "red wine and rosemary", ""]],
  };
  const FCTX = CTX.concat([STEAK]);
  const tdesc = (c, t) => (t.length === 1 ? `the main effect of ${c.f[idxOf(t)[0]][0]} (factor ${t})` : `the ${nm(t)} interaction (${c.f[idxOf(t)[0]][0]} × ${c.f[idxOf(t)[1]][0]})`);
  const ctext = (q) => (q.length === 1 ? `The main effect of ${q}` : `The ${nm(q)} interaction`);
  // The answers offered for "confounded with what?": the right one first, then the three traps (an effect that shares a letter, the three-way interaction, "none"). The problem's own order p.o shuffles them.
  const offer = (t, x) => [ctext(PART[t]), ctext(t.length === 1 ? ["AB", "AC", "BC"].filter((q) => q.includes(t))[x] : t[x]), ctext("ABC"), `None: ${nm(t)} is estimated on its own`];

  // The four runs as columns of signs. o: { cols (the seven columns of four signs, in the order of T7), inter (the interaction columns are filled in), pair (the two effects that share a column),
  // eff (the seven effects of the full experiment, as text), lines, keys, nl (lines reserved at the top), label }
  const fracPic = (o) => {
    const { cols, inter, pair, eff, lines, keys, nl } = o, oy = 19 * (nl - 2), X = (j) => 78 + 56 * j, hy = 82 + oy, by = 52 + oy, R0 = 108 + oy, RS = 38, endY = R0 + 3 * RS + 16, ey = endY + 28;
    const H = (eff ? ey + 48 : endY + 52), hit = (q) => !!pair && pair.includes(q);
    let s = "";
    T7.forEach((q, j) => {
      const shown = j < 3 || inter, h = shown && hit(q), x = X(j);
      s += tx(x, hy, nm(q), { b: 1, s: 12.5, t: !shown });
      for (let r = 0; r < 4; r++) {
        const y = R0 + RS * r, v = cols[j][r], c = v > 0 ? AMBER : GREEN;
        s += shown
          ? `<rect x="${x - 23}" y="${y - 16}" width="46" height="32" rx="6" fill="${h ? c : "#fff"}" fill-opacity="${h ? 0.2 : 1}" stroke="${h ? c : "var(--rule-strong)"}" stroke-width="${h ? 2 : 1.2}"/>${tx(x, y + 5.5, pm(v), { b: 1, s: 15 })}`
          : `<rect x="${x - 23}" y="${y - 16}" width="46" height="32" rx="6" fill="none" stroke="var(--rule-strong)" stroke-width="1.2" stroke-dasharray="4 3"/>${tx(x, y + 5, "?", { s: 14, t: 1 })}`;
      }
      if (h) s += `<rect x="${x - 25}" y="${R0 - 19}" width="50" height="${3 * RS + 38}" rx="9" fill="none" stroke="${K.main}" stroke-width="2.4"/>`;
    });
    s += tx(28, hy, "Run", { b: 1, s: 12.5 });
    for (let r = 0; r < 4; r++) s += tx(28, R0 + RS * r + 5, String(r + 1), { b: 1, s: 13 });
    if (pair) {
      const xs = pair.map((q) => X(T7.indexOf(q))), x1 = Math.min(...xs), x2 = Math.max(...xs);
      s += `<path d="M${x1},${by + 13} V${by} H${x2} V${by + 13}" fill="none" stroke="${K.main}" stroke-width="2.4" stroke-linejoin="round"/>` + tx((x1 + x2) / 2, by + 6, "=", { b: 1, s: 17, c: K.main, h: 1 });
    }
    if (eff) {
      s += ln(54, endY + 12, 438, endY + 12, "var(--rule-strong)", 1.2) + tx(28, ey, "Effect", { s: 11.5, t: 1 });
      T7.forEach((q, j) => { s += tx(X(j), ey, eff[j], hit(q) ? { b: 1, s: 12.5, c: K.main } : { s: 12.5 }); });
    }
    lines.forEach(([text, c, bold], i) => {
      const y = 17 + i * 19;
      s += c ? `<circle cx="20" cy="${y - 4}" r="5.5" fill="${c}"/>` + tx(32, y, text, { a: "start", s: 12.5, b: bold }) : tx(14, y, text, { a: "start", s: 12.5, b: bold });
    });
    keys.forEach((t, i) => { s += tx(14, H - 8 - (keys.length - 1 - i) * 15, t, { a: "start", t: 1, s: 11.5 }); });
    return V.svg(460, H, o.label, s);
  };

  T.add({
    id: "doefrac", ch: 19, title: "Which effects are confounded in a half fraction?", pg: "pp. 349–350",
    skill: "Build the interaction columns by multiplying signs, then match identical columns: effects that share a column are confounded. Handbook depth, not a listed exam skill.",
    tab: "Tab Table 19.4, the half fraction with its interaction columns, and write “same column = confounded” and “C = A×B, B = A×C, A = B×C” beside it.",
    ex: { want: "sum", ci: CTX.length, t: "C", ord: [0, 1, 2, 3], y: [66, 88, 58, 84, 67, 91, 63, 84] },
    gen: (R) => {
      const want = R.pick(["alias", "sum", "sum"]), t = R.pick(["A", "B", "C", "AB", "AC", "BC"]), ord = R.shuffle([0, 1, 2, 3]);
      if (want === "alias") return { want, ci: R.int(0, CTX.length - 1), t, ord, o: R.shuffle([0, 1, 2, 3]), x: R.int(0, 1) };
      const a = PART[t];
      for (;;) {
        const ci = R.int(0, CTX.length - 1), c = CTX[ci], S = c.E[1], mu = R.int(c.M[0], c.M[1]), e = {};
        T7.forEach((q) => { e[q] = R.pick([-1, 1]) * (q.length === 1 ? R.dec(c.E[0], c.E[1], 1) : R.dec(0.12 * S, 0.5 * S, 1)); });
        const y = Array.from({ length: 8 }, (_, i) => Math.round(mu + sum(T7.map((q) => (e[q] / 2) * COL[q][i]))));
        if (!y.every((v) => v >= c.lim[0] && v <= c.lim[1])) continue;
        const Q = {}; // four times each effect, a whole number
        T7.forEach((q) => { Q[q] = sum(y.map((v, i) => v * COL[q][i])); });
        const right = Q[t] + Q[a];
        if (Math.abs(Q[a]) < 3 || Math.abs(right) < 4) continue; // neither the hidden interaction nor the answer is tiny
        let ok = true;
        for (let i = 0; ok && i < 7; i++) for (let j = i + 1; j < 7; j++) if (Math.abs(Math.abs(Q[T7[i]]) - Math.abs(Q[T7[j]])) < 2) { ok = false; break; } // no two effects look alike
        // the answers a slip gives stay well away from the right one: the effect alone, the interaction alone, their difference or average, zero, the effect plus any other effect, all three added
        const wrong = [Q[t], Q[a], Q[t] - Q[a], right / 2, 0, right + Q.ABC].concat(T7.filter((q) => q !== t && q !== a).map((q) => Q[t] + Q[q]));
        if (!ok || wrong.some((w) => Math.abs(w - right) < 3)) continue;
        return { want, ci, t, ord, y };
      }
    },
    solve(p) {
      const c = FCTX[p.ci], t = p.t, sm_ = p.want === "sum";
      const run = p.ord.map((j) => HALF[j]); // which run of the full experiment each row of the table is
      const S = run.map((i) => [0, 1, 2].map((j) => sg(i, j)));
      const cols = T7.map((q) => run.map((i) => COL[q][i]));
      const ct = cols[T7.indexOf(t)];
      const same = T7.filter((q) => q !== t && cols[T7.indexOf(q)].every((v, r) => v === ct[r]));
      if (same.length !== 1 || same[0] !== PART[t]) throw new Error(`doefrac: ${t} has no single partner in the half fraction`);
      const a = same[0], T = nm(t), A = nm(a), g = (v) => n(v, 2);
      const Q = {};
      if (sm_) T7.forEach((q) => { Q[q] = sum(p.y.map((v, i) => v * COL[q][i])); }); // four times each effect of the full experiment
      const yv = sm_ ? run.map((i) => p.y[i]) : null, plus = [], minus = [];
      ct.forEach((v, r) => (v > 0 ? plus : minus).push(r));
      const sp = sm_ ? sum(plus.map((r) => yv[r])) : 0, sn = sm_ ? sum(minus.map((r) => yv[r])) : 0;
      const ans4 = sm_ ? Q[t] + Q[a] : 0, ans = sm_ ? ans4 / 4 : 0;
      if (sm_ && (sp - sn) / 2 !== ans) throw new Error(`doefrac: the four runs give ${(sp - sn) / 2}, the two effects add to ${ans}`);
      const table = V.table({ head: ["Run", "A", "B", "C"], rows: S.map((s, r) => [String(r + 1)].concat(s.map(pm))), cap: [0, 1, 2].map((j) => `${"ABC"[j]} = ${fdesc(c, j)}`).join("<br>") });
      const story = (sm_
        ? `<p>A team studies ${c.w}. It first runs the full 2<sup>3</sup> experiment (eight runs) and finds these effects, each the average at + minus the average at −: ${T7.map((q) => `${nm(q)} ${g(Q[q] / 4)}`).join(", ")}. To save runs, a later study uses only the four runs below, a half fraction (${PW(2, "3−1")}), and calculates each effect from those four runs alone. The response is the ${c.r} (${c.u}); ${c.good}.${c.src ? " " + c.src : ""}</p>`
        : `<p>A team studies ${c.w} with three factors at two levels each, but can afford only four of the eight runs. It uses the half fraction (${PW(2, "3−1")}) in the table: each row is one run, with each factor set low (−) or high (+).</p>`) + table;
      const r0 = S[0], pl = (q) => `${nm(q)} = ${[...q].map((l) => `(${pm(r0["ABC".indexOf(l)])})`).join("")} = ${pm(cols[T7.indexOf(q)][0])}`;
      const sgs = (v) => v.map(pm).join(" ");
      const s1 = ["Make the interaction columns by multiplying the factor signs in each run: the same signs give +, different signs give −. The A×B×C column multiplies all three.", "Run 1: " + ["AB", "AC", "BC", "ABC"].map(pl).join("&nbsp;&nbsp;")];
      const s2 = [`Compare the ${T} column with every other column, run by run. A column with exactly the same signs in all four runs is confounded with it.`,
        `${T}: ${sgs(ct)}<br>` + T7.filter((q) => q !== t).map((q) => `${nm(q)}: ${sgs(cols[T7.indexOf(q)])} → ${q === a ? "same in every run" : q === "ABC" ? "differs (all +, so it matches no factor)" : "differs"}`).join("<br>")];
      const s3 = sm_
        ? ["The shared column carries both effects at once, so the half fraction reports one number for them: the sum of the two effects found in the full experiment.", `${T} + ${A} = ${g(Q[t] / 4)} + ${withSign(g(Q[a] / 4))} = ${n(ans, 1)}`]
        : ["Identical columns are confounded: the effect calculated from that column is the two effects mixed together, and the four runs cannot separate them. That is what a half fraction costs.", `${T} is confounded with ${A}`];
      const s4 = sm_ ? ["Check with the four runs alone: group them by the signs of the shared column and subtract the average at − from the average at +. It gives the same number.",
        `ȳ(+) = (${plus.map((r) => yv[r]).join(" + ")}) ÷ 2 = ${n(sp / 2, 1)}<br>ȳ(−) = (${minus.map((r) => yv[r]).join(" + ")}) ÷ 2 = ${n(sn / 2, 1)}<br>${T} = ȳ(+) − ȳ(−) = ${n(sp / 2, 1)} − ${n(sn / 2, 1)} = ${n(ans, 1)}`,
        V.table({ head: ["Run", "A", "B", "C", "Response"], rows: S.map((s, r) => [String(r + 1)].concat(s.map(pm), [String(yv[r])])), hi: plus.map((r) => [r, 4]), hi2: minus.map((r) => [r, 4]) })] : null;
      const steps = sm_ ? [s1, s2, s3, s4] : [s1, s2, s3], nS = steps.length;
      const choices = sm_ ? undefined : p.o.map((i) => offer(t, p.x)[i]);
      const trap = sm_
        ? `The half fraction reports the sum of the two confounded effects: not the factor’s own effect alone, and not the effect of an interaction that only shares a letter with it. The partner is the effect whose column matches. The sum is close to the factor’s own effect only when that interaction is negligible, which is why the handbook accepts a fraction after full factorials showed no significant interactions (p. 350). The A×B×C effect has no column of its own in this fraction, so it never enters the sum.`
        : `Confounded does not mean zero or wrong: the four runs simply cannot tell the two effects apart. In this half fraction a main effect shares its column with the interaction of the other two factors, never with an interaction that contains its own letter, and an interaction shares its column with the main effect of the factor that is not in it. The A×B×C column is + in every run, so it matches no factor. Only a full factorial separates them; the handbook accepts a fraction when earlier full factorials showed no significant interactions (p. 350).`;
      return {
        p, chk: sm_ ? { Q, part: a, sp, sn, ans4 } : { part: a, cols }, ans: sm_ ? ans : p.o.indexOf(0), dp: sm_ ? 1 : 0, tol: sm_ ? tolD(1) : 0.5, unit: sm_ ? c.eu || c.u : undefined, choices,
        story, ask: sm_ ? `the number the half fraction reports for ${tdesc(c, t)}` : `which effect is confounded with ${tdesc(c, t)}`,
        hint: sm_ ? "Give the answer to 1 decimal; the sum comes out exact." : "", steps,
        note: sm_ ? `${T} ${g(Q[t] / 4)} + ${A} ${g(Q[a] / 4)}` : "A = B×C · B = A×C · C = A×B", trap,
        draw(kk) {
          const lines = [[kk === 0 ? (sm_ ? "Under each column: its effect in the full 2³ experiment" : "The half fraction: four of the eight runs") : "Interaction column = product of the factor signs"]];
          if (kk >= 2) lines[0] = [`${T} and ${A} have the same signs in every run`, K.main, 1];
          if (kk >= 3) lines.push([sm_ ? `${T} + ${A} = ${g(Q[t] / 4)} + ${withSign(g(Q[a] / 4))} = ${n(ans, 1)}` : `${T} is confounded with ${A}`, null, 1]);
          if (sm_ && kk >= 4) lines.push([`Check from the four runs alone: ${n(ans, 1)}`]);
          return fracPic({
            cols, inter: kk >= 1, pair: kk >= 2 ? [t, a] : null, eff: sm_ ? T7.map((q) => g(Q[q] / 4)) : null, lines, keys: keyLines(c, 3), nl: sm_ ? 3 : 2,
            label: `Signs of the four runs of the half fraction${kk >= 1 ? ", with the interaction columns" : ""}${kk >= 2 ? `. ${T} and ${A} have the same signs in every run` : ""}${sm_ ? `. Effects of the full experiment: ${T7.map((q) => `${nm(q)} ${g(Q[q] / 4)}`).join(", ")}` : ""}`,
          });
        },
      };
    },
  });
})();
