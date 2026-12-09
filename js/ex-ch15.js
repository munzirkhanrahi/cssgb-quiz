/* Trainer families for Chapter 15: process capability.
   Each family: T.add({ id, ch, title, skill, pg, tab, ex (the worked example's inputs), gen(R) (inputs for a new problem),
   solve(p) -> { story, ask, ans, dp, unit, steps: [[words, calculation]], draw(k), trap, note, p, chk } }.
   Every number a learner sees is computed here from the inputs; draw(k) shows the picture after k steps. */
(function () {
  "use strict";
  const T = G.tr, V = T.V, K = V.K, n = T.n;

  const CTX = [
    { w: "shaft diameter", u: "mm", T: [12, 20, 25, 40, 50], sd: [0.02, 0.025, 0.04, 0.05], d: 3 },
    { w: "fill weight of a coffee bag", u: "g", T: [250, 340, 454, 500], sd: [1.5, 2, 2.5, 4], d: 1 },
    { w: "call-handling time", u: "min", T: [6, 8, 10, 12], sd: [0.3, 0.4, 0.5, 0.8], d: 2 },
    { w: "seal strength", u: "N", T: [40, 50, 60, 80], sd: [1.2, 1.5, 2, 2.5], d: 1 },
  ];
  const WANT = { cpk: ["Cpk", "the process capability index Cpk"], cp: ["Cp", "the process capability ratio Cp"], cpu: ["Cpu", "Cpu"], cpl: ["Cpl", "Cpl"] };

  T.add({
    id: "cpk", ch: 15, title: "Cp, Cpu, Cpl and Cpk", pg: "pp. 261–265",
    skill: "From the mean, σ and the two spec limits to Cp and Cpk, one side at a time.",
    tab: "Tab the Cp/Cpk/Pp/Ppk table, and keep the normal table right behind it.",
    ex: { ci: 0, lsl: 24.88, usl: 25.12, mu: 25.04, sd: 0.04, want: "cpk" },
    gen: (R) => {
      const ci = R.int(0, CTX.length - 1), c = CTX[ci], sd = R.pick(c.sd), t = R.pick(c.T);
      const half = +(R.pick([3, 3.5, 4, 4.5, 5, 6]) * sd).toFixed(c.d);
      const off = R.pick([-1.5, -1, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1, 1.5]);
      return { ci, lsl: +(t - half).toFixed(c.d), usl: +(t + half).toFixed(c.d), mu: +(t + off * sd).toFixed(c.d), sd, want: R.pick(["cpk", "cpk", "cpk", "cp", "cpu", "cpl"]) };
    },
    solve(p) {
      const c = CTX[p.ci], f = (v) => n(v, c.d), { lsl, usl, mu, sd } = p;
      const spread = 6 * sd, width = usl - lsl, cp = width / spread, cpu = (usl - mu) / (3 * sd), cpl = (mu - lsl) / (3 * sd), cpk = Math.min(cpu, cpl);
      const ans = { cpk, cp, cpu, cpl }[p.want], even = Math.abs(cpu - cpl) < 1e-9, low = !even && cpl < cpu;
      const x0 = Math.min(lsl, mu - 4 * sd) - 0.4 * sd, x1 = Math.max(usl, mu + 4 * sd) + 0.4 * sd;
      return {
        p, chk: { cp, cpu, cpl, cpk, spread, width }, ans, dp: 2,
        story: `The ${c.w} has specification limits of ${f(lsl)} to ${f(usl)} ${c.u}. A capability study of the stable process found a mean of ${f(mu)} ${c.u} and a within-subgroup standard deviation σ of ${f(sd)} ${c.u}.`,
        ask: WANT[p.want][0], hint: "Round to 2 decimals.",
        steps: [
          [`The process spread is the width of its natural limits, x̄ ± 3σ. That is 6σ wide.`, `6σ = 6 × ${f(sd)} = ${f(spread)}`],
          [`Cp sets the width of the spec window against that spread. It never looks at where the mean sits.`, `Cp = (USL − LSL) ÷ 6σ = (${f(usl)} − ${f(lsl)}) ÷ ${f(spread)} = ${n(cp)}`],
          [`Cpu is the room between the mean and the upper limit, counted in units of 3σ.`, `Cpu = (USL − x̄) ÷ 3σ = (${f(usl)} − ${f(mu)}) ÷ ${f(3 * sd)} = ${n(cpu)}`],
          [`Cpl is the same for the lower limit.`, `Cpl = (x̄ − LSL) ÷ 3σ = (${f(mu)} − ${f(lsl)}) ÷ ${f(3 * sd)} = ${n(cpl)}`],
          [`Cpk is the smaller of the two, because the limit the mean sits closest to decides how many parts fall out. ${even ? "Here the mean is exactly mid-spec, so both sides are equal." : `Here the mean is closer to the ${low ? "lower" : "upper"} limit, so that side decides.`}`, `Cpk = min(Cpu, Cpl) = min(${n(cpu)}, ${n(cpl)}) = ${n(cpk)}`],
        ],
        note: `Cp ${n(cp)} · Cpu ${n(cpu)} · Cpl ${n(cpl)} · Cpk ${n(cpk)}`,
        trap: `Cp ignores the mean, so Cp = ${n(cp)} does not mean the parts are good: Cpk = ${n(cpk)} says ${cpk < 1 ? "this process is not capable" : cpk < 1.33 ? "this process is only marginally capable" : "this process is capable"} for a 1.33 target. Cpk ≤ Cp always. If the question hands you the overall sample s instead of the within σ, it is asking for Pp and Ppk.`,
        draw(k) {
          const lowSide = low;
          return V.dens({
            x0, x1, pdf: (x) => G.st.npdf((x - mu) / sd) / sd, H: 292, B: 106, label: "Normal curve with the lower and upper specification limits, the mean, and brackets for the spread and the distances",
            xticks: [],
            shade: [{ a: x0, b: lsl, c: K.bad }, { a: usl, b: x1, c: K.bad }],
            marks: [{ x: lsl, label: `LSL ${f(lsl)}`, c: K.lim }, { x: usl, label: `USL ${f(usl)}`, c: K.lim }, { x: mu, label: `x̄ ${f(mu)}`, c: K.ink, dash: true, row: 1 }],
            over: (fr) => {
              let s = "";
              if (k >= 1) s += V.ln(fr.x(mu - 3 * sd), fr.T + 20, fr.x(mu - 3 * sd), fr.B + 24, K.main, 1.2, "3 3") + V.ln(fr.x(mu + 3 * sd), fr.T + 20, fr.x(mu + 3 * sd), fr.B + 24, K.main, 1.2, "3 3") + V.hspan(fr, mu - 3 * sd, mu + 3 * sd, fr.B + 20, `6σ = ${f(spread)}`, K.main);
              if (k >= 2) s += V.hspan(fr, lsl, usl, fr.B + 44, `USL − LSL = ${f(width)}`, K.lim);
              if (k >= 3) s += V.hspan(fr, mu, usl, fr.B + 68, `USL − x̄ = ${f(usl - mu)}`, k >= 5 && !lowSide && !even ? K.bad : K.ok, k >= 5 && !lowSide && !even ? 3 : 1.9);
              if (k >= 4) s += V.hspan(fr, lsl, mu, fr.B + 92, `x̄ − LSL = ${f(mu - lsl)}`, k >= 5 && lowSide ? K.bad : K.ok, k >= 5 && lowSide ? 3 : 1.9);
              return s;
            },
          });
        },
      };
    },
  });

  /* ---------- Cp, Cpk or Pp, Ppk: which sigma? ---------- */
  const D2 = { 2: 1.128, 3: 1.693, 4: 2.059, 5: 2.326 }; // d2 as the chapter's tab note lists it
  const PCTX = CTX.concat([{ w: "packing weight", u: "lb", T: [1.05], sd: [0.024], d: 3, hb: true }]); // the last one is the handbook's own example
  // A key written under the picture, one row per curve (the corners of a capability picture belong to the limit lines).
  const keyRows = (items, y0) => items.map((it, i) => { const y = y0 + i * 18; return V.ln(18, y, 44, y, it.c, 2.6, it.dash ? "6 4" : "") + V.tx(50, y + 4, it.t, { a: "start", s: 12, b: 1, c: it.c }); }).join("");
  const PW = { cp: ["Cp", true], cpk: ["Cpk", true], pp: ["Pp", false], ppk: ["Ppk", false] };
  const pcalc = (p) => {
    const c = PCTX[p.ci], d2 = D2[p.n], sw = T.r(p.rbar / d2, c.d + 2), so = p.s;
    const ix = (sg) => { const u = T.r((p.usl - p.mu) / (3 * sg), 2), l = T.r((p.mu - p.lsl) / (3 * sg), 2); return { cp: T.r((p.usl - p.lsl) / (6 * sg), 2), u, l, k: Math.min(u, l) }; };
    return { d2, sw, so, w: ix(sw), o: ix(so) };
  };
  T.add({
    id: "ppk", ch: 15, title: "Cp, Cpk, Pp and Ppk: which σ goes with which index?", pg: "pp. 261–265",
    skill: "The same limits and mean give two sets of indices: R̄ ÷ d₂ (within subgroups) for Cp and Cpk, the overall s for Pp and Ppk.",
    tab: "Tab the Cp, Cpk, Pp, Ppk table and write “Cp, Cpk → R̄ ÷ d₂; Pp, Ppk → overall s” on the tab, with d₂ for n = 2 to 5 (1.128, 1.693, 2.059, 2.326) beside it.",
    ex: { ci: 4, lsl: 1, usl: 1.1, mu: 1.065, n: 4, rbar: 0.05, s: 0.03, want: "cpk" },
    gen: (R) => {
      for (;;) {
        const ci = R.int(0, 3), c = PCTX[ci], d = c.d, nn = R.pick([2, 3, 4, 4, 5, 5]), sd = R.pick(c.sd), t = R.pick(c.T);
        const half = +(R.pick([3, 3.5, 4, 4.5, 5, 6]) * sd).toFixed(d), off = R.pick([-1.5, -1, -0.75, -0.5, 0, 0.5, 0.75, 1, 1.5]);
        const p = { ci, lsl: +(t - half).toFixed(d), usl: +(t + half).toFixed(d), mu: +(t + off * sd).toFixed(d), n: nn, rbar: +(sd * D2[nn]).toFixed(d + 1), s: +(sd * R.pick([1.1, 1.2, 1.3, 1.45, 1.6])).toFixed(d + 1), want: R.pick(["cp", "cpk", "cpk", "pp", "ppk", "ppk"]) };
        const q = pcalc(p);
        if (q.so < q.sw * 1.05 || !(p.lsl < p.mu && p.mu < p.usl) || q.w.cp === q.o.cp || q.w.k === q.o.k) continue; // the two sets must differ, or the trap has no teeth
        if (p.want.endsWith("k") && Math.abs(q.w.u - q.w.l) < 0.1) continue; // keep the nearer limit clear, so the min() is not a coin toss
        return p;
      }
    },
    solve(p) {
      const c = PCTX[p.ci], d = c.d, f = (v) => n(v, d), q = pcalc(p), W = PW[p.want], within = W[1], sg = within ? q.sw : q.so, ix = within ? q.w : q.o, pre = within ? "C" : "P", sym = within ? "σ̂" : "σ";
      const g = (v) => n(v, within ? d + 2 : d + 1); // σ̂ = R̄ ÷ d₂ is shown to d+2 places, the given s to the places it was given in
      const ans = { cp: q.w.cp, cpk: q.w.k, pp: q.o.cp, ppk: q.o.k }[p.want], one = p.want.endsWith("k");
      const steps = [within
        ? [`Cp and Cpk are the short-term pair: they use the within-subgroup σ, estimated from the average range as σ̂ = R̄ ÷ d₂ (d₂ = ${D2[p.n]} for subgroups of ${p.n}). The overall s is for Pp and Ppk, so set it aside.`, `σ̂ = R̄ ÷ d₂ = ${n(p.rbar, d + 1)} ÷ ${D2[p.n]} = ${g(q.sw)}`]
        : [`Pp and Ppk are the long-term pair: they use s, the standard deviation of all the readings, which also carries the shifts between subgroups. R̄ ÷ d₂ belongs to Cp and Cpk, so set it aside.`, `σ = s = ${g(q.so)}`]];
      steps.push(one
        ? [`Each limit is measured from the mean in units of 3${sym}: ${pre}pu for the upper limit, ${pre}pl for the lower.`, `3${sym} = 3 × ${g(sg)} = ${g(3 * sg)}<br>${pre}pu = (USL − x̄) ÷ 3${sym} = (${f(p.usl)} − ${f(p.mu)}) ÷ ${g(3 * sg)} = ${f(p.usl - p.mu)} ÷ ${g(3 * sg)} = ${n(ix.u, 2)}<br>${pre}pl = (x̄ − LSL) ÷ 3${sym} = (${f(p.mu)} − ${f(p.lsl)}) ÷ ${g(3 * sg)} = ${f(p.mu - p.lsl)} ÷ ${g(3 * sg)} = ${n(ix.l, 2)}`]
        : [`The process is 6${sym} wide (its natural limits, x̄ ± 3${sym}), and ${pre}p sets that against the width of the specification. The mean plays no part.`, `6${sym} = 6 × ${g(sg)} = ${g(6 * sg)}<br>${pre}p = (USL − LSL) ÷ 6${sym} = (${f(p.usl)} − ${f(p.lsl)}) ÷ ${g(6 * sg)} = ${f(p.usl - p.lsl)} ÷ ${g(6 * sg)} = ${n(ix.cp, 2)}`]);
      if (one) steps.push([`The smaller one decides: the mean sits nearer that limit, so that is where most of the defects fall.`, `${pre}pk = min(${n(ix.u, 2)}, ${n(ix.l, 2)}) = ${n(ix.k, 2)}`]);
      const x0 = Math.min(p.lsl, p.mu - 4 * q.so) - 0.4 * q.so, x1 = Math.max(p.usl, p.mu + 4 * q.so) + 0.4 * q.so, lowSide = ix.l < ix.u, last = steps.length;
      return {
        p, chk: { sw: q.sw, so: q.so, d2: q.d2, wcp: q.w.cp, wcpu: q.w.u, wcpl: q.w.l, wcpk: q.w.k, ocp: q.o.cp, ocpu: q.o.u, ocpl: q.o.l, ocpk: q.o.k }, ans, dp: 2, tol: Math.max(0.015, 0.015 * Math.abs(ans)), // wide enough for a learner who rounds σ to three figures, far narrower than the gap to the other σ
        story: c.hb
          ? `<p>The handbook’s packing example (p. 255): specification ${f(p.lsl)} to ${f(p.usl)} lb. A stable X̄–R chart with subgroups of ${p.n} gave x̿ = ${f(p.mu)} lb and R̄ = ${n(p.rbar, d + 1)} lb. A long-term sample of all the readings has s = ${n(p.s, d + 1)} lb (added here, so you can set Cpk beside Ppk).</p>`
          : `<p>A ${c.w} has specification limits of ${f(p.lsl)} to ${f(p.usl)} ${c.u}. A stable X̄–R chart with subgroups of ${p.n} gave x̿ = ${f(p.mu)} ${c.u} and R̄ = ${n(p.rbar, d + 1)} ${c.u}. The standard deviation of all the individual readings together, over a long run, is s = ${n(p.s, d + 1)} ${c.u}.</p>`,
        ask: W[0], hint: `Round to 2 decimals. Both a range and an overall s are given, so choose the one that belongs to this index. d₂ for subgroups of 2, 3, 4, 5 is 1.128, 1.693, 2.059, 2.326.`, steps,
        note: `Cp ${n(q.w.cp, 2)}, Cpk ${n(q.w.k, 2)} (σ̂ = ${n(q.sw, d + 2)}) · Pp ${n(q.o.cp, 2)}, Ppk ${n(q.o.k, 2)} (s = ${n(q.so, d + 1)}).${c.hb ? " The handbook prints Cp 0.69 and Cpk 0.49 because it rounds σ̂ to 0.024; with σ̂ = 0.02428 the Cpk is 0.48." : ""}`,
        trap: `Cp versus Pp is which σ, not which formula. R̄ ÷ d₂ = ${n(q.sw, d + 2)} (within, short term) gives Cp ${n(q.w.cp, 2)} and Cpk ${n(q.w.k, 2)}; the overall s = ${n(q.so, d + 1)} (long term) gives Pp ${n(q.o.cp, 2)} and Ppk ${n(q.o.k, 2)}. The limits and the mean are the same; only the σ changed. If a question hands you R̄ and d₂, it is heading for Cp and Cpk; a sample standard deviation from long-term data points to Pp and Ppk.`,
        draw(k) {
          const N = (m, sd) => (x) => G.st.npdf((x - m) / sd) / sd, on = k >= 1, fin = k >= last, curves = [], keys = [];
          if (on) { curves.push({ pdf: N(p.mu, sg), c: K.main }); keys.push({ t: within ? "within σ̂ = R̄ ÷ d₂" : "overall s", c: K.main }); }
          if (fin) { curves.push({ pdf: N(p.mu, within ? q.so : q.sw), c: K.soft, dash: true }); keys.push({ t: within ? "overall s (Pp, Ppk)" : "R̄ ÷ d₂ (Cp, Cpk)", c: K.soft, dash: true }); }
          if (!curves.length) curves.push({ pdf: N(p.mu, q.so), c: "transparent" });
          const bm = one ? 134 : 108; // room under the baseline for the brackets, then the key
          return V.dens({
            x0, x1, curves, H: 188 + bm, B: bm, label: "Normal curves for the within-subgroup and the overall standard deviation against the specification limits", xticks: [],
            marks: [{ x: p.lsl, label: `LSL ${f(p.lsl)}`, c: K.lim }, { x: p.usl, label: `USL ${f(p.usl)}`, c: K.lim }, { x: p.mu, label: `x̄ ${f(p.mu)}`, c: K.ink, dash: true, row: 1 }],
            over: (fr) => {
              let t = "";
              if (on) t += V.hspan(fr, p.mu - 3 * sg, p.mu + 3 * sg, fr.B + 22, `6${sym} = ${g(6 * sg)}`, K.main);
              if (k >= 2) t += one
                ? V.hspan(fr, p.mu, p.usl, fr.B + 48, `USL − x̄ = ${f(p.usl - p.mu)}`, k >= 3 && !lowSide ? K.bad : K.ok, k >= 3 && !lowSide ? 3 : 1.9) + V.hspan(fr, p.lsl, p.mu, fr.B + 74, `x̄ − LSL = ${f(p.mu - p.lsl)}`, k >= 3 && lowSide ? K.bad : K.ok, k >= 3 && lowSide ? 3 : 1.9)
                : V.hspan(fr, p.lsl, p.usl, fr.B + 48, `USL − LSL = ${f(p.usl - p.lsl)}`, K.lim);
              return t + keyRows(keys, fr.B + (one ? 104 : 78));
            },
          });
        },
      };
    },
  });

  /* ---------- the share outside the specification, read from the normal table the way Chapter 12 reads it ---------- */
  const st = G.st;
  const r2 = (v) => (Math.sign(v) * Math.round(Math.abs(v) * 100 + 1e-9)) / 100; // z to 2 decimals, halves away from zero
  const r5 = (v) => Math.round(v * 1e5 + 1e-9) / 1e5, P5 = (v) => r5(v).toFixed(5); // table areas are read to five decimals
  const area = (z) => r5(T.sf(z)); // P(Z > z), the area to the right
  const OW = { total: ["the percent of output outside the specification limits (both sides)", "U", "L"], upper: ["the percent of output above the USL", "U"], lower: ["the percent of output below the LSL", "L"] };
  const ocalc = (p) => {
    const c = PCTX[p.ci], ze = { U: (p.usl - p.mu) / p.sd, L: (p.mu - p.lsl) / p.sd }, z = { U: r2(ze.U), L: r2(ze.L) }, a = { U: area(z.U), L: area(z.L) }, sides = OW[p.want].slice(1);
    const tot = r5(sides.reduce((t, k) => t + a[k], 0)), pct = T.r(tot * 100, 2);
    const tol = 0.02 + 100 * sides.reduce((t, k) => t + Math.abs(T.sf(ze[k]) - T.sf(z[k])), 0); // an exact-z solver is accepted too
    return { c, ze, z, a, sides, tot, pct, tol };
  };
  T.add({
    id: "oos", ch: 15, title: "Percent outside the specification from the mean, σ and the limits", pg: "pp. 253–256",
    skill: "Turn each limit into a Z, read the area beyond it from the normal table, and add the tails that lie outside the specification.",
    tab: "Tab the packing-weight example (p. 255) and the normal table, and check which side of Z the table's area is measured from.",
    ex: { ci: 4, lsl: 1, usl: 1.1, mu: 1.065, sd: 0.024, want: "total" },
    gen: (R) => {
      for (;;) {
        const ci = R.int(0, 3), c = PCTX[ci], d = c.d, sd = R.pick(c.sd), t = R.pick(c.T), half = +(R.pick([1.75, 2, 2.25, 2.5, 2.75, 3]) * sd).toFixed(d), off = R.pick([-1, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1]);
        const p = { ci, lsl: +(t - half).toFixed(d), usl: +(t + half).toFixed(d), mu: +(t + off * sd).toFixed(d), sd, want: R.pick(["total", "total", "total", "upper", "lower"]) };
        const q = ocalc(p), zs = [q.z.U, q.z.L], tails = q.sides.map((k) => q.a[k] * 100), both = [q.a.U * 100, q.a.L * 100];
        if (Math.min(...zs) < 1.2 || Math.max(...zs) > 2.8) continue; // both tails readable from the table, and the two Z brackets do not collide in the picture
        if (q.tol > 0.6 * Math.min(...both)) continue; // forgetting a tail must fall outside the tolerance
        if (tails.some((v) => v < 0.2)) continue;
        return p;
      }
    },
    solve(p) {
      const q = ocalc(p), c = q.c, d = c.d, f = (v) => n(v, d), ns = q.sides, W = OW[p.want], both = ns.length === 2, zs = (v) => n(v, 2);
      const lbl = { U: "Z<sub>U</sub> = (USL − x̄) ÷ σ", L: "Z<sub>L</sub> = (x̄ − LSL) ÷ σ" }, dist = { U: [f(p.usl), f(p.mu), p.usl - p.mu], L: [f(p.mu), f(p.lsl), p.mu - p.lsl] };
      const above = { U: `above the USL: P(Z > ${zs(q.z.U)}) = ${P5(q.a.U)}`, L: `below the LSL: P(Z &lt; −${zs(q.z.L)}) = P(Z > ${zs(q.z.L)}) = ${P5(q.a.L)}` };
      const steps = [
        [`Measure how far ${both ? "each limit is" : "the limit is"} from the mean in standard deviations: Z = distance ÷ σ. Round Z to 2 decimals, the step of the table.`, ns.map((k) => `${lbl[k]} = (${dist[k][0]} − ${dist[k][1]}) ÷ ${f(p.sd)} = ${f(dist[k][2])} ÷ ${f(p.sd)} = ${zs(q.z[k])}`).join("<br>")],
        [`Read the area beyond ${both ? "each Z" : "the Z"} from the normal table, as the handbook reads it: the area to the right of Z. ${ns.includes("L") ? "The lower tail is the mirror image of the upper one, so P(Z < −z) = P(Z > z). " : ""}That area is the share of output beyond the limit.`, ns.map((k) => above[k]).join("<br>")],
        both ? [`A unit cannot be above the USL and below the LSL at once, so the two tails add. Multiply by 100 for a percent.`, `Outside = ${P5(q.a.U)} + ${P5(q.a.L)} = ${P5(q.tot)} → ${n(q.pct, 2)}%`]
          : [`Only the ${ns[0] === "U" ? "upper" : "lower"} tail was asked for. Multiply the area by 100 for a percent.`, `${ns[0] === "U" ? "Above the USL" : "Below the LSL"} = ${P5(q.tot)} → ${n(q.pct, 2)}%`],
      ];
      const x0 = p.mu - 4 * p.sd, x1 = p.mu + 4 * p.sd, other = both ? null : ns[0] === "U" ? "L" : "U", pctU = n(T.r(q.a.U * 100, 3), 3), pctL = n(T.r(q.a.L * 100, 3), 3); // each tail in percent to three places, so the tails visibly add to the printed total
      return {
        p, chk: { zeU: q.ze.U, zeL: q.ze.L, zU: q.z.U, zL: q.z.L, aU: q.a.U, aL: q.a.L, tot: q.tot, pct: q.pct }, ans: q.pct, dp: 2, unit: "%", tol: q.tol,
        story: c.hb
          ? `<p>The handbook’s packing example (p. 255): specification ${f(p.lsl)} to ${f(p.usl)} lb. The stable, normally distributed process has a mean of ${f(p.mu)} lb and σ̂ = ${f(p.sd)} lb (R̄ ÷ d₂ = 0.05 ÷ 2.059, rounded).</p>`
          : `<p>A ${c.w} has specification limits of ${f(p.lsl)} to ${f(p.usl)} ${c.u}. The process is stable and normally distributed, with a mean of ${f(p.mu)} ${c.u} and a standard deviation σ of ${f(p.sd)} ${c.u}.</p>`,
        ask: W[0], hint: "Answer in percent, to 2 decimals. Round each Z to 2 decimals before you open the table.", steps,
        note: `Z<sub>U</sub> = ${zs(q.z.U)} → ${pctU}% above the USL · Z<sub>L</sub> = ${zs(q.z.L)} → ${pctL}% below the LSL${c.hb ? ". The handbook prints Z<sub>L</sub> = 2.70 and 0.35%; 0.065 ÷ 0.024 = 2.708 rounds to 2.71, whose table area is 0.34%." : ""}`,
        trap: both ? `“Outside the specification” means both tails, and the tails add. The upper tail alone is ${pctU}% and the lower tail alone ${pctL}%; together they make ${n(q.pct, 2)}%. A one-tail answer is the usual wrong option. And check the table's sketch before you trust a value: this table gives the area to the right of Z.`
          : `Only one side was asked for, so only that tail counts: ${n(q.pct, 2)}%. Do not add the other side (${n(T.r(q.a[other] * 100, 3), 3)}%) just because it exists. When the wording says “outside the specification”, both tails count and they add.`,
        draw(k) {
          const N = (x) => st.npdf((x - p.mu) / p.sd) / p.sd, shade = k >= 2 ? ns.map((s) => (s === "U" ? { a: p.usl, b: x1, c: K.bad, op: 0.6 } : { a: x0, b: p.lsl, c: K.bad, op: 0.6 })) : [];
          return V.dens({
            x0, x1, pdf: N, H: 288, B: 100, xticks: [], label: "Normal curve with the specification limits and the tails beyond them", shade,
            marks: [{ x: p.lsl, label: `LSL ${f(p.lsl)}`, c: K.lim }, { x: p.usl, label: `USL ${f(p.usl)}`, c: K.lim }, { x: p.mu, label: `x̄ ${f(p.mu)}`, c: K.ink, dash: true, row: 1 }],
            over: (fr) => {
              let t = "";
              if (k >= 1) t += ns.map((s) => (s === "U" ? V.hspan(fr, p.mu, p.usl, fr.B + 22, `Z = ${zs(q.z.U)}`, K.ok) : V.hspan(fr, p.lsl, p.mu, fr.B + 22, `Z = ${zs(q.z.L)}`, K.ok))).join("");
              if (k >= 2) t += ns.map((s) => (s === "U" ? V.hspan(fr, p.usl, x1, fr.B + 48, P5(q.a.U), K.bad) : V.hspan(fr, x0, p.lsl, fr.B + 48, P5(q.a.L), K.bad))).join("");
              if (k >= 3) t += V.tx(fr.W / 2, fr.B + 82, `${n(q.pct, 2)}% ${both ? "outside the specification" : ns[0] === "U" ? "above the USL" : "below the LSL"}`, { b: 1, c: K.bad, s: 13.5 });
              return t;
            },
          });
        },
      };
    },
  });

  /* ---------- from Cp and Cpk to the share outside the specification ---------- */
  const CW = { total: "the percent of output outside the specification limits (both sides)", near: "the percent of output beyond the nearer specification limit" };
  const zcalc = (p) => {
    const zn = T.r(3 * p.cpk, 2), cf = T.r(2 * p.cp - p.cpk, 2), zf = T.r(3 * cf, 2), off = zf >= 4.5, an = area(zn), af = off ? 0 : area(zf), both = p.want === "total";
    const tot = r5(both ? an + af : an);
    return { zn, cf, zf, off, an, af, both, tot, pct: T.r(tot * 100, 2) };
  };
  T.add({
    id: "cpz", ch: 15, title: "From Cp and Cpk to the percent outside the specification", pg: "pp. 261–265",
    skill: "Cpk gives the Z of the nearer limit (3 × Cpk), 2 × Cp − Cpk gives the other one, and the normal table turns both Z into tail areas.",
    tab: "Tab the Cp and Cpk table next to the normal table, and write “Z = 3 × the index; Cpu + Cpl = 2 × Cp” on the tab.",
    ex: { ci: 0, cp: 1, cpk: 1, side: "U", want: "total" },
    gen: (R) => {
      for (;;) {
        const cpk = R.pick([0.5, 0.6, 0.67, 0.75, 0.8, 0.9, 1]), cp = +(cpk + R.pick([0, 0, 0.1, 0.17, 0.25, 0.33, 0.5, 0.67, 0.75, 1])).toFixed(2);
        const p = { ci: R.int(0, 3), cp, cpk, side: R.pick(["U", "L"]), want: R.pick(["total", "total", "total", "near"]) }, q = zcalc(p);
        if (q.zn < 1.5 || q.zn > 3 || (q.zf > 3.99 && q.zf < 4.5) || q.zf > 5.5) continue; // the table's last rows, or clearly past its end
        return p;
      }
    },
    solve(p) {
      const q = zcalc(p), c = PCTX[p.ci], zs = (v) => n(v, 2), tl = (v) => n(T.r(v * 100, 3), 3), tw = p.want === "total", centred = p.cp === p.cpk;
      const near = { U: "USL", L: "LSL" }[p.side], far = { U: "LSL", L: "USL" }[p.side];
      const steps = [[`Cpk is the smaller of Cpu and Cpl, and each of those is its Z ÷ 3. So the nearer limit (${near}) lies Z = 3 × Cpk from the mean.`, `Z<sub>near</sub> = 3 × Cpk = 3 × ${zs(p.cpk)} = ${zs(q.zn)}`]];
      if (tw) steps.push([`Cpu + Cpl = (USL − LSL) ÷ 3σ = 2 × Cp, so what the nearer side does not use is left for the farther side (${far}): its index is 2 × Cp − Cpk${centred ? ", and here Cp = Cpk, so the process is centred and both limits are the same distance away" : ""}.`,
        `far-side index = 2 × Cp − Cpk = 2 × ${zs(p.cp)} − ${zs(p.cpk)} = ${zs(q.cf)}<br>Z<sub>far</sub> = 3 × ${zs(q.cf)} = ${zs(q.zf)}`]);
      steps.push([`Read the area beyond ${tw ? "each Z" : "the Z"} from the normal table (the area to the right of Z; the lower tail is its mirror image).${tw && q.off ? " Z = " + zs(q.zf) + " is past the end of the table, so that area is too small to read: call it 0." : ""}`,
        `nearer side: P(Z > ${zs(q.zn)}) = ${P5(q.an)}${tw ? `<br>farther side: ${q.off ? `P(Z > ${zs(q.zf)}) ≈ 0` : `P(Z > ${zs(q.zf)}) = ${P5(q.af)}`}` : ""}`]);
      steps.push(tw ? [`The two tails add (a unit cannot be beyond both limits). Multiply by 100 for a percent.`, `Outside = ${P5(q.an)} + ${q.off ? "0" : P5(q.af)} = ${P5(q.tot)} → ${n(q.pct, 2)}%`]
        : [`Only the nearer limit was asked for. Multiply the area by 100 for a percent.`, `Beyond the ${near} = ${P5(q.tot)} → ${n(q.pct, 2)}%`]);
      const X = Math.max(q.zn, q.zf) + 1, sgn = p.side === "U" ? 1 : -1, nearX = sgn * q.zn, farX = -sgn * q.zf, last = steps.length;
      return {
        p, chk: { zn: q.zn, cf: q.cf, zf: q.zf, an: q.an, af: q.af, tot: q.tot, pct: q.pct }, ans: q.pct, dp: 2, unit: "%", tol: 0.02,
        story: `<p>The ${c.w} is normally distributed and its process is stable, with Cp = ${zs(p.cp)} and Cpk = ${zs(p.cpk)}. The specification is two-sided.</p>`,
        ask: CW[p.want], hint: "Answer in percent, to 2 decimals. Cpu and Cpl always add up to 2 × Cp.", steps,
        note: `Cp = ${zs(p.cp)} and Cpk = ${zs(p.cpk)} put the ${near} ${zs(q.zn)}σ from the mean and the ${far} ${zs(q.zf)}σ the other way. ${tw ? `Together ${n(q.pct, 2)}% falls outside.` : `The nearer side alone is ${n(q.pct, 2)}%.`}`,
        trap: !tw ? `Cpk looks at the nearer limit only, so the one-sided answer needs just Z = 3 × Cpk. Adding the farther side (${q.off ? "about 0" : tl(q.af) + "%"}) answers a different question.`
          : centred ? `Cp = Cpk means the mean sits in the middle of the specification, so the two tails are equal: the answer is twice one tail (2 × ${tl(q.an)}% = ${tl(2 * q.an)}%, about ${n(q.pct, 2)}%). Counting one tail halves it.`
            : `Cpk describes the nearer limit only. Using it for both sides would give ${n(T.r(2 * q.an * 100, 2), 2)}%, and ignoring the farther side gives ${tl(q.an)}%. The farther limit's Z comes from Cp: 2 × Cp − Cpk, then × 3.`,
        draw(k) {
          const N = (x) => st.npdf(x), showN = k >= 1, showF = tw && k >= 2, tails = k >= (tw ? 3 : 2), fin = k >= last, shade = [];
          if (tails) { shade.push(p.side === "U" ? { a: nearX, b: X, c: K.bad, op: 0.6 } : { a: -X, b: nearX, c: K.bad, op: 0.6 }); if (tw && !q.off) shade.push(p.side === "U" ? { a: -X, b: farX, c: K.bad, op: 0.6 } : { a: farX, b: X, c: K.bad, op: 0.6 }); }
          const sg = (v) => (v < 0 ? "−" : "+") + zs(Math.abs(v)), marks = [{ x: 0, label: "x̄ (Z = 0)", c: K.ink, dash: true, row: 1 }];
          if (showN) marks.push({ x: nearX, label: `${near} ${sg(nearX)}σ`, c: K.lim });
          if (showF) marks.push({ x: farX, label: `${far} ${sg(farX)}σ`, c: K.lim });
          return V.dens({
            x0: -X, x1: X, pdf: N, H: 288, B: 100, xticks: [], label: "Normal curve in standard-deviation units, with the limits implied by Cp and Cpk and the tails beyond them", shade, marks,
            over: (fr) => {
              let t = "";
              if (showN) t += V.hspan(fr, 0, nearX, fr.B + 22, `Z = ${zs(q.zn)}`, K.ok);
              if (showF) t += V.hspan(fr, farX, 0, fr.B + 22, `Z = ${zs(q.zf)}`, K.ok);
              if (tails) { t += V.hspan(fr, nearX, sgn * X, fr.B + 48, P5(q.an), K.bad); if (tw) t += V.hspan(fr, -sgn * X, farX, fr.B + 48, q.off ? "about 0" : P5(q.af), K.bad); }
              if (fin) t += V.tx(fr.W / 2, fr.B + 82, `${n(q.pct, 2)}% ${tw ? "outside the specification" : "beyond the " + near}`, { b: 1, c: K.bad, s: 13.5 });
              return t;
            },
          });
        },
      };
    },
  });
})();
