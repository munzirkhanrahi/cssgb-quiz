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
})();
