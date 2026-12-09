/* Trainer families for Chapter 21: takt time and line balance.
   Format: see ex-ch15.js. Every number shown is computed here from the inputs, and every step uses the numbers as printed (rounded),
   so a learner who redoes the arithmetic from the page gets the same result. Comparisons that decide an answer use exact integer
   arithmetic (cycle times in tenths of a minute), never floating-point division. */
(function () {
  "use strict";
  const T = G.tr, V = T.V, K = V.K, n = T.n, r = T.r;

  /* ---------- Takt time and line balance ---------- */
  const TCTX = [
    { what: "A wheel-building line", u: "wheel", us: "wheels", st: ["Spoke", "True", "Tape", "Tyre", "Check", "Pack"] },
    { what: "A door-assembly line", u: "door", us: "doors", st: ["Frame", "Panel", "Glue", "Paint", "Fit", "Pack"] },
    { what: "A circuit-board line", u: "board", us: "boards", st: ["Print", "Place", "Reflow", "Inspect", "Test", "Pack"] },
    { what: "A bakery line", u: "tray", us: "trays", st: ["Mix", "Shape", "Proof", "Bake", "Cool", "Wrap"] },
    { what: "A pump-assembly cell", u: "pump", us: "pumps", st: ["Casing", "Rotor", "Seal", "Test", "Label", "Pack"] },
    { what: "A paint line", u: "panel", us: "panels", st: ["Prep", "Prime", "Paint", "Dry", "Check", "Pack"] },
  ];
  const tkCalc = (p) => {
    const c = TCTX[p.ci], names = p.idx.map((i) => c.st[i]), avail = p.shifts * (p.shiftMin - p.brk), ct10 = p.ct.map((x) => Math.round(x * 10));
    const tk = avail / p.D, takt2 = r(tk, 2);
    const late = ct10.map((x) => x * p.D > avail * 10), m = late.filter(Boolean).length;
    const mx10 = Math.max(...ct10), bi = ct10.indexOf(mx10), mx = mx10 / 10, capx = (avail * 10) / mx10, cap = Math.floor(capx);
    const sum10 = ct10.reduce((a, b) => a + b, 0), sum = sum10 / 10, ratio = (sum10 * p.D) / (avail * 10), ratioP = r(sum / takt2, 2), stations = Math.ceil(ratio);
    return { c, names, avail, ct10, tk, takt2, late, m, mx10, bi, mx, capx, capP: r(capx, 2), cap, sum10, sum, ratio, ratioP, stations };
  };
  const TASK = (c) => ({
    takt: `the takt time, in minutes per ${c.u}`,
    late: "the number of stations whose cycle time is longer than the takt time",
    bn: "the bottleneck station, the one that sets the pace of the whole line",
    cap: `the most ${c.us} the line can complete in one day when it runs at the pace of its slowest station`,
    stations: "the fewest stations that could do all the work, with every station at or under takt",
  });
  const THINT = { takt: "Round to 2 decimals.", late: "A count, no decimals.", bn: "", cap: "Round down to whole units.", stations: "Assume the work can be split perfectly. Round up to a whole station." };
  const TTRAP = {
    takt: "Takt time comes from demand (available time ÷ demand); a station’s cycle time comes from the process. Use the time the line can really work, after breaks, and count every shift. A station slower than takt is the problem, but its time is never called takt.",
    late: "Takt time comes from demand (available time ÷ demand); a station’s cycle time comes from the process. Compare every station with takt. Count only the stations that are longer than takt, not the ones that are close to it.",
    bn: "The bottleneck is the station with the longest cycle time. Takt is the customer’s pace, the bottleneck is the process’s pace, and the line falls short of demand only when the bottleneck is slower than takt.",
    cap: "Capacity is set by the slowest station, not by the average station. Divide the available time by the longest cycle time, and round down: a part-finished unit does not count.",
    stations: "Divide the total work content by takt and round up, never down: every station must be at or under takt, so a fraction of a station still needs a whole one. Dividing by the slowest station’s time answers a different question.",
  };

  T.add({
    id: "takttime", ch: 21, title: "Takt time and line balance", pg: "pp. 376–377",
    skill: "Available time, takt time, and what it says about the stations: which are slower than takt, the bottleneck, daily capacity and the fewest stations.",
    tab: "Box the takt formula with its 480 ÷ 160 = 3 example, and write “available time = shift − breaks” beside it.",
    ex: { ci: 5, idx: [0, 1, 2, 3, 5], shifts: 1, shiftMin: 540, brk: 60, D: 160, ct: [2.4, 2.9, 3.4, 1.8, 2.6], want: "takt", hb: true },
    gen: (R) => {
      const want = R.pick(["takt", "takt", "takt", "late", "late", "bn", "bn", "cap", "cap", "stations", "stations"]);
      for (let t = 0; t < 4000; t++) {
        const ci = R.int(0, TCTX.length - 1), k = R.int(4, 5), idx = R.shuffle([0, 1, 2, 3, 4, 5]).slice(0, k).sort((a, b) => a - b);
        const shifts = R.pick([1, 1, 2]), shiftMin = R.pick([480, 480, 450, 540]), brk = R.pick([30, 45, 60]), avail = shifts * (shiftMin - brk);
        const D = 10 * R.int(Math.ceil(avail / 60), Math.floor(avail / 15)), tk = avail / D, f100 = tk * 100;
        if (Math.abs(f100 - Math.floor(f100) - 0.5) < 0.02) continue; // not a tie when takt is rounded to 2 decimals
        const m = want === "late" ? R.pick([0, 1, 1, 2, 2, 3]) : want === "cap" ? R.pick([1, 1, 2, 2, 0]) : want === "bn" ? R.pick([0, 1, 1, 2]) : R.pick([0, 0, 1, 2]);
        const above = new Set(R.shuffle([...Array(k).keys()]).slice(0, Math.min(m, k - 1)));
        const ct = idx.map((_, i) => Math.round(tk * (above.has(i) ? 1.15 + 0.35 * R.f() : 0.5 + 0.38 * R.f()) * 10) / 10), ct10 = ct.map((x) => Math.round(x * 10));
        if (ct10.some((x, i) => (above.has(i) ? x * D <= avail * 10 : x * D >= avail * 10))) continue; // each station is on the planned side of takt
        if (ct.some((x) => Math.abs(x - tk) < Math.max(0.15, 0.06 * tk))) continue; // never a close call against takt
        if (Math.min(...ct10) < 5) continue;
        const srt = [...ct10].sort((a, b) => b - a);
        if (want === "bn" && srt[0] - srt[1] < 2) continue; // a clear bottleneck
        if (want === "cap") { const x = (avail * 10) / srt[0], fr = x - Math.floor(x); if (fr < 0.03 || fr > 0.97) continue; }
        if (want === "stations") {
          const sum10 = ct10.reduce((a, b) => a + b, 0), ratio = (sum10 * D) / (avail * 10), fr = ratio - Math.floor(ratio), rp = r(sum10 / 10 / r(tk, 2), 2);
          if (fr < 0.06 || fr > 0.94 || Math.ceil(rp) !== Math.ceil(ratio) || Math.abs(rp - Math.round(rp)) < 0.04) continue; // the printed ratio rounds up the same way
        }
        return { ci, idx, shifts, shiftMin, brk, D, ct, want };
      }
      throw new Error("takttime: no problem found");
    },
    solve(p) {
      const q = tkCalc(p), { c, names } = q, f1 = (v) => n(v, 1), f2 = (v) => n(v, 2), want = p.want, tl = f2(q.takt2);
      const availLine = p.shifts === 1 ? `Available time per day (min) = ${p.shiftMin} − ${p.brk} = ${q.avail}` : `Available time per day (min) = ${p.shifts} × (${p.shiftMin} − ${p.brk}) = ${q.avail}`;
      const taktLine = `Takt time (min per ${c.u}) = available time ÷ demand = ${q.avail} ÷ ${p.D} = ${tl}`;
      const availStep = [`Available time is the time the line can really work: the shift length minus the breaks, for every shift.`, availLine];
      const taktStep = [`Takt time is the pace the customer sets: one ${c.u} has to leave the line every takt interval to meet the demand.`, taktLine];
      const slow = names.map((nm, i) => (q.late[i] ? `${nm} ${f1(p.ct[i])}` : null)).filter(Boolean);
      const cmpLine = `Slower than takt (cycle time above ${tl} min): ${q.m ? slow.join(", ") : "none"}`;
      const cmp = [`Each station has to finish within takt, or work piles up in front of it. Compare every cycle time with takt.`, want === "late" ? `${cmpLine}<br>Number of stations = ${q.m}` : cmpLine];
      const bnName = names[q.bi], bnLate = q.late[q.bi];
      const steps = {
        takt: [availStep, taktStep, cmp],
        late: [availStep, taktStep, cmp],
        bn: [
          [`A line can go no faster than its slowest station, so the bottleneck is the station with the longest cycle time.`, `Longest cycle time: ${bnName} at ${f1(q.mx)} min`],
          [`Takt shows the pace the customer needs: available time first, then takt.`, `${availLine}<br>${taktLine}`],
          [`Compare the bottleneck with takt. Slower than takt means the line cannot meet demand; at or under takt means it can.`, bnLate ? `${f1(q.mx)} min is longer than takt (${tl} min): ${bnName} cannot keep up` : `${f1(q.mx)} min is within takt (${tl} min): the line can meet demand`],
        ],
        cap: [
          availStep,
          [`The slowest station sets the pace of the whole line: it finishes one ${c.u} only every ${f1(q.mx)} minutes.`, `Slowest station: ${bnName}, ${f1(q.mx)} min per ${c.u}`],
          [`In the available time the line completes at most available time ÷ slowest cycle time units. Only whole units count, so round down.`, `Whole ${c.us} per day = ${q.avail} ÷ ${f1(q.mx)} = ${f2(q.capP)} → ${q.cap}`],
          [`Compare with the demand to see whether the line keeps up.`, q.cap < p.D ? `Shortfall (${c.us} per day) = demand − capacity = ${p.D} − ${q.cap} = ${p.D - q.cap}` : `Spare capacity (${c.us} per day) = capacity − demand = ${q.cap} − ${p.D} = ${q.cap - p.D}`],
        ],
        stations: [
          availStep, taktStep,
          [`The total work content is the sum of every station’s cycle time: all the work one ${c.u} needs.`, `Total work content (min) = ${p.ct.map(f1).join(" + ")} = ${f1(q.sum)}`],
          [`Each station may carry at most one takt of work, so divide the total by takt and round up: a fraction of a station still needs a whole one.`, `Minimum stations = total work content ÷ takt = ${f1(q.sum)} ÷ ${tl} = ${f2(q.ratioP)} → round up: ${q.stations}`],
        ],
      }[want];
      const ans = { takt: q.takt2, late: q.m, bn: q.bi, cap: q.cap, stations: q.stations }[want];
      const brk = p.shifts * p.brk, total = p.shifts * p.shiftMin;
      /* picture 1: the day on the clock, split into breaks and available time */
      const dayPic = (k) => {
        const done = k >= 1;
        return V.stack({
          parts: [
            { label: "Breaks", v: brk, sub: p.shifts === 1 ? `${p.brk} min` : `${p.shifts} × ${p.brk} min`, c: K.soft },
            { label: done ? "Available time" : "Working time", v: q.avail, sub: done ? `${q.avail} min` : "?", c: K.main },
          ],
          inner: false, total, hi: done ? [1] : undefined, title: done ? undefined : p.shifts === 1 ? `One ${p.shiftMin}-minute shift` : `${p.shifts} shifts of ${p.shiftMin} minutes`,
          label: `The day on the clock, ${total} minutes, split into breaks and available time`,
          over: (g) => (done ? V.ln(g.x(brk), 26, g.R, 26, K.ink, 1.6) + V.ln(g.x(brk), 21, g.x(brk), 31, K.ink, 1.6) + V.ln(g.R, 21, g.R, 31, K.ink, 1.6) + V.tx((g.x(brk) + g.R) / 2, 17, `available time ${q.avail} min`, { b: 1, s: 12.5 }) : ""),
        });
      };
      /* picture 2: the cycle time of every station, with the takt time as a dashed line */
      const stationPic = (o) => {
        const k = names.length, ymax = Math.max(...p.ct, q.tk) * 1.3;
        const f = G.frame({ W: 460, H: 240, L: 46, R: 98, T: 34, B: 44, x0: 0, x1: k, y0: 0, y1: ymax, xticks: [], ylab: `minutes per ${c.u}`, label: `Cycle time at each station, in minutes per ${c.u}${o.line ? `, with the takt time of ${tl} minutes as a dashed line` : ""}`, wide: false });
        const bw = (f.R - f.L) / k, dim = (i) => o.hiBn && i !== q.bi;
        const col = (i) => (dim(i) ? "var(--rule)" : o.flag ? (q.late[i] ? K.bad : K.ok) : K.main); // flagged: red = slower than takt, green = within takt
        let s = f.open + f.axes;
        p.ct.forEach((v, i) => {
          const x = f.L + i * bw + bw * 0.14, y = f.y(v);
          s += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${(bw * 0.72).toFixed(1)}" height="${(f.B - y).toFixed(1)}" rx="2" fill="${col(i)}"/>` + V.tx(f.L + i * bw + bw / 2, f.B + 16, names[i], { s: 11.5, t: 1 });
        });
        if (o.line) s += V.ln(f.L, f.y(q.tk), f.R + 8, f.y(q.tk), K.ink, 2, "7 4") + V.tx(f.R + 12, f.y(q.tk) - 3, "takt", { a: "start", b: 1, s: 12.5 }) + V.tx(f.R + 12, f.y(q.tk) + 14, `${tl} min`, { a: "start", b: 1, s: 12.5 });
        p.ct.forEach((v, i) => { s += V.tx(f.L + i * bw + bw / 2, f.y(v) - 6, f1(v), { b: !dim(i), t: dim(i), s: 12, h: 1 }); });
        if (o.hiBn) s += V.tx(f.L + q.bi * bw + bw / 2, f.y(q.mx) - 22, "slowest", { b: 1, s: 11.5, h: 1 });
        return s + f.close;
      };
      /* picture 3: the total work content laid along a line, cut into windows of one takt */
      const rulerPic = (win) => {
        const tot = q.stations * q.tk;
        return V.stack({
          parts: [{ label: "Total work content", v: q.sum, sub: `${f1(q.sum)} min`, c: K.main }],
          inner: false, total: tot, label: `The total work content of ${f1(q.sum)} minutes laid along a line and cut into windows of one takt, ${tl} minutes, each`,
          over: (g) => {
            if (!win) return "";
            let s = "";
            for (let j = 0; j <= q.stations; j++) s += V.ln(g.x(j * q.tk), 30, g.x(j * q.tk), 84, K.ink, 1.8, j === 0 || j === q.stations ? "" : "4 3");
            for (let j = 1; j <= q.stations; j++) s += V.tx(g.x((j - 0.5) * q.tk), 27, `${j}`, { b: 1, s: 12.5 });
            return s + V.tx((g.L + g.R) / 2, 154, `one window = one station = one takt, ${tl} min`, { s: 11.5, t: 1 });
          },
        });
      };
      /* picture 4: demand against capacity, in units per day */
      const unitsPic = (gap) => {
        const mxv = Math.max(p.D, q.cap), short = q.cap < p.D;
        return V.hbars({
          rows: [{ label: "Demand", v: p.D, text: `${p.D}`, inner: true, c: K.soft }, { label: "Capacity", v: q.cap, text: `${q.cap}`, inner: true, c: gap ? (short ? K.bad : K.ok) : K.main }],
          max: mxv, L: 92, R: 150, H: 100, label: `Demand and capacity in ${c.us} per day`,
          over: (g) => {
            let s = V.tx(g.L + 8, 94, `${c.us} per day`, { a: "start", s: 11.5, t: 1 });
            if (gap) { const row = short ? 1 : 0, a = Math.min(p.D, q.cap), b = mxv; s += `<rect x="${g.x(a).toFixed(1)}" y="${(g.y(row) - 11).toFixed(1)}" width="${(g.x(b) - g.x(a)).toFixed(1)}" height="22" rx="3" fill="none" stroke="${short ? K.bad : K.ok}" stroke-width="1.4" stroke-dasharray="3 3"/>` + V.tx(g.x(b) + 8, g.y(row) + 4.5, short ? `short ${p.D - q.cap}` : `spare ${q.cap - p.D}`, { a: "start", b: 1, s: 12.5 }); }
            return s;
          },
        });
      };
      const draw = {
        takt: (k) => (k < 2 ? dayPic(k) : stationPic({ line: true, flag: k >= 3 })),
        late: (k) => (k < 2 ? dayPic(k) : stationPic({ line: true, flag: k >= 3 })),
        bn: (k) => stationPic({ hiBn: k >= 1, line: k >= 2, flag: k >= 3 }),
        cap: (k) => (k < 2 ? dayPic(k) : k === 2 ? stationPic({ hiBn: true }) : unitsPic(k >= 4)),
        stations: (k) => (k < 2 ? dayPic(k) : k === 2 ? stationPic({ line: true }) : rulerPic(k >= 4)),
      }[want];
      const sp = (v) => (v === 1 ? "" : "s");
      const note = {
        takt: `Takt ${tl} min per ${c.u} · ${q.m} station${sp(q.m)} slower than takt · bottleneck ${bnName} at ${f1(q.mx)} min${p.hb ? ". The takt part reproduces the handbook example, 480 ÷ 160 = 3 minutes per unit (p. 376)." : ""}`,
        late: `Takt ${tl} min · ${q.m} station${sp(q.m)} slower than takt${q.m ? ` (${slow.join(", ")})` : ""}`,
        bn: `Bottleneck ${bnName}, ${f1(q.mx)} min · takt ${tl} min`,
        cap: `Capacity ${q.cap} ${c.us} a day against demand ${p.D}`,
        stations: `Total ${f1(q.sum)} min ÷ takt ${tl} min = ${f2(q.ratioP)} → ${q.stations} stations. This chapter’s takt page prints only the takt formula; the station count is the usual line-balancing extension of it, a theoretical minimum because real tasks seldom split perfectly.`,
      }[want];
      return {
        p, chk: { avail: q.avail, takt: q.takt2, late: q.late, m: q.m, bi: q.bi, mx: q.mx, capx: q.capP, cap: q.cap, sum: q.sum, ratio: q.ratioP, stations: q.stations, names },
        ans, dp: want === "takt" ? 2 : 0, ...(want === "takt" ? {} : { tol: 0.5 }), unit: { takt: "min", late: "stations", bn: "", cap: c.us, stations: "stations" }[want], choices: want === "bn" ? names : undefined,
        story: `${c.what} runs ${p.shifts === 1 ? `one ${p.shiftMin}-minute shift` : `two ${p.shiftMin}-minute shifts`} a day, with ${p.brk} minutes of breaks${p.shifts === 1 ? "" : " in each shift"}. Customer demand is ${p.D} ${c.us} per day. Cycle times, in minutes per ${c.u}: ${names.map((s, i) => `${s} ${f1(p.ct[i])}`).join(", ")}.`,
        ask: TASK(c)[want], hint: THINT[want], steps, note, trap: TTRAP[want], draw,
      };
    },
  });

  /* ---------- Little's law, lead time and process cycle efficiency ---------- */
  const LCTX = [
    { what: "A production line", u: "unit", us: "units", tu: "day", tus: "days" },
    { what: "An order-entry desk", u: "order", us: "orders", tu: "day", tus: "days" },
    { what: "A machining cell", u: "part", us: "parts", tu: "day", tus: "days" },
    { what: "A returns-processing bay", u: "return", us: "returns", tu: "day", tus: "days" },
    { what: "A packing area", u: "carton", us: "cartons", tu: "hour", tus: "hours" },
    { what: "A hospital pharmacy counter", u: "prescription", us: "prescriptions", tu: "hour", tus: "hours" },
    { what: "A paint shop", u: "panel", us: "panels", tu: "hour", tus: "hours" },
  ];
  const lcCalc = (p) => {
    const newWIP = p.want === "cut" ? (p.WIP * (100 - p.cut)) / 100 : 0, newLT = p.want === "cut" ? newWIP / p.TH : 0;
    const f4 = p.want === "pce" ? r(p.VA / p.LT, 4) : 0;
    return { c: LCTX[p.ci], newWIP, newLT, newLT2: r(newLT, 2), f4, pct: r(f4 * 100, 1) };
  };
  const LASK = (c, p) => ({
    lt: `the average lead time, in ${c.tus}`,
    wip: `the average work in process, in ${c.us}`,
    th: `the throughput, in ${c.us} per ${c.tu}`,
    cut: `the new average lead time, in ${c.tus}`,
    pce: "the process cycle efficiency, in percent",
  });
  const LHINT = { lt: "Give 1 decimal.", wip: "A whole number.", th: "A whole number.", cut: "Round to 2 decimals.", pce: "Find the lead time first. Round to 1 decimal." };
  const LTRAP = {
    lt: "Little’s law ties three quantities together: WIP = throughput × lead time. Divide WIP by throughput for the lead time; the usual slip is the inverted ratio. Keep the units straight: with throughput per day, the lead time comes out in days.",
    wip: "Little’s law ties three quantities together: WIP = throughput × lead time. Multiply for the WIP; the usual slip is dividing. Keep the units straight: throughput per day and lead time in days.",
    th: "Little’s law ties three quantities together: WIP = throughput × lead time. Divide WIP by the lead time for the throughput; the usual slip is multiplying. Keep the units straight: lead time in days gives throughput per day.",
    cut: "At the same throughput, lead time falls in proportion to WIP: cut WIP by a quarter and lead time falls by a quarter. A pull system works by capping WIP; speeding up a value-added step is a different lever.",
    pce: "Process cycle efficiency compares the value-added time with the whole lead time, never with the cycle time of one step. Get the lead time first, in the same unit as the value-added time.",
  };

  T.add({
    id: "leadtime", ch: 21, title: "Little’s law, lead time and process cycle efficiency", pg: "pp. 365–372",
    skill: "WIP = throughput × lead time in all three directions, what a WIP cap does to lead time, and the share of lead time that is value-added.",
    tab: "Write “WIP = throughput × lead time” beside the pull-system description, with the three units next to it.",
    ex: { ci: 0, want: "lt", TH: 50, LT: 8, WIP: 400, hb: true },
    gen: (R) => {
      const want = R.pick(["lt", "lt", "wip", "wip", "th", "th", "cut", "cut", "pce", "pce"]);
      for (let t = 0; t < 4000; t++) {
        const ci = want === "pce" ? R.int(4, 6) : R.int(0, 6), TH = 10 * R.int(1, 12), LT = R.int(2, 24) / 2, WIP = TH * LT;
        if (want === "cut") {
          const cut = R.pick([20, 25, 40, 50]), f = ((WIP * (100 - cut)) / 100 / TH) * 100;
          if (WIP % 20 || Math.abs(f - Math.floor(f) - 0.5) < 0.02) continue; // whole units after the cut, and no tie at 2 decimals
          return { ci, want, TH, LT, WIP, cut };
        }
        if (want === "pce") {
          const VA = R.pick([0.5, 0.75, 1, 1.5, 2, 2.5]), g3 = (VA / LT) * 1000, g4 = (VA / LT) * 10000;
          if (LT < 4 || VA / LT < 0.03 || VA / LT > 0.4 || Math.abs(g3 - Math.floor(g3) - 0.5) < 0.02 || Math.abs(g4 - Math.floor(g4) - 0.5) < 0.02) continue;
          return { ci, want, TH, LT, WIP, VA };
        }
        return { ci, want, TH, LT, WIP };
      }
      throw new Error("leadtime: no problem found");
    },
    solve(p) {
      const q = lcCalc(p), { c } = q, want = p.want, { TH, LT, WIP } = p, f1 = (v) => n(v, 1), w0 = (v) => n(v, 0), per = `${c.us} per ${c.tu}`;
      const law = [`Little’s law ties the three quantities together: work in process equals throughput times lead time. Pick out the one you want, and the other two give it.`, `WIP = throughput × lead time`];
      const lawCut = [`Little’s law: work in process equals throughput times lead time. So at the same throughput, lead time moves with WIP. First the lead time as it is now.`, `Lead time now (${c.tus}) = WIP ÷ throughput = ${w0(WIP)} ÷ ${TH} = ${f1(LT)}`];
      const steps = {
        lt: [law, [`Divide the work in process by the throughput. Both count ${c.us}, so the answer comes out in ${c.tus}.`, `Lead time (${c.tus}) = WIP ÷ throughput = ${w0(WIP)} ÷ ${TH} = ${f1(LT)}`], [`Check by multiplying back: throughput times lead time must give the WIP.`, `${TH} × ${f1(LT)} = ${w0(WIP)}`]],
        wip: [law, [`Multiply the throughput by the lead time. The ${c.tus} cancel and the answer is a number of ${c.us}.`, `WIP (${c.us}) = throughput × lead time = ${TH} × ${f1(LT)} = ${w0(WIP)}`], [`Check by dividing back: WIP over throughput must give the lead time.`, `${w0(WIP)} ÷ ${TH} = ${f1(LT)}`]],
        th: [law, [`Divide the work in process by the lead time. That is how many ${c.us} leave the process in each ${c.tu}.`, `Throughput (${per}) = WIP ÷ lead time = ${w0(WIP)} ÷ ${f1(LT)} = ${TH}`], [`Check by multiplying back: throughput times lead time must give the WIP.`, `${TH} × ${f1(LT)} = ${w0(WIP)}`]],
        cut: [
          lawCut,
          [`The WIP cap removes a share of the work in process. What is left is the new WIP.`, `New WIP (${c.us}) = ${w0(WIP)} × (100 − ${p.cut}) ÷ 100 = ${w0(q.newWIP)}`],
          [`Throughput has not changed, so divide the new WIP by the same throughput.`, `New lead time (${c.tus}) = ${w0(q.newWIP)} ÷ ${TH} = ${n(q.newLT2, 2)}`],
          [`With throughput fixed, lead time falls by the same percentage as WIP. Cutting WIP is how a pull system cuts lead time.`, `Fall in WIP = fall in lead time = ${p.cut}%`],
        ],
        pce: [
          [`First the lead time from Little’s law: work in process divided by throughput.`, `Lead time (hours) = WIP ÷ throughput = ${w0(WIP)} ÷ ${TH} = ${f1(LT)}`],
          [`Process cycle efficiency is the share of the lead time that is value-added work. The rest is waiting and other non-value-added time.`, `Process cycle efficiency = value-added time ÷ lead time = ${p.VA} ÷ ${f1(LT)} = ${n(q.f4, 4)} → ${f1(q.pct)}%`],
        ],
      }[want];
      const ans = { lt: LT, wip: WIP, th: TH, cut: q.newLT2, pce: q.pct }[want];
      /* picture 1: the Little’s law triangle, the unknown covered until it is worked out */
      const tri = (k) => {
        const unk = { lt: "lt", wip: "top", th: "th", cut: "lt", pce: "lt" }[want], shown = k >= (want === "pce" ? 1 : 2);
        const cell = (id, label, val, unit) => ({ id, label, val, unit, hid: id === unk && !shown, hi: id === unk });
        const cells = {
          top: cell("top", "WIP", w0(WIP), c.us), lt: cell("lt", "lead time", f1(LT), c.tus), th: cell("th", "throughput", `${TH}`, `per ${c.tu}`),
        };
        const poly = (pts, hot) => `<polygon points="${pts}" fill="${hot ? K.main : "none"}" fill-opacity="${hot ? ".2" : "0"}" stroke="none"/>`;
        const rule = { top: "WIP = throughput × lead time", lt: "lead time = WIP ÷ throughput", th: "throughput = WIP ÷ lead time" };
        let s = poly("230,14 131.4,96 328.6,96", cells.top.hi) + poly("131.4,96 230,96 230,172 40,172", cells.lt.hi) + poly("230,96 328.6,96 420,172 230,172", cells.th.hi);
        s += `<polygon points="230,14 40,172 420,172" fill="none" stroke="${K.ink}" stroke-width="2" stroke-linejoin="round"/>` + V.ln(131.4, 96, 328.6, 96, K.ink, 1.8) + V.ln(230, 96, 230, 172, K.ink, 1.8);
        const put = (cl, x, y) => (s += V.tx(x, y, cl.label, { s: 11.5, t: 1 }) + V.tx(x, y + 20, cl.hid ? "?" : cl.val, { s: 15, b: 1 }) + V.tx(x, y + 35, cl.unit, { s: 11, t: 1 }));
        put(cells.top, 230, 48); put(cells.lt, 166, 120); put(cells.th, 294, 120);
        const cap = k >= 3 && want !== "cut" ? `${want === "lt" || want === "th" ? `${TH} × ${f1(LT)} = ${w0(WIP)}` : `${w0(WIP)} ÷ ${TH} = ${f1(LT)}`}` : k >= 1 ? rule[unk] : rule.top;
        s += V.tx(230, 202, k >= 3 && want !== "cut" ? `check: ${cap}` : cap, { s: 12.5, b: 1 });
        return V.svg(460, 212, `Little’s law triangle: work in process on top, lead time and throughput below${shown ? "" : "; the unknown one is hidden"}`, s);
      };
      /* picture 2: WIP before and after a cap, with the lead time that goes with each */
      const cutPic = (k) => V.hbars({
        rows: [{ label: "Before", v: WIP, text: w0(WIP), inner: true, c: K.soft }, k >= 2 ? { label: "After", v: q.newWIP, text: w0(q.newWIP), inner: true, c: K.main } : { label: "After", v: null }],
        max: WIP, L: 70, R: 132, H: 104, label: `Work in process before and after the cap, in ${c.us}, with the lead time of each`,
        over: (g) => {
          let s = V.tx(g.L + 8, 98, `${c.us} in process`, { a: "start", s: 11.5, t: 1 }) + V.tx(g.R + 8, 8, "lead time", { a: "start", s: 11.5, t: 1 });
          s += V.tx(g.R + 8, g.y(0) + 4.5, k >= 1 ? `${f1(LT)} ${c.tus}` : "?", { a: "start", b: 1, s: 12.5 });
          if (k >= 2) s += V.tx(g.R + 8, g.y(1) + 4.5, k >= 3 ? `${n(q.newLT2, 2)} ${c.tus}` : "?", { a: "start", b: 1, s: 12.5 });
          if (k >= 4) s += `<rect x="${g.x(q.newWIP).toFixed(1)}" y="${(g.y(1) - 11).toFixed(1)}" width="${(g.x(WIP) - g.x(q.newWIP)).toFixed(1)}" height="22" rx="3" fill="none" stroke="${K.bad}" stroke-width="1.4" stroke-dasharray="3 3"/>` + V.tx((g.x(q.newWIP) + g.x(WIP)) / 2, g.y(1) + 4.5, `−${p.cut}%`, { b: 1, s: 12.5, c: K.bad });
          return s;
        },
      });
      /* picture 3: the lead time split into value-added time and everything else */
      const pcePic = () => V.stack({
        parts: [{ label: "Value-added", v: p.VA, sub: `${p.VA} h`, c: K.ok }, { label: "Non-value-added time", v: LT - p.VA, sub: `${n(LT - p.VA, 2).replace(/\.?0+$/, "")} h`, c: K.soft }],
        inner: false, total: LT, label: `The lead time of ${f1(LT)} hours split into value-added time and everything else`,
        over: (g) => V.ln(g.L, 26, g.R, 26, K.ink, 1.6) + V.ln(g.L, 21, g.L, 31, K.ink, 1.6) + V.ln(g.R, 21, g.R, 31, K.ink, 1.6) + V.tx((g.L + g.R) / 2, 17, `lead time ${f1(LT)} hours`, { b: 1, s: 12.5 }),
      });
      const draw = { lt: tri, wip: tri, th: tri, cut: cutPic, pce: (k) => (k < 2 ? tri(k) : pcePic()) }[want];
      const note = {
        lt: `WIP ${w0(WIP)} ${c.us} · throughput ${TH} per ${c.tu} · lead time ${f1(LT)} ${c.tus}${p.hb ? ". The numbers are those of this chapter’s practice question: 400 ÷ 50 = 8 days." : ""}`,
        wip: `Throughput ${TH} per ${c.tu} · lead time ${f1(LT)} ${c.tus} · WIP ${w0(WIP)} ${c.us}`,
        th: `WIP ${w0(WIP)} ${c.us} · lead time ${f1(LT)} ${c.tus} · throughput ${TH} ${c.us} per ${c.tu}`,
        cut: `WIP ${w0(WIP)} → ${w0(q.newWIP)}, lead time ${f1(LT)} → ${n(q.newLT2, 2)} ${c.tus}, both down ${p.cut}%`,
        pce: `Lead time ${f1(LT)} hours · PCE ${f1(q.pct)}%. Not printed in this chapter’s text: PCE is the usual way to combine two value-stream data items the chapter does list, value-added time and lead time.`,
      }[want];
      const story = {
        lt: `${c.what} has ${w0(WIP)} ${c.us} in process on average and completes ${TH} ${c.us} per ${c.tu}.`,
        wip: `${c.what} completes ${TH} ${c.us} per ${c.tu}. Each ${c.u} spends ${f1(LT)} ${c.tus} in the process on average.`,
        th: `${c.what} has ${w0(WIP)} ${c.us} in process on average, and each ${c.u} spends ${f1(LT)} ${c.tus} in the process.`,
        cut: `${c.what} has ${w0(WIP)} ${c.us} in process on average and completes ${TH} ${c.us} per ${c.tu}. A pull system with a WIP cap cuts the work in process by ${p.cut}%. Throughput stays the same.`,
        pce: `${c.what} has ${w0(WIP)} ${c.us} in process on average and completes ${TH} ${c.us} per hour. The value-added work on each ${c.u} takes ${p.VA} hours in total.`,
      }[want];
      return {
        p, chk: { WIP, TH, LT, newWIP: q.newWIP, newLT: q.newLT2, f4: q.f4, pct: q.pct }, ans, dp: { lt: 1, wip: 0, th: 0, cut: 2, pce: 1 }[want], ...(want === "lt" ? { tol: 0.05 } : want === "wip" || want === "th" ? { tol: 0.5 } : {}),
        unit: { lt: c.tus, wip: c.us, th: per, cut: c.tus, pce: "%" }[want], story, ask: LASK(c, p)[want], hint: LHINT[want], steps, note, trap: LTRAP[want], draw,
      };
    },
  });
})();
