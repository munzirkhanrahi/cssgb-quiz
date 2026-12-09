/* Trainer families for Chapter 6: the critical path and slack (CPM) and the three-point PERT estimate.
   Format: see ex-ch15.js. Every number shown is computed here from the inputs, and every step uses the numbers as printed. */
(function () {
  "use strict";
  const T = G.tr, V = T.V, K = V.K, tx = V.tx, ln = V.ln, svg = V.svg, st = G.st;
  const p1 = (v) => Math.round(v * 10) / 10;

  /* ---------- Critical path: add along the paths, then a forward and a backward pass ---------- */
  const PCTX = [
    { name: "A product launch", u: "days" },
    { name: "A plant relocation", u: "days" },
    { name: "A software release", u: "days" },
    { name: "A kaizen event", u: "days" },
    { name: "A training rollout", u: "weeks" },
    { name: "A new-line installation", u: "weeks" },
  ];
  // Five network shapes. c = column, r = row (0 to 1) of the box; pre = the activities that must finish first.
  const TOPO = [
    { cols: 3, acts: { A: { pre: [], c: 0, r: 0 }, B: { pre: [], c: 0, r: 1 }, C: { pre: ["A"], c: 1, r: 0 }, D: { pre: ["B"], c: 1, r: 1 }, E: { pre: ["C", "D"], c: 2, r: 0.5 } } },
    { cols: 4, acts: { A: { pre: [], c: 0, r: 0.5 }, B: { pre: ["A"], c: 1, r: 0 }, C: { pre: ["A"], c: 1, r: 1 }, D: { pre: ["B", "C"], c: 2, r: 0.5 }, E: { pre: ["D"], c: 3, r: 0.5 } } },
    { cols: 5, acts: { A: { pre: [], c: 0, r: 0 }, B: { pre: [], c: 0, r: 1 }, C: { pre: ["A"], c: 1, r: 0 }, D: { pre: ["B"], c: 1, r: 1 }, E: { pre: ["C"], c: 2, r: 0 }, F: { pre: ["D"], c: 2, r: 1 }, G: { pre: ["E", "F"], c: 3, r: 0.5 }, H: { pre: ["G"], c: 4, r: 0.5 } } },
    { cols: 3, acts: { A: { pre: [], c: 0, r: 0 }, B: { pre: [], c: 0, r: 1 }, C: { pre: ["A"], c: 1, r: 0 }, D: { pre: ["A", "B"], c: 1, r: 1 }, E: { pre: ["C", "D"], c: 2, r: 0.5 } } },
    { cols: 4, acts: { A: { pre: [], c: 0, r: 0.5 }, B: { pre: ["A"], c: 1, r: 0 }, C: { pre: ["B"], c: 2, r: 0 }, D: { pre: ["A"], c: 1, r: 1 }, E: { pre: ["C", "D"], c: 3, r: 0.5 } } },
  ];
  const NWORD = { 5: "five", 8: "eight" };

  // The whole calculation, from the shape and the durations alone.
  const cpm = (p) => {
    const t = TOPO[p.topo], names = Object.keys(t.acts), d = p.d, pre = {}, suc = {}, es = {}, ef = {}, ls = {}, lf = {}, sl = {};
    names.forEach((a) => { pre[a] = t.acts[a].pre; suc[a] = []; });
    names.forEach((a) => pre[a].forEach((b) => suc[b].push(a)));
    names.forEach((a) => { es[a] = pre[a].length ? Math.max(...pre[a].map((b) => ef[b])) : 0; ef[a] = es[a] + d[a]; });
    const proj = Math.max(...names.map((a) => ef[a]));
    [...names].reverse().forEach((a) => { lf[a] = suc[a].length ? Math.min(...suc[a].map((b) => ls[b])) : proj; ls[a] = lf[a] - d[a]; sl[a] = ls[a] - es[a]; });
    const paths = [], walk = (a, acc) => { const nx = [...acc, a]; if (!suc[a].length) paths.push(nx); else suc[a].forEach((b) => walk(b, nx)); };
    names.filter((a) => !pre[a].length).forEach((a) => walk(a, []));
    const plen = paths.map((q) => q.reduce((s, a) => s + d[a], 0)), top = Math.max(...plen), crit = plen.indexOf(top);
    const rest = plen.filter((_, i) => i !== crit), second = rest.length ? Math.max(...rest) : 0, nextIdx = plen.findIndex((v, i) => i !== crit && v === second);
    return { t, names, pre, suc, es, ef, ls, lf, sl, proj, paths, plen, top, crit, second, nextIdx };
  };
  const listOf = (xs) => (xs.length === 1 ? xs[0] : xs.length === 2 ? `${xs[0]} and ${xs[1]}` : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);
  const before = (M, X) => { const seen = new Set(), up = (a) => M.pre[a].forEach((b) => { if (!seen.has(b)) { seen.add(b); up(b); } }); up(X); return M.names.filter((a) => seen.has(a)); }; // everything that must finish before X

  // The working lines. Forward pass: ES = larger EF of the predecessors; backward pass: LF = smaller LS of the followers.
  const fwdLines = (M, d, set) => (set || M.names).map((a) => {
    const pr = M.pre[a], head = pr.length === 0 ? "0" : pr.length === 1 ? `EF of ${pr[0]} = ${M.es[a]}` : `larger of ${pr.map((b) => `${M.ef[b]} (${b})`).join(" and ")} = ${M.es[a]}`;
    return `${a}: ES = ${head}, EF = ${M.es[a]} + ${d[a]} = ${M.ef[a]}`;
  }).join("<br>");
  const bwdLines = (M, d, set) => (set || [...M.names].reverse()).map((a) => {
    const sc = M.suc[a], head = sc.length === 0 ? `${M.proj} (project duration)` : sc.length === 1 ? `LS of ${sc[0]} = ${M.lf[a]}` : `smaller of ${sc.map((b) => `${M.ls[b]} (${b})`).join(" and ")} = ${M.lf[a]}`;
    return `${a}: LF = ${head}, LS = ${M.lf[a]} − ${d[a]} = ${M.ls[a]}`;
  }).join("<br>");

  const SAY = {
    paths: "A path is one chain of activities from a start to the finish. Activities on different paths run side by side, so nothing is added across paths: add the durations along each path separately.",
    longest: "The project cannot finish before its slowest chain does, so the longest path sets the project duration. That longest path is the critical path.",
    critical: "The longest path is the critical path: a delay anywhere on it delays the whole project. The shorter paths have time to spare.",
    fwd: "Forward pass, left to right. An activity with no predecessor starts at time zero. Earliest finish (EF) = earliest start (ES) + duration. An activity that follows several others cannot start until the last of them is done, so its ES is the larger of their EFs.",
    fwdES: "Forward pass over the activities that come before it. An activity with no predecessor starts at time zero; its earliest finish (EF) is its earliest start (ES) plus its duration.",
    fwdLS: "Forward pass first, because the project duration comes from it: ES is the larger EF of the predecessors, and EF = ES + duration.",
    merge: "It cannot start until all of its predecessors have finished, so its earliest start is the larger of their earliest finishes.",
    bwd: "Backward pass, right to left. The last activity must finish by the project duration. Latest start (LS) = latest finish (LF) − duration. An activity followed by several others must finish before the first of them has to start, so its LF is the smaller of their LS values.",
    bwdLS: "Backward pass from the last activity: its latest finish is the project duration. Latest start (LS) = latest finish (LF) − duration; where several activities follow, LF is the smaller of their LS values.",
    slack: "Slack is how long an activity can slip without delaying the project: LS − ES, which equals LF − EF. Slack of zero means the activity is on the critical path.",
    before: "Add the durations along each path to see where the project stands before the change.",
    cut: "Take the saved time off every path that contains the shortened activity. Paths that do not contain it stay as they are.",
    after: "The project duration is whichever path is now the longest. It may be a different path from before, so the project can shorten by less than the time saved on the activity.",
  };
  const CASK = {
    dur: () => "the project duration",
    crit: () => "the critical path",
    slack: (X) => `the slack of activity ${X}`,
    es: (X) => `the earliest start of activity ${X}`,
    ls: (X) => `the latest start of activity ${X} that does not delay the project`,
    crash: () => "the new project duration",
  };
  const CHINT = {
    dur: "Add along each path; the longest total is the answer.",
    crit: "Pick the path with the largest total.",
    slack: "Slack = latest start − earliest start.",
    es: "An activity starts only when ALL of its predecessors have finished.",
    ls: "Work backwards from the end of the project.",
    crash: "Shorten the activity on every path that contains it, then find the longest path again.",
  };
  const CTRAP = {
    dur: "The project duration is the length of the longest path, not the sum of all the activities and not the shortest path. Paths that run in parallel do not add.",
    crit: "Critical means longest, not shortest. Its activities have zero slack: any delay on them delays the project.",
    slack: "Slack = LS − ES (or LF − EF). Zero slack means critical. In the forward pass take the larger EF where paths merge; in the backward pass take the smaller LS where they split.",
    es: "Where paths merge, the earliest start is the larger of the predecessors’ earliest finishes, not the first one listed and not their sum.",
    ls: "Latest start = latest finish − duration, and the latest finish comes from the smaller LS of the activities that follow. Earliest times are the wrong numbers for this question.",
    crash: "Shortening a non-critical activity does not shorten the project. Shortening a critical one shortens it only until another path becomes the longest.",
  };

  /* ---------- pictures ---------- */
  const geo = (t) => {
    const BW = t.cols <= 3 ? 84 : t.cols === 4 ? 72 : 64, BH = 54, pitch = 76, top = 20, gap = (460 - 16 - t.cols * BW) / (t.cols - 1), pos = {};
    Object.keys(t.acts).forEach((a) => { const q = t.acts[a]; pos[a] = { x: 8 + q.c * (BW + gap), y: top + q.r * pitch }; });
    return { BW, BH, pos, NH: top + pitch + BH + 8, fs: t.cols <= 3 ? 14 : t.cols === 4 ? 13.5 : 12.5 };
  };
  const edge = (g, a, b, c, w) => {
    const s = { x: g.pos[a].x + g.BW, y: g.pos[a].y + g.BH / 2 }, e = { x: g.pos[b].x, y: g.pos[b].y + g.BH / 2 }, mx = (s.x + e.x) / 2;
    const dd = s.y === e.y ? `M${p1(s.x)},${p1(s.y)} L${p1(e.x - 7)},${p1(e.y)}` : `M${p1(s.x)},${p1(s.y)} C${p1(mx)},${p1(s.y)} ${p1(mx)},${p1(e.y)} ${p1(e.x - 7)},${p1(e.y)}`;
    return `<path d="${dd}" fill="none" stroke="${c}" stroke-width="${w}"/><path d="M${p1(e.x)},${p1(e.y)} l-9,-5 v10 z" fill="${c}"/>`;
  };
  // Bars for the length of each path. rows: [{label, v, old (a paler bar behind), c, inner, text}]
  const barRows = (rows, y0, head) => {
    const mxv = Math.max(...rows.map((r) => Math.max(r.v, r.old || 0))), chars = Math.max(...rows.map((r) => r.label.length)), L = Math.round(12 + 9.4 * chars), sx = (460 - L - 100) / mxv;
    let s = tx(8, y0 + 12, head, { a: "start", t: 1, s: 12 }) + ln(L, y0 + 18, L, y0 + 18 + rows.length * 28 + 2, K.ink, 1.5);
    rows.forEach((r, i) => {
      const y = y0 + 22 + i * 28;
      s += tx(L - 8, y + 13, r.label, { a: "end", b: 1, s: 12 });
      if (r.old) s += `<rect x="${L}" y="${y + 1}" width="${p1(r.old * sx)}" height="17" rx="3" fill="var(--rule)"/>`;
      s += `<rect x="${L}" y="${y + 1}" width="${p1(r.v * sx)}" height="17" rx="3" fill="${r.c || K.main}"/>`;
      if (r.inner) s += tx(L + 8, y + 14, r.inner, { a: "start", b: 1, s: 11.5, c: "#fff" });
      s += tx(L + (r.old || r.v) * sx + 7, y + 14, r.text !== undefined ? r.text : String(r.v), { a: "start", b: 1, s: 12 });
    });
    return s;
  };
  // o: { fwd: names showing ES and EF, esOnly: a name showing only ES, bwd: names showing LS and LF, red: a path drawn in red, focus, tag: {name: text},
  //      hl: [{a, f, c}] numbers drawn bold, edgeRed: [[from, to]], bars: {rows, head, n}, cap }
  const netPic = (P, o = {}) => {
    const M = cpm(P), g = geo(M.t), d = P.d, red = new Set(o.red || []), fwd = new Set(o.fwd || []), bwd = new Set(o.bwd || []);
    const isRed = (a, b) => o.red && o.red.indexOf(a) >= 0 && o.red[o.red.indexOf(a) + 1] === b || (o.edgeRed || []).some(([x, y]) => x === a && y === b);
    let s = "";
    const edges = []; M.names.forEach((b) => M.pre[b].forEach((a) => edges.push([a, b])));
    edges.filter(([a, b]) => !isRed(a, b)).forEach(([a, b]) => { s += edge(g, a, b, K.soft, 1.6); });
    edges.filter(([a, b]) => isRed(a, b)).forEach(([a, b]) => { s += edge(g, a, b, K.bad, 3.2); });
    M.names.forEach((a) => {
      const { x, y } = g.pos[a], on = red.has(a), f = o.focus === a, showF = fwd.has(a) || o.esOnly === a, showB = bwd.has(a);
      s += `<rect x="${p1(x)}" y="${y}" width="${g.BW}" height="${g.BH}" rx="7" fill="#fff" stroke="${f ? K.main : on ? K.bad : K.soft}" stroke-width="${f ? 3.6 : on ? 3.2 : 1.6}"/>`;
      if (showF) s += ln(x + 2, y + 17, x + g.BW - 2, y + 17, "var(--rule)", 1.2);
      if (showB) s += ln(x + 2, y + 37, x + g.BW - 2, y + 37, "var(--rule)", 1.2);
      s += tx(x + g.BW / 2, y + 32, `${a} · ${d[a]}`, { b: 1, s: g.fs });
      const hl = (fld) => (o.hl || []).find((h) => h.a === a && h.f === fld), num = (fld, xx, yy, an, v, soft) => { const h = hl(fld); return tx(xx, yy, String(v), { a: an, s: 11.5, b: h ? 1 : 0, c: h ? h.c : undefined, t: !h && soft }); };
      if (showF) { s += num("ES", x + 7, y + 13, "start", M.es[a]); if (o.esOnly !== a) s += num("EF", x + g.BW - 7, y + 13, "end", M.ef[a]); }
      if (showB) { s += num("LS", x + 7, y + 50, "start", M.ls[a], true); s += num("LF", x + g.BW - 7, y + 50, "end", M.lf[a], true); }
      if (o.tag && o.tag[a]) s += tx(x + g.BW / 2, y - 5, o.tag[a], { b: 1, c: K.main, s: 12.5 });
    });
    let H = g.NH + 34;
    if (o.bars) { if (o.bars.rows.length) s += barRows(o.bars.rows, g.NH + 4, o.bars.head); H = g.NH + 4 + 22 + o.bars.n * 28 + 8; }
    else if (o.cap) s += tx(230, g.NH + 20, o.cap, { b: 1, s: 13, c: o.capC || K.main });
    return svg(460, H, `Activity network with ${M.names.length} activities${o.red ? `, critical path ${o.red.join("–")}` : ""}`, s);
  };

  T.add({
    id: "cpmcalc", ch: 6, title: "Critical path and slack", pg: "pp. 133–134",
    skill: "Find the project duration and the critical path by adding along every path, then use a forward and a backward pass to get earliest times, latest times and slack.",
    tab: "Tab Fig. 7.15 and write “critical path = longest path” and “slack = LS − ES = LF − EF” in the margin.",
    ex: { ci: 0, topo: 0, d: { A: 4, B: 3, C: 6, D: 9, E: 5 }, want: "dur", hb: true },
    gen: (R) => {
      const want = R.pick(["dur", "dur", "crit", "slack", "slack", "es", "ls", "crash", "crash"]), cat = R.pick(["full", "full", "take", "take", "none"]); // crash: the whole saving, another path taking over, or a non-critical activity
      for (let t = 0; t < 5000; t++) {
        const topo = R.int(0, TOPO.length - 1), names = Object.keys(TOPO[topo].acts), d = {};
        names.forEach((a) => (d[a] = R.int(2, 12)));
        const M = cpm({ topo, d });
        if (M.top - M.second < 2) continue; // one clear critical path
        const base = { ci: R.int(0, PCTX.length - 1), topo, d, want };
        if (want === "dur" || want === "crit") return base;
        if (want === "slack" || want === "ls") {
          const free = names.filter((a) => M.sl[a] > 0);
          if (!free.length) continue;
          return Object.assign(base, { x: R.pick(free) });
        }
        if (want === "es") {
          const mg = names.filter((a) => M.pre[a].length === 2 && Math.abs(M.ef[M.pre[a][0]] - M.ef[M.pre[a][1]]) >= 2);
          if (!mg.length) continue;
          return Object.assign(base, { x: R.pick(mg) });
        }
        const onCrit = M.paths[M.crit], pool = names.filter((a) => d[a] >= 4 && onCrit.includes(a) === (cat !== "none"));
        if (!pool.length) continue;
        const x = R.pick(pool), nn = R.int(1, Math.min(6, d[x] - 2)), nl = M.plen.map((v, i) => v - (M.paths[i].includes(x) ? nn : 0)), nt = Math.max(...nl);
        if (nl.filter((v) => v === nt).length !== 1) continue; // one clear longest path after the change
        if ((!onCrit.includes(x) ? "none" : nt === M.top - nn ? "full" : "take") !== cat) continue;
        return Object.assign(base, { x, n: nn });
      }
      throw new Error("cpmcalc: no problem found");
    },
    solve(p) {
      const M = cpm(p), c = PCTX[p.ci], d = p.d, u = c.u, want = p.want, X = p.x, N = p.n, names = M.names;
      const pn = M.paths.map((q) => q.join("–")), crit = M.paths[M.crit];
      const pathLines = M.paths.map((q, i) => `${pn[i]} = ${q.map((a) => d[a]).join(" + ")} = ${M.plen[i]}`).join("<br>");
      const nl = want === "crash" ? M.plen.map((v, i) => v - (M.paths[i].includes(X) ? N : 0)) : [], nTop = want === "crash" ? Math.max(...nl) : 0, nCrit = nl.indexOf(nTop);
      const ans = { dur: M.top, crit: M.crit, slack: M.sl[X], es: M.es[X], ls: M.ls[X], crash: nTop }[want];
      const story = `${c.name} has ${NWORD[names.length]} activities. Durations in ${u}: ${names.map((a) => `${a} = ${d[a]}`).join(", ")}. ${(() => {
        const first = names.filter((a) => !M.pre[a].length);
        return `${listOf(first)} can start right away.` + names.filter((a) => M.pre[a].length).map((a) => ` ${a} follows ${M.pre[a].length > 1 ? "both " : ""}${listOf(M.pre[a])}.`).join("");
      })()}${want === "crash" ? ` The team shortens activity ${X} by ${N} ${u}.` : ""}`;
      const anc = want === "es" ? before(M, X) : null, tail = want === "ls" ? names.filter((a) => a === X || before(M, a).includes(X)).reverse() : null;
      let steps, note;
      if (want === "dur" || want === "crit") {
        steps = [[SAY.paths, pathLines], want === "dur" ? [SAY.longest, `Project duration (${u}) = longest path ${pn[M.crit]} = ${M.top}`] : [SAY.critical, `Longest path = ${pn[M.crit]} (${M.top} ${u}) = the critical path`]];
        note = p.hb ? "The numbers are those of this chapter’s practice question: the two paths are 15 and 17 days long." : `Next longest path: ${pn[M.nextIdx]}, ${M.top - M.second} ${u} shorter than the critical path.`;
      } else if (want === "slack") {
        steps = [[SAY.fwd, fwdLines(M, d)], [SAY.bwd, bwdLines(M, d)], [SAY.slack, `Slack of ${X} = LS − ES = ${M.ls[X]} − ${M.es[X]} = ${M.sl[X]}<br>Check: LF − EF = ${M.lf[X]} − ${M.ef[X]} = ${M.sl[X]}`]];
        note = `Zero slack: ${listOf(names.filter((a) => M.sl[a] === 0))}, the critical path ${pn[M.crit]}.`;
      } else if (want === "es") {
        const [a1, a2] = M.pre[X];
        steps = [[SAY.fwdES, fwdLines(M, d, anc)], [SAY.merge, `${X}: ES = larger of ${M.ef[a1]} (${a1}) and ${M.ef[a2]} (${a2}) = ${M.es[X]}`]];
        note = `${a1} finishes at ${M.ef[a1]} and ${a2} at ${M.ef[a2]}; ${X} waits for the later one.`;
      } else if (want === "ls") {
        steps = [[SAY.fwdLS, fwdLines(M, d)], [SAY.bwdLS, bwdLines(M, d, tail)]];
        note = `Earliest start ${M.es[X]}, latest start ${M.ls[X]}: slack ${M.sl[X]} ${u}.`;
      } else {
        const onC = crit.includes(X), saved = M.top - nTop;
        steps = [[SAY.before, pathLines],
          [SAY.cut, M.paths.map((q, i) => (q.includes(X) ? `${pn[i]} = ${M.plen[i]} − ${N} = ${nl[i]}` : `${pn[i]} = ${M.plen[i]} (unchanged)`)).join("<br>")],
          [SAY.after, `New project duration (${u}) = longest new path ${pn[nCrit]} = ${nTop}`]];
        note = !onC ? `${X} is not on the critical path, so shortening it changes nothing.`
          : saved === N ? `The full ${N} ${u} are saved: ${pn[nCrit]} is still the longest path.`
            : `Only ${saved} of the ${N} ${u} saved count: ${pn[nCrit]} is now the longest path.`;
      }
      const noBars = { rows: [], head: "", n: M.paths.length };
      const barsAt = (hi, extra) => ({ rows: M.paths.map((q, i) => (extra ? extra(i) : { label: pn[i], v: M.plen[i], c: hi === i ? K.bad : K.main, inner: hi === i ? "critical" : undefined })), head: `Length of each path (${u})`, n: M.paths.length });
      return {
        p, chk: { proj: M.top, plen: M.plen, crit: M.crit, es: M.es, ef: M.ef, ls: M.ls, lf: M.lf, sl: M.sl, nl, nTop, next: M.nextIdx },
        ans, dp: 0, tol: 0.5, unit: want === "crit" ? "" : u, choices: want === "crit" ? pn : undefined,
        story, ask: CASK[want](X), hint: CHINT[want], steps, note, trap: CTRAP[want],
        draw(k) {
          if (want === "dur" || want === "crit") return netPic(p, { red: k >= 2 ? crit : null, bars: k >= 1 ? barsAt(k >= 2 ? M.crit : -1) : noBars });
          if (want === "slack") return netPic(p, { fwd: k >= 1 ? names : null, bwd: k >= 2 ? names : null, red: k >= 3 ? crit : null, focus: k >= 3 ? X : null, cap: k >= 3 ? `Slack of ${X} = LS − ES = ${M.ls[X]} − ${M.es[X]} = ${M.sl[X]} ${u}` : "", hl: k >= 3 ? [{ a: X, f: "ES", c: K.main }, { a: X, f: "LS", c: K.main }] : [] });
          if (want === "ls") return netPic(p, { fwd: k >= 1 ? names : null, bwd: k >= 2 ? names : null, focus: k >= 2 ? X : null, cap: k >= 2 ? `Latest start of ${X} = ${M.ls[X]} ${u}` : "", hl: k >= 2 ? [{ a: X, f: "LS", c: K.main }] : [] });
          if (want === "es") {
            const [a1, a2] = M.pre[X], win = M.ef[a1] >= M.ef[a2] ? a1 : a2;
            return netPic(p, { fwd: k >= 1 ? anc : null, esOnly: k >= 2 ? X : null, focus: k >= 2 ? X : null, edgeRed: k >= 2 ? [[win, X]] : [], cap: k >= 2 ? `Earliest start of ${X} = ${M.es[X]} ${u}` : "", hl: k >= 2 ? [{ a: win, f: "EF", c: K.bad }, { a: X, f: "ES", c: K.main }] : [] });
          }
          // crash
          const rows = k >= 2 ? (i) => ({ label: pn[i], v: nl[i], old: M.paths[i].includes(X) ? M.plen[i] : undefined, c: k >= 3 && i === nCrit ? K.bad : K.main, inner: k >= 3 && i === nCrit ? "longest" : undefined, text: M.paths[i].includes(X) ? `${M.plen[i]} → ${nl[i]}` : String(nl[i]) }) : null;
          return netPic(p, { focus: X, tag: { [X]: `−${N}` }, red: k >= 3 ? M.paths[nCrit] : null, bars: k >= 1 ? barsAt(-1, rows) : noBars });
        },
      };
    },
  });

  /* ---------- PERT: three-point estimates, path totals and the chance of meeting a deadline ---------- */
  const QCTX = [
    { name: "A software release", u: "days" },
    { name: "A plant move", u: "days" },
    { name: "A product launch", u: "weeks" },
    { name: "A facility upgrade", u: "weeks" },
    { name: "A new-line installation", u: "days" },
  ];
  const ANAMES = ["Design", "Order", "Build", "Test", "Train", "Install", "Pilot", "Setup", "Wire", "Check"];
  const tE = (a) => (a.o + 4 * a.m + a.pe) / 6, sG = (a) => (a.pe - a.o) / 6; // exact: the estimates are chosen so both are multiples of one half
  const f1 = (v) => T.n(v, 1), f2 = (v) => T.n(v, 2);
  const r2 = (v) => (Math.sign(v) * Math.round(Math.abs(v) * 100 + 1e-9)) / 100, r3 = (v) => (Math.sign(v) * Math.round(Math.abs(v) * 1000 + 1e-9)) / 1000;
  const r4 = (v) => Math.round(v * 1e4 + 1e-9) / 1e4, r5 = (v) => Math.round(v * 1e5 + 1e-9) / 1e5, P4 = (v) => r4(v).toFixed(4), P5 = (v) => r5(v).toFixed(5);
  const zs = (v) => (v >= 0 ? "" : "−") + Math.abs(v).toFixed(2);
  const NW = { 2: "two", 3: "three" };
  const triple = (a) => `${a.name} (o ${a.o}, m ${a.m}, p ${a.pe})`;
  // the numbers of a path of activities
  const pathCalc = (acts) => {
    const te = acts.map(tE), sg = acts.map(sG), vr = sg.map((x) => x * x), mu = te.reduce((s, x) => s + x, 0), V0 = vr.reduce((s, x) => s + x, 0);
    return { te, sg, vr, mu, V: V0, sd: r2(Math.sqrt(V0)), sumSd: sg.reduce((s, x) => s + x, 0) };
  };
  const pcalc = (p) => {
    const acts = p.acts || [], q = pathCalc(acts);
    if (p.want === "prob") {
      const z = (p.D - q.mu) / q.sd, z3 = r3(z), zr = r2(z3), A = r5(T.sf(zr)), ans = r4(1 - A);
      return Object.assign(q, { z, z3, zr, A, ans });
    }
    if (p.want === "proj") {
      const cs = p.chains.map(pathCalc), tops = cs.map((c) => c.mu), best = tops.indexOf(Math.max(...tops));
      return Object.assign(q, { cs, tops, best, top: tops[best], other: tops[1 - best] });
    }
    return q;
  };

  const PSAY = {
    te1: "PERT weights the three estimates: the most likely one counts four times, the optimistic and pessimistic ones count once each. Add them up with those weights.",
    te2: "Divide by the total weight, which is six.",
    sd1: "PERT treats the spread from the optimistic to the pessimistic estimate as about six standard deviations wide, three on each side of the mean. First find that spread.",
    sd2: "Divide the spread by six. The most likely estimate plays no part.",
    proj1: "Find the expected time of every activity with the PERT weights: (o + 4m + p) ÷ 6.",
    proj2: "Activities in a chain run one after another, so add their expected times along each chain.",
    proj3: "The project cannot finish before its longest chain does. That chain is the critical path.",
    psd1: "Each activity’s standard deviation is its spread divided by six. Square it to get the variance, because variances (not standard deviations) can be added.",
    psd2: "Activities in series: add their variances to get the variance of the whole path.",
    psd3: "Take the square root last, to get back to the units of time.",
    prob1: "Find the expected time of every activity on the critical path, then add them: that is the mean time to finish the path.",
    prob2: "Find each activity’s variance from its spread and add them up. The square root of the total is the standard deviation of the path.",
    prob3: "Convert the deadline to a z-score: how many path standard deviations it lies from the mean. Round z to 2 decimals, because the table is built in steps of 0.01.",
    prob4: "Read the area to the right of z from the normal table. The chance of finishing by the deadline is everything to the left of it, so take that area away from 1.",
  };
  const PASK = {
    te: (p) => `the expected time of “${p.name}”`,
    sd: (p) => `the standard deviation of “${p.name}”`,
    proj: () => "the expected project duration",
    psd: () => "the standard deviation of the critical path",
    prob: () => "the probability that the path is finished within the deadline",
  };
  const PHINT = {
    te: "Weight m four times, then divide by six.",
    sd: "Only the optimistic and pessimistic estimates are used.",
    proj: "Add the expected times along each chain and take the longer total.",
    psd: "Add the variances, then take the square root.",
    prob: "Give the probability to 4 decimals (0 to 1).",
  };
  const PTRAP = {
    te: "Weight the most likely time four times and the optimistic and pessimistic times once each, then divide by six, not by three. The plain average of the three estimates is the usual wrong option.",
    sd: "σ = (p − o) ÷ 6: only the two extremes enter, and the divisor is six. The most likely time plays no part.",
    proj: "The project takes as long as its longest chain of expected times, not the sum of all the activities. Compare chains by their PERT estimates, not by their most likely times.",
    psd: "Variances add, standard deviations do not: path σ = √(σ<sub>1</sub>² + σ<sub>2</sub>² + σ<sub>3</sub>²), which is smaller than σ<sub>1</sub> + σ<sub>2</sub> + σ<sub>3</sub>. Square first, add, and take the root last.",
    prob: "Use the path’s standard deviation √(Σσ²), not the sum of the σ values and not one activity’s σ. The table gives the right-hand area P(Z > z), so the probability of finishing by the deadline is 1 minus that. Sketch it: a deadline later than the expected time must give more than 0.5.",
  };

  /* pictures */
  const axX = (lo, hi) => (v) => 24 + ((v - lo) / (hi - lo)) * 412;
  const balancePic = (a, k, u) => { // weights on a beam: o once, m four times, p once, and the balance point
    const X = axX(a.o - 1, a.pe + 1), AY = 138, te = tE(a), w = k >= 1 ? 4 : 1;
    let s = tx(8, 14, `Time (${u})`, { a: "start", t: 1, s: 12 }) + ln(14, AY, 446, AY, K.ink, 2);
    const stack = (v, nn, lab) => { let q = ln(X(v), AY - 4, X(v), AY + 4, K.ink, 2); for (let j = 0; j < nn; j++) q += `<circle cx="${p1(X(v))}" cy="${AY - 12 - j * 20}" r="9" fill="${K.main}"/>`; return q + tx(X(v), AY - 12 - (nn - 1) * 20 - 17, lab, { b: 1, s: 12.5 }); };
    s += stack(a.o, 1, `o = ${a.o}`) + stack(a.m, w, `m = ${a.m}`) + stack(a.pe, 1, `p = ${a.pe}`);
    if (k >= 2) {
      const lab = `expected ${f1(te)}`, x = X(te), an = x + 62 > 452 ? "end" : x - 62 < 8 ? "start" : "middle", lx = an === "end" ? 452 : an === "start" ? 8 : x;
      s += `<path d="M${p1(x)},${AY + 2} l-12,20 h24 z" fill="${K.bad}"/>` + tx(lx, AY + 42, lab, { b: 1, s: 13, c: K.bad, a: an });
    }
    return svg(460, 188, `Weights on a time line: o once, m four times, p once${k >= 2 ? `, balancing at ${f1(te)}` : ""}`, s);
  };
  const sixPic = (a, k, u) => { // the range from o to p cut into six equal parts, each one sigma
    const X = axX(a.o - 1, a.pe + 1), by = 78, bh = 26, x1 = X(a.o), x2 = X(a.pe), sg = sG(a);
    let s = tx(8, 14, `Time (${u})`, { a: "start", t: 1, s: 12 }) + `<rect x="${p1(x1)}" y="${by}" width="${p1(x2 - x1)}" height="${bh}" rx="3" fill="${k >= 2 ? K.main : "var(--rule)"}"/>`;
    if (k >= 2) for (let j = 0; j < 6; j++) { const xa = x1 + (j * (x2 - x1)) / 6, xb = x1 + ((j + 1) * (x2 - x1)) / 6; if (j) s += ln(xa, by, xa, by + bh, "#fff", 2.4); s += tx((xa + xb) / 2, by + 18, "σ", { b: 1, s: 13, c: "#fff" }); }
    s += ln(x1, by - 6, x1, by + bh + 8, K.ink, 2) + ln(x2, by - 6, x2, by + bh + 8, K.ink, 2) + tx(x1, by + bh + 26, `o = ${a.o}`, { b: 1, s: 12.5 }) + tx(x2, by + bh + 26, `p = ${a.pe}`, { b: 1, s: 12.5 });
    if (k >= 1) s += V.hspan({ x: (v) => v }, x1, x2, by - 16, `p − o = ${a.pe - a.o}`, K.ink, 1.9, { s: 12.5 });
    if (k >= 2) s += tx((x1 + x2) / 2, by + bh + 52, `six equal parts: each one σ = ${f1(sg)}`, { b: 1, s: 13, c: K.main });
    return svg(460, 160, `The range from ${a.o} to ${a.pe}${k >= 2 ? " cut into six equal parts, each one standard deviation" : ""}`, s);
  };
  // rows of activity boxes joined by arrows. rows: [{acts:[{name,o,m,pe,v1,v2}], top, big, small, hi}]
  const chainPic = (rows, legend) => {
    const BW = 96, BH = 80, gap = 16, pitch = 96, top = 28, tailX = 336;
    let s = tx(8, 14, legend, { a: "start", t: 1, s: 12 });
    rows.forEach((r, ri) => {
      const y = top + ri * pitch, c = r.hi ? K.bad : K.soft, w = r.hi ? 3 : 1.6;
      r.acts.forEach((a, i) => {
        const x = 8 + i * (BW + gap);
        if (i) s += V.arrow(x - gap + 1, y + BH / 2, x - 1, c, r.hi ? 2.6 : 1.6);
        s += `<rect x="${x}" y="${y}" width="${BW}" height="${BH}" rx="7" fill="#fff" stroke="${c}" stroke-width="${w}"/>` + tx(x + BW / 2, y + 16, a.name, { b: 1, s: 12.5 }) + tx(x + BW / 2, y + 32, `${a.o} · ${a.m} · ${a.pe}`, { t: 1, s: 11.5 }) + ln(x + 2, y + 38, x + BW - 2, y + 38, "var(--rule)", 1.2);
        if (a.v1 !== undefined) s += tx(x + BW / 2, y + 57, a.v1, { b: 1, s: 15, c: K.main });
        if (a.v2 !== undefined) s += tx(x + BW / 2, y + 73, a.v2, { t: 1, s: 11 });
      });
      if (r.top) s += tx(tailX, y + 16, r.top, { a: "start", t: 1, s: 12 });
      if (r.big) s += tx(tailX, y + 42, r.big, { a: "start", b: 1, s: 13, c: r.hi ? K.bad : K.ink });
      if (r.small) s += tx(tailX, y + 60, r.small, { a: "start", t: 1, s: 11.5 });
    });
    return svg(460, top + rows.length * pitch - 8, "Activities with their three estimates", s);
  };
  const bellPic = (q, p, k, u) => {
    const mu = q.mu, sd = q.sd, lo = mu - 3.6 * sd, hi = mu + 3.6 * sd, pdf = (x) => st.npdf((x - mu) / sd) / sd, D = p.D;
    return V.dens({
      x0: lo, x1: hi, pdf, H: 276, B: 100, L: 26, xticks: [-3, -2, -1, 0, 1, 2, 3].map((j) => mu + j * sd), xf: (v) => (Math.abs(v - mu) < 1e-9 ? `mean ${G.sig(v, 3)}` : G.sig(v, 3)),
      label: `Normal curve for the time to finish the path, mean ${f1(mu)}, with the deadline marked`,
      shade: [{ a: lo, b: D, c: K.main, op: k >= 4 ? 0.6 : 0.2 }],
      marks: [{ x: D, label: `deadline ${D}${k >= 3 ? `, z = ${zs(q.zr)}` : ""}`, h: true }],
      over: (fr) => {
        let s = ln(fr.x(mu), fr.y(pdf(mu)), fr.x(mu), fr.B, K.soft, 1.7, "5 4") + tx(fr.L - 4, fr.B + 31, "z", { a: "end", t: 1, s: 11.5 });
        [-3, -2, -1, 0, 1, 2, 3].forEach((j) => { s += tx(fr.x(mu + j * sd), fr.B + 31, String(j).replace("-", "−"), { t: 1, s: 11.5 }); });
        if (k >= 4) s += V.hspan(fr, lo, D, fr.B + 56, `P(finish by ${D}) = ${P4(q.ans)}`, K.main, 2.6);
        return s;
      },
    });
  };

  T.add({
    id: "pertcalc", ch: 6, title: "PERT three-point estimates", pg: "pp. 133–134",
    skill: "PERT: expected time (o + 4m + p) ÷ 6, standard deviation (p − o) ÷ 6, adding expected times along a chain, adding variances along a path, and the chance of finishing by a deadline.",
    tab: "Tab Fig. 7.15 and write “tₑ = (o + 4m + p) ÷ 6” and “σ = (p − o) ÷ 6” in the margin. Neither formula is printed in Chapters 6 or 7.",
    ex: { ci: 0, want: "te", name: "Build", o: 4, m: 7, pe: 16, hb: true },
    gen: (R) => {
      const want = R.pick(["te", "te", "sd", "sd", "proj", "psd", "psd", "prob", "prob"]), ci = R.int(0, QCTX.length - 1);
      // all three estimates differ by multiples of three, so tₑ and σ are exact halves; a and b unequal keeps tₑ away from m and from the plain average
      const est = () => { for (;;) { const o = R.int(2, 10), a = R.int(1, 4), b = R.int(1, 6); if (a !== b) return { o, m: o + 3 * a, pe: o + 3 * a + 3 * b }; } };
      for (let t = 0; t < 6000; t++) {
        const names = R.shuffle(ANAMES);
        if (want === "te" || want === "sd") return Object.assign({ ci, want, name: names[0] }, est());
        if (want === "proj") {
          const n1 = R.int(2, 3), n2 = R.int(2, 3), mk = (k, off) => Array.from({ length: k }, (_, i) => Object.assign({ name: names[off + i] }, est()));
          const chains = [mk(n1, 0), mk(n2, n1)], tt = chains.map((c) => c.reduce((s, a) => s + tE(a), 0));
          if (Math.abs(tt[0] - tt[1]) < 1) continue;
          return { ci, want, chains };
        }
        const acts = [0, 1, 2].map((i) => Object.assign({ name: names[i] }, est())), q = pathCalc(acts), raw = Math.sqrt(q.V) * 100;
        if (Math.abs(raw - Math.floor(raw) - 0.5) < 0.04 || q.sumSd - q.sd < 0.4) continue; // not a rounding tie, and the wrong sum of σ values is clearly different
        if (want === "psd") return { ci, want, acts };
        const zt = -1.7 + R.f() * 4.1, D = Math.round(q.mu + zt * q.sd), z = (D - q.mu) / q.sd, z3 = r3(z), zr = r2(z3);
        if (Math.abs(z) < 0.3 || Math.abs(z) > 2.6 || Math.round(Math.abs(z3) * 1000) % 10 === 5) continue; // away from the mean and the far tails, no third-decimal tie
        const pr = 1 - r5(T.sf(zr));
        if (pr < 0.03 || pr > 0.98) continue;
        return { ci, want, acts, D };
      }
      throw new Error("pertcalc: no problem found");
    },
    solve(p) {
      const c = QCTX[p.ci], u = c.u, want = p.want, q = pcalc(p), A = p.acts || [], NR = (a) => `${a.name}`;
      let story, steps, ans, note, dp = 1, tol, chk;
      const teLine = (a, v) => `${a.name}: tₑ = (o + 4m + p) ÷ 6 = (${a.o} + 4 × ${a.m} + ${a.pe}) ÷ 6 = ${f1(v)}`;
      const sgLine = (a, g) => `${a.name}: σ = (p − o) ÷ 6 = (${a.pe} − ${a.o}) ÷ 6 = ${f1(g)}&nbsp;&nbsp; σ² = ${f1(g)} × ${f1(g)} = ${f2(g * g)}`;
      const sumTxt = (vs, fmt) => vs.map(fmt).join(" + ");
      if (want === "te" || want === "sd") {
        const a = { name: p.name, o: p.o, m: p.m, pe: p.pe }, te = tE(a), sg = sG(a);
        story = `${c.name}: the team estimates “${p.name}” at o = ${p.o} ${u} (optimistic), m = ${p.m} ${u} (most likely) and p = ${p.pe} ${u} (pessimistic).`;
        if (want === "te") {
          steps = [[PSAY.te1, `Weighted sum = o + 4m + p = ${p.o} + 4 × ${p.m} + ${p.pe} = ${p.o + 4 * p.m + p.pe}`], [PSAY.te2, `tₑ = ${p.o + 4 * p.m + p.pe} ÷ 6 = ${f1(te)}`]];
          ans = te; chk = { te, avg: (p.o + p.m + p.pe) / 3 };
          note = `The plain average of the three estimates would be ${f1((p.o + p.m + p.pe) / 3)}: it gives the extremes more weight than PERT does.`;
        } else {
          steps = [[PSAY.sd1, `Spread = p − o = ${p.pe} − ${p.o} = ${p.pe - p.o}`], [PSAY.sd2, `σ = (p − o) ÷ 6 = ${p.pe - p.o} ÷ 6 = ${f1(sg)}`]];
          ans = sg; chk = { sg, v: sg * sg };
          note = `Variance σ² = ${f2(sg * sg)}. Variances add along a path; standard deviations do not.`;
        }
        tol = undefined;
      } else if (want === "proj") {
        const [c1, c2] = p.chains, cs = q.cs, all = c1.concat(c2), nm = (ch) => ch.map(NR).join(" → ");
        story = `${c.name} has two chains of activities that run side by side, with estimates in ${u}. Chain 1: ${c1.map(triple).join(", ")}. Chain 2: ${c2.map(triple).join(", ")}.`;
        steps = [
          [PSAY.proj1, all.map((a) => teLine(a, tE(a))).join("<br>")],
          [PSAY.proj2, [c1, c2].map((ch, i) => `Chain ${i + 1}: ${nm(ch)} = ${sumTxt(cs[i].te, f1)} = ${f1(cs[i].mu)}`).join("<br>")],
          [PSAY.proj3, `Expected project duration (${u}) = longest chain, Chain ${q.best + 1} = ${f1(q.top)}`],
        ];
        ans = q.top; chk = { tops: q.tops, best: q.best };
        note = `The other chain’s expected time is ${f1(q.other)} ${u}, ${f1(q.top - q.other)} ${u} shorter.`;
      } else if (want === "psd") {
        story = `${c.name}: the critical path has three activities in series, with estimates in ${u}. ${A.map(triple).join(", ")}.`;
        steps = [
          [PSAY.psd1, A.map((a, i) => sgLine(a, q.sg[i])).join("<br>")],
          [PSAY.psd2, `Path variance = Σσ² = ${sumTxt(q.vr, f2)} = ${f2(q.V)}`],
          [PSAY.psd3, `Path σ = √Σσ² = √${f2(q.V)} = ${f2(q.sd)}`],
        ];
        ans = q.sd; dp = 2; chk = { V: q.V, sd: q.sd, sumSd: q.sumSd };
        note = `Adding the three σ values would give ${f1(q.sumSd)}, too large: independent variations partly cancel, so variances add, not standard deviations.`;
      } else {
        story = `${c.name}: the critical path has three activities in series, with estimates in ${u}. ${A.map(triple).join(", ")}. The deadline for the path is ${p.D} ${u}.`;
        steps = [
          [PSAY.prob1, A.map((a, i) => teLine(a, q.te[i])).join("<br>") + `<br>Path mean μ = Σtₑ = ${sumTxt(q.te, f1)} = ${f1(q.mu)}`],
          [PSAY.prob2, A.map((a, i) => sgLine(a, q.sg[i])).join("<br>") + `<br>Path variance = Σσ² = ${sumTxt(q.vr, f2)} = ${f2(q.V)}<br>Path σ = √Σσ² = √${f2(q.V)} = ${f2(q.sd)}`],
          [PSAY.prob3, `z = (D − μ) ÷ σ = (${p.D} − ${f1(q.mu)}) ÷ ${f2(q.sd)} = ${T.n(q.z3, 3)} → ${zs(q.zr)}`],
          [PSAY.prob4, `P(Z > ${zs(q.zr)}) = ${P5(q.A)}<br>P(finish by ${p.D}) = 1 − ${P5(q.A)} = ${P4(q.ans)}`],
        ];
        ans = q.ans; dp = 4; chk = { mu: q.mu, V: q.V, sd: q.sd, z3: q.z3, zr: q.zr, A: q.A };
        tol = 0.0003 + st.npdf(q.z) * 1.1 * (0.005 + (0.005 * Math.abs(q.z)) / q.sd);
        note = `z = ${zs(q.zr)} · about ${f1(T.r(q.ans * 100, 1))}% chance of finishing within ${p.D} ${u}`;
      }
      return {
        p, chk, ans, dp, ...(tol ? { tol } : {}), unit: want === "prob" ? "" : u,
        story, ask: PASK[want](p), hint: PHINT[want], steps, note, trap: PTRAP[want],
        draw(k) {
          if (want === "te") return balancePic(p, k, u);
          if (want === "sd") return sixPic(p, k, u);
          if (want === "proj") {
            const rows = p.chains.map((ch, i) => ({ top: `Chain ${i + 1}`, hi: k >= 3 && i === q.best,
              acts: ch.map((a, j) => (k >= 1 ? Object.assign({}, a, { v1: f1(q.cs[i].te[j]), v2: "expected" }) : a)),
              big: k >= 2 ? `= ${f1(q.cs[i].mu)}` : "", small: k >= 3 && i === q.best ? "longest" : "" }));
            return chainPic(rows, `Estimates: o · m · p (${u})`);
          }
          if (want === "psd" || want === "prob") {
            if (want === "prob" && k >= 3) return bellPic(q, p, k, u);
            const row = { acts: A.map((a, j) => {
              if (want === "psd") return k >= 1 ? Object.assign({}, a, { v1: `σ = ${f1(q.sg[j])}`, v2: `σ² = ${f2(q.vr[j])}` }) : a;
              return k >= 2 ? Object.assign({}, a, { v1: `σ = ${f1(q.sg[j])}`, v2: `σ² = ${f2(q.vr[j])}` }) : k >= 1 ? Object.assign({}, a, { v1: f1(q.te[j]), v2: "expected" }) : a;
            }) };
            if (want === "psd") { if (k >= 2) row.big = `Σσ² = ${f2(q.V)}`; if (k >= 3) { row.big = `σ = ${f2(q.sd)}`; row.small = `= √${f2(q.V)}`; row.hi = true; } }
            else { if (k >= 1) row.big = `μ = ${f1(q.mu)}`; if (k >= 2) row.small = `σ = ${f2(q.sd)}`; if (k === 0) row.big = `deadline ${p.D}`; }
            return chainPic([row], `Estimates: o · m · p (${u})`);
          }
          return "";
        },
      };
    },
  });
})();
