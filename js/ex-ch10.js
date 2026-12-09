/* Trainer family for Chapter 10: the Pareto chart. Sort the causes, read the cumulative-percentage line, find the vital few, and
   re-rank with the chapter's severity weights. Format: see ex-ch15.js. Every number shown is computed from the counts, and each step
   uses the numbers as printed, so redoing the arithmetic from the page gives the same result. */
(function () {
  "use strict";
  const T = G.tr, V = T.V, K = V.K, n = T.n, r = T.r, tx = V.tx;
  const sum = (a) => a.reduce((x, y) => x + y, 0), upto = (m) => Array.from({ length: m }, (_, i) => i), ORD = ["first", "second", "third", "fourth", "fifth", "sixth"];
  const WT = { critical: 100, major: 25, minor: 10 }; // the weights the chapter uses for its weighted Pareto (Figure 10.7)
  const SEVC = { critical: K.bad, major: K.lim, minor: K.main };
  const PC = [
    { subj: "Final inspection of handheld scanners", tag: "defects", cats: [["Stains", "minor"], ["Scratches", "minor"], ["Dents", "major"], ["Broken LEDs", "critical"], ["Dead units", "critical"], ["Loose covers", "major"]] },
    { subj: "Claims processing", tag: "errors", cats: [["Name typos", "minor"], ["No signature", "major"], ["Wrong amount", "critical"], ["Late filing", "major"], ["Layout slips", "minor"], ["Double pays", "critical"]] },
    { subj: "The lunch line", tag: "complaints", cats: [["Cold food", "major"], ["Long queue", "minor"], ["Wrong order", "major"], ["Foreign item", "critical"], ["Wrong label", "critical"], ["Dirty trays", "minor"]] },
    { subj: "The carton-packing line", tag: "rejects", cats: [["Smudged label", "minor"], ["Crushed carton", "major"], ["No lot code", "major"], ["Open seal", "critical"], ["Wrong item", "critical"], ["Faded print", "minor"]] },
  ];
  // Two-line names under the bars (the first space splits a long name), bold for the bars in focus
  const names = (f, bw, labs, on) => labs.map((l, i) => {
    const cx = f.L + (i + 0.5) * bw, a = l.indexOf(" "), two = a > 0 && l.length > 7, o = { s: 11, b: !on || on.has(i), t: !!on && !on.has(i) };
    return two ? tx(cx, f.B + 15, l.slice(0, a), o) + tx(cx, f.B + 28, l.slice(a + 1), o) : tx(cx, f.B + 15, l, o);
  }).join("");
  // The figure for each bar goes inside it near the top (white) when the bar is tall enough, otherwise just above it (dark). A bar that is not in focus is grey, so its figure is soft.
  const figures = (f, bw, vals, dim) => vals.map((v, i) => {
    const cx = f.L + (i + 0.5) * bw, y = f.y(v), off = dim && dim.has(i), o = { b: !off, t: off, s: 11.5 };
    return f.B - y >= 28 && !off ? tx(cx, y + 20, n(v, 0), { c: "#fff", b: 1, s: 12 }) : tx(cx, y - 5, n(v, 0), o);
  }).join("");
  const bars = (o) => V.bars({
    vals: o.vals, hi: o.hi, y1: o.y1, line: o.line, lineColor: o.lineColor, colors: o.colors, ylab: o.ylab, H: 240, label: o.label || "Bars of the counts",
    over: (f, bw) => names(f, bw, o.labels, o.hi ? new Set(o.hi) : null) + figures(f, bw, o.vals, o.hi ? new Set(o.vals.map((_, i) => i).filter((i) => !o.hi.includes(i))) : null) + (o.over ? o.over(f, bw) : ""),
  }) + (o.cap || "");
  const refLine = (f, v, c, text) => { const y = f.B - (v / 100) * (f.B - f.T); return V.ln(f.L, y, f.R, y, c, 1.8, "6 4") + tx(f.R + 5, y - 5, text, { a: "start", c, b: 1, s: 11 }); };
  const mark = (f, bw, i, pctv, text, c = K.bad) => {
    const x = f.L + (i + 0.5) * bw, y = f.B - (pctv / 100) * (f.B - f.T);
    return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="7" fill="none" stroke="${K.ink}" stroke-width="2"/>` + (i ? tx(x - 9, y - 11, text, { a: "end", b: 1, s: 12.5, c, h: 1 }) : tx(x, y - 13, text, { b: 1, s: 12.5, c, h: 1 }));
  };
  const swatches = `<p class="trn-cap">${["critical", "major", "minor"].map((s) => `<span class="trn-sw" style="background:${SEVC[s]}"></span>${s} × ${WT[s]}`).join(" ")}</p>`;

  T.add({
    id: "pareto", ch: 10, title: "Build a Pareto chart, find the vital few", pg: "pp. 176–180",
    skill: "Sort the causes with Other last, read the cumulative-percentage line, find the vital few, and re-rank by weighted score when severity matters.",
    tab: "Tab the Pareto features (p. 177) and the weighted example (Figure 10.7, p. 178), and write “weighted score = count × weight; Other goes last” beside them.",
    ex: { ci: 0, kind: "cum", cats: [0, 2, 3, 1], counts: [12, 31, 19, 24], other: 9, m: 3 },
    gen: (R) => {
      const ci = R.int(0, PC.length - 1), kind = R.pick(["cum", "cum", "vital", "weighted", "weighted"]);
      for (let t = 0; t < 600; t++) {
        const k = R.pick([4, 5]), cats = R.shuffle([0, 1, 2, 3, 4, 5]).slice(0, k);
        if (kind === "weighted") {
          const counts = Array.from({ length: k }, () => R.int(4, 38)), sev = cats.map((i) => PC[ci].cats[i][1]);
          const sc = counts.map((c, i) => c * WT[sev[i]]);
          if (new Set(counts).size < k || new Set(sc).size < k || new Set(sev).size < 2 || !sev.includes("critical")) continue;
          const tc = counts.indexOf(Math.max(...counts)), tw = sc.indexOf(Math.max(...sc)), share = (100 * sc[tw]) / sum(sc);
          if (tc === tw || share < 28 || share > 68) continue; // the heaviest bar by score must differ from the tallest by count
          return { ci, kind, cats, counts };
        }
        const base = R.int(22, 46), q = 0.5 + 0.25 * R.f(), sorted = Array.from({ length: k }, (_, i) => Math.max(4, Math.round(base * Math.pow(q, i) * (0.8 + 0.4 * R.f())))).sort((a, b) => b - a);
        if (new Set(sorted).size < k) continue;
        const other = R.int(3, Math.max(4, Math.round(sorted[k - 1] * 1.6))), tot = sum(sorted) + other, counts = R.shuffle(sorted);
        if (tot < 40 || tot > 190) continue;
        const cum = []; sorted.reduce((a, v) => (cum.push(a + v), a + v), 0);
        if (kind === "cum") {
          const m = R.int(2, k - 1);
          if (sum(counts.slice(0, m)) === cum[m - 1]) continue; // the first m as logged must differ from the top m
          return { ci, kind, cats, counts, other, m };
        }
        const m = cum.findIndex((s) => 5 * s >= 4 * tot) + 1;
        if (m < 2 || m > 4 || 100 * cum[m - 2] > 77 * tot || 100 * cum[m - 1] < 82 * tot) continue; // not borderline: the line clearly crosses 80% at bar m
        return { ci, kind, cats, counts, other, m };
      }
      return { ci: 0, kind: "cum", cats: [0, 2, 3, 1], counts: [12, 31, 19, 24], other: 9, m: 3 };
    },
    solve(p) {
      const c = PC[p.ci], kind = p.kind, nm = p.cats.map((i) => c.cats[i][0]), sev = p.cats.map((i) => c.cats[i][1]), cnt = p.counts, k = cnt.length;
      const list = (a, b) => a.map((x, i) => `${x} ${n(b[i], 0)}`).join(", ");
      if (kind === "weighted") {
        const score = cnt.map((v, i) => v * WT[sev[i]]), tot = sum(score), totC = sum(cnt);
        const ord = score.map((_, i) => i).sort((a, b) => score[b] - score[a]), top = ord[0], tc = cnt.indexOf(Math.max(...cnt)), rank = ord.indexOf(tc);
        const share = r((100 * score[top]) / tot, 1), cshare = r((100 * cnt[tc]) / totC, 1);
        const as = cnt.map((v, i) => ({ nm: nm[i], v, s: score[i], sv: sev[i] }));
        return {
          p, chk: { score, tot, totC, top, tc, share, cshare, rank }, ans: share, dp: 1,
          story: `${c.subj} logged these ${c.tag}, with each type's severity: ${as.map((x) => `${x.nm} ${n(x.v, 0)} (${x.sv})`).join(", ")}. Weight them: critical = 100, major = 25, minor = 10.`,
          ask: "the percent of all weighted points held by the top bar of the weighted Pareto", hint: "Give 1 decimal.",
          steps: [
            [`The weighted score of each cause is its count × its severity weight (critical 100, major 25, minor 10).`, as.map((x) => `${x.nm} = ${n(x.v, 0)} × ${WT[x.sv]} = ${n(x.s, 0)}`).join("<br>")],
            [`The total is the sum of all the scores. It is the 100% the chart is measured against.`, `total = ${score.map((x) => n(x, 0)).join(" + ")} = ${n(tot, 0)}`],
            [`Rank by weighted score, not by count. The top bar is the largest score: ${nm[top]}. Its share of the total is the answer.`, `share = ${n(score[top], 0)} ÷ ${n(tot, 0)} × 100 = ${n(share, 1)}`],
          ],
          note: `${nm[top]} ${n(score[top], 0)} of ${n(tot, 0)} points · ${n(share, 1)}%`,
          trap: `By count, ${nm[tc]} is the tallest bar (${n(cnt[tc], 0)} of ${n(totC, 0)}, ${n(cshare, 1)}%), so a plain count Pareto would put it first. Weighted by severity it ranks ${ORD[rank]}, and ${nm[top]} comes first. Choose the measure that matches the goal.`,
          draw: (kk) => {
            const byC = cnt.map((_, i) => i).sort((a, b) => cnt[b] - cnt[a]), cols = (idx) => idx.map((i) => SEVC[sev[i]]);
            if (kk < 1) return bars({ labels: byC.map((i) => nm[i]), vals: byC.map((i) => cnt[i]), colors: cols(byC), ylab: "Count", cap: swatches });
            if (kk < 3) return bars({ labels: nm, vals: score, colors: cols(nm.map((_, i) => i)), ylab: "Weighted points", cap: swatches, over: kk >= 2 ? (f) => tx(f.R, f.T - 3, `total ${n(tot, 0)} points`, { a: "end", b: 1, s: 12.5 }) : null });
            return bars({
              labels: ord.map((i) => nm[i]), vals: ord.map((i) => score[i]), colors: cols(ord), y1: tot, ylab: "Weighted points", cap: swatches,
              line: ord.map((_, j) => (100 * sum(ord.slice(0, j + 1).map((i) => score[i]))) / tot),
              lineColor: K.ink, over: (f, bw) => mark(f, bw, 0, (100 * score[top]) / tot, `${n(share, 1)}%`, K.ink),
            });
          },
        };
      }
      // cum / vital: the named causes sorted from largest to smallest, Other last
      const other = p.other, m = p.m, tot = sum(cnt) + other, ord = cnt.map((_, i) => i).sort((a, b) => cnt[b] - cnt[a]), sn = ord.map((i) => nm[i]), sc = ord.map((i) => cnt[i]);
      const run = sc.map((_, i) => sum(sc.slice(0, i + 1))), pc = (s) => r((100 * s) / tot, 1), line = run.map((s) => (100 * s) / tot).concat(100);
      const S1 = [`Rank the named causes from the largest count to the smallest. Other goes last, however tall it is. The total counts every bar, Other included.`,
        `${list(sn, sc)}, Other ${n(other, 0)}<br>total = ${sc.concat(other).map((x) => n(x, 0)).join(" + ")} = ${n(tot, 0)}`];
      const smallest = Math.min(...sc), otherTall = other > smallest ? ` Other (${n(other, 0)}) is taller than ${sn[sc.indexOf(smallest)]} (${n(smallest, 0)}), but it still goes last.` : "";
      const full = { labels: sn.concat("Other"), vals: sc.concat(other), y1: tot };
      if (kind === "cum") {
        const S = run[m - 1], ans = pc(S), rec = sum(cnt.slice(0, m)), recp = pc(rec), exc = r((100 * S) / (tot - other), 1);
        return {
          p, chk: { tot, S, ans, rec, recp, exc, run, sn, sc }, ans, dp: 1,
          story: `${c.subj} logged ${n(tot, 0)} ${c.tag}, tallied by cause in this order: ${list(nm, cnt)}, and Other (the small causes pooled) ${n(other, 0)}.`,
          ask: `the cumulative percentage at bar ${m} of the Pareto chart (bar 1 is the tallest)`, hint: "Give 1 decimal.",
          steps: [
            S1,
            [`The cumulative line at bar ${m} counts the first ${m} bars from the left, bar ${m} included.`, `bars 1–${m} = ${sc.slice(0, m).map((x) => n(x, 0)).join(" + ")} = ${n(S, 0)}`],
            [`Divide by the total of all the bars, not by the named causes alone, and convert to a percent.`, `cumulative % = ${n(S, 0)} ÷ ${n(tot, 0)} × 100 = ${n(ans, 1)}`],
          ],
          note: `after bar ${m}: ${n(S, 0)} of ${n(tot, 0)} · ${n(ans, 1)}%`,
          trap: `Sort first: adding the first ${m} causes in the order they were logged gives ${n(rec, 0)} ÷ ${n(tot, 0)} × 100 = ${n(recp, 1)}%, not ${n(ans, 1)}%. And Other belongs in the total: dividing by the named causes alone (${n(tot - other, 0)}) would give ${n(exc, 1)}%.${otherTall}`,
          draw: (kk) => {
            if (kk < 1) return bars({ labels: nm.concat("Other"), vals: cnt.concat(other) });
            if (kk < 2) return bars(full);
            if (kk < 3) return bars(Object.assign({}, full, { hi: upto(m) }));
            return bars(Object.assign({}, full, { hi: upto(m), line, over: (f, bw) => mark(f, bw, m - 1, line[m - 1], `${n(ans, 1)}%`) }));
          },
        };
      }
      // vital: how many named bars until the line reaches 80%
      const k20 = Math.max(1, Math.round(0.2 * (k + 1))), ans = m;
      return {
        p, chk: { tot, run, m, k20, first: pc(sc[0]), sn, sc }, ans, dp: 0, tol: 0.5,
        story: `${c.subj} logged ${n(tot, 0)} ${c.tag}, tallied by cause in this order: ${list(nm, cnt)}, and Other (the small causes pooled) ${n(other, 0)}.`,
        ask: "the number of bars, not counting Other, needed for the cumulative line to reach at least 80%", hint: "A whole number.",
        steps: [
          S1,
          [`Add the bars one at a time from the left. After each bar the line stands at that running total ÷ the total × 100.`,
            run.slice(0, m).map((s, i) => `after bar ${i + 1} = ${i ? `(${sc.slice(0, i + 1).map((x) => n(x, 0)).join(" + ")})` : n(sc[0], 0)} ÷ ${n(tot, 0)} × 100 = ${n(pc(s), 1)}`).join("<br>")],
          [`The vital few are the bars up to the first one that reaches 80%. Other, the trivial many, is never counted.`, `bar ${m} is the first at or above 80%: ${n(pc(run[m - 1]), 1)} ≥ 80 and ${n(pc(run[m - 2]), 1)} &lt; 80<br>bars needed = ${m}`],
        ],
        note: `the line reaches 80% at bar ${m} (${n(pc(run[m - 1]), 1)}%)`,
        trap: `The 80:20 rule is a rule of thumb, not a calculation. “20% of the bars” would be about ${k20} of the ${k + 1}, and that one bar holds only ${n(pc(sc[0]), 1)}%. Read where the cumulative line first reaches 80%, and leave Other out of the count.${otherTall}`,
        draw: (kk) => {
          if (kk < 1) return bars({ labels: nm.concat("Other"), vals: cnt.concat(other) });
          if (kk < 2) return bars(full);
          if (kk < 3) return bars(Object.assign({}, full, { line, over: (f) => refLine(f, 80, K.lim, "80%") }));
          return bars(Object.assign({}, full, { line, hi: upto(m), over: (f, bw) => refLine(f, 80, K.lim, "80%") + mark(f, bw, m - 1, line[m - 1], `${m} bars`) }));
        },
      };
    },
  });
})();
