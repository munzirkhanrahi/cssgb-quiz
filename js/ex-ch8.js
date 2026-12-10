/* Trainer families for Chapter 8: DPU / DPO / DPMO, rolled throughput yield, sigma level, cost of poor quality.
   Format: see ex-ch15.js. Every number shown is computed here from the inputs, and every step uses the numbers as printed
   (rounded), so a learner who redoes the arithmetic from the page gets the same result. */
(function () {
  "use strict";
  const T = G.tr, V = T.V, K = V.K, n = T.n, r = T.r;

  /* ---------- DPU, DPO, DPMO ---------- */
  const DCTX = [
    { u: "invoice", us: "invoices", opp: "fields where an error could be keyed", def: "errors" },
    { u: "circuit board", us: "circuit boards", opp: "solder joints that could fail", def: "defective joints" },
    { u: "purchase order", us: "purchase orders", opp: "entries that could be wrong", def: "wrong entries" },
    { u: "call", us: "calls", opp: "script items that could be missed", def: "missed items" },
    { u: "pencil", us: "pencils", opp: "ways to be defective", def: "defects" },
  ];
  const ASKD = { dpmo: ["DPMO", "Round to the nearest whole number.", 0], dpu: ["DPU", "Round to 4 decimals.", 4], dpo: ["DPO", "Round to 6 decimals.", 6] };

  T.add({
    id: "dpmo", ch: 8, title: "DPU, DPO and DPMO", pg: "pp. 140–141",
    skill: "From units, opportunities per unit and defects found to DPU, DPO and defects per million opportunities.",
    tab: "Tab the DPU / DPO / DPMO formulas and write “opportunities = units × chances per unit” beside them.",
    ex: { ci: 1, u: 40, o: 4, d: 9, want: "dpmo", mark: [3, 17, 22, 41, 58, 77, 90, 113, 150] },
    gen: (R) => {
      const ci = R.int(0, DCTX.length - 1), u = R.pick([20, 25, 30, 40, 50, 60, 80]), o = R.pick([2, 3, 4, 5, 6]), tot = u * o;
      const d = R.int(Math.max(3, Math.round(tot * 0.03)), Math.round(tot * 0.14));
      return { ci, u, o, d, want: R.pick(["dpmo", "dpmo", "dpmo", "dpu", "dpo"]), mark: R.shuffle([...Array(tot).keys()]).slice(0, d) };
    },
    solve(p) {
      const c = DCTX[p.ci], { u, o, d } = p, tot = u * o, asked = ASKD[p.want];
      const dpu = r(d / u, 4), dpo = r(d / tot, 6), dpmo = r(dpo * 1e6, 0), ans = { dpmo, dpu, dpo }[p.want];
      const hit = new Set(p.mark.map((x) => Math.floor(x / o)));
      return {
        p, chk: { tot, dpu: d / u, dpo: d / tot, dpmo: (d / tot) * 1e6, hit: hit.size }, ans, dp: asked[2],
        story: `A sample of ${n(u, 0)} ${c.us} was inspected. Each ${c.u} has ${o} ${c.opp}, so ${o} opportunities. In all, ${n(d, 0)} ${c.def} were found.`,
        ask: asked[0], hint: asked[1],
        steps: [
          [`An opportunity is one chance to make a defect. Every ${c.u} offers ${o} of them, so the sample offers units × ${o}.`, `Opportunities = ${n(u, 0)} × ${o} = ${n(tot, 0)}`],
          [`DPU counts defects per unit. It ignores how many chances each unit had.`, `DPU = defects ÷ units = ${n(d, 0)} ÷ ${n(u, 0)} = ${n(dpu, 4)}`],
          [`DPO counts defects per opportunity, so the divisor is all the opportunities, not just the units.`, `DPO = defects ÷ opportunities = ${n(d, 0)} ÷ ${n(tot, 0)} = ${n(dpo, 6)}`],
          [`DPMO is DPO scaled up to a million opportunities.`, `DPMO = DPO × 1,000,000 = ${n(dpo, 6)} × 1,000,000 = ${n(dpmo, 0)}`],
        ],
        note: `DPU ${n(dpu, 4)} · DPO ${n(dpo, 6)} · DPMO ${n(dpmo, 0)}`,
        trap: `DPMO uses opportunities; DPU does not. Dividing by units only and scaling up gives ${n(r(dpu * 1e6, 0), 0)}, a tempting wrong answer. A unit with two defects counts twice in DPU, so DPU is not the share of units that are defective (here ${n(hit.size, 0)} of ${n(u, 0)} units have at least one defect).`,
        draw: (k) => V.units({ u, o, mark: k >= 2 ? p.mark : [], ring: k >= 2, note: k < 2 ? `${n(u, 0)} units × ${o} opportunities each${k === 1 ? ` = ${n(tot, 0)} opportunities` : ""}` : `${n(d, 0)} defects (red) in ${n(hit.size, 0)} units (outlined)` }),
      };
    },
  });

  /* ---------- rolled throughput yield ---------- */
  const PROC = [["Print", "Place", "Solder", "Inspect"], ["Intake", "Review", "Approve", "Fund"], ["Cut", "Drill", "Paint", "Pack"], ["Mix", "Fill", "Seal", "Label"]];
  const YS = [0.9, 0.92, 0.94, 0.95, 0.96, 0.97, 0.98, 0.99], DPUS = [0.02, 0.03, 0.04, 0.05, 0.06, 0.08, 0.1, 0.12];
  const SUB = ["₁", "₂", "₃", "₄"];

  T.add({
    id: "rty", ch: 8, title: "Rolled throughput yield", pg: "p. 141",
    skill: "From the first-time yield (or the DPU) of each step to the share of units that pass the whole process without a defect.",
    tab: "Tab the RTY formula and write “multiply, never average” beside it.",
    ex: { pi: 2, m: 3, vals: [0.95, 0.98, 0.9], mode: "prod" },
    gen: (R) => {
      const m = R.pick([3, 3, 4]), mode = R.pick(["prod", "prod", "dpu"]);
      return { pi: R.int(0, PROC.length - 1), m, mode, vals: Array.from({ length: m }, () => R.pick(mode === "prod" ? YS : DPUS)) };
    },
    solve(p) {
      const names = PROC[p.pi].slice(0, p.m), { vals, mode, m } = p, prod = mode === "prod";
      const ys = prod ? vals : vals.map((v) => r(Math.exp(-v), 4));
      // running totals, as printed: products of the printed yields, or e to the minus the running sum of DPU
      const sums = []; vals.forEach((v, i) => sums.push(r((i ? sums[i - 1] : 0) + v, 2)));
      const cum = []; ys.forEach((y, i) => cum.push(prod ? (i ? r(cum[i - 1] * y, 4) : y) : r(Math.exp(-sums[i]), 4)));
      const totDpu = sums[m - 1], ans = r(cum[m - 1], 3);
      const exact = prod ? vals.reduce((a, b) => a * b, 1) : Math.exp(-vals.reduce((a, b) => a + b, 0));
      const avg = ys.reduce((a, b) => a + b, 0) / m, low = Math.min(...ys), units = r(ans * 1000, 0), unitsAt = prod ? 3 : 4;
      const lines = (f) => names.map((nm, i) => f(nm, i)).join("<br>");
      return {
        p, chk: { ys, cum, exact, totDpu }, ans, dp: 3,
        story: prod
          ? `Units pass through ${m} steps one after another: ${names.map((nm, i) => `${nm} (first-time yield ${n(vals[i], 2)})`).join(", ")}. A unit counts as good only if it is right the first time at every step.`
          : `Units pass through ${m} steps one after another. The defects per unit (DPU) at each step are: ${names.map((nm, i) => `${nm} ${n(vals[i], 2)}`).join(", ")}. Assume defects follow a Poisson distribution.`,
        ask: "the rolled throughput yield (RTY)", hint: "Round to 3 decimals.",
        steps: prod ? [
          [`Each step's first-time yield is the chance a unit gets through it without a defect or any rework.`, lines((nm, i) => `Y${SUB[i]} (${nm}) = ${n(vals[i], 2)}`)],
          [`A unit must pass step 1 and step 2 and so on, so multiply, running left to right.`, names.slice(1).map((nm, i) => `${n(cum[i], i ? 4 : 2)} × ${n(ys[i + 1], 2)} = ${n(cum[i + 1], 4)}`).join("<br>")],
          [`Read it as units. Start with 1,000: this many leave the last step without having needed rework.`, `1,000 × ${n(cum[m - 1], 4)} = ${n(r(cum[m - 1] * 1000, 1), 1)} ≈ ${n(units, 0)} units`],
          [`Check it against the usual wrong answers. RTY is below every single step's yield, so it cannot be an average.`, `Average of the yields = ${n(r(avg, 3), 3)} (wrong)<br>Lowest step yield = ${n(low, 2)} (wrong)<br>RTY = ${n(ans, 3)}`],
        ] : [
          [`With defects spread at random (Poisson), the share of units with no defect at a step is e to the minus DPU.`, lines((nm, i) => `Y${SUB[i]} (${nm}) = e^(−${n(vals[i], 2)}) = ${n(ys[i], 4)}`)],
          [`Multiplying e^(−a) × e^(−b) × … is the same as e to the minus the SUM, so add the DPUs first.`, `Total DPU = ${vals.map((v) => n(v, 2)).join(" + ")} = ${n(totDpu, 2)}`],
          [`RTY is the share of units that go through every step with no defects at all.`, `RTY = e^(−total DPU) = e^(−${n(totDpu, 2)}) = ${n(cum[m - 1], 4)} ≈ ${n(ans, 3)}`],
          [`Read it as units. Start with 1,000: this many have no defect from any step.`, `1,000 × ${n(ans, 3)} = ${n(units, 0)} units`],
        ],
        note: `${n(units, 0)} of every 1,000 units pass all ${m} steps first time`,
        trap: `RTY is never an average and never the lowest step yield: it is the product, so it is always below the worst step. “Final yield” after rework can look excellent (even 100 %) while RTY exposes the hidden factory: here ${n(1000 - units, 0)} of every 1,000 units need rework or are scrapped somewhere.`,
        draw: (k) => V.flow({
          H: 160, label: "Process steps with each step's yield and, once found, the units still good after it",
          boxes: names.map((nm, i) => ({
            top: nm,
            mid: prod ? n(vals[i], 2) : k >= 1 ? n(ys[i], 4) : `DPU ${n(vals[i], 2)}`,
            bot: k >= unitsAt ? `${n(r(cum[i] * 1000, 0), 0)} of 1,000` : k >= 2 ? (prod ? `running ${n(cum[i], i ? 4 : 2)}` : `DPU sum ${n(sums[i], 2)}`) : undefined,
            c: K.main,
          })),
          over: (g) => (k >= unitsAt ? V.tx(230, 148 + g.dy, `RTY = ${n(ans, 3)}`, { b: 1, s: 15, c: K.ok }) : ""),
        }),
      };
    },
  });

  /* ---------- sigma level and DPMO ---------- */
  const SCTX = ["A billing process", "A machining line", "A call centre", "A packaging line", "A lab testing process"];

  T.add({
    id: "sigma", ch: 8, title: "DPMO and sigma level", pg: "p. 141",
    skill: "Convert between defects per million and the sigma level, using the normal table and the 1.5σ shift.",
    tab: "Tab the standard normal (Z) table, and write “sigma level = Z + 1.5” on the tab.",
    ex: { ci: 1, s: 4, mode: "tosigma" },
    gen: (R) => ({ ci: R.int(0, SCTX.length - 1), s: R.step(2, 4.9, 0.1), mode: R.pick(["tosigma", "tosigma", "todpmo"]) }),
    solve(p) {
      const { s, mode } = p, to = mode === "tosigma", zt = r(s - 1.5, 2);
      let dpmo, tail, yld, z, ans;
      if (to) {
        dpmo = r(T.sf(zt) * 1e6, 0); tail = dpmo / 1e6; yld = 1 - tail; z = r(T.zinv(tail), 2); ans = r(z + 1.5, 2);
      } else {
        z = zt; tail = r(T.sf(z), 5); dpmo = r(tail * 1e6, 0); ans = dpmo;
      }
      const sig = (v) => T.sg(v, 7), lim = z + 1.5; // where the limit sits, in sigma from the target
      return {
        p, chk: { dpmo, tail, z, ans, zt }, ans, dp: to ? 2 : 0, tol: to ? 0.02 : Math.max(7, 0.005 * dpmo),
        story: to
          ? `${SCTX[p.ci]} makes ${n(dpmo, 0)} defects per million opportunities (DPMO). Use the convention that the process mean can drift 1.5σ toward a limit over the long run.`
          : `${SCTX[p.ci]} runs at a ${n(s, 1)} sigma level (the short-term level, which allows the mean to drift 1.5σ toward a limit). Use the normal table.`,
        ask: to ? "the sigma level" : "DPMO", hint: to ? "Round to 2 decimals." : "Round to the nearest whole number.",
        steps: to ? [
          [`Turn defects per million into the fraction of opportunities with a defect.`, `p = DPMO ÷ 1,000,000 = ${n(dpmo, 0)} ÷ 1,000,000 = ${sig(tail)}`],
          [`Yield is the share with no defect: the area inside the limit.`, `Yield = 1 − p = 1 − ${sig(tail)} = ${sig(yld)}`],
          [`Find that area in the body of the Z table (or the tail ${sig(tail)}, if your table gives the area to the right) and read z from the margins. This z describes the long-run, drifted process.`, `Z = ${n(z, 2)}  (area ${sig(yld)})`],
          [`Add the 1.5σ shift back to get the short-term sigma level.`, `Sigma level = Z + 1.5 = ${n(z, 2)} + 1.5 = ${n(ans, 2)}`],
        ] : [
          [`The sigma level is the short-term distance to the limit. Over the long run the mean drifts 1.5σ toward it, which takes 1.5σ off that distance.`, `Z = sigma level − 1.5 = ${n(s, 1)} − 1.5 = ${n(z, 2)}`],
          [`The defects are the area beyond that limit, P(Z > ${n(z, 2)}). A table that lists the area to the left gives ${n(1 - tail, 5)}, so subtract it from 1.`, `P(Z > ${n(z, 2)}) = ${n(tail, 5)}`],
          [`Scale the fraction to a million opportunities.`, `DPMO = ${n(tail, 5)} × 1,000,000 = ${n(dpmo, 0)}`],
        ],
        note: `Z (long term) ${n(z, 2)} · sigma level ${n(to ? ans : s, 2)} · DPMO ${n(dpmo, 0)}`,
        trap: `The famous 3.4 DPMO belongs to 6σ only because of the 1.5σ shift: it is the tail beyond Z = 4.5, not beyond 6. A perfectly centred ±6σ process would make about 0.002 DPMO. Short-term sigma level = long-term Z + 1.5.`,
        draw: (k) => {
          const tailOn = to ? k >= 1 : k >= 2, limOn = to ? k >= 1 : true, zOn = to ? k >= 3 : k >= 1, totOn = to ? k >= 4 : k >= 1;
          const curves = [{ pdf: (x) => G.st.npdf(x), c: "var(--ink-soft)", dash: true }];
          if (to || k >= 1) curves.push({ pdf: (x) => G.st.npdf(x - 1.5), c: K.main });
          return V.dens({
            x0: -3.5, x1: Math.max(6, lim + 1.6), H: 276, B: 100, xlab: "σ from the target (the centred process is at 0)",
            label: "A centred normal curve and the same curve drifted 1.5 sigma toward the limit, with the area beyond the limit shaded",
            xticks: [-3, -2, -1, 0, 1, 2, 3, 4, 5, 6, 7].filter((t) => t <= Math.max(6, lim + 1.6)), xf: (v) => n(v, 0),
            curves, shade: tailOn ? [{ a: lim, b: 12, c: K.bad, op: 0.6, curve: 1 }] : [],
            marks: limOn ? [{ x: lim, label: to ? (k >= 4 ? `limit at ${n(lim, 2)}σ` : "limit") : `limit at ${n(s, 1)}σ`, c: K.lim, a: "middle" }] : [],
            over: (fr) => {
              let t = V.key(fr, [{ t: "centred", c: "var(--ink-soft)", dash: true }].concat(to || k >= 1 ? [{ t: "drifted", c: K.main }] : []));
              if (tailOn) {
                // the tail is a sliver, so the curve beyond the limit is drawn heavy and the area is named beside it
                const pts = []; for (let i = 0; i <= 40; i++) { const x = lim + (i / 40) * (fr.xmax - lim); pts.push(`${fr.x(x).toFixed(1)},${fr.y(G.st.npdf(x - 1.5)).toFixed(1)}`); }
                t += `<polyline points="${pts.join(" ")}" fill="none" stroke="${K.bad}" stroke-width="4.5" stroke-linecap="round"/>`
                  + V.ln(fr.x(lim + 0.45), fr.y(G.st.npdf(lim + 0.45 - 1.5)) - 6, fr.x(lim + 0.45), fr.y(0.09), K.bad, 1.3)
                  + V.tx(fr.x(lim) + 7, fr.y(0.09) - 6, (to ? "tail " + sig(tail) : "tail " + n(tail, 5)), { b: 1, c: K.bad, s: 12, a: "start", h: 1 });
              }
              if (zOn) t += V.hspan(fr, 1.5, lim, fr.B + 42, `Z = ${n(z, 2)}`, K.ok, 1.9, lim - 1.5 < 1.4 ? { anchor: "start" } : {});
              if (totOn) t += V.hspan(fr, 0, 1.5, fr.B + 42, "shift 1.5", K.lim) + V.hspan(fr, 0, lim, fr.B + 70, `sigma level ${n(to ? ans : s, to ? 2 : 1)}`, K.ink);
              return t;
            },
          });
        },
      };
    },
  });

  /* ---------- cost of poor quality ---------- */
  const POOL = {
    prev: ["Operator training", "Mistake-proofing devices", "Supplier qualification", "APQP planning"],
    appr: ["Incoming inspection", "Final testing", "Gauge calibration", "Quality audits"],
    intf: ["Internal scrap", "Rework labour", "Re-inspection after rework", "Downtime caused by defects"],
    extf: ["Warranty claims", "Returned goods", "Complaint handling", "Product recalls"],
  };
  // four hues that stay apart even in the amber-themed Define chapters (the chapter colour and the limit colour are both amber there)
  const CATS = [["prev", "Prevention", "var(--belt)"], ["appr", "Appraisal", "var(--ph-org)"], ["intf", "Internal failure", "var(--limit)"], ["extf", "External failure", "var(--ooc)"]];
  const RANGE = { prev: [4000, 30000], appr: [10000, 60000], intf: [20000, 120000], extf: [15000, 150000] };

  T.add({
    id: "coq", ch: 8, title: "Cost of poor quality", pg: "pp. 141–142",
    skill: "Sort quality costs into the four categories, then total them and compare failure costs with sales.",
    tab: "On p. 142, write one example beside each category, including “re-inspection after rework = internal failure”.",
    ex: { items: [["intf", "Internal scrap", 58000], ["prev", "Operator training", 12500], ["extf", "Warranty claims", 64000], ["appr", "Final testing", 24000], ["intf", "Rework labour", 38000], ["appr", "Incoming inspection", 17000], ["prev", "Mistake-proofing devices", 8000], ["extf", "Returned goods", 22000]], sales: 1850000, want: "pct" },
    gen: (R) => {
      const items = [];
      for (const [id] of CATS) R.shuffle(POOL[id]).slice(0, 2).forEach((nm) => items.push([id, nm, R.step(RANGE[id][0], RANGE[id][1], 500)]));
      const total = items.reduce((a, it) => a + it[2], 0), sales = Math.round(total / R.pick([0.08, 0.1, 0.12, 0.15, 0.2]) / 50000) * 50000;
      return { items: R.shuffle(items), sales, want: R.pick(["failure", "pct", "share"]) };
    },
    solve(p) {
      const { items, sales, want } = p, sum = {};
      CATS.forEach(([id]) => { sum[id] = items.filter((it) => it[0] === id).reduce((a, it) => a + it[2], 0); });
      const total = CATS.reduce((a, [id]) => a + sum[id], 0), fail = sum.intf + sum.extf;
      const pct = r((total / sales) * 100, 1), share = r((fail / total) * 100, 1), nm = (id) => CATS.find((c) => c[0] === id)[1];
      const ans = want === "failure" ? fail : want === "pct" ? pct : share;
      const ask = { failure: "the cost of failure (internal + external)", pct: "total cost of poor quality as a percent of sales", share: "the failure share of total cost of poor quality, in percent" }[want];
      const pairs = (id) => items.filter((it) => it[0] === id).map((it) => n(it[2], 0)).join(" + ");
      const last = want === "failure"
        ? [`Failure costs are the two categories that exist because a defect happened: internal (found before the customer has it) plus external (found by the customer).`, `Failure = ${n(sum.intf, 0)} + ${n(sum.extf, 0)} = ${n(fail, 0)}`]
        : want === "pct"
          ? [`Compare the total with annual sales to see how much of every sales dollar is spent on poor quality.`, `COPQ as a percent of sales = ${n(total, 0)} ÷ ${n(sales, 0)} × 100 = ${n(pct, 1)}`]
          : [`Failure share = the failure costs as a part of the whole.`, `Failure share = ${n(fail, 0)} ÷ ${n(total, 0)} × 100 = ${n(share, 1)}`];
      return {
        p, chk: { sum, total, fail, pct, share }, ans, dp: want === "failure" ? 0 : 1, unit: want === "failure" ? "" : "%",
        story: `<p>A plant records these quality costs for the year${want === "pct" ? ` (annual sales $${n(sales, 0)})` : ""}:</p>${V.table({ head: ["Cost item", "Amount ($)"], rows: items.map((it) => [it[1], n(it[2], 0)]) })}`,
        ask, hint: want === "failure" ? "Give whole dollars." : "Round to 1 decimal.",
        steps: [
          [`Sort each cost into one of the four categories. Ask: was it spent to prevent defects, to look for them, or because a defect happened? And who found the defect, your own people or the customer?`, "", V.table({ head: ["Cost item", "Amount ($)", "Category"], rows: items.map((it) => [it[1], n(it[2], 0), nm(it[0])]), hi: items.map((it, i) => [i, 2]) })],
          [`Add up each category.`, CATS.map(([id, name]) => `${name} = ${pairs(id)} = ${n(sum[id], 0)}`).join("<br>")],
          [`Total cost of poor quality is the four categories added together.`, `Total = ${CATS.map(([id]) => n(sum[id], 0)).join(" + ")} = ${n(total, 0)}`],
          last,
        ],
        note: `Total $${n(total, 0)} · failure $${n(fail, 0)} (${n(share, 1)} % of the total)`,
        trap: `Re-inspection after rework is an internal failure cost, because it exists only to deal with a defect; routine first-time inspection is appraisal. Anything the customer finds (returns, warranty) is external failure. Money spent on prevention is what tends to bring the other three down over time.`,
        draw: (k) => V.stack({
          label: "The four quality-cost categories drawn to scale", title: k >= 3 ? `Total $${n(total, 0)}` : "", inner: false,
          parts: CATS.map(([id, name, c]) => ({ label: name, v: k >= 2 ? sum[id] : 1, c: k >= 2 ? c : "var(--rule-strong)", sub: k >= 2 ? "$" + n(sum[id], 0) : "" })),
          hi: k >= 4 && want !== "pct" ? [2, 3] : undefined,
        }),
      };
    },
  });
})();
