/* Trainer families for Chapter 1: expected profit (Table 1.2).
   Format: see ex-ch15.js. Every number shown is computed here from the inputs, and every step uses the numbers as printed.
   Profits are whole numbers in thousands or millions of dollars; probabilities are multiples of 0.05 that add to 1, so every product and every sum is exact. */
(function () {
  "use strict";
  const T = G.tr, V = T.V, K = V.K, n = T.n;

  const CTX = [
    { what: "a new product launch", names: ["Strong sales", "Average sales", "Weak sales", "Withdrawn"] },
    { what: "a cost-reduction project", names: ["Full savings", "Partial savings", "No savings", "Costly rework"] },
    { what: "a bid for two customer contracts", names: ["Customer A only", "Customer B only", "A and B", "Neither"] },
    { what: "an equipment upgrade", names: ["High demand", "Steady demand", "Low demand", "No orders"] },
    { what: "a change of supplier", names: ["Big savings", "Small savings", "No change", "Late deliveries"] },
  ];
  const SC = { K: { head: "Profit ($K)", word: "thousand dollars", dp: 1 }, M: { head: "Profit ($M)", word: "million dollars", dp: 2 } };
  const names = (c, k) => (k === 4 ? c.names : [c.names[0], c.names[1], c.names[3]]); // three outcomes: best, middle, loss
  const pf = (q) => n(q / 100, 2); // a probability, printed as the hundredths it is
  const cts = (prof, q) => prof.map((v, i) => (v * q[i]) / 100); // profit × probability
  const sum = (a) => a.reduce((s, v) => s + v, 0);
  const epOf = (prof, q) => sum(prof.map((v, i) => v * q[i])) / 100; // one division of an exact integer
  const tolOf = (ep, dp) => Math.max(1.5 * Math.pow(10, -dp), 0.005 * Math.abs(ep));
  // the typical wrong answers for one project: the plain average of the profits, the best case, the loss left out, the loss counted as a gain
  const wrongs = (prof, q) => {
    const c = cts(prof, q), noLoss = sum(c.filter((v, i) => prof[i] > 0));
    return { avg: sum(prof) / prof.length, best: Math.max(...prof), noLoss, flip: noLoss - sum(c.filter((v, i) => prof[i] < 0)) };
  };
  const sumExpr = (vals, dp) => vals.map((v, i) => (i ? (v < 0 ? "− " + n(-v, dp) : "+ " + n(v, dp)) : n(v, dp))).join(" ");

  // Outcomes in falling order of profit with one loss at the end; probabilities in hundredths, each a multiple of 5.
  const outcomes = (R, k, sc) => {
    const u = sc === "K" ? 10 : 1;
    const rg = sc === "K" ? (k === 4 ? [[12, 30], [5, 16], [1, 6], [-10, -1]] : [[10, 30], [3, 15], [-10, -1]]) : (k === 4 ? [[6, 12], [3, 7], [1, 4], [-6, -1]] : [[5, 12], [1, 6], [-6, -1]]);
    const prof = rg.map(([a, b]) => R.int(a, b) * u);
    for (let i = 1; i < k - 1; i++) if (prof[i] >= prof[i - 1]) return null;
    const a = Array(k).fill(1);
    for (let r = 0; r < 20 - k; r++) a[R.int(0, k - 1)]++;
    const q = a.map((v) => v * 5);
    if (q[k - 1] < 10 || q[k - 1] > 35 || q[0] < 10 || Math.max(...q) > 55) return null;
    return { prof, q };
  };
  // True when no typical wrong answer lies within four tolerances of the right one, and the project is worth doing.
  const clean = (prof, q, sc) => {
    const dp = SC[sc].dp, ep = epOf(prof, q), w = wrongs(prof, q), tol = tolOf(ep, dp);
    return ep >= 0.15 * prof[0] && Object.values(w).every((v) => Math.abs(v - ep) >= 4 * tol);
  };

  const ASK = {
    ep: (w) => `the expected profit, in ${w}`,
    miss: (w) => `the expected profit, in ${w}`,
    pick: (w) => `the expected profit of the project you would choose, in ${w}`,
  };

  // Bars on one profit scale. The faint bar is the profit if the outcome happens; the solid bar is profit × probability.
  // o: { groups:[{ title, names, prof, q, c (show the solid bars), ep (show the total), win }], two (two lanes, probability under each name), strip:{ q, pos, miss, done }, dp }
  const epPic = (o) => {
    const W = 460, L = o.two ? 136 : 122, RM = 60, LM = 54, rh = o.two ? 40 : 27, f = (v) => n(v, o.dp), fx = (v) => (+v).toFixed(1);
    const cs = o.groups.map((g) => cts(g.prof, g.q)), eps = cs.map(sum);
    const all = [].concat(...o.groups.map((g) => g.prof), ...cs, eps);
    const pos = Math.max(0, ...all), neg = Math.max(0, ...all.map((v) => -v)), sx = (W - L - RM - (neg ? LM : 0)) / (pos + neg), x0 = L + (neg ? LM : 0) + neg * sx;
    const w = (v) => Math.max(1.5, Math.abs(v) * sx), bx = (v) => (v >= 0 ? x0 : x0 - w(v)), ex = (v) => (v >= 0 ? x0 + w(v) + 5 : x0 - w(v) - 5), ea = (v) => (v >= 0 ? "start" : "end");
    const bar = (v, y, h, c, op) => `<rect x="${fx(bx(v))}" y="${fx(y)}" width="${fx(w(v))}" height="${h}" rx="2" fill="${c}"${op ? ` opacity="${op}"` : ""}/>`;
    let y = o.strip ? 46 : 8, out = "";
    const top = y;
    if (o.strip) {
      const st = o.strip, wd = W - 14 - L, tot = sum(st.q);
      out += V.tx(L - 8, 17, "Probabilities", { a: "end", s: 11.5, t: 1 }) + (st.done ? V.tx(L - 8, 32, `total ${n(tot / 100, 2)}`, { a: "end", s: 12.5, b: 1 }) : "");
      let x = L;
      st.q.forEach((v, i) => {
        const wi = (v / 100) * wd, hid = st.miss && i === st.q.length - 1 && !st.done;
        out += hid ? `<rect x="${fx(x + 1)}" y="6" width="${fx(wi - 2)}" height="20" rx="3" fill="none" stroke="${K.soft}" stroke-width="1.4" stroke-dasharray="4 3"/>` + V.tx(x + wi / 2, 21, "?", { b: 1, s: 13 })
          : `<rect x="${fx(x + 1)}" y="6" width="${fx(wi - 2)}" height="20" rx="3" fill="${st.pos[i] ? K.ok : K.bad}"/>`;
        x += wi;
      });
    }
    let rows = "";
    o.groups.forEach((g, gi) => {
      if (g.title) { rows += V.tx(8, y + 14, g.title, { a: "start", b: 1, s: 13 }); y += 22; }
      g.prof.forEach((v, i) => {
        const cy = y + rh / 2, c = cs[gi][i], col = v >= 0 ? K.ok : K.bad, ccol = c >= 0 ? K.ok : K.bad;
        if (o.two) {
          rows += V.tx(L - 8, cy - 3, g.names[i], { a: "end", b: 1, s: 12.5 }) + V.tx(L - 8, cy + 13, `probability ${pf(g.q[i])}`, { a: "end", s: 11.5, t: 1 });
          rows += bar(v, cy - 15, 8, col, 0.32) + V.tx(ex(v), cy - 6.5, n(v, 0), { a: ea(v), s: 11.5, t: 1 });
          if (g.c) rows += bar(c, cy - 4, 14, ccol) + V.tx(ex(c), cy + 8, f(c), { a: ea(c), b: 1, s: 12.5 });
        } else {
          rows += V.tx(L - 8, cy + 4.5, g.names[i], { a: "end", b: 1, s: 12.5 }) + bar(v, cy - 9, 18, col, 0.28);
          if (g.c) rows += bar(c, cy - 5, 10, ccol) + V.tx(ex(v), cy + 4.5, f(c), { a: ea(v), b: 1, s: 12.5 });
          else rows += V.tx(ex(v), cy + 4.5, n(v, 0), { a: ea(v), s: 12, t: 1 });
        }
        y += rh;
      });
      const e = eps[gi], cy = y + (o.two ? 22 : 16), dim = g.win === false;
      rows += `<line x1="8" y1="${fx(y + 3)}" x2="${W - 8}" y2="${fx(y + 3)}" stroke="var(--rule)" stroke-width="1.2"/>`;
      rows += V.tx(L - 8, cy + 4.5, "Expected profit", { a: "end", b: 1, s: 12.5 });
      if (g.ep) rows += bar(e, cy - 8, 16, K.main, dim ? 0.35 : 0) + V.tx(ex(e), cy + 4.5, `${f(e)}${g.win ? " ✓" : ""}`, { a: ea(e), b: 1, s: 13, c: dim ? K.soft : K.main });
      y += o.two ? 44 : 34;
      y += g.title ? 6 : 0;
    });
    const H = y + 22;
    out += V.ln(x0, top - 2, x0, y - 8, K.soft, 1.2) + rows + V.tx(W / 2, H - 6, "faint bar: profit · solid bar: profit × probability", { s: 11, t: 1 });
    return V.svg(W, H, o.label, out);
  };

  T.add({
    id: "expprofit", ch: 1, title: "Expected profit", pg: "pp. 26–27",
    skill: "Expected profit = Σ (profit × probability): the probabilities cover every outcome and add to 1, and a loss counts as a negative profit.",
    tab: "Box “EP = Σ profit × probability” beside the profit table, and write “probabilities add to 1; a loss is negative” underneath.",
    ex: { want: "ep", sc: "M", ci: 2, prof: [2, 2, 7, -3], q: [60, 10, 5, 25], hb: true },
    gen: (R) => {
      const want = R.pick(["ep", "ep", "ep", "miss", "miss", "pick", "pick"]);
      for (let t = 0; t < 8000; t++) {
        const sc = R.pick(["K", "M"]), ci = R.pick([0, 1, 3, 4]), dp = SC[sc].dp;
        if (want === "pick") {
          const A = outcomes(R, 3, sc), B = outcomes(R, 3, sc);
          if (!A || !B) continue;
          const ea = epOf(A.prof, A.q), eb = epOf(B.prof, B.q), hi = Math.max(ea, eb);
          if (!clean(A.prof, A.q, sc) || !clean(B.prof, B.q, sc) || Math.abs(ea - eb) < Math.max(6 * tolOf(hi, dp), 0.1 * hi)) continue;
          const bestWin = A.prof[0] === B.prof[0] ? -1 : A.prof[0] > B.prof[0] ? 0 : 1, epWin = ea > eb ? 0 : 1;
          if (R.f() < 0.78 && bestWin === epWin) continue; // about half the time the biggest single payoff points to the wrong project
          return { want, sc, ci, prof: A.prof, q: A.q, prof2: B.prof, q2: B.q };
        }
        const k = want === "miss" ? R.pick([3, 4]) : R.pick([3, 4, 4]), o = outcomes(R, k, sc);
        if (!o || !clean(o.prof, o.q, sc)) continue;
        if (want === "miss") { // leaving the missing outcome out must not land on the right answer
          const ep = epOf(o.prof, o.q), known = epOf(o.prof.slice(0, k - 1), o.q.slice(0, k - 1));
          if (Math.abs(known - ep) < 4 * tolOf(ep, dp)) continue;
        }
        return { want, sc, ci, prof: o.prof, q: o.q };
      }
      throw new Error("expprofit: no problem found");
    },
    solve(p) {
      const c = CTX[p.ci], S = SC[p.sc], dp = S.dp, want = p.want, k = p.prof.length, nm = names(c, k), f = (v) => n(v, dp), pr = (v) => n(v, 0);
      const outLines = (nms, prof, q) => nms.map((nx, i) => `${nx}: ${pr(prof[i])} × ${pf(q[i])} = ${f((prof[i] * q[i]) / 100)}`).join("<br>");
      const table = (hideLast) => V.table({ head: ["Outcome", S.head, "Probability"], rows: nm.map((nx, i) => [nx, pr(p.prof[i]), hideLast && i === k - 1 ? "not given" : pf(p.q[i])]) });
      const ep = epOf(p.prof, p.q), cs = cts(p.prof, p.q), w = wrongs(p.prof, p.q);
      const hbNote = p.hb ? " These are the handbook’s Table 1.2 worst-case numbers. With the best-case probabilities (0.70, 0.20, 0.10, 0) the same profits give 2.50 million dollars." : "";
      let story, steps, ans, trap, note, draw;
      if (want === "pick") {
        const nm3 = nm, ea = ep, eb = epOf(p.prof2, p.q2), win = ea >= eb ? 0 : 1, hi = Math.max(ea, eb), lo = Math.min(ea, eb);
        const cA = cs, cB = cts(p.prof2, p.q2), bestWin = p.prof[0] === p.prof2[0] ? -1 : p.prof[0] > p.prof2[0] ? 0 : 1, PN = ["A", "B"];
        story = `<p>A project selection group must choose one of two projects for ${c.what}. Both have the same three possible outcomes. Profits are in ${S.word}, net of the project’s cost.</p>`
          + V.table({ head: ["Outcome", "Profit if A", "Probability for A", "Profit if B", "Probability for B"], rows: nm3.map((nx, i) => [nx, pr(p.prof[i]), pf(p.q[i]), pr(p.prof2[i]), pf(p.q2[i])]) });
        const proj = (X, prof, q, cc, e) => [`Expected profit of Project ${X}: multiply each profit by its probability, then add. The loss counts as a negative number.`, `${outLines(nm3, prof, q)}<br>EP(${X}) = ${sumExpr(cc, dp)} = ${f(e)}`];
        steps = [proj("A", p.prof, p.q, cA, ea), proj("B", p.prof2, p.q2, cB, eb), [`Choose the project with the larger expected profit.`, `Project A: ${f(ea)} · Project B: ${f(eb)}<br>Choose Project ${PN[win]}: ${f(hi)}`]];
        ans = hi;
        trap = bestWin !== -1 && bestWin !== win
          ? `Project ${PN[bestWin]} has the bigger best case (${pr(Math.max(p.prof[0], p.prof2[0]))}), but Project ${PN[win]} has the higher expected profit (${f(hi)} against ${f(lo)}). Compare expected profits, not the biggest single payoff or the plain average of the profits.`
          : `Compare the expected profits (${f(ea)} and ${f(eb)}), not the biggest single payoff. Here the best case happens to point the same way, but it ignores the probabilities and the loss, so it can mislead.`;
        note = `A ${f(ea)} · B ${f(eb)}: choose Project ${PN[win]}`;
        draw = (kk) => epPic({
          dp, two: false, label: "Profit, and profit times probability, for each outcome of Projects A and B",
          groups: [
            { title: "Project A", names: nm3, prof: p.prof, q: p.q, c: kk >= 1, ep: kk >= 1, win: kk >= 3 ? win === 0 : undefined },
            { title: "Project B", names: nm3, prof: p.prof2, q: p.q2, c: kk >= 2, ep: kk >= 2, win: kk >= 3 ? win === 1 : undefined },
          ],
        });
        return { p, chk: { ea, eb, win, cA, cB }, ans, dp, unit: S.word, story, ask: ASK.pick(S.word), hint: `A loss counts as a negative number. Round to ${dp} decimal${dp > 1 ? "s" : ""}.`, steps, note, trap, draw };
      }
      const sumQ = sum(p.q), known = p.q.slice(0, k - 1), kq = sum(known);
      const check = [`The outcomes must cover every possibility exactly once, so the probabilities add to 1.`, `${p.q.map(pf).join(" + ")} = ${n(sumQ / 100, 2)}`];
      const miss = [`The outcomes must cover every possibility exactly once, so the probabilities add to 1. The missing one is what is left.`, `Known probabilities: ${known.map(pf).join(" + ")} = ${n(kq / 100, 2)}<br>Missing probability = 1 − ${n(kq / 100, 2)} = ${pf(p.q[k - 1])}`];
      const mult = [`Weight each profit by its probability: multiply. A loss stays negative, so it pulls the total down.`, outLines(nm, p.prof, p.q)];
      const add = [`Expected profit is the sum of the weighted profits.`, `EP = ${sumExpr(cs, dp)} = ${f(ep)}`];
      steps = [want === "miss" ? miss : check, mult, add];
      story = want === "miss"
        ? `<p>A project selection group is weighing ${c.what}. It lists every outcome it can see and the profit of each (in ${S.word}, net of the project’s cost). The probabilities of all the outcomes must add to 1, but the last one has not been estimated.</p>${table(true)}`
        : `<p>A project selection group is weighing ${c.what}. It lists every outcome it can see, the profit of each (in ${S.word}, net of the project’s cost) and its probability.</p>${table(false)}`;
      ans = ep;
      const lossName = nm[p.prof.findIndex((v) => v < 0)];
      trap = want === "miss"
        ? `The probabilities must add to 1, so the missing one is 1 minus the rest. Skip the last outcome and the total comes to ${f(epOf(p.prof.slice(0, k - 1), p.q.slice(0, k - 1)))} instead of ${f(ep)}. A loss enters as a negative number.`
        : `Expected profit is Σ (profit × probability), not the plain average of the profits. Averaging the ${k} profits gives ${f(w.avg)}, which ignores how likely each outcome is. Leave out the loss (${lossName}) and the total is ${f(w.noLoss)}. The probabilities must cover every outcome exactly once and add to 1.`;
      note = `EP = ${f(ep)} ${S.word}.${hbNote}`;
      const pos = p.prof.map((v) => v >= 0);
      draw = (kk) => epPic({
        dp, two: true, label: "Profit, and profit times probability, for each outcome, with the expected profit",
        strip: { q: p.q, pos, miss: want === "miss", done: kk >= 1 },
        groups: [{ names: nm, prof: p.prof, q: p.q, c: kk >= 2, ep: kk >= 3 }],
      });
      return { p, chk: { ep, cs, w }, ans, dp, unit: S.word, story, ask: ASK[want](S.word), hint: `A loss counts as a negative number. Round to ${dp} decimal${dp > 1 ? "s" : ""}.`, steps, note, trap, draw };
    },
  });
})();
