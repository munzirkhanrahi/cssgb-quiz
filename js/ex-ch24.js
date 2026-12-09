/* Trainer families for Chapter 24: overall equipment effectiveness (OEE).
   Format: see ex-ch15.js. Every number shown is computed here from the inputs, and every step uses the numbers as printed (rounded),
   so a learner who redoes the arithmetic from the page gets the same result. */
(function () {
  "use strict";
  const T = G.tr, V = T.V, K = V.K, n = T.n, r = T.r;

  /* ---------- OEE ---------- */
  const OCTX = [
    { what: "A bottling line", u: "bottle", us: "bottles", ct: [0.2, 0.25, 0.4, 0.5] },
    { what: "A CNC machining cell", u: "part", us: "parts", ct: [0.8, 1.2, 1.5, 2] },
    { what: "A carton packing machine", u: "carton", us: "cartons", ct: [0.3, 0.4, 0.5, 0.6] },
    { what: "An injection moulding press", u: "moulding", us: "mouldings", ct: [0.5, 0.75, 1, 1.25] },
  ];
  const OASK = { avail: "the availability, in percent", perf: "the performance efficiency, in percent", qual: "the quality rate, in percent", oee: "the OEE, in percent" };
  // Each factor is printed as a fraction to 4 decimals and then as a percentage to 1; the OEE is the product of the printed fractions.
  const oeeCalc = (p) => {
    const ppt = p.shift - p.stops, dt = p.b + p.c2, op = ppt - dt, good = p.N - p.rej, ideal = +(p.ct * p.N).toFixed(2);
    const A = r(op / ppt, 4), P = r(ideal / op, 4), Q = r(good / p.N, 4), E = r(A * P * Q, 4);
    return { ppt, dt, op, good, ideal, A, P, Q, E, Ap: r(A * 100, 1), Pp: r(P * 100, 1), Qp: r(Q * 100, 1), Ep: r(E * 100, 1) };
  };

  T.add({
    id: "oee", ch: 24, title: "Overall equipment effectiveness (OEE)", pg: "pp. 451–456",
    skill: "Planned production time, operating time, then availability, performance, quality and their product.",
    tab: "Write the three definitions beside the OEE formula, and “product, not average” next to it.",
    ex: { ci: 2, shift: 540, stops: 60, b: 50, c2: 30, ct: 0.8, N: 400, rej: 8, want: "oee", hb: true },
    gen: (R) => {
      const ci = R.int(0, OCTX.length - 1), c = OCTX[ci], shift = R.pick([480, 480, 540]), stops = R.pick([30, 45, 60]), ppt = shift - stops;
      const dt = R.int(Math.round(ppt * 0.06), Math.round(ppt * 0.24)), b = R.int(Math.ceil(dt * 0.3), Math.floor(dt * 0.7)), c2 = dt - b;
      const ct = R.pick(c.ct), op = ppt - dt, N = Math.round((op / ct) * (0.7 + 0.25 * R.f())), rej = R.int(Math.max(2, Math.round(N * 0.005)), Math.round(N * 0.06));
      return { ci, shift, stops, b, c2, ct, N, rej, want: R.pick(["oee", "oee", "oee", "avail", "perf", "qual"]) };
    },
    solve(p) {
      const c = OCTX[p.ci], q = oeeCalc(p), { shift, stops, b, c2, ct, N, rej } = p, ans = { avail: q.Ap, perf: q.Pp, qual: q.Qp, oee: q.Ep }[p.want];
      const f4 = (v) => n(v, 4), f1 = (v) => n(v, 1);
      return {
        p, chk: q, ans, dp: 1, unit: "%",
        story: `${c.what} is scheduled for a ${shift}-minute shift. Planned stops (breaks and scheduled cleaning) take ${stops} min. Unplanned stops: ${b} min of breakdowns and ${c2} min of changeovers. The ideal cycle time is ${ct} min per ${c.u}. The line made ${n(N, 0)} ${c.us}, and ${rej} of them were rejected.`,
        ask: OASK[p.want], hint: "Round to 1 decimal.",
        steps: [
          [`Planned stops (breaks, scheduled cleaning or maintenance) come off the shift first. They are planned, so they are not a loss.`, `Planned production time (min) = ${shift} − ${stops} = ${q.ppt}`],
          [`Unplanned stops (breakdowns and changeovers) are the downtime loss. What is left is the time the line actually ran.`, `Operating time (min) = ${q.ppt} − (${b} + ${c2}) = ${q.op}`],
          [`Availability is the share of the planned production time that the line actually ran.`, `Availability = operating ÷ planned = ${q.op} ÷ ${q.ppt} = ${f4(q.A)} → ${f1(q.Ap)}%`],
          [`Performance compares the ideal time for the units made with the time the line ran. Slow cycles, idling and minor stops make it smaller.`, `Ideal time for the units made (min) = ${ct} × ${n(N, 0)} = ${n(q.ideal, 2).replace(/\.?0+$/, "")}<br>Performance = ${n(q.ideal, 2).replace(/\.?0+$/, "")} ÷ ${q.op} = ${f4(q.P)} → ${f1(q.Pp)}%`],
          [`Quality is the share of the units made that came out good the first time.`, `Good units = ${n(N, 0)} − ${rej} = ${n(q.good, 0)}<br>Quality = good ÷ total = ${n(q.good, 0)} ÷ ${n(N, 0)} = ${f4(q.Q)} → ${f1(q.Qp)}%`],
          [`OEE is the product of the three factors, not their average and not the smallest one.`, `OEE = A × P × Q = ${f4(q.A)} × ${f4(q.P)} × ${f4(q.Q)} = ${f4(q.E)} → ${f1(q.Ep)}%`],
        ],
        note: `A ${f1(q.Ap)}% · P ${f1(q.Pp)}% · Q ${f1(q.Qp)}% · OEE ${f1(q.Ep)}%${p.hb ? ". These numbers reproduce the handbook's example factors (83.33%, 80%, 98%), so the OEE is 65.3% as on pp. 455–456." : ""}`,
        trap: `OEE is the product of the three factors, never their average or the lowest one. Availability divides by planned production time, so planned stops (breaks, scheduled maintenance) are never a loss. Performance divides by operating time, not planned time. Quality counts the rejects as a share of all units made.`,
        draw(k) {
          if (k < 3) { // the shift, split into planned stops, downtime and the time that is left
            const done = k >= 2;
            return V.stack({
              parts: [
                { label: "Planned stops", v: stops, sub: `${stops} min`, c: K.soft },
                { label: "Downtime", v: q.dt, sub: done ? `${q.dt} min` : `${b} + ${c2} min`, c: K.lim },
                { label: done ? "Operating time" : "Rest of shift", v: q.op, sub: done ? `${q.op} min` : "?", c: K.main },
              ],
              inner: false, total: shift, hi: k === 0 ? [0, 1] : k === 1 ? [1, 2] : undefined, label: `A ${shift}-minute shift split into planned stops, downtime and operating time`,
              over: (g) => (k >= 1 ? V.ln(g.x(stops), 26, g.R, 26, K.ink, 1.6) + V.ln(g.x(stops), 21, g.x(stops), 31, K.ink, 1.6) + V.ln(g.R, 21, g.R, 31, K.ink, 1.6) + V.tx((g.x(stops) + g.R) / 2, 17, `planned production time ${q.ppt} min`, { b: 1, s: 12.5 }) : ""),
            });
          }
          const rows = [
            { label: "Availability", v: k >= 3 ? q.Ap : null, text: `${f1(q.Ap)}%`, inner: true, c: K.main },
            { label: "Performance", v: k >= 4 ? q.Pp : null, text: `${f1(q.Pp)}%`, inner: true, c: K.main },
            { label: "Quality", v: k >= 5 ? q.Qp : null, text: `${f1(q.Qp)}%`, inner: true, c: K.main },
            { label: "OEE", v: k >= 6 ? q.Ep : null, text: `${f1(q.Ep)}%`, inner: true, c: K.lim },
          ];
          return V.hbars({
            rows, max: 100, L: 124, R: 26, H: 178, label: "Availability, performance, quality and their product, the OEE, each as a percentage",
            over: (g) => rows.map((rw, i) => (rw.v === null ? "" : `<rect x="${g.x(rw.v).toFixed(1)}" y="${(g.y(i) - 11).toFixed(1)}" width="${(g.x(100) - g.x(rw.v)).toFixed(1)}" height="22" rx="3" fill="none" stroke="${K.soft}" stroke-width="1.2" stroke-dasharray="3 3"/>`)).join("")
              + [0, 50, 100].map((t) => V.tx(g.x(t) + (t === 0 ? 4 : 0), 168, `${t}%`, { s: 11, t: 1, a: t === 0 ? "start" : "middle" })).join(""),
          });
        },
      };
    },
  });
})();
