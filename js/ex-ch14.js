/* Trainer families for Chapter 14: measurement system analysis. See ex-ch15.js for the family format.
   Every number a learner sees is computed here from the inputs, rounded as it is printed, and the next line is built from the printed one. */
(function () {
  "use strict";
  const T = G.tr, V = T.V, K = V.K, n = T.n, r = T.r;

  // AIAG constants as the chapter prints them (p. 240): K1 by trials, K2 by appraisers, K3 for 10 parts, and ndc = 1.41 × PV ÷ GRR.
  const K1 = { 2: 0.8862, 3: 0.5908 }, K2 = { 2: 0.7071, 3: 0.5231 }, K3 = 0.3146, PARTS = 10, NDC = 1.41;
  const BANDS = ["Acceptable (under 10%)", "Conditional (10% to 30%)", "Unacceptable (over 30%)"];
  const band = (pct) => (pct < 10 ? 0 : pct <= 30 ? 1 : 2);
  const BAND_WORD = ["acceptable", "conditional", "unacceptable"];
  const sum = (a) => a.reduce((x, y) => x + y, 0);
  const decs = (v) => (String(v).split(".")[1] || "").length;
  // The gauge under the ladder: a 0–50% scale in three bands, with a marker once the percentage is known. g is the hbars geometry; y the top of the gauge; text the printed percentage.
  const gauge = (g, y, pct, text, label) => {
    const L = g.L, W = g.R - g.L, X = (v) => L + (Math.min(v, 50) / 50) * W, bar = [[0, 10, K.ok, "acceptable"], [10, 30, K.lim, "conditional"], [30, 50, K.bad, "unacceptable"]];
    let s = V.tx(L - 8, y + 21, label, { a: "end", s: 12.5, b: 1 });
    bar.forEach(([a, b, c, w]) => { s += `<rect x="${X(a).toFixed(1)}" y="${y + 8}" width="${(X(b) - X(a) - 1.5).toFixed(1)}" height="18" rx="2" fill="${c}" opacity=".85"/>` + V.tx((X(a) + X(b)) / 2, y + 41, w, { s: 11, t: 1 }); });
    s += V.tx(X(10), y + 56, "10%", { s: 11, t: 1 }) + V.tx(X(30), y + 56, "30%", { s: 11, t: 1 }); // under the bar, clear of the marker
    if (pct !== null) s += `<path d="M${X(pct).toFixed(1)},${y + 7} l-6.5,-9 h13 z" fill="${K.ink}"/>` + V.ln(X(pct), y + 7, X(pct), y + 27, K.ink, 2) + V.tx(Math.min(X(pct), g.R - 14), y - 12, text, { b: 1, s: 12.5 });
    return s;
  };

  /* ---------- the AIAG average-and-range worksheet ---------- */
  const CTX = [
    { w: "fill weight of a sachet", u: "g" },
    { w: "seal strength", u: "N" },
    { w: "fastener torque", u: "N·m" },
    { w: "coating thickness", u: "µm" },
    { w: "", u: "", hb: true },
  ];
  const WANT = {
    ev: ["EV, the repeatability (equipment variation)", ["in", "ev"]],
    av: ["AV, the reproducibility (appraiser variation)", ["in", "ev", "av"]],
    grr: ["GRR, the combined repeatability and reproducibility", ["in", "ev", "av", "grr"]],
    pct: ["%GRR, the gage's share of the total variation (TV)", ["in", "ev", "av", "grr", "pv", "tv", "pct"]],
    verdict: ["the verdict on this gage, judged by %GRR of the total variation", ["in", "ev", "av", "grr", "pv", "tv", "pct"]],
    ndc: ["ndc, the number of distinct categories", ["in", "ev", "av", "grr", "pv", "ndc"]],
  };

  const calc = (p) => {
    const d = p.d, k1 = K1[p.t], k2 = K2[p.A], pd = d === 5 ? 2 : 1;
    const rbar = r(sum(p.ars) / p.A, 4), xd = r(p.hi - p.lo, 4), ev = r(rbar * k1, d);
    const a1 = r(Math.pow(xd * k2, 2), d + 2), a2 = r((ev * ev) / (PARTS * p.t), d + 2), a3 = r(a1 - a2, d + 2), av = r(Math.sqrt(a3), d);
    const g2 = r(ev * ev + av * av, d + 2), grr = r(Math.sqrt(g2), d), pv = r(p.rp * K3, d);
    const t2 = r(grr * grr + pv * pv, d + 2), tv = r(Math.sqrt(t2), d), pct = r((100 * grr) / tv, pd);
    const nr = (NDC * pv) / grr, nraw = r(nr, 2), ndc = Math.floor(nr + 1e-9);
    return { k1, k2, rbar, xd, ev, a1, a2, a3, av, g2, grr, pv, t2, tv, pct, pd, nraw, ndc, frac: nr - ndc, band: band(pct) };
  };

  T.add({
    id: "grr", ch: 14, title: "Gage R&R from the worksheet: EV, AV, GRR, %GRR and ndc", pg: "pp. 234–241",
    skill: "From the worksheet's averages and ranges to repeatability, reproducibility, %GRR and the number of distinct categories.",
    tab: "Tab Figure 14.6 (p. 240) and copy the K₁, K₂, K₃ and D₄ values onto the tab. Write the formula for AV with its subtraction term, because it is the one people get wrong.",
    ex: { ci: 4, A: 3, t: 3, ars: [0.184, 0.513, 0.328], hi: 0.1903, lo: -0.2543, rp: 3.511, d: 5, want: "pct" },
    gen: (R) => {
      for (;;) {
        const ci = R.int(0, 3), A = R.pick([2, 3, 3]), t = R.pick([2, 3, 3]), want = R.pick(["ev", "av", "grr", "pct", "pct", "ndc", "verdict"]);
        const pct = R.pick([4, 6, 8, 13, 16, 19, 22, 25, 28, 34, 38, 44]) + R.dec(-0.9, 0.9, 1);
        const rp = R.dec(2.2, 6.4, 3), pvT = rp * K3, q = pct / 100, grrT = (pvT * q) / Math.sqrt(1 - q * q), sh = R.pick([0.3, 0.45, 0.6, 0.75]);
        const evT = grrT * Math.sqrt(sh), avT = grrT * Math.sqrt(1 - sh), rbT = evT / K1[t];
        const w = Array.from({ length: A }, () => R.dec(0.6, 1.4, 2)), wm = sum(w) / A, ars = w.map((v) => +((rbT * v) / wm).toFixed(3));
        const xdT = Math.sqrt(avT * avT + (evT * evT) / (PARTS * t)) / K2[A], lo = R.dec(-0.35, 0.15, 3), hi = +(lo + xdT).toFixed(3);
        const p = { ci, A, t, ars, hi, lo, rp, d: 4, want };
        if (ars.some((v) => v < 0.004) || hi - lo < 0.02) continue;
        const q2 = calc(p);
        if (!(q2.a3 > 0.2 * q2.a1) || q2.pct > 49 || Math.abs(q2.pct - 10) < 0.8 || Math.abs(q2.pct - 30) < 0.8 || q2.frac < 0.06 || q2.frac > 0.94) continue;
        return p;
      }
    },
    solve(p) {
      const c = CTX[p.ci], d = p.d, q = calc(p), f = (v) => n(v, d), f2 = (v) => n(v, d + 2), w = WANT[p.want], ids = w[1], last = ids[ids.length - 1];
      const hd = Math.max(decs(p.hi), decs(p.lo), 3), u = c.u ? ` ${c.u}` : "";
      const verdictWord = BAND_WORD[q.band], other = p.t === 3 ? 2 : 3;
      const ans = { ev: q.ev, av: q.av, grr: q.grr, pct: q.pct, ndc: q.ndc, verdict: q.band }[p.want];
      const list = (a) => a.map((v, i) => `${"ABC"[i]} ${n(v, 3)}`).join(", ");
      const table = V.table({ head: ["Worksheet entry", `Value${c.u ? " (" + c.u + ")" : ""}`], rows: [["Average range R̄ of each appraiser", list(p.ars)], ["Average of all readings by each appraiser", `largest ${n(p.hi, hd)}, smallest ${n(p.lo, hd)}`], ["Range of the part averages, Rp", n(p.rp, 3)]] });
      const S = {
        in: [`Two summary numbers come off the worksheet first. R̿ is the mean of the appraisers' average ranges; it carries the repeatability. X̄<sub>DIFF</sub> is the largest appraiser average minus the smallest; it carries the reproducibility.`,
          `R̿ = (${p.ars.map((v) => n(v, 3)).join(" + ")}) ÷ ${p.A} = ${n(sum(p.ars), 3)} ÷ ${p.A} = ${n(q.rbar, 4)}<br>X̄<sub>DIFF</sub> = ${n(p.hi, hd)} − (${n(p.lo, hd)}) = ${n(q.xd, 4)}`],
        ev: [`EV (equipment variation, repeatability) turns R̿ into a standard deviation. K₁ depends on the number of trials: ${p.t} trials → ${q.k1} (with ${other} trials it would be ${K1[other]}).`,
          `EV = R̿ × K₁ = ${n(q.rbar, 4)} × ${q.k1} = ${f(q.ev)}`],
        av: [`AV (appraiser variation, reproducibility) starts from X̄<sub>DIFF</sub> × K₂, with K₂ set by the number of appraisers (${p.A} → ${q.k2}). That figure still contains some repeatability, because every appraiser average carries a share of EV. Subtract EV² ÷ (n·r), n parts times r trials, before the root. This subtraction is the step people forget.`,
          `(X̄<sub>DIFF</sub> × K₂)<sup>2</sup> = (${n(q.xd, 4)} × ${q.k2})<sup>2</sup> = ${f2(q.a1)}<br>EV<sup>2</sup> ÷ (n·r) = ${f(q.ev)}<sup>2</sup> ÷ (${PARTS} × ${p.t}) = ${f2(q.a2)}<br>AV<sup>2</sup> = ${f2(q.a1)} − ${f2(q.a2)} = ${f2(q.a3)}<br>AV = √${f2(q.a3)} = ${f(q.av)}`],
        grr: [`EV and AV are standard deviations, so they add as a root-sum-square, never EV + AV.`,
          `GRR<sup>2</sup> = EV<sup>2</sup> + AV<sup>2</sup> = ${f(q.ev)}<sup>2</sup> + ${f(q.av)}<sup>2</sup> = ${f2(q.g2)}<br>GRR = √${f2(q.g2)} = ${f(q.grr)}`],
        pv: [`PV (part variation) turns Rp, the range of the part averages, into a standard deviation. K₃ depends on the number of parts: ${PARTS} parts → ${K3}.`,
          `PV = Rp × K₃ = ${n(p.rp, 3)} × ${K3} = ${f(q.pv)}`],
        tv: [`The total variation combines the gage and the parts, again as a root-sum-square.`,
          `TV<sup>2</sup> = GRR<sup>2</sup> + PV<sup>2</sup> = ${f(q.grr)}<sup>2</sup> + ${f(q.pv)}<sup>2</sup> = ${f2(q.t2)}<br>TV = √${f2(q.t2)} = ${f(q.tv)}`],
        pct: [`%GRR is the gage's share of the total variation. The handbook's bands: under 10% acceptable, 10% to 30% conditional, over 30% unacceptable. ${n(q.pct, q.pd)}% is ${verdictWord}.`,
          `%GRR = 100 × GRR ÷ TV = 100 × ${f(q.grr)} ÷ ${f(q.tv)} = ${n(q.pct, q.pd)}%`],
        ndc: [`The number of distinct categories counts how many groups of parts the gage can tell apart. It uses PV and GRR (not TV), and it is truncated, not rounded. Process control needs 5 or more.`,
          `ndc = 1.41 × PV ÷ GRR = 1.41 × ${f(q.pv)} ÷ ${f(q.grr)} = ${n(q.nraw, 2)} → ${q.ndc}`],
      };
      const traps = {
        ev: `K₁ goes with the number of trials, not appraisers or parts. With the other constant (${K1[other]}) you would get ${f(r(q.rbar * K1[other], d))}, which is exactly the distractor to expect.`,
        av: `Leaving out the subtraction gives X̄<sub>DIFF</sub> × K₂ = ${f(r(q.xd * q.k2, d))}, a little above the true AV of ${f(q.av)}; that is the wrong option built from the common slip. K₂ goes with the number of appraisers (${p.A} → ${q.k2}).`,
        grr: `EV and AV are standard deviations, so they do not add: EV + AV = ${f(r(q.ev + q.av, d))}, but GRR = √(EV² + AV²) = ${f(q.grr)}.`,
        pct: `%GRR is a share of total variation, not of the tolerance, and TV is a root-sum-square: TV = ${f(q.tv)}, not GRR + PV = ${f(r(q.grr + q.pv, d))} (which would give ${n(r((100 * q.grr) / (q.grr + q.pv), q.pd), q.pd)}%). The verdict changes with the base, so check what the question divides by.`,
        verdict: `The bands apply to the base you divide by. Here ${n(q.pct, q.pd)}% of the total variation is ${verdictWord}, but the same GRR measured against the tolerance (P/T) can fall in a different band.`,
        ndc: `Truncate, do not round: ${n(q.nraw, 2)} gives ${q.ndc}${q.frac >= 0.5 ? `, and rounding to ${q.ndc + 1} would be the wrong answer` : ""}. The ratio uses PV, not TV, so ndc needs no TV step.`,
      };
      const steps = ids.map((id) => S[id]);
      return {
        p, ans, dp: p.want === "pct" ? q.pd : d, chk: { ...q }, unit: p.want === "pct" ? "%" : "",
        ...(p.want === "ndc" ? { tol: 0.05, dp: 0 } : {}),
        ...(p.want === "verdict" ? { choices: BANDS } : {}),
        story: `<p>${c.hb ? `The handbook's worked gage R&amp;R example (Table 14.1): ${PARTS} parts, ${p.A} appraisers, ${p.t} trials.` : `A gage R&amp;R study of the ${c.w} (${c.u}) used ${PARTS} parts, ${p.A} appraisers and ${p.t} trials.`} The worksheet reads:</p>${table}`,
        ask: w[0], hint: { ev: `Round to ${d} decimals.`, av: `Round to ${d} decimals.`, grr: `Round to ${d} decimals.`, pct: `Give a percent with ${q.pd} decimal${q.pd > 1 ? "s" : ""}.`, ndc: "Truncate to a whole number.", verdict: "" }[p.want],
        steps,
        note: `R̿ ${n(q.rbar, 4)} · X̄<sub>DIFF</sub> ${n(q.xd, 4)} · EV ${f(q.ev)} · AV ${f(q.av)} · GRR ${f(q.grr)} · PV ${f(q.pv)} · TV ${f(q.tv)} · %GRR ${n(q.pct, q.pd)}% (${verdictWord}) · ndc ${q.ndc}`,
        trap: traps[p.want],
        draw(k) {
          const done = new Set(ids.slice(0, k)), mx = q.tv * 1.0, showTV = p.want !== "ndc", gaugeOn = p.want === "pct" || p.want === "verdict";
          const row = (id, label, v, c2) => (done.has(id) ? { label, v, c: c2, text: f(v) } : { label, v: null });
          const rows = [
            done.has("in") ? { label: "R̿", v: q.rbar, c: K.soft, thin: true, text: n(q.rbar, 4) } : { label: "R̿", v: null },
            row("ev", "EV", q.ev, K.main),
            done.has("in") ? { label: "X̄ diff", v: q.xd, c: K.soft, thin: true, text: n(q.xd, 4) } : { label: "X̄ diff", v: null },
            row("av", "AV", q.av, K.main),
            row("grr", "GRR", q.grr, K.lim),
            row("pv", "PV", q.pv, K.ok),
          ];
          if (showTV) rows.push(row("tv", "TV", q.tv, K.ink));
          const nr = rows.length, H = 10 + nr * 34 + 12 + (gaugeOn ? 76 : p.want === "ndc" ? 34 : 0);
          return V.hbars({
            rows, max: mx, H, L: 74, label: "Bars to one scale: the gage's repeatability, reproducibility and combined R&R against part and total variation",
            over(g) {
              let s = "";
              if (done.has("ndc")) {
                const cell = q.grr / NDC, y = g.y(5);
                for (let j = 0; j < q.ndc; j++) { const x0 = g.x(j * cell), x1 = g.x((j + 1) * cell); s += (j ? V.ln(x0, y - 11, x0, y + 11, "#fff", 2.2) : "") + V.tx((x0 + x1) / 2, y + 4.5, String(j + 1), { c: "#fff", b: 1, s: 12.5 }); }
                s += V.tx(g.L, g.y(6) + 4, `${q.ndc} whole cells of GRR ÷ 1.41 fit in PV, so ndc = ${q.ndc}`, { a: "start", b: 1, s: 12.5, c: K.ok });
              }
              if (gaugeOn) s += gauge(g, 10 + nr * 34 + 22, done.has("pct") ? q.pct : null, `${n(q.pct, q.pd)}%`, "%GRR");
              return s;
            },
          });
        },
      };
    },
  });

  /* ---------- precision-to-tolerance against %GRR: one gage, two yardsticks ---------- */
  const PCTX = [
    { w: "sachet fill weight", u: "g", t: 10 },
    { w: "bore diameter", u: "mm", t: 25 },
    { w: "seal width", u: "mm", t: 12 },
    { w: "bottle fill volume", u: "ml", t: 500 },
  ];
  const PWANT = {
    pt: ["P/T, the precision-to-tolerance ratio", ["tol", "grr", "pt", "tv"]],
    verdict: ["the verdict on this gage, judged by P/T", ["tol", "grr", "pt", "tv"]],
    pct: ["%GRR, the gage's share of the total variation (TV)", ["grr", "tv"]],
    need: ["the smallest tolerance that brings P/T down to 10%", ["grr", "need"]],
  };
  const pcalc = (p) => {
    const tol = p.usl === undefined ? NaN : r(p.usl - p.lsl, 2), kk = p.k, mult = p.want === "pct" ? 1 : kk;
    const g2 = r(p.ev * p.ev + p.av * p.av, 6), grr = r(Math.sqrt(g2), 4), gs = r(mult * grr, 4);
    const pt = r((100 * gs) / tol, 1), t2 = r(grr * grr + p.pv * p.pv, 6), tv = r(Math.sqrt(t2), 4), ts = r(mult * tv, 4), pct = r((100 * grr) / tv, 1);
    return { tol, g2, grr, gs, pt, t2, tv, ts, pct, need: r((100 * gs) / 10, 2), mult };
  };

  T.add({
    id: "pt", ch: 14, title: "P/T and %GRR: the same gage against two yardsticks", pg: "pp. 234–244",
    skill: "Precision-to-tolerance divides the gage's spread by the tolerance; %GRR divides by the total variation. Work both and see why the base decides the verdict.",
    tab: "Tab the P/T paragraph (%GRR = 100 × 6 × GRR ÷ tolerance) next to the acceptance table (10% and 30%), and write the base each percentage divides by.",
    ex: { ci: 0, ev: 0.16, av: 0.13, pv: 0.55, lsl: 7.6, usl: 12.4, k: 6, want: "pt" },
    gen: (R) => {
      for (;;) {
        const ci = R.int(0, 3), c = PCTX[ci], k = R.pick([6, 6, 6, 5.15]), want = R.pick(["pt", "pt", "pct", "verdict", "need"]);
        const pv = R.dec(0.25, 1.4, 3), pctT = R.pick([5, 8, 14, 18, 22, 26, 33, 38, 44]) + R.dec(-1, 1, 1), q = pctT / 100;
        const grrT = (pv * q) / Math.sqrt(1 - q * q), sh = R.pick([0.35, 0.5, 0.65]), ev = +(grrT * Math.sqrt(sh)).toFixed(3), av = +(grrT * Math.sqrt(1 - sh)).toFixed(3);
        const tvT = Math.sqrt(grrT * grrT + pv * pv), cp = R.pick([0.8, 1, 1.25, 1.5, 2]), tol = +(cp * 6 * tvT).toFixed(1);
        const lsl = +(c.t - tol / 2).toFixed(2), usl = +(c.t + tol / 2).toFixed(2);
        const p = { ci, ev, av, pv, k, want, ...(want === "need" || want === "pct" ? {} : { lsl, usl }) };
        if (ev < 0.003 || av < 0.003) continue;
        const o = pcalc({ ...p, lsl, usl, want: "pt" }), q2 = pcalc({ ...p, want: "pct" });
        if (Math.abs(q2.pct - 10) < 0.8 || Math.abs(q2.pct - 30) < 0.8 || q2.pct > 49) continue;
        if (want !== "pct" && want !== "need" && (Math.abs(o.pt - 10) < 0.8 || Math.abs(o.pt - 30) < 0.8 || o.pt > 70)) continue;
        return p;
      }
    },
    solve(p) {
      const c = PCTX[p.ci], k = p.k, ks = String(k), q = pcalc(p), f1 = (v) => n(v, 1), f3 = (v) => n(v, 3), f4 = (v) => n(v, 4), f2 = (v) => n(v, 2);
      const w = PWANT[p.want], ids = w[1], sp = q.mult;
      const ans = { pt: q.pt, verdict: band(q.pt), pct: q.pct, need: q.need }[p.want];
      const mul = sp === 1 ? "" : `${ks} × `;
      const S = {
        tol: [`The tolerance is the width of the specification.`, `Tolerance = USL − LSL = ${f2(p.usl)} − ${f2(p.lsl)} = ${f2(q.tol)}`],
        grr: [`EV and AV are standard deviations, so they combine as a root-sum-square into the gage's R&R (GRR).${sp === 1 ? "" : ` Then stretch it to the spread the gage uses up: ${ks}σ.`}`,
          `GRR<sup>2</sup> = EV<sup>2</sup> + AV<sup>2</sup> = ${f3(p.ev)}<sup>2</sup> + ${f3(p.av)}<sup>2</sup> = ${n(q.g2, 6)}<br>GRR = √${n(q.g2, 6)} = ${f4(q.grr)}${sp === 1 ? "" : `<br>${ks} × GRR = ${ks} × ${f4(q.grr)} = ${f4(q.gs)}`}`],
        pt: [`P/T divides the gage's spread by the tolerance: the share of the tolerance the gage uses up. The same 10% and 30% bands apply. ${f1(q.pt)}% is ${BAND_WORD[band(q.pt)]}.`,
          `P/T = 100 × ${ks} × GRR ÷ tolerance = 100 × ${f4(q.gs)} ÷ ${f2(q.tol)} = ${f1(q.pt)}%`],
        tv: [`The other yardstick is the total variation: add the part-to-part variation PV as a root-sum-square, then take GRR as a share of TV. ${f1(q.pct)}% is ${BAND_WORD[band(q.pct)]}${band(q.pct) === band(q.pt) ? ", the same band here" : `, not the ${BAND_WORD[band(q.pt)]} verdict P/T gave`}.`,
          `TV<sup>2</sup> = GRR<sup>2</sup> + PV<sup>2</sup> = ${f4(q.grr)}<sup>2</sup> + ${f3(p.pv)}<sup>2</sup> = ${n(q.t2, 6)}<br>TV = √${n(q.t2, 6)} = ${f4(q.tv)}${sp === 1 ? "" : `<br>${ks} × TV = ${ks} × ${f4(q.tv)} = ${f4(q.ts)}`}<br>%GRR = 100 × GRR ÷ TV = 100 × ${f4(q.grr)} ÷ ${f4(q.tv)} = ${f1(q.pct)}%`],
        need: [`P/T ≤ 10% means the tolerance must be at least ${ks}σ of the gage divided by 0.10, which is 100 × spread ÷ 10.`,
          `Tolerance = 100 × ${ks} × GRR ÷ 10 = 100 × ${f4(q.gs)} ÷ 10 = ${f2(q.need)}`],
      };
      const traps = {
        pt: `P/T and %GRR share a numerator but not a denominator: P/T divides by the tolerance, %GRR by the total variation. Here P/T is ${f1(q.pt)}% and %GRR is ${f1(q.pct)}%, because P/T = %GRR × ${ks} × TV ÷ tolerance and that factor is ${n(r((k * q.tv) / q.tol, 4), 2)}.${k === 6 ? "" : " The chapter notes that some practitioners use 5.15σ (99%) instead of 6σ (99.73%); use the multiplier the question states."}`,
        verdict: `The verdict depends on the denominator. By P/T this gage is ${BAND_WORD[band(q.pt)]}; against the total variation (%GRR ${f1(q.pct)}%) it is ${BAND_WORD[band(q.pct)]}. Read which one the question asks for.${k === 6 ? "" : " The question's multiplier is 5.15σ (99%), not 6σ (99.73%)."}`,
        pct: `%GRR is not P/T. It divides by the total variation, TV = ${f4(q.tv)} (a root-sum-square, not GRR + PV = ${f4(r(q.grr + p.pv, 4))}), and no tolerance is involved.`,
        need: `Rearrange P/T = 100 × ${ks} × GRR ÷ tolerance. A tolerance below ${f2(q.need)} puts the gage over 10%; widening the tolerance, not the gage, is what changes the answer.`,
      };
      const steps = ids.map((id) => S[id]);
      const hasTol = p.usl !== undefined;
      return {
        p, ans, dp: p.want === "pt" || p.want === "pct" ? 1 : 2, chk: { ...q }, unit: p.want === "pt" || p.want === "pct" ? "%" : p.want === "need" ? c.u : "",
        ...(p.want === "verdict" ? { choices: BANDS } : {}),
        story: `<p>A gage R&amp;R study of the ${c.w} (${c.u}) found repeatability EV = ${f3(p.ev)} and reproducibility AV = ${f3(p.av)}${p.want === "need" ? "" : `; part-to-part variation PV = ${f3(p.pv)}`}. ${hasTol ? `The specification runs from ${f2(p.lsl)} to ${f2(p.usl)}. ` : ""}${p.want === "pct" ? "" : `Use ${ks}σ (${k === 6 ? "99.73%" : "99%"}) as the spread of the gage.`}</p>`,
        ask: w[0], hint: { pt: "Give a percent with 1 decimal.", pct: "Give a percent with 1 decimal.", need: "Round to 2 decimals.", verdict: "" }[p.want],
        steps,
        note: `${hasTol ? `Tolerance ${f2(q.tol)} · ` : ""}GRR ${f4(q.grr)}${sp === 1 ? "" : ` · ${ks} × GRR ${f4(q.gs)}`}${hasTol ? ` · P/T ${f1(q.pt)}% (${BAND_WORD[band(q.pt)]})` : ""}${p.want === "need" ? ` · tolerance for P/T 10%: ${f2(q.need)}` : ` · TV ${f4(q.tv)} · %GRR ${f1(q.pct)}% (${BAND_WORD[band(q.pct)]})`}`,
        trap: traps[p.want],
        draw(k2) {
          const done = new Set(ids.slice(0, k2)), want = p.want;
          const dd = (id) => done.has(id);
          const rows = [], mx = Math.max(want === "need" ? q.need : hasTol ? q.tol : 0, want === "need" ? 0 : sp * q.tv, q.gs);
          const X = (v) => 92 + (v / mx) * 280, fits = (v, t) => X(v) - 7 - 7.6 * t.length > X(q.gs) + 8; // does the figure fit inside the bar, right of the gage's own part?
          const tolRow = want === "need" ? (dd("need") ? { label: "Tolerance", v: q.need, c: K.lim, text: f2(q.need) } : { label: "Tolerance", v: null }) : hasTol ? (dd("tol") ? { label: "Tolerance", v: q.tol, c: K.lim, ...(dd("pt") ? (fits(q.tol, f2(q.tol)) ? { text: f2(q.tol), inner: true } : {}) : { text: f2(q.tol) }) } : { label: "Tolerance", v: null }) : null;
          if (tolRow) rows.push(tolRow);
          rows.push(dd("grr") ? { label: `${mul}GRR`, v: q.gs, c: K.main, text: f4(q.gs) } : { label: `${mul}GRR`, v: null });
          if (want !== "need") rows.push(dd("tv") ? { label: `${mul}TV`, v: sp * q.tv, c: K.ink, ...(fits(sp * q.tv, f4(sp * q.tv)) ? { text: f4(sp * q.tv), inner: true } : {}) } : { label: `${mul}TV`, v: null });
          return V.hbars({
            rows, max: mx, H: 12 + rows.length * 34 + 30, axisEnd: 12 + rows.length * 34 - 2, L: 92, R: 88, label: "Bars to one scale: the gage's spread against the tolerance and against the total variation",
            over(g) {
              let s = "";
              const y0 = (i) => g.y(i), xs = g.x(q.gs);
              const gi = hasTol || want === "need" ? 1 : 0, ti = gi + 1;
              // the gage's share of each yardstick: its bar laid over the tolerance bar and over the TV bar
              if (hasTol && dd("pt")) s += `<rect x="${g.L}" y="${y0(0) - 11}" width="${(xs - g.L).toFixed(1)}" height="22" rx="3" fill="${K.main}"/>` + V.tx(g.x(q.tol) + 6, y0(0) + 4.5, `P/T ${f1(q.pt)}%`, { a: "start", b: 1, s: 12.5 });
              if (want === "need" && dd("need")) s += `<rect x="${g.L}" y="${y0(0) - 11}" width="${(xs - g.L).toFixed(1)}" height="22" rx="3" fill="${K.main}"/>` + V.tx(xs + 8, y0(0) + 4.5, "P/T = 10%", { a: "start", b: 1, s: 12.5, c: "#fff" });
              if (want !== "need" && dd("tv")) s += `<rect x="${g.L}" y="${y0(ti) - 11}" width="${(xs - g.L).toFixed(1)}" height="22" rx="3" fill="${K.main}"/>` + V.tx(g.x(sp * q.tv) + 6, y0(ti) + 4.5, `%GRR ${f1(q.pct)}%`, { a: "start", b: 1, s: 12.5 });
              s += V.tx(g.L, 12 + rows.length * 34 + 16, want === "need" ? "To one scale. The gage's bar fills a tenth of the tolerance." : hasTol ? "To one scale. The coloured part of each bar is the gage's own spread." : "To one scale. The coloured part is the gage's share of the total.", { a: "start", s: 11.5, t: 1 });
              return s;
            },
          });
        },
      };
    },
  });
})();
