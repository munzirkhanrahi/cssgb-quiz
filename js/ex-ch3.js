/* Trainer families for Chapter 3: the FMEA risk priority number.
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
})();
