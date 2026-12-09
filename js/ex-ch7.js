/* Trainer families for Chapter 7: the prioritization matrix (weighted criteria).
   Format: see ex-ch15.js. Every number shown is computed here from the inputs, and every step uses the numbers as printed.
   Weights are whole hundredths that add to 100 (multiples of 5, or of 10 when a tie puts a .5 in a rank column) and ranks are whole numbers or halves,
   so every weighted rank and every total is an exact number of hundredths. Rank 1 is the least desirable option and the highest number the most desirable. */
(function () {
  "use strict";
  const T = G.tr, V = T.V, K = V.K;

  const LET = ["A", "B", "C", "D", "E"];
  // n: heading (short: on a phone it stands upright over a column), d: how a sentence names the criterion, dir: which end of the scale is best, fmt: a value as printed,
  // pool: values it may take (the smallest is never under a fifth of the largest, so the shortest bar of a ranking always stays visible)
  const cr = (n, d, dir, fmt, pool) => ({ n, d, dir, fmt, pool });
  const CTX = [
    { pick: "a supplier for a purchased part", opt: "Supplier", optl: "supplier", optp: "suppliers", crit: [
      cr("Unit cost", "unit cost", "low", (v) => "$" + v, [12, 13, 14, 15, 16, 17, 18, 19, 20, 22]),
      cr("Lead time", "lead time", "low", (v) => v + " days", [4, 5, 6, 7, 8, 9, 10, 12]),
      cr("On-time rate", "on-time delivery rate", "high", (v) => v + "%", [86, 88, 90, 92, 94, 95, 96, 97, 98, 99]),
      cr("Defect rate", "defect rate", "low", (v) => v + " ppm", [200, 250, 300, 350, 400, 450, 500, 600, 700, 800]),
    ] },
    { pick: "a project to improve a warehouse", opt: "Project", optl: "project", optp: "projects", crit: [
      cr("Savings", "yearly savings", "high", (v) => "$" + v + "K", [20, 25, 30, 35, 40, 45, 50, 60, 70, 80]),
      cr("Cost", "cost to carry out", "low", (v) => "$" + v + "K", [10, 15, 20, 25, 30, 35, 40, 50]),
      cr("Time", "time to complete", "low", (v) => v + " weeks", [3, 4, 5, 6, 8, 10, 12]),
      cr("Risk", "risk score", "low", (v) => String(v), [3, 4, 5, 6, 7, 8, 9]),
    ] },
    { pick: "a site for a new distribution centre", opt: "Site", optl: "site", optp: "sites", crit: [
      cr("Rent", "monthly rent", "low", (v) => "$" + v + "K/mo", [40, 45, 50, 55, 60, 70, 80, 90]),
      cr("Distance", "distance to the port", "low", (v) => v + " km", [10, 15, 20, 25, 30, 35, 40]),
      cr("Labour", "labour availability score", "high", (v) => v + " of 10", [4, 5, 6, 7, 8, 9, 10]),
      cr("Floor area", "floor area", "high", (v) => v + "K sq ft", [80, 90, 100, 110, 120, 140, 160, 200]),
    ] },
    { pick: "a packaging design", opt: "Design", optl: "design", optp: "designs", crit: [
      cr("Unit cost", "unit cost", "low", (v) => v + "¢", [35, 38, 40, 42, 45, 48, 50, 55, 60]),
      cr("Damage rate", "damage rate", "low", (v) => v + "%", [1.5, 2, 2.5, 3, 3.5, 4, 4.5]),
      cr("Pack time", "pack time", "low", (v) => v + " s", [12, 14, 15, 16, 18, 20, 22, 25, 30]),
      cr("Recycled", "recycled content", "high", (v) => v + "%", [20, 25, 30, 35, 40, 50, 60, 70, 80]),
    ] },
    { pick: "a training provider", opt: "Provider", optl: "provider", optp: "providers", crit: [
      cr("Fee", "fee per person", "low", (v) => "$" + v, [400, 450, 500, 550, 600, 700, 800, 900]),
      cr("Length", "course length", "low", (v) => v + " days", [2, 3, 4, 5, 6]),
      cr("Pass rate", "pass rate", "high", (v) => v + "%", [70, 74, 78, 82, 85, 88, 90, 92, 95, 98]),
      cr("Rating", "trainer rating", "high", (v) => v + " of 10", [5, 6, 7, 8, 9, 10]),
    ] },
  ];

  const sum = (a) => a.reduce((s, v) => s + v, 0);
  const d2 = (h) => { const s = String(Math.round(h)).padStart(3, "0"); return s.slice(0, -2) + "." + s.slice(-2); }; // a whole number of hundredths, as text
  const rs = (r) => (Number.isInteger(r) ? String(r) : r.toFixed(1)); // a rank
  const nm = (c, i) => `${c.opt} ${LET[i]}`;
  const dirText = (q) => (q.dir === "low" ? "lower is better" : "higher is better");
  // rank 1 = least desirable, n = most desirable; equal values share the average of the places they cover
  const rankOf = (vals, dir) => vals.map((v) => vals.filter((u) => (dir === "low" ? u > v : u < v)).length + (vals.filter((u) => u === v).length + 1) / 2);
  const uniqueMax = (a) => { const m = Math.max(...a), at = a.map((v, i) => i).filter((i) => a[i] === m); return at.length === 1 ? at[0] : -1; };

  // k weights in hundredths: multiples of 5 (of 10 when half), each between 0.10 and 0.60, adding to 100, never all equal
  const weights = (R, k, half) => {
    const u = half ? 10 : 5, tot = 100 / u, lo = half ? 1 : 2, hi = half ? 6 : 12;
    for (let t = 0; t < 400; t++) {
      const a = Array(k).fill(lo);
      for (let left = tot - k * lo; left > 0;) { const i = R.int(0, k - 1); if (a[i] < hi) { a[i]++; left--; } }
      if (new Set(a).size > 1) return a.map((x) => x * u);
    }
    throw new Error("primat: no weights");
  };
  // r[i][j]: the rank of option i on criterion j. Every column is a shuffle of the places 1..n; in the tie column two neighbouring places are shared.
  const rankCols = (R, n, k, tieCol) => {
    const cols = Array.from({ length: k }, (_, j) => {
      const places = R.shuffle(Array.from({ length: n }, (_, i) => i + 1));
      if (j !== tieCol) return places;
      const a = R.int(1, n - 1);
      return places.map((x) => (x === a || x === a + 1 ? a + 0.5 : x));
    });
    return Array.from({ length: n }, (_, i) => cols.map((col) => col[i]));
  };
  const totH = (p, i) => sum(p.r[i].map((rv, j) => rv * p.w[j])); // weighted total of option i, in hundredths

  const vh = (t) => `<span class="qh">${t}</span>`; // the column headings turn upright on a phone, as on a house of quality

  T.add({
    id: "primat", ch: 7, title: "Prioritization matrix", pg: "p. 131",
    skill: "Weighted total = Σ (rank × criterion weight) across an option’s row; the highest total wins. Within a column the best option gets the highest rank and ties share the average of their places.",
    tab: "Write “total = Σ rank × weight; best = highest rank; ties share the average; weights add to 1” beside the matrix. The cost column of Fig. 7.13 disagrees with its text, so apply the method, not the printed figure.",
    ex: { want: "win", ci: 0, n: 4, ki: [0, 1, 2], w: [50, 30, 20], r: [[4, 3, 2], [1, 1, 3], [2, 4, 4], [3, 2, 1]] },
    gen: (R) => {
      const want = R.pick(["tot", "tot", "tot", "win", "win", "rank", "rank"]);
      for (let t = 0; t < 8000; t++) {
        const ci = R.int(0, CTX.length - 1), c = CTX[ci];
        if (want === "rank") {
          const n = R.pick([3, 4, 4, 5]), cj = R.int(0, 3), q = c.crit[cj], tie = R.f() < 0.7;
          const base = R.shuffle(q.pool).slice(0, tie ? n - 1 : n), vals = base.slice();
          if (tie) vals.splice(R.int(0, n - 1), 0, base[R.int(0, n - 2)]); // one value appears twice
          const same = vals.map((v, i) => i).filter((i) => vals.filter((u) => u === vals[i]).length > 1);
          const oi = tie && R.f() < 0.7 ? R.pick(same) : R.int(0, n - 1);
          return { want, ci, n, cj, vals, oi };
        }
        const n = R.pick([3, 4, 4]), k = R.pick([3, 3, 4]), ki = R.shuffle([0, 1, 2, 3]).slice(0, k);
        const tieCol = R.f() < 0.3 ? R.int(0, k - 1) : -1, w = weights(R, k, tieCol >= 0), r = rankCols(R, n, k, tieCol);
        const H = r.map((row) => sum(row.map((rv, j) => rv * w[j]))), S = r.map(sum);
        if (want === "tot") {
          const oi = R.int(0, n - 1);
          // the plain average of the row's ranks may not sit near the weighted total (this also rules out a row of equal ranks; the plain sum is always far above it)
          if (Math.abs((S[oi] * 100) / k - H[oi]) < 10) continue;
          return { want, ci, n, ki, w, r, oi };
        }
        const win = uniqueMax(H), s = H.slice().sort((a, b) => b - a);
        if (win < 0 || s[0] - s[1] < 10) continue;
        if (R.f() < 0.9 && (uniqueMax(S) < 0 || uniqueMax(S) === win)) continue; // about half the time the plain sum of the ranks points to a different option
        return { want, ci, n, ki, w, r };
      }
      throw new Error("primat: no problem found");
    },
    solve(p) {
      const c = CTX[p.ci], want = p.want;
      if (want === "rank") {
        const q = c.crit[p.cj], n = p.vals.length, names = p.vals.map((v, i) => nm(c, i)), rk = rankOf(p.vals, q.dir), r = rk[p.oi];
        const order = [...new Set(p.vals)].sort((a, b) => (q.dir === "low" ? a - b : b - a)); // best value first
        let place = n;
        const groups = order.map((v) => { const who = p.vals.map((u, i) => i).filter((i) => p.vals[i] === v), hi = place, lo = place - who.length + 1; place = lo - 1; return { v, who, hi, lo, avg: (hi + lo) / 2 }; });
        const best = groups[0], tied = groups.find((g) => g.who.length > 1), mine = tied && tied.who.includes(p.oi), rev = n + 1 - r;
        const story = `<p>Before filling in a prioritization matrix, a team ranks ${n} ${c.optp} on ${q.d}: ${dirText(q)}. The most desirable ${c.optl} gets the highest rank (${n} is best, 1 is worst), and ${c.optp} with equal values share the average of the places they cover.</p>`;
        const lines = groups.map((g) => (g.who.length > 1
          ? `${q.fmt(g.v)}: ${g.who.map((i) => names[i]).join(" and ")} → places ${g.hi} and ${g.lo}: (${g.hi} + ${g.lo}) ÷ 2 = ${rs(g.avg)} each`
          : `${q.fmt(g.v)}: ${names[g.who[0]]} → place ${g.hi}`)).join("<br>");
        const steps = [
          [`Decide which end is best. ${q.dir === "low" ? "A lower value is better here, so the smallest value is the best." : "A higher value is better here, so the largest value is the best."}`, `Best value: ${q.fmt(best.v)} (${best.who.map((i) => names[i]).join(" and ")})`],
          [`Line the options up from best to worst and give them the places from the highest number down to 1. Options with equal values share the average of the places they cover.`, `${lines}<br><b>${names[p.oi]}: rank ${rs(r)}</b>`],
        ];
        const trap = `Rank from the best end: the best option gets the highest number, which for ${q.d} is the ${q.dir === "low" ? "lowest" : "highest"} value. `
          + (tied ? (mine ? `Equal values share the average of their places (${names[p.oi]}: ${rs(r)}); giving both the better place scores ${rs(r + 0.5)} and both the worse place ${rs(r - 0.5)}. ` : `Note the tie: ${tied.who.map((i) => names[i]).join(" and ")} share places ${tied.hi} and ${tied.lo}, so each scores ${rs(tied.avg)}. `) : "")
          + (rev !== r ? `Ranking from the wrong end would score ${names[p.oi]} as ${rs(rev)}.` : "");
        const note = `${names[p.oi]} gets rank ${rs(r)} on ${q.d}. All the ranks: ${names.map((x, i) => `${x} ${rs(rk[i])}`).join(", ")}.`;
        // bars on one scale, left in the order given; the best bars turn green, then every rank is written at the right
        const draw = (k) => {
          const rows = [null].concat(p.vals.map((v, i) => ({ label: names[i], v, text: q.fmt(v), c: k >= 1 && v === best.v ? K.ok : K.main })));
          return V.hbars({
            rows, max: Math.max(...p.vals) * 1.45, L: 96, R: 74, label: `Bars of ${q.d} for ${n} ${c.optp}: ${p.vals.map((v, i) => `${names[i]} ${q.fmt(v)}`).join(", ")}`,
            over: (g) => V.tx(g.L + 8, g.y(0) + 4.5, `${q.n}: ${dirText(q)}`, { a: "start", s: 12.5, b: 1 }) // clear of the axis line
              + (k >= 2 ? V.tx(g.R + 38, g.y(0) + 4.5, "rank", { s: 12, t: 1 }) + rk.map((x, i) => V.tx(g.R + 38, g.y(i + 1) + 4.5, rs(x), { s: 13, b: i === p.oi, c: i === p.oi ? K.ok : undefined, t: i !== p.oi })).join("") : ""),
          });
        };
        return { p, chk: { rk, r, rev }, ans: r, dp: 1, tol: 0.05, story, ask: `the rank of ${names[p.oi]} on ${q.d}`, hint: `The best option gets the highest number. Options with equal values share the average of their places, so a rank can end in .5.`, steps, note, trap, draw };
      }
      const n = p.n, crit = p.ki.map((j) => c.crit[j]), kc = crit.length, names = p.r.map((_, i) => nm(c, i));
      const tie = p.r.some((row) => row.some((x) => !Number.isInteger(x))), H = p.r.map((_, i) => totH(p, i)), S = p.r.map(sum);
      const story = `<p>A team must choose ${c.pick}. It ranks ${n} ${c.optp} against ${kc} criteria and weights each criterion by its importance; the weights add up to 1.00. Within each column the most desirable ${c.optl} gets the highest rank (${n} is best, 1 is worst)${tie ? "; options that tie share the average of the places they cover, so a rank can end in .5" : ""}.</p>`;
      // the matrix is the picture: products replace the ranks, then the totals appear
      const matrix = (prod, tot, hi, hi2, cap) => V.table({
        head: ["Option"].concat(crit.map((x) => vh(x.n)), [vh("Total")]),
        rows: [["Weight"].concat(p.w.map(d2), [d2(sum(p.w))])].concat(p.r.map((row, i) => [names[i]].concat(row.map((rv, j) => (prod.includes(i) ? d2(rv * p.w[j]) : rs(rv))), [tot.includes(i) ? d2(H[i]) : ""]))),
        hi, hi2, cap, cls: "qfd pm",
      });
      const capRank = `ranks: ${n} = most desirable, 1 = least${tie ? "; a tie shares the average of its places" : ""}`, capProd = "each cell = rank × weight";
      const cells = (rows) => [].concat(...rows.map((i) => Array.from({ length: kc }, (_, j) => [i + 1, 1 + j])));
      if (want === "tot") {
        const row = p.r[p.oi], pr = row.map((rv, j) => rv * p.w[j]), mn = Math.min(...row), mx = Math.max(...row), hiRow = [[p.oi + 1, 0]].concat(cells([p.oi]));
        const steps = [
          [`Weight each rank: in this option’s row, multiply every rank by the weight at the top of its column.`, crit.map((x, j) => `${x.n}: ${rs(row[j])} × ${d2(p.w[j])} = ${d2(pr[j])}`).join("<br>")],
          [`Add across the row. The sum is the option’s weighted total.`, `Total = ${pr.map(d2).join(" + ")} = ${d2(H[p.oi])}`],
        ];
        const trap = `Weight every rank, then add. The plain sum of this row’s ranks is ${rs(S[p.oi])}; it treats every criterion as equally important, which is exactly what the weights are there to correct. The weights add to 1.00, so the weighted total is an average of the ranks and must lie between this row’s lowest rank (${rs(mn)}) and highest rank (${rs(mx)}): a total outside that range, like the plain sum, cannot be right.`;
        const note = `${names[p.oi]} scores ${d2(H[p.oi])}. All the totals: ${names.map((x, i) => `${x} ${d2(H[i])}`).join(", ")}.`;
        return {
          p, chk: { H, S, pr }, ans: H[p.oi] / 100, dp: 2, story, ask: `the weighted total of ${names[p.oi]}`, hint: "Multiply each rank by its column’s weight, then add across the row. Give it to 2 decimals.", steps, note, trap,
          draw: (k) => matrix(k >= 1 ? [p.oi] : [], k >= 2 ? [p.oi] : [], hiRow, k >= 2 ? [[p.oi + 1, kc + 1]] : [], k >= 1 ? capProd : capRank),
        };
      }
      const win = uniqueMax(H), ps = uniqueMax(S), all = p.r.map((_, i) => i);
      const steps = [
        [`Weight every rank: in each row, multiply every rank by the weight at the top of its column.`, p.r.map((row, i) => `${names[i]}: ${crit.map((x, j) => `${rs(row[j])} × ${d2(p.w[j])} = ${d2(row[j] * p.w[j])}`).join(" · ")}`).join("<br>")],
        [`Add across each row to get the weighted totals.`, p.r.map((row, i) => `${names[i]}: ${row.map((rv, j) => d2(rv * p.w[j])).join(" + ")} = ${d2(H[i])}`).join("<br>")],
        [`The highest weighted total wins.`, `Highest: ${names[win]} (${d2(H[win])})`],
      ];
      const trap = `Choose by weighted total, not by the plain sum of the ranks. `
        + (ps < 0 ? `Here the plain sums are tied at the top, so they cannot choose; the weights can (${names[win]}, ${d2(H[win])}).`
          : ps !== win ? `Adding the ranks alone would pick ${names[ps]} (${rs(S[ps])}), but the weights make the criteria count unequally and ${names[win]} has the highest weighted total (${d2(H[win])}).`
            : `Here the plain sum happens to pick the same option (${names[win]}), but it ignores the weights, so it can pick the wrong option whenever the criteria are not equally important.`);
      const note = `${names[win]} wins with ${d2(H[win])}. All the totals: ${names.map((x, i) => `${x} ${d2(H[i])}`).join(", ")}.`;
      return {
        p, chk: { H, S, win, ps }, ans: win, dp: 0, choices: names, story, ask: "the option the matrix selects", hint: "Work out every row’s weighted total, then compare.", steps, note, trap,
        draw: (k) => matrix(k >= 1 ? all : [], k >= 2 ? all : [], k === 1 || k === 2 ? cells(all) : [], k === 2 ? all.map((i) => [i + 1, kc + 1]) : k >= 3 ? [[win + 1, 0]].concat(cells([win]), [[win + 1, kc + 1]]) : [], k >= 1 ? capProd : capRank),
      };
    },
  });
})();
