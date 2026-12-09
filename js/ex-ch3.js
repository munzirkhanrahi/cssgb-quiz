/* Trainer families for Chapter 3: the FMEA risk priority number, and failure rate with MTBF and MTTF.
   Format: see ex-ch15.js. Every number shown is computed here from the inputs, and every step uses the numbers as printed. */
(function () {
  "use strict";
  const T = G.tr, V = T.V, K = V.K, n = T.n, r = T.r;

  /* ---------- Risk priority number ---------- */
  const FM = ["Seal leak", "Wrong label", "Short fill", "Loose bolt", "Cracked lens", "Bad weld", "Late alarm", "Wrong part", "Burr left", "Torque low", "Dirty probe", "Misread tag"];
  const rp = (m) => m.S * m.O * m.D;
  const rpnCalc = (p) => {
    const ms = p.modes || [], rpns = ms.map(rp), mx = Math.max(...rpns, 0);
    const top = ms.map((m, i) => i).filter((i) => rpns[i] === mx), win = top.length ? top.reduce((a, b) => (ms[b].S > ms[a].S ? b : a)) : -1;
    const sevTop = ms.length ? ms.map((m, i) => i).reduce((a, b) => (ms[b].S > ms[a].S || (ms[b].S === ms[a].S && rpns[b] > rpns[a]) ? b : a)) : -1;
    const m1 = p.modes ? null : { S: p.S, O: p.O, D: p.D }, SO = p.S * p.O, X = p.S * p.O * p.D;
    const O2 = p.act === "occ" ? p.nv : p.O, D2 = p.act === "det" ? p.nv : p.D, Y = p.S * O2 * D2, pct = X ? r(((X - Y) / X) * 100, 1) : 0;
    const above = rpns.map((v) => v > (p.cutoff || 0)), cnt = above.filter(Boolean).length;
    return { ms, rpns, mx, top, win, sevTop, m1, SO, X, O2, D2, Y, pct, above, cnt };
  };
  const RASK = {
    rpn: "the risk priority number (RPN)",
    crit: "the criticality of the failure mode",
    first: "the failure mode to act on first, ranking by RPN",
    count: "how many failure modes have an RPN above the action cutoff",
    after: "the RPN after the action",
    pct: "the percent reduction in the RPN",
  };
  const RHINT = {
    rpn: "A whole number from 1 to 1,000.",
    crit: "A whole number.",
    first: "Rank by RPN. If two RPNs are equal, the higher severity goes first.",
    count: "Count only the RPNs above the cutoff.",
    after: "A whole number.",
    pct: "Round to 1 decimal.",
  };
  const RTRAP = {
    rpn: "RPN = severity × occurrence × detection, from 1 to 1,000. Detection is rated the other way round: a high detection rating means the failure is hard to catch, so it raises the RPN. Criticality leaves detection out.",
    crit: "Criticality is severity × occurrence only; detection is not part of it. The RPN multiplies all three ratings.",
    first: "Rank by RPN, highest first. With equal RPNs, escalate the higher severity. A mode with a smaller RPN but a very high severity can still matter, which is why some industries put severity ahead of the RPN. RPNs are relative: compare them within one FMEA, never across organizations.",
    count: "Compare every RPN with the cutoff and count only those above it. A cutoff set too low spends resources on many minor risks; set too high, it misses important ones. RPNs are relative: compare them within one FMEA.",
    after: "Only the rating the action changes moves; the other two stay as they were. Reducing severity usually takes a redesign, while occurrence and detection respond to better prevention and controls. Detection is rated the other way round: easier to catch means a lower rating.",
    pct: "Percent reduction = (before − after) ÷ before, not after ÷ before. Only the rating the action changes moves; severity usually needs a redesign to change.",
  };

  const oneStory = (p, name) => `A process FMEA team rates the failure mode “${name}”: severity ${p.S}, occurrence ${p.O}, detection ${p.D}.`;
  const listText = (ms) => ms.map((m) => `${m.name} (S ${m.S}, O ${m.O}, D ${m.D})`).join("; ");

  T.add({
    id: "rpncalc", ch: 3, title: "Risk priority number (RPN)", pg: "pp. 67–71",
    skill: "RPN = S × O × D and criticality = S × O, ranking failure modes (equal RPNs: higher severity first), counting against a cutoff, and the effect of an action.",
    tab: "Write “RPN = S × O × D” and “criticality = S × O” beside the rating tables, and “D is reversed” in red.",
    ex: { want: "first", modes: [{ name: "Seal leak", S: 2, O: 8, D: 10 }, { name: "Wrong label", S: 10, O: 5, D: 2 }, { name: "Loose bolt", S: 8, O: 2, D: 9 }], hb: true },
    gen: (R) => {
      const want = R.pick(["rpn", "rpn", "crit", "first", "first", "first", "count", "count", "after", "after", "pct"]);
      const rate = (a = 2, b = 10) => R.int(a, b);
      for (let t = 0; t < 4000; t++) {
        if (want === "rpn" || want === "crit") return { want, name: R.pick(FM), S: rate(), O: rate(2, 9), D: rate() };
        if (want === "after" || want === "pct") {
          const S = rate(3, 10), O = rate(3, 10), D = rate(3, 10), act = R.pick(["det", "occ"]), old = act === "det" ? D : O, nv = R.int(2, Math.max(2, old - 2));
          const X = S * O * D, Y = S * (act === "occ" ? nv : O) * (act === "det" ? nv : D), g = ((X - Y) / X) * 1000;
          if (old - nv < 2 || (X - Y) / X < 0.25 || (want === "pct" && Math.abs(g - Math.floor(g) - 0.5) < 0.03)) continue;
          return { want, name: R.pick(FM), S, O, D, act, nv };
        }
        const k = want === "first" ? 4 : 5, names = R.shuffle(FM).slice(0, k), ms = names.map((name) => ({ name, S: rate(), O: rate(2, 9), D: rate() }));
        if (want === "first") {
          if (R.f() < 0.45) { // force a tie for the top RPN between two modes with different severities
            const a = ms[0], P = rp(a), alt = [];
            for (let s = 2; s <= 10; s++) for (let o = 2; o <= 9; o++) for (let d = 2; d <= 10; d++) if (s * o * d === P && s !== a.S) alt.push({ S: s, O: o, D: d });
            if (!alt.length) continue;
            Object.assign(ms[1], R.pick(alt));
            if (ms.slice(2).some((m) => rp(m) >= P)) continue;
          }
          const rs = ms.map(rp).sort((x, y) => y - x), tie = rs[0] === rs[1];
          if (tie ? rs[2] === rs[1] : rs[0] - rs[1] < 8) continue; // a tie of exactly two, or a clear winner
          if (new Set(ms.map(rp)).size < (tie ? 3 : 4)) continue;
          if (tie) { const tops = ms.filter((m) => rp(m) === rs[0]); if (tops[0].S === tops[1].S) continue; } // severity must be able to break the tie
          return { want, modes: ms };
        }
        const cutoff = R.pick([100, 120, 150, 200, 250]), rs = ms.map(rp), c = rs.filter((v) => v > cutoff).length;
        if (rs.includes(cutoff) || c < 1 || c > 4) continue;
        return { want, modes: ms, cutoff };
      }
      throw new Error("rpncalc: no problem found");
    },
    solve(p) {
      const q = rpnCalc(p), want = p.want, f1 = (v) => n(v, 1), fmt = (v) => n(v, 0);
      const one = want === "rpn" || want === "crit" || want === "after" || want === "pct";
      const lines = q.ms.map((m, i) => `RPN of ${m.name.toLowerCase()} = ${m.S} × ${m.O} × ${m.D} = ${q.rpns[i]}`).join("<br>");
      const tie = q.top.length > 1, mxS = q.ms.length ? q.ms[q.sevTop] : null;
      let steps, ans, story, note;
      if (want === "rpn" || want === "crit") {
        steps = [
          [`Severity and occurrence together give the criticality: how bad the effect is and how often it happens.`, `Criticality = S × O = ${p.S} × ${p.O} = ${q.SO}`],
          want === "rpn"
            ? [`Multiply by the detection rating. A high detection number means the failure is hard to catch, so it raises the RPN.`, `RPN = S × O × D = ${q.SO} × ${p.D} = ${q.X}`]
            : [`Detection is left out of criticality. The RPN, for comparison, also multiplies by the detection rating.`, `RPN = S × O × D = ${q.SO} × ${p.D} = ${q.X}`],
        ];
        ans = want === "rpn" ? q.X : q.SO; story = oneStory(p, p.name);
        note = want === "rpn" ? `RPN ${q.X} (criticality ${q.SO})` : `Criticality ${q.SO} · RPN ${q.X}`;
      } else if (want === "after" || want === "pct") {
        const rate = p.act === "det" ? "detection" : "occurrence", fix = p.act === "det" ? `A new control will catch the failure before it leaves the station, so the detection rating falls to ${p.nv}.` : `A change to the fixture prevents the cause, so the occurrence rating falls to ${p.nv}.`;
        story = `${oneStory(p, p.name)} ${fix} Severity does not change.`;
        const before = [`First the RPN as it is now: the product of the three ratings.`, `RPN before = ${p.S} × ${p.O} × ${p.D} = ${q.X}`];
        const after = [`Only the ${rate} rating changes, so put the new value in and keep the other two.`, `RPN after = ${p.S} × ${q.O2} × ${q.D2} = ${q.Y}`];
        steps = want === "after" ? [before, after] : [before, after, [`Percent reduction is the fall in the RPN as a share of the RPN before.`, `Reduction = (${q.X} − ${q.Y}) ÷ ${q.X} × 100 = ${f1(q.pct)}%`]];
        ans = want === "after" ? q.Y : q.pct; note = `RPN ${q.X} → ${q.Y}, down ${f1(q.pct)}%`;
      } else if (want === "first") {
        story = `An FMEA team has scored ${({ 3: "three", 4: "four" })[q.ms.length]} failure modes: ${listText(q.ms)}.`;
        const best = q.ms[q.win], other = q.top.filter((i) => i !== q.win).map((i) => q.ms[i])[0];
        steps = [
          [`Work out the RPN of every failure mode: severity × occurrence × detection.`, lines],
          tie
            ? [`Two failure modes have the same top RPN. Rule: when RPNs are equal, escalate the higher severity.`, `Highest RPN: ${q.mx}, ${q.ms[q.top[0]].name} and ${q.ms[q.top[1]].name}<br>Higher severity: ${best.name} (S ${best.S}) over ${other.name} (S ${other.S})`]
            : [`Rank by RPN, highest first. The failure mode at the top is the one to act on first.`, `Highest RPN: ${q.mx}, ${best.name}`],
        ];
        ans = q.win;
        const sevNote = q.sevTop !== q.win ? ` Ranked by severity first, ${mxS.name} (S ${mxS.S}) would come first.` : "";
        note = `${best.name}, RPN ${q.mx}${tie ? ", won on severity" : ""}.${sevNote}${p.hb ? " The ratings are the chapter’s Figure 3.6 example: 160, 100 and 144." : ""}`;
      } else {
        story = `The team will act on any failure mode with an RPN above ${p.cutoff}. The five failure modes are: ${listText(q.ms)}.`;
        const above = q.ms.filter((m, i) => q.above[i]).map((m) => `${m.name} ${rp(m)}`);
        steps = [
          [`Work out the RPN of every failure mode: severity × occurrence × detection.`, lines],
          [`Compare each RPN with the cutoff. Count the ones strictly above it.`, `Above ${p.cutoff}: ${above.join(", ")}<br>Number above the cutoff = ${q.cnt}`],
        ];
        ans = q.cnt; note = `${q.cnt} of 5 above ${p.cutoff}: ${above.join(", ")}`;
      }
      /* pictures */
      const ratingsPic = (k) => {
        const rows = [["Severity", p.S], ["Occurrence", p.O], ["Detection", p.D]], two = want === "rpn" || want === "crit";
        const changed = p.act === "det" ? 2 : p.act === "occ" ? 1 : -1, after = !two && k >= 2;
        const cap = two ? (k === 0 ? "RPN = S × O × D" : k === 1 ? `criticality S × O = ${q.SO}` : `RPN = ${q.SO} × ${p.D} = ${q.X}`) : k === 0 ? "RPN = S × O × D" : k === 1 ? `RPN before = ${q.X}` : k === 2 ? `RPN after = ${q.Y}` : `down ${f1(q.pct)}%`;
        const grey = (i) => (two && k === 1 && i === 2) || (after && i === changed);
        return V.hbars({
          rows: rows.map(([label, v], i) => ({ label, v, text: after && i === changed ? undefined : `${v}`, inner: true, c: grey(i) ? "var(--rule)" : K.main })),
          max: 10, L: 112, R: 96, H: 150, label: `Severity ${p.S}, occurrence ${p.O} and detection ${p.D} on the 1 to 10 scale`,
          over: (g) => {
            let s = V.tx((g.L + g.R) / 2, 142, cap, { b: 1, s: 12.5 });
            if (after) s += `<rect x="${g.L}" y="${(g.y(changed) - 11).toFixed(1)}" width="${(g.x(p.nv) - g.L).toFixed(1)}" height="22" rx="3" fill="${K.main}"/>` + V.tx(g.x(p.nv) - 7, g.y(changed) + 4.5, `${p.nv}`, { a: "end", b: 1, s: 12.5, c: "#fff" }) + V.tx(g.x(changed === 2 ? p.D : p.O) + 8, g.y(changed) + 4.5, `was ${changed === 2 ? p.D : p.O}`, { a: "start", s: 12, t: 1 });
            return s;
          },
        });
      };
      const listPic = (k) => {
        const order = k >= 2 && want === "first" ? q.ms.map((m, i) => i).sort((a, b) => q.rpns[b] - q.rpns[a] || q.ms[b].S - q.ms[a].S) : q.ms.map((m, i) => i), mxv = Math.max(...q.rpns) * 1.04, nr = order.length;
        const col = (i) => (want === "first" && k >= 2 ? (i === q.win ? K.bad : q.top.includes(i) ? K.lim : "var(--rule)") : want === "count" && k >= 2 ? (q.above[i] ? K.bad : "var(--rule)") : K.main);
        const rows = order.map((i) => {
          const m = q.ms[i], tied = want === "first" && k >= 2 && q.top.length > 1 && q.top.includes(i);
          return k >= 1 ? { label: m.name, v: q.rpns[i], text: tied ? `${q.rpns[i]} · S ${m.S}` : `${q.rpns[i]}`, c: col(i) } : { label: m.name, v: null };
        });
        const H = 36 + nr * 34, L = 134, Rm = 100, cx = L + (p.cutoff / mxv) * (460 - L - Rm);
        const svg = V.hbars({ rows, max: mxv, L, R: Rm, H, label: `RPN of each failure mode${want === "count" && k >= 2 ? `, with the cutoff of ${p.cutoff}` : ""}` });
        // the cutoff goes in behind the bars and their figures, so nothing is struck through
        const halo = (t) => t.replace(/<text (?![^>]*style=)/g, '<text style="paint-order:stroke;stroke:#fff;stroke-width:4px;stroke-linejoin:round" '); // a white edge on the figures, so the dashed line never runs through one
        return want === "count" && k >= 2 ? halo(svg).replace(/(<svg[^>]*>)/, `$1${V.ln(cx, 4, cx, 14 + nr * 34, K.ink, 2, "6 4")}`).replace("</svg>", `${V.tx(cx, H - 6, `cutoff ${p.cutoff}`, { b: 1, s: 12 })}</svg>`) : svg;
      };
      const draw = one ? ratingsPic : listPic;
      return {
        p, chk: { rpns: q.rpns, mx: q.mx, win: q.win, tie, SO: q.SO, X: q.X, Y: q.Y, pct: q.pct, cnt: q.cnt },
        ans, dp: want === "pct" ? 1 : 0, ...(want === "pct" ? {} : { tol: 0.5 }), unit: want === "pct" ? "%" : "", choices: want === "first" ? q.ms.map((m) => m.name) : undefined,
        story, ask: RASK[want], hint: RHINT[want], steps, note, trap: RTRAP[want], draw,
      };
    },
  });

  /* ---------- Failure rate, MTBF and MTTF ---------- */
  const REP = [{ u: "conveyor motor", us: "conveyor motors" }, { u: "label printer", us: "label printers" }, { u: "air compressor", us: "air compressors" }, { u: "packing machine", us: "packing machines" }, { u: "pump", us: "pumps" }];
  const NON = [{ u: "bulb", us: "bulbs" }, { u: "relay", us: "relays" }, { u: "sensor", us: "sensors" }, { u: "fuse", us: "fuses" }, { u: "battery", us: "batteries" }];
  // Mean lives in hours that divide 100,000, so λ has at most five decimals per hour and at most two per 1,000 hours: every printed step is exact.
  const MS = [250, 400, 500, 625, 800, 1000, 1250, 2000, 2500, 4000, 5000, 6250, 10000];
  const trim = (s) => (s.includes(".") ? s.replace(/0+$/, "").replace(/\.$/, "") : s);
  const lamTxt = (m) => trim(n(1 / m, 5)); // λ in failures per hour
  const lam1000 = (m) => trim(n(1000 / m, 2)); // λ in failures per 1,000 hours
  const hr = (v) => n(v, 0);
  const sm = (a) => a.reduce((s, v) => s + v, 0);
  const cap1 = (s) => s.charAt(0).toUpperCase() + s.slice(1);

  // units × hours each, with the failures scattered over the bars (position in percent of the bar)
  const pooled = (R) => {
    for (let t = 0; t < 6000; t++) {
      const M = R.pick(MS), F = R.int(2, 8), TOT = M * F, ns = [3, 4, 5, 6].filter((x) => TOT % x === 0 && (TOT / x) % 50 === 0 && TOT / x >= 200 && TOT / x <= 10000 && x !== F);
      if (!ns.length) continue;
      const nn = R.pick(ns), marks = [];
      for (let f = 0; f < F; f++) for (let g = 0; g < 60; g++) { const u = R.int(0, nn - 1), fr = R.int(8, 95); if (!marks.some((m) => m[0] === u && Math.abs(m[1] - fr) < 13)) { marks.push([u, fr]); break; } }
      if (marks.length !== F) continue;
      return { n: nn, t: TOT / nn, F, marks: marks.sort((a, b) => a[0] - b[0] || a[1] - b[1]) };
    }
    throw new Error("mtbfcalc: no test found");
  };
  // lives of items run to failure: all different, adding to n × the mean life; the median is not near the mean
  const lifeSet = (R) => {
    for (let t = 0; t < 6000; t++) {
      const M = R.pick(MS.filter((m) => m <= 5000)), k = R.pick([4, 5, 6]), g = M % 10 === 0 ? 10 : 5, lo = Math.ceil((0.45 * M) / g), hi = Math.floor((1.7 * M) / g), v = [];
      for (let i = 0; i < k - 1; i++) v.push(R.int(lo, hi) * g);
      const last = k * M - sm(v);
      if (last < lo * g || last > hi * g) continue;
      v.push(last);
      const s = v.slice().sort((a, b) => a - b), med = k % 2 ? s[(k - 1) / 2] : (s[k / 2 - 1] + s[k / 2]) / 2;
      if (new Set(v).size !== k || Math.abs(med - M) < 0.06 * M || Math.abs(s[k - 1] - M) < 0.1 * M) continue;
      return v;
    }
    throw new Error("mtbfcalc: no lives found");
  };
  // m machines of h hours each, with a total that is a whole number of mean lives
  const fleet = (R) => {
    for (let t = 0; t < 6000; t++) {
      const M = R.pick(MS), k = R.int(2, 8), H = M * k, ms = [3, 4, 5, 6, 8].filter((x) => H % x === 0 && (H / x) % 50 === 0 && H / x >= 200 && H / x <= 10000);
      if (!ms.length) continue;
      const m = R.pick(ms);
      return { m, h: H / m, M };
    }
    throw new Error("mtbfcalc: no fleet found");
  };

  const Xm = (x, y) => `<path d="M${(x - 4.5).toFixed(1)},${(y - 4.5).toFixed(1)}l9,9M${(x + 4.5).toFixed(1)},${(y - 4.5).toFixed(1)}l-9,9" stroke="${K.bad}" stroke-width="2.4" stroke-linecap="round" fill="none"/>`;
  const barBg = (x, y, w, h) => `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h}" rx="3" fill="var(--acc)" opacity=".2"/>`;
  // Unit bars with the failures marked; later, all the hours end to end, split into one stretch per failure.
  // o: { n, t, marks, segs, M, name, st, pool (first stage that shows all hours end to end), brace (first stage that marks one stretch), cap:[stage 0, from stage 1], lines:[[stage, text]], label }
  const poolPic = (o) => {
    const W = 460, L = 68, R = W - 16, bw = R - L, rh = 22;
    let y = 8, out = "";
    for (let i = 0; i < o.n; i++) {
      const cy = y + rh / 2;
      out += V.tx(L - 8, cy + 4.5, `Unit ${i + 1}`, { a: "end", s: 12, t: 1 }) + barBg(L, cy - 7, bw, 14);
      o.marks.forEach((m) => { if (m[0] === i) out += Xm(L + (m[1] / 100) * bw, cy); });
      y += rh;
    }
    out += V.ln(L, y + 3, R, y + 3, K.soft, 1.2) + V.ln(L, y, L, y + 8, K.soft, 1.2) + V.ln(R, y, R, y + 8, K.soft, 1.2) + V.tx(L, y + 21, "0", { s: 11.5, t: 1 }) + V.tx(R, y + 21, `${hr(o.t)} h`, { a: "end", s: 11.5, t: 1 });
    y += 40;
    out += o.st >= 1 ? V.tx(W / 2, y, o.cap[1], { b: 1, s: 12.5, c: K.main }) : V.tx(W / 2, y, o.cap[0], { s: 12, t: 1 });
    if (o.legend) { y += 17; out += V.tx(W / 2, y, o.legend, { s: 11.5, t: 1 }); } // what the red crosses are, on a line of its own so no caption is wider than a phone screen
    let H = y + 12;
    if (o.st >= o.pool) {
      const yb = y + (o.brace < 99 ? 56 : 36), seg = bw / o.segs;
      out += V.tx(L - 8, yb + 4.5, "All hours", { a: "end", s: 12, t: 1 }) + barBg(L, yb - 8, bw, 16);
      if (o.st >= o.brace) out += `<rect x="${L}" y="${yb - 8}" width="${seg.toFixed(1)}" height="16" rx="3" fill="var(--acc)" opacity=".45"/>`;
      for (let i = 1; i <= o.segs; i++) { if (i < o.segs) out += V.ln(L + i * seg, yb - 8, L + i * seg, yb + 8, K.soft, 1.2); out += Xm(L + i * seg, yb); }
      if (o.st >= o.brace) { const by = yb - 18; out += V.ln(L, by, L + seg, by, K.ink, 1.6) + V.ln(L, by - 4, L, by + 4, K.ink, 1.6) + V.ln(L + seg, by - 4, L + seg, by + 4, K.ink, 1.6) + V.tx(L + seg / 2, by - 7, `${o.name} = ${hr(o.M)} h`, { b: 1, s: 12.5 }); }
      let ly = yb + 28;
      o.lines.forEach(([st, text]) => { if (o.st >= st) { out += V.tx(W / 2, ly, text, { b: 1, s: 12.5, c: K.main }); ly += 18; } });
      H = ly - 6;
    }
    return V.svg(460, H, o.label, out);
  };
  // Items run to failure: one bar each, ended by a cross; at the end the average life is marked.
  const lifePic = (p, st, name) => {
    const W = 460, L = 62, R = W - 54, rh = 24, nn = p.lives.length, mx = Math.max(...p.lives), sc = (R - L) / mx, S = sm(p.lives), M = S / nn, lt = lamTxt(M), us = (p.kind === "rep" ? REP : NON)[p.ci].us;
    let y = st >= 3 ? 34 : 10, out = "";
    const y0 = y;
    p.lives.forEach((v, i) => {
      const cy = y + rh / 2, w = v * sc;
      out += V.tx(L - 8, cy + 4.5, `Item ${i + 1}`, { a: "end", s: 12, t: 1 }) + barBg(L, cy - 7, w, 14) + Xm(L + w, cy) + V.tx(L + w + 11, cy + 4.5, hr(v), { a: "start", s: 12, t: 1 });
      y += rh;
    });
    out += V.ln(L, y0 - 2, L, y + 2, K.soft, 1.2);
    if (st >= 3) { const mxp = L + M * sc; out += V.ln(mxp, y0 - 8, mxp, y + 2, K.ink, 1.8, "6 4") + V.tx(mxp, y0 - 13, `${name} = ${hr(M)} h`, { b: 1, s: 12.5 }); }
    const caps = [[`${nn} ${us}, each run until it failed`], ["total operating time", `${p.lives.map(hr).join(" + ")} = ${hr(S)} h`], [`λ = ${nn} ÷ ${hr(S)} = ${lt} failures per hour`], [`the plain average life: ${hr(S)} ÷ ${nn} = ${hr(M)} h`]];
    caps[st].forEach((line, i) => { out += V.tx(W / 2, y + 24 + 18 * i, line, st ? { b: 1, s: 12.5, c: K.main } : { s: 12, t: 1 }); }); // two lines are kept free so the picture does not change height from step to step
    return V.svg(W, y + 54, `Lives of ${nn} items run to failure`, out);
  };

  const ASK2 = { mtbf: "the MTBF, in hours", mttf: "the MTTF, in hours", lam: "the failure rate λ, in failures per 1,000 hours", exp: "the expected number of failures", name: "the correct measure and its value" };
  const HINT2 = { mtbf: "A whole number of hours.", mttf: "A whole number of hours.", lam: "At most two decimals.", exp: "A whole number.", name: "Decide the name first, then the value." };

  T.add({
    id: "mtbfcalc", ch: 3, title: "Failure rate, MTBF and MTTF", pg: "pp. 55–57",
    skill: "λ = failures ÷ total operating time; MTBF (repaired items) or MTTF (replaced items) = 1 ÷ λ, for a constant failure rate; expected failures = operating time ÷ mean life.",
    tab: "Write “MTBF = repaired, MTTF = replaced; both 1 ÷ λ” beside the failure-rate formulas, and “total time = units × hours each” under them.",
    ex: { want: "mtbf", kind: "rep", ci: 0, n: 5, t: 2000, F: 4, marks: [[0, 35], [1, 72], [2, 20], [3, 55]] },
    gen: (R) => {
      const want = R.pick(["mtbf", "mtbf", "mttf", "mttf", "lam", "exp", "name", "name"]), ci = R.int(0, 4);
      if (want === "mttf") return { want, kind: "non", ci, lives: lifeSet(R) };
      if (want === "exp") return { want, kind: "rep", ci, ...fleet(R) };
      return { want, kind: want === "mtbf" ? "rep" : R.pick(["rep", "non"]), ci, ...pooled(R), ...(want === "name" ? { ord: R.shuffle([0, 1, 2, 3]) } : {}) };
    },
    solve(p) {
      const want = p.want, kind = p.kind, c = (kind === "rep" ? REP : NON)[p.ci], NAME = kind === "rep" ? "MTBF" : "MTTF", OTHER = kind === "rep" ? "MTTF" : "MTBF";
      const fix = kind === "rep" ? "Each time one fails it is repaired and put back to work." : "Each time one fails it is thrown away and replaced by a new one.";
      if (want === "mttf") {
        const nn = p.lives.length, S = sm(p.lives), M = S / nn, lt = lamTxt(M);
        return {
          p, chk: { S, M, nn }, ans: M, dp: 0, unit: "h",
          story: `${nn} ${c.us} are each run until they fail. They cannot be repaired. The lives, in hours, are ${p.lives.map(hr).join(", ")}. Assume a constant failure rate.`,
          ask: ASK2.mttf, hint: HINT2.mttf,
          steps: [
            [`Every item ran until it failed, so its life is its operating time. Add the hours of all the items.`, `Total operating time = ${p.lives.map(hr).join(" + ")} = ${hr(S)} h`],
            [`Each item failed once, so the number of failures is the number of items. The failure rate λ is the failures per hour of operation.`, `λ = ${nn} ÷ ${hr(S)} = ${lt} failures per hour`],
            [`The items are replaced when they fail, so the mean time to failure is the reciprocal of λ.`, `MTTF = 1 ÷ λ = 1 ÷ ${lt} = ${hr(M)} h`],
          ],
          note: `MTTF ${hr(M)} h, the same as the plain average life: ${hr(S)} ÷ ${nn} = ${hr(M)} h`,
          trap: `MTTF is for items that are replaced when they fail (a bulb); an item that is repaired (a pump) has an MTBF. For items run to failure it is the total hours ÷ the number of items, the average life: not the median life and not the longest. The 1 ÷ λ relationship assumes a constant failure rate.`,
          draw: (k) => lifePic(p, k, "MTTF"),
        };
      }
      if (want === "exp") {
        const H = p.m * p.h, k = H / p.M, lt = lamTxt(p.M);
        return {
          p, chk: { H, k }, ans: k, dp: 0, tol: 0.5, unit: "failures",
          story: `A plant runs ${p.m} ${c.us} for ${hr(p.h)} hours each. Each ${c.u} has an MTBF of ${hr(p.M)} hours. Assume a constant failure rate.`,
          ask: ASK2.exp, hint: HINT2.exp,
          steps: [
            [`Failures come from every machine, so add up the operating time of all of them: the number of machines times the hours each runs.`, `Total operating time = ${p.m} × ${hr(p.h)} = ${hr(H)} h`],
            [`One failure is expected for every MTBF of operating time, so divide the total time by the MTBF. That is the same as multiplying λ by the time.`, `Expected failures = ${hr(H)} ÷ ${hr(p.M)} = ${k}<br>Check with λ: ${lt} × ${hr(H)} = ${k}`],
          ],
          note: `${k} failures expected: ${hr(H)} h of operation at one failure per ${hr(p.M)} h, on average`,
          trap: `Expected failures = total operating time ÷ MTBF. The total is machines × hours each (${p.m} × ${hr(p.h)} = ${hr(H)} h), not the hours of one machine. Equivalently, failures = λ × time. With a constant failure rate this is an average: the failures are not spaced exactly one MTBF apart.`,
          draw: (kk) => poolPic({ n: p.m, t: p.h, marks: [], segs: k, M: p.M, name: "MTBF", st: kk, pool: 2, brace: 2, cap: [`${p.m} ${c.us}, ${hr(p.h)} h each`, `total operating time = ${p.m} × ${hr(p.h)} = ${hr(H)} h`], lines: [[2, `${hr(H)} ÷ ${hr(p.M)} = ${k} failures`]], label: `${p.m} machines, their hours added end to end and split into stretches of one MTBF` }),
        };
      }
      // a test of units run for the same time, with failures counted: mtbf, lam, name
      const TOT = p.n * p.t, M = TOT / p.F, lt = lamTxt(M);
      const story = `${p.n} ${c.us} are each run for ${hr(p.t)} hours. ${fix} In all, ${p.F} failures are recorded. Assume a constant failure rate.`;
      const s1 = [`Failures come from all the units, so add up all their running hours: the number of units times the hours each ran.`, `Total operating time = ${p.n} × ${hr(p.t)} = ${hr(TOT)} h`];
      const s2 = [`The failure rate λ is the number of failures per hour of operation.`, `λ = failures ÷ total operating time = ${p.F} ÷ ${hr(TOT)} = ${lt} failures per hour`];
      const s3 = [kind === "rep" ? `The items are repaired and put back to work, so the mean time between failures is the reciprocal of λ.` : `The items are replaced when they fail, so the mean time to failure is the reciprocal of λ.`, `${NAME} = 1 ÷ λ = 1 ÷ ${lt} = ${hr(M)} h`];
      const s3l = [`Failure rates are often quoted per 1,000 operating hours: multiply the rate per hour by 1,000.`, `λ = ${lt} × 1,000 = ${lam1000(M)} failures per 1,000 h`];
      const s0 = [`Decide the name from what happens after a failure. An item that is repaired and returned to service has an MTBF; an item that is replaced has an MTTF.`, `${cap1(c.us)} are ${kind === "rep" ? "repaired and put back to work" : "replaced when they fail"} → ${NAME}`];
      const pic = (st, extra) => poolPic({ n: p.n, t: p.t, marks: p.marks, segs: p.F, M, name: NAME, st, pool: 2, brace: want === "lam" ? 99 : 3, cap: [`${p.n} ${c.us}, ${hr(p.t)} h each`, `total operating time = ${p.n} × ${hr(p.t)} = ${hr(TOT)} h`], legend: `red crosses mark the ${p.F} failures`, lines: [[2, `λ = ${p.F} ÷ ${hr(TOT)} = ${lt} failures per hour`]].concat(extra || []), label: `${p.n} units run for ${hr(p.t)} hours with ${p.F} failures, and all the hours end to end` });
      if (want === "lam") {
        return {
          p, chk: { TOT, M, lam: 1000 / M }, ans: 1000 / M, dp: 2, unit: "failures per 1,000 h", story, ask: ASK2.lam, hint: HINT2.lam, steps: [s1, s2, s3l],
          note: `λ = ${lt} per hour = ${lam1000(M)} per 1,000 h; the mean life is ${hr(M)} h`,
          trap: `λ is failures per hour of operation: divide by the total operating time (${p.n} × ${hr(p.t)} = ${hr(TOT)} h), not by the hours of one unit. Per 1,000 hours means the per-hour rate × 1,000. The reciprocal of λ is the mean life, ${hr(M)} h, which is not the rate.`,
          draw: (k) => pic(k, [[3, `${lt} × 1,000 = ${lam1000(M)} failures per 1,000 h`]]),
        };
      }
      const slip = `Dividing the total time by the number of units (${p.n}) instead of the number of failures (${p.F}) gives only the hours each unit ran, ${hr(p.t)} h.`;
      if (want === "mtbf") {
        return {
          p, chk: { TOT, M, lam: 1 / M }, ans: M, dp: 0, unit: "h", story, ask: ASK2.mtbf, hint: HINT2.mtbf, steps: [s1, s2, s3],
          note: `λ = ${lt} per hour, so MTBF = ${hr(M)} h`,
          trap: `MTBF is for items that are repaired and returned to service; MTTF is for items that are replaced. Both are 1 ÷ λ, which assumes a constant failure rate. Total operating time is units × hours each. ${slip}`,
          draw: (k) => pic(k),
        };
      }
      // name: choose the right word and the right value
      const base = [`${NAME} = ${hr(M)} h`, `${OTHER} = ${hr(M)} h`, `${NAME} = ${hr(p.t)} h`, `${OTHER} = ${hr(p.t)} h`], choices = p.ord.map((i) => base[i]);
      return {
        p, chk: { TOT, M, lam: 1 / M, name: NAME }, ans: p.ord.indexOf(0), dp: 0, choices, story, ask: ASK2.name, hint: HINT2.name, steps: [s0, s1, s2, s3],
        note: `${NAME} = ${hr(M)} h`,
        trap: `MTBF is for items that are repaired and returned to service (a pump); MTTF is for items that are replaced when they fail (a bulb). The number is 1 ÷ λ either way, and it assumes a constant failure rate. ${slip}`,
        draw: (k) => pic(Math.max(0, k - 1)),
      };
    },
  });
})();
