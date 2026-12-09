/* Trainer families for Chapter 5: QFD column weights (the house of quality).
   Format: see ex-ch15.js. Every number shown is computed here from the inputs, and every step uses the numbers as printed.
   The 9-3-1 scores are a convention the problem states, not a standard; the matrix itself is the picture. */
(function () {
  "use strict";
  const T = G.tr, V = T.V, n = T.n;

  const CTX = [
    { what: "a travel mug", whats: ["Easy to open", "Doesn't leak", "Light to carry", "Keeps drinks hot"], hows: ["Lid torque", "Seal compression", "Wall thickness", "Vacuum gap"] },
    { what: "a parcel delivery service", whats: ["Arrives on time", "Right items", "Easy to track", "Low cost"], hows: ["Dispatch time", "Pick accuracy", "Tracking updates", "Delivery cost"] },
    { what: "an office chair", whats: ["Comfortable all day", "Adjustable", "Looks professional", "Lasts for years"], hows: ["Seat foam density", "Adjustment range", "Fabric finish", "Frame strength"] },
    { what: "a clinic visit", whats: ["Short wait", "Friendly staff", "Clear instructions", "Easy booking"], hows: ["Wait time", "Staff training hours", "Handout readability", "Booking steps"] },
    { what: "a laptop", whats: ["Long battery life", "Light to carry", "Fast", "Durable"], hows: ["Battery capacity", "Casing weight", "Processor speed", "Hinge cycles"] },
  ];
  const SYM = { 0: "—", 1: "△ 1", 3: "○ 3", 9: "● 9" };
  const sum = (a) => a.reduce((s, v) => s + v, 0);
  const LEGEND = "● 9 strong · ○ 3 moderate · △ 1 weak · — none, scored 0";

  // column weights, plain column sums of the scores, and the 3-2-1 slip (strong 3, moderate 2, weak 1)
  const calc = (imp, rel) => {
    const nh = rel[0].length, cols = Array.from({ length: nh }, (_, j) => j);
    const W = cols.map((j) => sum(imp.map((m, i) => m * rel[i][j]))), U = cols.map((j) => sum(rel.map((r) => r[j])));
    const S = cols.map((j) => sum(imp.map((m, i) => m * ({ 0: 0, 1: 1, 3: 2, 9: 3 })[rel[i][j]])));
    return { W, U, S, nh };
  };
  const uniqueMax = (a) => { const m = Math.max(...a), at = a.map((v, i) => i).filter((i) => a[i] === m); return at.length === 1 ? at[0] : -1; };

  T.add({
    id: "qfdwt", ch: 5, title: "QFD column weights", pg: "pp. 93–94",
    skill: "Column weight = Σ (importance × relationship score: 9 strong, 3 moderate, 1 weak, 0 none), then rank the technical requirements.",
    tab: "Write “column weight = Σ importance × (9, 3, 1 or 0)” under the matrix, and “blank = 0; 9-3-1 is a convention, not a standard”.",
    ex: { want: "top", ci: 0, wi: [0, 1, 2], ho: [0, 1, 2], imp: [4, 5, 2], rel: [[9, 3, 0], [3, 9, 1], [0, 0, 9]] },
    gen: (R) => {
      const want = R.pick(["col", "col", "col", "top", "top"]);
      for (let t = 0; t < 8000; t++) {
        const ci = R.int(0, CTX.length - 1), nw = R.pick([3, 4, 4]), nh = 3; // three technical requirements keep the matrix inside a phone screen
        const wi = R.shuffle([0, 1, 2, 3]).slice(0, nw), ho = R.shuffle([0, 1, 2, 3]).slice(0, nh);
        const imp = Array.from({ length: nw }, () => R.int(1, 5));
        if (new Set(imp).size < Math.min(3, nw)) continue;
        const rel = Array.from({ length: nw }, () => Array.from({ length: nh }, () => R.pick([0, 0, 1, 3, 3, 9, 9])));
        if (rel.some((row) => row.every((v) => v === 0)) || Array.from({ length: nh }, (_, j) => rel.filter((r) => r[j] > 0).length).some((c) => c < 2)) continue;
        const { W, U, S } = calc(imp, rel);
        if (want === "col") {
          const col = R.int(0, nh - 1), w = W[col], plain = sum(imp.filter((m, i) => rel[i][col] > 0));
          if (w < 15 || w > 120 || [U[col], S[col], plain].some((v) => Math.abs(v - w) < 3)) continue;
          return { want, ci, wi, ho, imp, rel, col };
        }
        const win = uniqueMax(W), s = W.slice().sort((a, b) => b - a);
        if (win < 0 || s[0] - s[1] < 6) continue;
        if (R.f() < 0.87 && (uniqueMax(U) < 0 || uniqueMax(U) === win)) continue; // about half the time the plain sum of the scores points to a different column
        return { want, ci, wi, ho, imp, rel };
      }
      throw new Error("qfdwt: no matrix found");
    },
    solve(p) {
      const c = CTX[p.ci], nw = p.imp.length, wn = p.wi.map((i) => c.whats[i]), hn = p.ho.map((j) => c.hows[j]);
      const { W, U, S, nh } = calc(p.imp, p.rel), want = p.want, win = uniqueMax(W);
      const story = `<p>A team builds a house of quality for ${c.what}. Each customer requirement is rated for importance, from 1 (low) to 5 (high). Each cell of the relationship matrix is scored 9 for a strong link, 3 for a moderate one, 1 for a weak one and 0 (a dash) for none.${want === "top" ? " The team will design first for the technical requirement with the highest column weight." : ""}</p>`;
      // the matrix is the picture: highlights mark the cells being used, the last row gets the column weights as they are found
      const vh = (t) => `<span class="qh">${t}</span>`; // the column headings turn upright on a phone, as they do on a real house of quality
      const matrix = (hiC, hiB, w, hid) => V.table({
        head: ["Customer requirement", vh("Importance")].concat(hn.map(vh)),
        rows: wn.map((nm, i) => [nm, String(p.imp[i])].concat(p.rel[i].map((v) => SYM[v]))).concat([["Column weight", ""].concat(hn.map((_, j) => (hid.includes(j) ? "?" : w.includes(j) ? String(W[j]) : "")))]),
        hi: hiC, hi2: hiB, cap: LEGEND, cls: "qfd",
      });
      const rows = Array.from({ length: nw }, (_, i) => i);
      if (want === "col") {
        const j = p.col, w = W[j], prods = rows.map((i) => p.imp[i] * p.rel[i][j]), plain = sum(p.imp.filter((m, i) => p.rel[i][j] > 0));
        return {
          p, chk: { W, w, U, S }, ans: w, dp: 0, tol: 0.5, story,
          ask: `the column weight of “${hn[j]}”`, hint: "A whole number. Strong = 9, moderate = 3, weak = 1, a dash = 0.",
          steps: [
            [`Go down the column of this technical requirement. For each customer requirement, multiply its importance by the relationship score in the column. A dash scores 0.`, rows.map((i) => `${wn[i]}: ${p.imp[i]} × ${p.rel[i][j]} = ${prods[i]}`).join("<br>")],
            [`The column weight is the sum of those products.`, `Column weight = ${prods.join(" + ")} = ${w}`],
          ],
          note: `${hn[j]}: ${w}. All the columns: ${hn.map((h, x) => `${h} ${W[x]}`).join(", ")}.`,
          trap: `Multiply each importance by the score in that column, then add; a dash is 0. Adding the scores alone gives ${U[j]}, scoring strong, moderate and weak as 3, 2 and 1 gives ${S[j]}, and adding only the importances of the linked requirements gives ${plain}. Use the scale the problem states: 9-3-1 is a convention, not a standard, and column weights are optional.`,
          draw: (k) => matrix(k >= 1 ? rows.map((i) => [i, 1]).concat(rows.map((i) => [i, 2 + j])) : [], k >= 2 ? [[nw, 2 + j]] : [], k >= 2 ? [j] : [], k < 2 ? [j] : []),
        };
      }
      const uw = uniqueMax(U), differs = uw >= 0 && uw !== win;
      const colLine = (j) => `${hn[j]}: ${rows.map((i) => `${p.imp[i]} × ${p.rel[i][j]}`).join(" + ")} = ${rows.map((i) => p.imp[i] * p.rel[i][j]).join(" + ")} = ${W[j]}`;
      const all = hn.map((_, j) => j);
      return {
        p, chk: { W, win, U, S }, ans: win, dp: 0, choices: hn, story,
        ask: "the technical requirement with the highest column weight", hint: "Work out every column, then compare.",
        steps: [
          [`Work out the column weight of every technical requirement. In each column, multiply every importance by its score and add.`, all.map(colLine).join("<br>")],
          [`The highest column weight marks the technical requirement to design for first.`, `Highest column weight: ${hn[win]} (${W[win]})`],
        ],
        note: `${hn[win]} (${W[win]}). All the columns: ${hn.map((h, x) => `${h} ${W[x]}`).join(", ")}.`,
        trap: `Rank by the importance-weighted column weights, not by the plain sum of the scores or the number of links. ${differs ? `The plain sums would pick ${hn[uw]} (${U[uw]}), but ${hn[win]} has the highest column weight (${W[win]}). ` : ""}9-3-1 is a convention, not a standard, and column weights are optional.`,
        draw: (k) => matrix(k === 1 ? all.map((j) => [nw, 2 + j]) : k >= 2 ? all.filter((j) => j !== win).map((j) => [nw, 2 + j]) : [], k >= 2 ? [[nw, 2 + win]] : [], k >= 1 ? all : [], []),
      };
    },
  });
})();
