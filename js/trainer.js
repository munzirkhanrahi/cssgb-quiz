/* Trainer: worked examples drawn on a picture, then practice with new numbers.
   A "family" is one calculation skill. It has a hand-picked example and a generator of fresh problems;
   both go through the same solver, so every example and every practice problem is computed, never
   typed in, and shows its working step by step on a picture. This file holds the card, the random
   helpers and the picture library (G.tr.V); the families live in ex-ch*.js, one file per group of
   chapters, and are loaded only on pages that use them. */
(function () {
  "use strict";
  const { $, $$ } = G;
  const T = (G.tr = { fam: {} });
  const fx = (x, d = 2) => G.num(x, d);
  T.fx = fx;
  // numbers in working lines: fixed decimals, with the minus sign a typographer would use
  T.n = (x, d = 2) => (isFinite(x) ? fx(x, d).replace(/^-(?=0(\.0+)?$)/, "").replace("-", "−") : "—"); // a value that rounds to zero is written 0, never −0
  T.sg = (x, s = 4) => (isFinite(x) ? G.sig(x, s).replace("-", "−") : "—");

  // Upper-tail area of the standard normal, P(Z > z), accurate to about 1e-15 (the site's G.Phi is good to 1e-7, which can flip the fifth decimal of a table value)
  T.sf = (z) => {
    const x = z / Math.SQRT2;
    let sum = x, term = x;
    for (let k = 1; k < 120; k++) { term *= (-x * x) / k; const d = term / (2 * k + 1); sum += d; if (Math.abs(d) < 1e-18) break; }
    return 0.5 * (1 - (2 / Math.sqrt(Math.PI)) * sum);
  };

  // Round half away from zero on the decimal value (so 1.005 → 1.01 the way a person rounds), then every printed number comes from a rounded value.
  T.r = (x, d = 0) => { const m = Math.pow(10, d), v = Math.abs(x) * m; return (Math.sign(x) * Math.round(v + 1e-12 * Math.max(1, v))) / m || 0; }; // the nudge is thousands of float-noise units, yet far below half a unit even for 10-digit values
  // The z whose upper-tail area is `tail` (inverse of T.sf), by bisection
  T.zinv = (tail) => { let lo = -12, hi = 12; for (let i = 0; i < 100; i++) { const m = (lo + hi) / 2; if (T.sf(m) > tail) lo = m; else hi = m; } return (lo + hi) / 2; };

  /* ---------- random helpers (seeded, so a problem can be rebuilt from its seed) ---------- */
  T.R = (seed) => {
    const u = G.rng(seed);
    const r = {
      f: u,
      int: (a, b) => a + Math.floor(u() * (b - a + 1)),
      pick: (arr) => arr[Math.floor(u() * arr.length)],
      dec: (a, b, d = 1) => +(a + u() * (b - a)).toFixed(d),
      step: (a, b, st) => +(a + st * Math.floor(u() * Math.round((b - a) / st + 1))).toFixed(10),
      norm: (mu = 0, sd = 1) => mu + sd * G.gauss(u),
      shuffle: (arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(u() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; },
    };
    return r;
  };

  /* =====================================================================
     Pictures. Each returns an SVG (or table) string. Colours follow the site: the chapter colour
     for the thing being studied, red for defects and tails, amber for limits, green for good.
     ===================================================================== */
  const K = { main: "var(--acc)", bad: "var(--ooc)", lim: "var(--limit)", ok: "var(--belt)", ink: "var(--ink)", soft: "var(--ink-soft)" };
  const p1 = (v) => (Math.round(v * 10) / 10).toString();
  // Dot stacking by pixel distance: scanning left to right, each dot goes to the lowest row where it touches no dot already placed there (d = the least centre-to-centre gap).
  const rowsOf = (xs, d) => { const rows = [], placed = []; xs.map((_, i) => i).sort((i, j) => xs[i] - xs[j] || i - j).forEach((i) => { let k = 0; while (placed.some((q) => q.k === k && Math.abs(q.x - xs[i]) < d)) k++; placed.push({ x: xs[i], k }); rows[i] = k; }); return rows; };
  // o: { a: anchor, s: size, b: bold, c: colour, t: soft ink, h: white halo so a label stays readable where it crosses a line }
  const tx = (x, y, s, o = {}) => {
    const st = (o.c ? `fill:${o.c};` : "") + (o.h ? "paint-order:stroke;stroke:#fff;stroke-width:4px;stroke-linejoin:round;" : "");
    return `<text x="${p1(x)}" y="${p1(y)}" text-anchor="${o.a || "middle"}" font-size="${o.s || 12.5}"${o.b ? ' font-weight="700"' : ""}${st ? ` style="${st}"` : ""}${o.t ? ' class="t-soft"' : ""}>${s}</text>`;
  };
  const ln = (x1, y1, x2, y2, c = K.soft, w = 1.6, dash) => `<line x1="${p1(x1)}" y1="${p1(y1)}" x2="${p1(x2)}" y2="${p1(y2)}" stroke="${c}" stroke-width="${w}"${dash ? ` stroke-dasharray="${dash}"` : ""}/>`;
  const arrow = (x1, y, x2, c = K.ink, w = 1.8) => { const d = x2 > x1 ? -1 : 1; return ln(x1, y, x2, y, c, w) + `<path d="M${p1(x2)},${p1(y)} l${8 * d},-4 v8 z" fill="${c}"/>`; };
  const V = (T.V = { K, tx, ln, arrow });
  const svg = (W, H, label, body) => `<svg class="viz" viewBox="0 0 ${W} ${H}" role="img" aria-label="${G.esc(label)}">${body}</svg>`;
  V.svg = svg;

  // Curves: one or more density functions on a shared axis, with shaded regions and labelled marks.
  // o: { x0, x1, pdf | curves:[{pdf, c, label}], shade:[{a, b, c, op}], marks:[{x, label, c, dash, row, a, h, dy}], xticks, xf, over(f), H, label }
  V.dens = (o) => {
    const curves = o.curves || [{ pdf: o.pdf, c: K.main }], N = 200;
    let ymax = 0;
    const pts = curves.map((c) => { const p = []; for (let i = 0; i <= N; i++) { const x = o.x0 + (i / N) * (o.x1 - o.x0), y = c.pdf(x); p.push([x, y]); if (y > ymax) ymax = y; } return p; });
    const f = G.frame({ W: 460, H: o.H || 236, L: o.L || 14, R: 14, T: o.T || (o.marks && o.marks.some((m) => m.row) ? 42 : 30), B: o.B || 34, x0: o.x0, x1: o.x1, y0: 0, y1: ymax * 1.06, yticks: [], xticks: o.xticks, xf: o.xf, xlab: o.xlab, label: o.label || "Distribution", wide: false });
    const path = (p) => p.map(([x, y], i) => `${i ? "L" : "M"}${p1(f.x(x))},${p1(f.y(y))}`).join("");
    let s = f.open + f.axes;
    (o.shade || []).forEach((sh) => {
      const lo = Math.max(sh.a, o.x0), hi = Math.min(sh.b, o.x1);
      if (hi <= lo) return;
      const c = curves[sh.curve || 0], seg = [[lo, c.pdf(lo)]];
      for (let i = 1; i < 60; i++) { const x = lo + (i / 60) * (hi - lo); seg.push([x, c.pdf(x)]); }
      seg.push([hi, c.pdf(hi)]);
      s += `<path d="M${p1(f.x(lo))},${p1(f.B)} ${seg.map(([x, y]) => `L${p1(f.x(x))},${p1(f.y(y))}`).join("")} L${p1(f.x(hi))},${p1(f.B)} Z" fill="${sh.c || K.bad}" opacity="${sh.op || 0.45}"/>`;
    });
    pts.forEach((p, i) => { s += `<path d="${path(p)}" fill="none" stroke="${curves[i].c || K.main}" stroke-width="2.4"${curves[i].dash ? ' stroke-dasharray="6 4"' : ""}/>`; });
    (o.marks || []).forEach((m) => {
      const x = f.x(m.x), y0 = 12 + (m.row || 0) * 13 + (m.dy || 0), half = m.label.replace(/<[^>]*>/g, "").length * 5.4; // about half the label's width at its largest phone size
      const a = m.a || (x - half < 4 ? "start" : x + half > f.W - 4 ? "end" : "middle");
      s += ln(x, y0 + 4, x, f.B, m.c || K.ink, m.w || 1.7, m.dash ? "5 4" : "") + tx(x, y0, m.label, { b: 1, c: m.c || K.ink, s: 12, a, h: m.h });
    });
    (o.labels || []).forEach((l) => { s += tx(f.x(l.x), f.y(l.y), l.t, { c: l.c || K.ink, s: l.s || 12, b: l.b, h: l.h, a: l.a }); });
    if (o.over) s += o.over(Object.assign(f, { xmax: o.x1 }));
    return s + f.close;
  };
  // A small key in the empty top-left corner of a density picture (so no curve name can collide with a limit or a tail). items: [{ t, c, dash }]; fr is the frame handed to over().
  V.key = (fr, items) => items.map((it, i) => { const y = fr.T + 12 + i * 18; return ln(fr.L + 4, y, fr.L + 30, y, it.c, 2.6, it.dash ? "6 4" : "") + tx(fr.L + 36, y + 4, it.t, { a: "start", s: 12, b: 1, c: it.c }); }).join("");
  V.bell = (o) => V.dens(Object.assign({ pdf: (x) => G.st.npdf((x - o.mu) / o.sd) / o.sd, x0: o.mu - (o.span || 4) * o.sd, x1: o.mu + (o.span || 4) * o.sd }, o));

  // A horizontal measuring bracket between two data values, drawn at pixel height y. f is the frame of the picture it sits on.
  V.hspan = (f, a, b, y, text, c = K.ink, w = 1.9, o = {}) => {
    const x1 = f.x(a), x2 = f.x(b), lo = Math.min(x1, x2), hi = Math.max(x1, x2);
    if (o.side) return ln(lo, y, hi, y, c, w) + ln(lo, y - 5, lo, y + 5, c, w) + ln(hi, y - 5, hi, y + 5, c, w) + (text ? tx(hi + 9, y + 4, text, { c, b: 1, s: o.s || 12, a: "start", h: o.h }) : ""); // short span: end ticks, label to the right
    return ln(lo, y, hi, y, c, w) + `<path d="M${p1(lo)},${y} l7,-4 v8 z M${p1(hi)},${y} l-7,4 v-8 z" fill="${c}"/>`
      + (text ? tx(o.anchor === "start" ? lo + 2 : (lo + hi) / 2, y + (o.below ? 16 : -6), text, { c, b: 1, s: o.s || 12, a: o.anchor === "start" ? "start" : undefined, h: o.h }) : "");
  };

  // Control chart whose centre line and limits appear only when given (so they can be revealed step by step).
  // o: { y, cl, ucl, lcl, y0, y1 (fixed so the axis never jumps), fmt, flag:[idx], xlab, ylab, label, first (number of the first point, default 1), yticks, RM (room for the limit labels), ulab/llab/clab (their names), lc (their colour), hide (axes and lines only) }
  V.chart = (o) => {
    const k = o.y.length, s0 = o.first || 1, fm = o.fmt || ((v) => G.sig(v, 4));
    const f = G.frame({ W: 460, H: o.H || 236, L: 50, R: o.RM || 78, T: 16, B: 42, x0: s0 - 0.5, x1: s0 + k - 0.5, y0: o.y0, y1: o.y1, xticks: o.y.map((_, i) => i + s0), xf: (v) => String(v), yf: o.yf || fm, yticks: o.yticks, xlab: o.xlab || "Subgroup", ylab: o.ylab, label: o.label || "Control chart", wide: false });
    const hl = (v, c, dash, lab) => (v === undefined || !isFinite(v) ? "" : ln(f.L, f.y(v), f.R, f.y(v), c, 1.9, dash) + tx(f.R + 5, f.y(v) + 4, `${lab} ${fm(v)}`, { a: "start", c, b: 1, s: 11 }));
    const lc = o.lc || K.bad;
    const fl = new Set(o.flag || []);
    let s = f.open + f.axes + hl(o.ucl, lc, "6 4", o.ulab || "UCL") + hl(o.lcl, lc, "6 4", o.llab || "LCL") + hl(o.cl, K.ink, "", o.clab || "CL");
    if (!o.hide) s += `<polyline points="${o.y.map((v, i) => `${p1(f.x(i + s0))},${p1(f.y(v))}`).join(" ")}" fill="none" stroke="var(--ink-soft)" stroke-width="1.3"/>`;
    if (!o.hide) s += o.y.map((v, i) => `<circle cx="${p1(f.x(i + s0))}" cy="${p1(f.y(v))}" r="${fl.has(i) ? 6 : 4.4}" fill="${fl.has(i) ? K.bad : K.main}" stroke="#fff" stroke-width="1.4"/>`).join("");
    if (o.over) s += o.over(f);
    return s + f.close;
  };

  // Bars (counts, probabilities, Pareto). o: { labels, vals, hi:[i], show, yf, ylab, xlab, y1, line:[0..100] cumulative %, lineColor, over(f, bw) }
  V.bars = (o) => {
    const n = o.vals.length, ymax = o.y1 || Math.max(...o.vals) * 1.18 || 1;
    const f = G.frame({ W: 460, H: o.H || 232, L: o.line ? 44 : 46, R: o.line ? 40 : 12, T: 26, B: 40, x0: 0, x1: n, y0: 0, y1: ymax, xticks: [], yf: o.yf, ylab: o.ylab, xlab: o.xlab, label: o.label || "Bar chart", wide: false });
    const bw = (f.R - f.L) / n, hi = new Set(o.hi || []);
    let s = f.open + f.axes;
    o.vals.forEach((v, i) => {
      const x = f.L + i * bw + bw * 0.14, w = bw * 0.72, y = f.y(v), on = !o.hi || hi.has(i);
      s += `<rect x="${p1(x)}" y="${p1(y)}" width="${p1(w)}" height="${p1(Math.max(0, f.B - y))}" rx="2" fill="${(o.colors && o.colors[i]) || (on ? K.main : "var(--rule)")}"${on ? "" : ' opacity=".8"'}/>`;
      if (o.show && n <= 14 && (o.show === true || o.show.includes(i))) s += tx(x + w / 2, y - 5, o.fmt ? o.fmt(v) : G.sig(v, 3), { s: n > 9 ? 10.5 : 11.5, b: on, t: !on });
      if (o.labels && (n <= 14 || i % Math.ceil(n / 12) === 0)) s += tx(x + w / 2, f.B + 15, o.labels[i], { s: n > 10 ? 10.5 : 11.5, t: 1 });
    });
    if (o.line) {
      const Y = (v) => f.B - (v / 100) * (f.B - f.T);
      const lc = o.lineColor || K.bad;
      s += `<polyline points="${o.line.map((v, i) => `${p1(f.L + (i + 0.5) * bw)},${p1(Y(v))}`).join(" ")}" fill="none" stroke="${lc}" stroke-width="2"/>`;
      s += o.line.map((v, i) => `<circle cx="${p1(f.L + (i + 0.5) * bw)}" cy="${p1(Y(v))}" r="3.5" fill="${lc}" stroke="#fff" stroke-width="1.2"/>`).join("");
      [0, 50, 100].forEach((v) => { s += tx(f.R + 6, Y(v) + 4, v + "%", { a: "start", s: 11, t: 1 }); });
    }
    if (o.over) s += o.over(f, bw);
    return s + f.close;
  };

  // Horizontal bars drawn to one scale (a ladder of quantities). o: { rows:[{label, v (null: name only, no bar yet), c, text, thin, inner (figure inside the bar's end)} | null for a slot kept empty], max, H, L (label width), R (room for the values), over(g) } g: { x(v), y(i) (centre of slot i), L, R, W }
  V.hbars = (o) => {
    const W = 460, L = o.L || 96, R = o.R || 78, rh = 34, T = 10, n = o.rows.length, H = o.H || T + n * rh + 10, pw = W - L - R, g = { x: (v) => L + (v / o.max) * pw, y: (i) => T + i * rh + rh / 2, L, R: W - R, W };
    let s = "";
    o.rows.forEach((r, i) => {
      if (!r) return;
      const y = g.y(i);
      if (r.v === null) { s += tx(L - 8, y + 4.5, r.label, { a: "end", s: 12.5, t: 1 }); return; } // named, not yet drawn
      const w = Math.max(1.5, g.x(r.v) - L), h = r.thin ? 10 : 22;
      s += tx(L - 8, y + 4.5, r.label, { a: "end", s: 12.5, b: !r.thin, t: r.thin }) + `<rect x="${L}" y="${p1(y - h / 2)}" width="${p1(w)}" height="${h}" rx="${r.thin ? 2 : 3}" fill="${r.c || K.main}"/>`
        + (r.text ? (r.inner ? tx(L + w - 7, y + 4.5, r.text, { a: "end", s: 12.5, b: 1, c: "#fff" }) : tx(L + w + 6, y + 4.5, r.text, { a: "start", s: 12.5, b: !r.thin, t: r.thin })) : ""); // inner: the figure sits inside the bar's end, in white, leaving the space beyond for a label
    });
    s += ln(L, T, L, o.axisEnd || H - 8, K.soft, 1.2); // axisEnd: stop the axis at the last bar when a caption runs along the bottom
    if (o.over) s += o.over(g);
    return svg(W, H, o.label || "Bars to one scale", s);
  };

  // Dot plot of a short list of values on a number line. o: { vals, x0, x1, mean, median, devs, marks:[{x,label,c}], xticks, xf, r, over(f) }
  V.dots = (o) => {
    const mr = o.meanRow ? 18 : 0; // room under the axis for the mean's marker and label when an axis title is shown too
    const f = G.frame({ W: 460, H: (o.H || 190) + mr, L: 18, R: 18, T: 30, B: 40 + mr, x0: o.x0, x1: o.x1, y0: 0, y1: 1, yticks: [], xticks: o.xticks, xf: o.xf, xlab: o.xlab, label: o.label || "Dot plot of the data", wide: false });
    const r = o.r || 6.5, rw = rowsOf(o.vals.map((v) => f.x(v)), 2 * r + 1);
    let s = f.open + f.axes;
    const pos = o.vals.map((v, i) => [v, f.B - r - 3 - rw[i] * (2 * r + 1)]);
    if (o.devs && o.mean !== undefined) pos.forEach(([v, y]) => { if (Math.abs(f.x(v) - f.x(o.mean)) > 1) s += ln(f.x(v), y, f.x(o.mean), y, K.lim, 1.6, "3 3"); });
    pos.forEach(([v, y], i) => { s += `<circle cx="${p1(f.x(v))}" cy="${p1(y)}" r="${r}" fill="${(o.colors && o.colors[i]) || K.main}" stroke="#fff" stroke-width="1.3"/>`; });
    if (o.mean !== undefined && !o.noMean) s += `<path d="M${p1(f.x(o.mean))},${f.B + 1} l-5,7 h10 z" fill="${K.ink}"/>` + tx(f.x(o.mean), f.B + 31, o.meanLabel || "mean", { s: 11.5, b: 1 });
    if (o.median !== undefined) s += ln(f.x(o.median), f.T, f.x(o.median), f.B, K.bad, 1.8, "5 4") + tx(f.x(o.median), f.T - 6, o.medianLabel || "median", { c: K.bad, b: 1, s: 12 });
    (o.marks || []).forEach((m) => { s += ln(f.x(m.x), f.T, f.x(m.x), f.B, m.c || K.lim, 1.8, m.dash === false ? "" : "5 4") + tx(f.x(m.x), f.T - 6, m.label, { c: m.c || K.lim, b: 1, s: 12 }); });
    if (o.over) s += o.over(f);
    return s + f.close;
  };

  // Scatter with optional fitted line, means and residuals. o: { pts, x0, x1, y0, y1, line:[a,b], means, resid, hl, xlab, ylab, xf, yf, over(f) }
  V.scatter = (o) => {
    const f = G.frame({ W: 460, H: o.H || 250, L: 50, R: 16, T: o.T || 20, B: 44, x0: o.x0, x1: o.x1, y0: o.y0, y1: o.y1, xlab: o.xlab, ylab: o.ylab, xf: o.xf, yf: o.yf, label: o.label || "Scatter plot", wide: false });
    let s = f.open + f.axes;
    if (o.means) { const mx = G.st.mean(o.pts.map((p) => p[0])), my = G.st.mean(o.pts.map((p) => p[1])); s += ln(f.x(mx), f.T, f.x(mx), f.B, K.soft, 1.2, "4 4") + ln(f.L, f.y(my), f.R, f.y(my), K.soft, 1.2, "4 4"); }
    if (o.line) {
      const [a, b] = o.line;
      if (o.resid) o.pts.forEach(([x, y]) => { s += ln(f.x(x), f.y(y), f.x(x), f.y(a + b * x), K.lim, 1.8); });
      s += ln(f.x(o.x0), f.y(a + b * o.x0), f.x(o.x1), f.y(a + b * o.x1), K.bad, 2.4);
    }
    o.pts.forEach(([x, y], i) => { s += `<circle cx="${p1(f.x(x))}" cy="${p1(f.y(y))}" r="${o.hl === i ? 7 : 5.2}" fill="${o.hl === i ? K.bad : K.main}" stroke="#fff" stroke-width="1.4"/>`; });
    if (o.over) s += o.over(f);
    return s + f.close;
  };

  // One horizontal bar split into parts, drawn to scale. o: { parts:[{label, v, c, sub (a second line under the label)}], fmt, inner (false: no figure inside the bar), total, hi (indices kept at full strength), title }
  V.stack = (o) => {
    const W = 460, L = 14, R = W - 14, tot = o.total || o.parts.reduce((a, p) => a + p.v, 0), pal = [K.main, K.lim, K.bad, K.ok, K.soft, "var(--cx)"], two = o.parts.some((p) => p.sub);
    let x = L, s = "";
    o.parts.forEach((p, k) => {
      const w = Math.max(0, (p.v / tot) * (R - L)), c = p.c || pal[k % pal.length], dim = o.hi && !o.hi.includes(k);
      s += `<rect x="${p1(x)}" y="34" width="${p1(Math.max(0, w - 2))}" height="46" rx="3" fill="${c}"${dim ? ' opacity=".35"' : ""}/>`;
      if (w > 46 && o.inner !== false) s += tx(x + w / 2 - 1, 62, o.fmt ? o.fmt(p.v) : G.sig(p.v, 3), { c: "#fff", b: 1, s: 12.5 });
      // names under the bar, alternating between two rows so neighbours never collide; a label near an edge slides back inside
      const cx = x + w / 2 - 1, y = 100 + (k % 2) * (two ? 37 : 15), half = Math.max(p.label.length, (p.sub || "").length) * 3.1;
      const a = cx - half < 4 ? "start" : cx + half > W - 4 ? "end" : "middle", lx = a === "start" ? 4 : a === "end" ? W - 4 : cx;
      s += tx(lx, y, p.label, { s: 11.5, t: 1, a }) + (p.sub ? tx(lx, y + 14, p.sub, { s: 12, b: 1, a }) : "");
      x += w;
    });
    if (o.title) s += tx(L, 18, o.title, { a: "start", b: 1, s: 12.5 });
    return svg(W, o.H || (two ? 168 : 140), o.label || "Parts of a whole", s + (o.over ? o.over({ L, R, x: (v) => L + (v / tot) * (R - L) }) : ""));
  };

  // A row of boxes joined by arrows (a process, a yield funnel). o: { boxes:[{top, mid, bot, c}], hi }
  V.flow = (o) => {
    const n = o.boxes.length, W = 460, gap = 16, bw = (W - 20 - gap * (n - 1)) / n;
    const stack = n > 4 && o.boxes.some((b) => b.bot && b.bot.length > 9); // five boxes leave about 75 units across, too little for a long small line: it goes on two lines
    let s = "";
    o.boxes.forEach((b, i) => {
      const x = 10 + i * (bw + gap), on = !o.hi || o.hi.includes(i), c = b.c || K.main;
      s += `<rect x="${p1(x)}" y="14" width="${p1(bw)}" height="${b.bot ? (stack ? 112 : 96) : 78}" rx="6" fill="#fff" stroke="${on ? c : "var(--rule)"}" stroke-width="${on ? 2.2 : 1.4}"/>`;
      s += tx(x + bw / 2, 33, b.top, { b: 1, s: n > 4 ? 11 : 12 });
      if (b.mid !== undefined) s += tx(x + bw / 2, 65, b.mid, { b: 1, s: n > 4 ? 16 : 19, c: on ? c : K.soft });
      if (b.bot) {
        const sp = b.bot.indexOf(" "), z = { t: 1, s: n > 4 ? 10.5 : 11.5 };
        s += stack && sp > 0 ? tx(x + bw / 2, 88, b.bot.slice(0, sp), z) + tx(x + bw / 2, 102, b.bot.slice(sp + 1), z) : tx(x + bw / 2, stack ? 95 : 92, b.bot, z);
      }
      if (i < n - 1) s += arrow(x + bw + 2, 52, x + bw + gap - 1, K.soft, 1.6);
    });
    const dy = stack ? 16 : 0; // the taller boxes push everything under them down
    return svg(W, (o.H || 126) + dy, o.label || "Process steps", s + (o.over ? o.over({ bw, gap, dy }) : ""));
  };

  // A grid of squares with some marked (units with defects, items drawn). o: { n, cols, mark:[idx], c, label }
  V.grid = (o) => {
    const cols = o.cols || 10, rows = Math.ceil(o.n / cols), W = 460, cell = Math.min(36, (W - 20) / cols), mk = new Set(o.mark || []);
    let s = "";
    for (let i = 0; i < o.n; i++) {
      const x = 10 + (i % cols) * cell, y = 8 + Math.floor(i / cols) * cell, fl = o.fills && o.fills[i], on = mk.has(i) || !!fl;
      s += `<rect x="${p1(x + 1.5)}" y="${p1(y + 1.5)}" width="${p1(cell - 3)}" height="${p1(cell - 3)}" rx="3" fill="${fl || (on ? (o.c || K.bad) : "var(--rule-soft)")}"${on ? "" : ' stroke="var(--rule)"'}/>`;
      if (o.text && o.text[i]) s += tx(x + cell / 2, y + cell / 2 + 4, o.text[i], { s: Math.min(13, cell * 0.4), b: 1, c: on ? "#fff" : K.soft });
    }
    return svg(W, rows * cell + 16 + (o.note ? 22 : 0), o.label || "Grid of items", s + (o.note ? tx(W / 2, rows * cell + 28, o.note, { t: 1, s: 12 }) : ""));
  };

  // Two events as circles in a box (the box is everything that can happen).
  // o: { pa, pb, pab, hl: "a"|"b"|"ab"|"or"|"not"|"", apart (mutually exclusive: the circles do not touch), na, nb (names), fmt }
  V.venn = (o) => {
    const f = o.fmt || ((v) => G.sig(v, 3)), hl = [].concat(o.hl || []), ax = o.apart ? 140 : 190, bx = o.apart ? 320 : 270, na = o.na || "A", nb = o.nb || "B";
    const has = (k) => hl.includes(k) || (hl.includes("or") && ["a", "b", "ab"].includes(k)); // "or" lights both circles and the overlap
    const s = `<defs><clipPath id="trn-ca"><circle cx="${ax}" cy="104" r="68"/></clipPath></defs>
      <rect x="30" y="26" width="400" height="156" rx="8" fill="${hl.includes("not") ? K.main : "none"}" opacity="${hl.includes("not") ? 0.15 : 1}" stroke="var(--rule-strong)" stroke-width="1.4"/>
      <circle cx="${ax}" cy="104" r="68" fill="${K.main}" opacity="${has("a") ? 0.35 : 0.1}" stroke="${K.main}" stroke-width="2"/>
      <circle cx="${bx}" cy="104" r="68" fill="${K.lim}" opacity="${has("b") ? 0.35 : 0.1}" stroke="${K.lim}" stroke-width="2"/>
      ${o.apart ? "" : `<circle cx="${bx}" cy="104" r="68" clip-path="url(#trn-ca)" fill="${K.bad}" opacity="${hl.includes("ab") ? 0.6 : has("ab") ? 0.45 : 0.18}"/>`}
      ${tx(o.apart ? ax : 150, 108, o.pa - o.pab >= 0 ? f(o.pa - o.pab) : "", { b: 1, s: 14 })}${o.apart ? "" : tx(230, 108, f(o.pab), { b: 1, s: 14 })}${tx(o.apart ? bx : 312, 108, f(o.pb - o.pab), { b: 1, s: 14 })}
      ${tx(ax - (o.apart ? 0 : 36), 19, na, { b: 1, c: K.main, s: 13 })}${tx(bx + (o.apart ? 0 : 36), 19, nb, { b: 1, c: K.lim, s: 13 })}${tx(420, 41, "neither", { s: 10.5, t: 1, a: "end" })}${tx(420, 57, f(1 - (o.pa + o.pb - o.pab)), { s: 12.5, b: 1, t: 1, a: "end" })}`;
    return svg(460, 190, o.label || "Venn diagram of two events", s);
  };

  // Cards for units, each holding a square for every opportunity; marked squares are defects.
  // o: { u, o (opportunities per unit), mark: [cell numbers, unit × o + opportunity], ring (outline the units that have a defect), note }
  V.units = (o) => {
    const W = 460, per = o.u <= 20 ? 5 : 10, rows = Math.ceil(o.u / per), gap = 6, cw = (W - 20 - gap * (per - 1)) / per;
    const cols = o.o <= 3 ? o.o : Math.ceil(o.o / 2), rws = Math.ceil(o.o / cols), sq = Math.min(15, (cw - 10) / cols - 2), chh = rws * (sq + 2) + 8, mk = new Set(o.mark || []);
    let s = "";
    for (let i = 0; i < o.u; i++) {
      const x = 10 + (i % per) * (cw + gap), y = 8 + Math.floor(i / per) * (chh + gap);
      let has = false, sqs = "";
      for (let j = 0; j < o.o; j++) {
        const on = mk.has(i * o.o + j);
        has = has || on;
        sqs += `<rect x="${p1(x + 5 + (j % cols) * (sq + 2))}" y="${p1(y + 5 + Math.floor(j / cols) * (sq + 2))}" width="${p1(sq)}" height="${p1(sq)}" rx="2" fill="${on ? K.bad : "var(--rule)"}"/>`;
      }
      const ring = o.ring && has;
      s += `<rect x="${p1(x)}" y="${p1(y)}" width="${p1(cw)}" height="${p1(chh)}" rx="4" fill="#fff" stroke="${ring ? K.lim : "var(--rule-strong)"}" stroke-width="${ring ? 2.6 : 1.2}"/>${sqs}`;
    }
    const H = 8 + rows * (chh + gap) + (o.note ? 20 : 2);
    return svg(W, H, o.label || "Units, each with a square for every opportunity to go wrong", s + (o.note ? tx(W / 2, H - 5, o.note, { s: 12, t: 1 }) : ""));
  };

  // A two-stage probability tree. o: { stage1:[{l, p}], stage2:[[{l, p}], ...], hl:[i, j] (the path to highlight), fmt }
  V.tree2 = (o) => {
    const W = 460, rows = o.stage2.reduce((a, g) => a + g.length, 0), rh = 36, H = rows * rh + 20;
    let s = "", row = 0;
    const cx = 18, c1 = 190, c2 = 376;
    o.stage1.forEach((b, i) => {
      const n = o.stage2[i].length, y1 = 10 + (row + n / 2) * rh, on1 = !o.hl || o.hl[0] === i;
      s += ln(cx, H / 2, c1 - 6, y1, on1 ? K.ink : "var(--rule)", on1 ? 2 : 1.4) + tx((cx + c1) / 2 - 6, (H / 2 + y1) / 2 - 5, b.p, { s: 11.5, b: on1, t: !on1 });
      s += `<circle cx="${c1}" cy="${p1(y1)}" r="4.5" fill="${on1 ? K.ink : "var(--rule-strong)"}"/>` + tx(c1 - 8, y1 - 9, b.l, { s: 11.5, a: "end", b: on1, t: !on1 });
      o.stage2[i].forEach((k, j) => {
        const y2 = 10 + (row + j + 0.5) * rh, on = on1 && (!o.hl || o.hl[1] === j);
        s += ln(c1, y1, c2 - 6, y2, on ? K.bad : "var(--rule)", on ? 2.4 : 1.4) + tx((c1 + c2) / 2 + 4, (y1 + y2) / 2 - 4, k.p, { s: 11.5, b: on, c: on ? K.bad : K.soft });
        s += `<circle cx="${c2}" cy="${p1(y2)}" r="4.5" fill="${on ? K.bad : "var(--rule-strong)"}"/>` + tx(c2 + 10, y2 + 4, k.l, { a: "start", s: 11.5, b: on, t: !on });
      });
      row += n;
    });
    return svg(W, H, o.label || "Probability tree", s);
  };

  // A confidence interval (or any range) against a reference value. o: { lo, hi, est, ref, x0, x1, refLabel, estLabel, xf }
  // Box plot over a strip of the data. o: { vals, x0, x1, xticks, xf, xlab, colors[i], med, q1, q3 (each drawn once given), whisk:{lo,hi}, fence:{lo,hi}, iqr:true, out:[values], H, label }
  V.box = (o) => {
    const f = G.frame({ W: 460, H: o.H || 232, L: 18, R: 18, T: 30, B: 40, x0: o.x0, x1: o.x1, y0: 0, y1: 1, yticks: [], xticks: o.xticks, xf: o.xf, xlab: o.xlab, label: o.label || "Box plot of the data", wide: false });
    const r = 6, rw = rowsOf(o.vals.map((v) => f.x(v)), 2 * r + 1), top = f.T + 40, hb = 34, mid = top + hb / 2, ox = new Set(o.out || []), fm = o.xf || ((v) => String(v));
    let s = f.open + f.axes;
    (o.fence ? [["lower fence", o.fence.lo], ["upper fence", o.fence.hi]] : []).forEach(([t, v], i) => {
      const a = v < o.x0 + (o.x1 - o.x0) * 0.2 ? "start" : v > o.x1 - (o.x1 - o.x0) * 0.2 ? "end" : "middle";
      s += ln(f.x(v), f.T + 10, f.x(v), f.B, K.lim, 1.8, "5 4") + tx(f.x(v), f.T + 3, `${t} ${fm(v)}`, { c: K.lim, b: 1, s: 11.5, a: i ? (a === "start" ? "start" : "end") : (a === "end" ? "end" : "start") });
    });
    if (o.whisk && o.q1 !== undefined && o.q3 !== undefined) {
      s += ln(f.x(o.whisk.lo), mid, f.x(o.q1), mid, K.main, 2.2) + ln(f.x(o.q3), mid, f.x(o.whisk.hi), mid, K.main, 2.2)
        + ln(f.x(o.whisk.lo), mid - 8, f.x(o.whisk.lo), mid + 8, K.main, 2.2) + ln(f.x(o.whisk.hi), mid - 8, f.x(o.whisk.hi), mid + 8, K.main, 2.2);
    }
    if (o.q1 !== undefined && o.q3 !== undefined) s += `<rect x="${p1(f.x(o.q1))}" y="${top}" width="${p1(f.x(o.q3) - f.x(o.q1))}" height="${hb}" rx="3" fill="${K.main}" opacity=".22" stroke="${K.main}" stroke-width="2.2"/>`;
    else if (o.q1 !== undefined) s += ln(f.x(o.q1), top - 2, f.x(o.q1), top + hb + 2, K.main, 2.4);
    else if (o.q3 !== undefined) s += ln(f.x(o.q3), top - 2, f.x(o.q3), top + hb + 2, K.main, 2.4);
    if (o.med !== undefined) s += ln(f.x(o.med), top - 3, f.x(o.med), top + hb + 3, K.ink, 3.2);
    (o.out || []).forEach((v) => { if (o.fence) s += tx(f.x(v), mid + 6, "✱", { c: K.bad, b: 1, s: 17 }); });
    if (o.q1 !== undefined) s += tx(f.x(o.q1), top + hb + 17, `Q1 ${fm(o.q1)}`, { b: 1, s: 12, a: o.q3 !== undefined && f.x(o.q3) - f.x(o.q1) < 90 ? "end" : "middle" });
    if (o.q3 !== undefined) s += tx(f.x(o.q3), top + hb + 17, `Q3 ${fm(o.q3)}`, { b: 1, s: 12, a: o.q1 !== undefined && f.x(o.q3) - f.x(o.q1) < 90 ? "start" : "middle" });
    if (o.med !== undefined) s += tx(f.x(o.med), top + hb + 33, `median ${fm(o.med)}`, { b: 1, s: 12, c: K.ink });
    if (o.iqr && o.q1 !== undefined && o.q3 !== undefined) s += V.hspan(f, o.q1, o.q3, top - 12, `IQR ${fm(o.q3 - o.q1)}`, K.lim, 1.9);
    o.vals.forEach((v, i) => { const y = f.B - r - 3 - rw[i] * (2 * r + 1);
      s += `<circle cx="${p1(f.x(v))}" cy="${p1(y)}" r="${r}" fill="${ox.has(v) && o.fence ? K.bad : (o.colors && o.colors[i]) || K.main}" stroke="#fff" stroke-width="1.3"/>`; });
    if (o.over) s += o.over(f, { top, hb, mid });
    return s + f.close;
  };
  V.interval = (o) => {
    const f = G.frame({ W: 460, H: o.H || 118, L: 20, R: 20, T: 34, B: 34, x0: o.x0, x1: o.x1, y0: 0, y1: 1, yticks: [], xf: o.xf, xticks: o.xticks, xlab: o.xlab, label: o.label || "Interval on a number line", wide: false });
    const y = (f.T + f.B) / 2 - 2;
    let s = f.open + f.axes;
    if (o.ref !== undefined) s += ln(f.x(o.ref), f.T - 4, f.x(o.ref), f.B, K.lim, 1.8, "5 4") + tx(f.x(o.ref), f.T - 10, o.refLabel || "reference", { c: K.lim, b: 1, s: 12 });
    s += `<rect x="${p1(f.x(o.lo))}" y="${p1(y - 7)}" width="${p1(f.x(o.hi) - f.x(o.lo))}" height="14" rx="7" fill="${K.main}" opacity=".3" stroke="${K.main}" stroke-width="2"/>`;
    s += ln(f.x(o.lo), y - 11, f.x(o.lo), y + 11, K.main, 2.4) + ln(f.x(o.hi), y - 11, f.x(o.hi), y + 11, K.main, 2.4);
    if (o.est !== undefined) s += `<circle cx="${p1(f.x(o.est))}" cy="${p1(y)}" r="5" fill="${K.ink}"/>`;
    if (o.over) s += o.over(f, y);
    return s + f.close;
  };

  // Square plot for a two-factor experiment: the response at each corner. o: { a:[lo,hi], b:[lo,hi], y:{"--":v,"+-":v,"-+":v,"++":v}, hl:[keys], fa, fb }
  V.square = (o) => {
    const x0 = 120, x1 = 340, yT = 30, yB = 150, pos = { "--": [x0, yB], "+-": [x1, yB], "-+": [x0, yT], "++": [x1, yT] };
    let s = `<rect x="${x0}" y="${yT}" width="${x1 - x0}" height="${yB - yT}" fill="none" stroke="var(--rule-strong)" stroke-width="2"/>`;
    Object.entries(pos).forEach(([k, [x, y]]) => {
      const on = !o.hl || o.hl.includes(k), v = o.y[k];
      s += `<circle cx="${x}" cy="${y}" r="22" fill="#fff" stroke="${on ? K.main : "var(--rule)"}" stroke-width="${on ? 2.6 : 1.6}"/>` + tx(x, y + 5, v === undefined ? "" : o.fmt ? o.fmt(v) : G.sig(v, 4), { b: on, s: 14, t: !on });
    });
    s += tx((x0 + x1) / 2, 186, `${o.fa || "A"}: ${o.a[0]} → ${o.a[1]}`, { b: 1, s: 12.5 }) + `<text transform="translate(60 ${(yT + yB) / 2}) rotate(-90)" text-anchor="middle" font-size="12.5" font-weight="700">${o.fb || "B"}: ${o.b[0]} → ${o.b[1]}</text>`;
    s += tx(x0, 176, "low", { t: 1, s: 11 }) + tx(x1, 176, "high", { t: 1, s: 11 });
    return svg(460, 196, o.label || "Square plot of the four runs", s + (o.over ? o.over() : ""));
  };

  // Two lines across two settings (interaction plot). o: { x:["low","high"], lines:[{label, y:[v1, v2], c}], ylab, xlab }
  V.lines = (o) => {
    const all = o.lines.flatMap((l) => l.y), lo = Math.min(...all), hi = Math.max(...all), pad = (hi - lo) * 0.25 || 1;
    const f = G.frame({ W: 460, H: o.H || 230, L: 50, R: 90, T: 24, B: 40, x0: 0, x1: 1, y0: lo - pad, y1: hi + pad, xticks: [], xlab: o.xlab, ylab: o.ylab, label: o.label || "Interaction plot", wide: false });
    const X = [f.x(0.12), f.x(0.88)];
    let s = f.open + f.axes + tx(X[0], f.B + 15, o.x[0], { t: 1 }) + tx(X[1], f.B + 15, o.x[1], { t: 1 });
    o.lines.forEach((l, i) => {
      const c = l.c || (i ? K.lim : K.main);
      s += ln(X[0], f.y(l.y[0]), X[1], f.y(l.y[1]), c, 2.6) + `<circle cx="${p1(X[0])}" cy="${p1(f.y(l.y[0]))}" r="5" fill="${c}"/><circle cx="${p1(X[1])}" cy="${p1(f.y(l.y[1]))}" r="5" fill="${c}"/>` + tx(X[1] + 10, f.y(l.y[1]) + 4, l.label, { a: "start", c, b: 1, s: 12 });
    });
    return s + f.close;
  };

  // A table drawn as the picture. o: { head, rows, hi:[[r,c]] (amber), hi2:[[r,c]] (green: a second kind of cell, e.g. the denominator), cap (legend line under the table), cls }
  V.table = (o) => {
    const key = (l) => new Set((l || []).map((p) => p.join(","))), hi = key(o.hi), hi2 = key(o.hi2);
    return `<div class="tbl-wrap"><table class="tbl trn-tbl${o.cls ? " " + o.cls : ""}"><thead><tr>${o.head.map((h, j) => `<th scope="col"${j ? ' class="num"' : ""}>${h}</th>`).join("")}</tr></thead><tbody>${o.rows.map((r, i) => `<tr>${r.map((c, j) => `<${j === 0 ? 'th scope="row"' : "td"} class="${j ? "num" : ""}${hi.has(i + "," + j) ? " on" : ""}${hi2.has(i + "," + j) ? " on2" : ""}">${c}</${j === 0 ? "th" : "td"}>`).join("")}</tr>`).join("")}</tbody></table></div>${o.cap ? `<p class="trn-cap">${o.cap}</p>` : ""}`;
  };
  V.ctrl = (o) => G.ctrlSVG(o);

  /* =====================================================================
     The card: one skill, as a worked example you step through and as problems with new numbers
     ===================================================================== */
  T.add = (def) => {
    T.fam[def.id] = def;
    G.W["tr-" + def.id] = (el, opts) => card(el, def, opts || {});
  };
  // One problem built from a seed. The build script and the tests use the same call.
  T.make = (id, seed) => { const d = T.fam[id]; return d.solve(d.gen(T.R(seed))); };
  T.example = (id) => { const d = T.fam[id]; return d.solve(d.ex); };

  // On a narrow screen the whole 460-unit picture shrinks, and its smallest labels with it. Grow the labels so the smallest stays near 10.5 px,
  // then give the growth back, a little at a time, to any label that no longer fits: wider than the picture, over another label, or against the outline of the box or circle it sits in.
  // At full size every picture was already laid out clear of all three, so a label never ends up smaller than its drawn size.
  const DESC = /[gjpqy,;()]/;
  const fitOne = (svg) => {
    const w = svg.getBoundingClientRect().width, k = w > 0 ? Math.min(1.35, Math.max(1, 10.5 / (11 * (w / 460)))) : 1;
    const W = svg.viewBox.baseVal.width, texts = [...svg.querySelectorAll("text")], at = new Map(), f0 = new Map();
    const size = (t, s) => { const f = parseFloat(t.getAttribute("font-size")); if (s > 1.02 && f > 0) t.style.fontSize = (f * s).toFixed(1) + "px"; else t.style.removeProperty("font-size"); };
    const slide = (t, s) => { // a label near an edge would be cut off once it grows: slide it back inside
      if (t.hasAttribute("transform") || !t.hasAttribute("x")) return;
      if (!t.dataset.x0) t.dataset.x0 = t.getAttribute("x");
      t.setAttribute("x", t.dataset.x0);
      if (s <= 1.02) return;
      const b = t.getBBox(), dx = b.x < 2 ? 2 - b.x : b.x + b.width > W - 2 ? W - 2 - (b.x + b.width) : 0;
      if (dx) t.setAttribute("x", (parseFloat(t.dataset.x0) + dx).toFixed(1));
    };
    texts.forEach((t) => { at.set(t, k); f0.set(t, parseFloat(t.getAttribute("font-size"))); size(t, k); });
    texts.forEach((t) => slide(t, k));
    if (k <= 1.02) return;
    // the labels that can be checked: upright, in plain coordinates, with a baseline and a size
    const live = texts.filter((t) => f0.get(t) > 0 && !t.closest("[transform]") && t.textContent.trim() && isFinite(parseFloat(t.getAttribute("y"))) && (!t.hasAttribute("dy") || isFinite(parseFloat(t.getAttribute("dy")))));
    const base = (t) => { const a = t.getAttribute("dy"), v = parseFloat(a || 0); return parseFloat(t.getAttribute("y")) + (/em\s*$/.test(a || "") ? v * f0.get(t) * at.get(t) : v); }; // baseline height, with any dy
    const num = (e, a) => +(e.getAttribute(a) || 0), fine = (e) => !e.closest("[transform]");
    const shapes = [...svg.querySelectorAll("rect")].filter(fine).map((e) => ({ x: num(e, "x"), y: num(e, "y"), w: num(e, "width"), h: num(e, "height") })).filter((r) => r.w > 20 && r.h > 16 && r.w <= 240 && r.h <= 120).map((r) => ({ ...r, area: r.w * r.h }))
      .concat([...svg.querySelectorAll("circle")].filter(fine).map((e) => ({ x: num(e, "cx"), y: num(e, "cy"), r: num(e, "r") })).filter((c) => c.r >= 8 && c.r <= 40).map((c) => ({ ...c, c: 1, area: Math.PI * c.r * c.r })));
    const room = (t, b) => { // free width between a label and the outline of the smallest box or circle around it (negative: it runs over the outline)
      const cx = b.x + b.width / 2, cy = b.y + b.height / 2;
      let own = null;
      for (const s of shapes) if ((s.c ? Math.hypot(cx - s.x, cy - s.y) < s.r : cx > s.x && cx < s.x + s.w && cy > s.y && cy < s.y + s.h) && (!own || s.area < own.area)) own = s;
      if (!own) return Infinity;
      if (!own.c) return Math.min(b.x - own.x, own.x + own.w - (b.x + b.width));
      const f = f0.get(t) * at.get(t), gy = base(t), off = Math.max(Math.abs(gy - 0.72 * f - own.y), Math.abs(gy - own.y));
      return Math.sqrt(Math.max(0, own.r * own.r - off * off)) - b.width / 2;
    };
    for (let round = 0; round < 10; round++) {
      const ink = live.map((t) => {
        const b = t.getBBox(), f = f0.get(t) * (at.get(t) > 1.02 ? at.get(t) : 1), y = base(t);
        return { t, b, x0: b.x, x1: b.x + b.width, y0: y - 0.74 * f, y1: y + (DESC.test(t.textContent) ? 0.22 : 0) * f };
      }).filter((a) => a.b.width > 0);
      const hit = new Set();
      ink.forEach((a, i) => {
        if (a.b.width > W - 4 || room(a.t, a.b) < 2) hit.add(a.t);
        for (let j = i + 1; j < ink.length; j++) {
          const c = ink[j], ix = Math.min(a.x1, c.x1) - Math.max(a.x0, c.x0), iy = Math.min(a.y1, c.y1) - Math.max(a.y0, c.y0);
          if (ix <= 1 || iy <= 0.5) continue;
          const same = iy > 0.6 * Math.min(a.y1 - a.y0, c.y1 - c.y0); // mostly on one line: side by side
          if (same ? ix > 1.5 : (ix * iy) / Math.min((a.x1 - a.x0) * (a.y1 - a.y0), (c.x1 - c.x0) * (c.y1 - c.y0)) >= 0.08) { hit.add(a.t); hit.add(c.t); }
        }
      });
      const go = [...hit].filter((t) => at.get(t) > 1);
      if (!go.length) break;
      go.forEach((t) => { const s = Math.max(1, +(at.get(t) - 0.05).toFixed(2)); at.set(t, s); size(t, s); slide(t, s); });
    }
  };
  T.fit = (host) => { if (host) host.querySelectorAll("svg.viz").forEach(fitOne); }; // a picture can hold several charts, each scaled on its own
  let fitTimer = 0;
  addEventListener("resize", () => { clearTimeout(fitTimer); fitTimer = setTimeout(() => document.querySelectorAll(".trn-vis").forEach(T.fit), 150); });

  const dpOf = (P) => (P.dp === undefined ? 2 : P.dp);
  const ansText = (P) => (P.choices ? P.choices[P.ans] : `${T.n(P.ans, dpOf(P))}${P.unit ? " " + P.unit : ""}`);
  // Answers within the last printed digit (or half a percent) count as right, so a table lookup or rounding along the way still passes.
  const tolOf = (P) => (P.tol !== undefined ? P.tol : Math.max(1.5 * Math.pow(10, -dpOf(P)), 0.005 * Math.abs(P.ans)));
  T.tolOf = tolOf;
  const DOT = (r) => `<span class="trn-dot ${r ? "r" : "w"}"></span>`;
  T.dots = (last) => `<span class="trn-dots" role="img" aria-label="${last.length ? "Last " + last.length + ": " + last.map((x) => (x ? "right" : "missed")).join(", ") : "No tries yet"}">${last.map(DOT).join("")}</span>`;

  function card(el, def, opts) {
    el.setAttribute("data-nomem", ""); // the trainer keeps its own record (Store.learn.drill), not a replay of clicks
    el.classList.add("trn");
    el.style.setProperty("--cc", `var(--c${def.ch})`);
    el.style.setProperty("--cc-l", `var(--c${def.ch}-l)`);
    el.innerHTML = `<h4><span>${def.title}</span><span class="soft small">Chapter ${def.ch}${def.pg ? " · " + def.pg : ""}</span></h4>
      ${def.skill ? `<p class="hint">${def.skill}</p>` : ""}
      <div class="row trn-top">
        <div class="seg" role="group" aria-label="Mode"><button type="button" data-m="ex">Watch it solved</button><button type="button" data-m="go">Your turn</button></div>
        <span class="trn-rec small soft" data-rec></span>
      </div>
      <div class="trn-story" data-story></div>
      <div class="trn-vis" data-vis></div>
      <ol class="trn-steps" data-steps aria-live="polite"></ol>
      <div class="trn-ctl" data-ctl></div>
      <div data-res></div>`;
    const q = (s) => $(s, el);
    let mode = opts.start === "go" ? "go" : "ex", P, k = 0, res = null, pick = null, fb = "";

    const fresh = () => {
      const seed = (Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0;
      P = def.solve(def.gen(T.R(seed)));
      k = 0; res = null; pick = null; fb = "";
    };
    const example = () => { P = def.solve(def.ex); k = 0; res = null; pick = null; fb = ""; };
    const rec = () => {
      const r = Store.learn.drillStats()[def.id];
      q("[data-rec]").innerHTML = r ? `Your record: ${r.ok} of ${r.n} right ${T.dots(r.last)}` : "";
    };

    function result() {
      const html = G.ro(P.ask, ansText(P), P.note || "", true).replace('class="ro key"', 'class="ro key trn-final"')
        + (P.trap ? G.trap(`<p>${P.trap}</p>`) : "")
        + (def.pg || def.tab ? G.tab(`<p>${def.pg ? `Find it in the handbook, ${def.pg}. ` : ""}${def.tab || ""}</p>`) : "");
      return html;
    }

    // Statements that share a line (two non-breaking spaces apart) wrap as whole statements, never in the middle of an expression.
    const stmts = (h) => h.split("<br>").map((l) => { const a = l.split("&nbsp;&nbsp;"); return a.length > 1 ? a.map((x) => `<span class="trn-st">${x}</span>`).join("") : l; }).join("<br>");
    function paint(focus) {
      const n = P.steps.length, go = mode === "go";
      $$("[data-m]", el).forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.m === mode)));
      q("[data-story]").innerHTML = `${/^\s*</.test(P.story) ? P.story : `<p>${P.story}</p>`}<p class="trn-ask"><b>Find ${P.ask}.</b>${P.hint ? ` <span class="soft">${P.hint}</span>` : ""}</p>`;
      q("[data-vis]").innerHTML = P.draw(k);
      T.fit(q("[data-vis]"));
      q("[data-steps]").innerHTML = P.steps.slice(0, k).map((s, i) => `<li${i === k - 1 && k < n ? ' class="new"' : ""}><p>${s[0]}</p>${s[1] ? `<p class="formula trn-calc">${stmts(s[1])}</p>` : ""}${s[2] ? `<div class="trn-blk">${s[2]}</div>` : ""}</li>`).join("");
      const c = q("[data-ctl]");
      let showResult = false;
      if (!go) {
        showResult = k >= n;
        c.innerHTML = `<div class="row">
          <button type="button" class="btn sm" data-a="back" ${k === 0 ? "disabled" : ""}>◀ Back</button>
          <button type="button" class="btn primary" data-a="next" ${k >= n ? "disabled" : ""}>${k === 0 ? "Step 1" : k >= n ? "Solved" : "Step " + (k + 1)} ${k >= n ? "" : "▶"}</button>
          <button type="button" class="btn sm" data-a="all" ${k >= n ? "disabled" : ""}>Show all</button>
          <button type="button" class="btn sm quiet" data-a="restart" ${k === 0 ? "disabled" : ""}>Restart</button>
          <span class="soft small">${k} of ${n} steps</span></div>`;
      } else if (!res) {
        const input = P.choices
          ? `<div class="trn-choices" role="radiogroup" aria-label="${G.esc(P.ask)}">${P.choices.map((o, i) => `<button type="button" class="chip" role="radio" aria-checked="${pick === i}" data-c="${i}">${o}</button>`).join("")}</div>`
          : `<label class="field trn-in"><span>Your answer for ${P.ask}</span><span class="row" style="gap:.4rem;flex-wrap:nowrap"><input type="number" step="any" inputmode="decimal" data-ans autocomplete="off" aria-label="Your answer: ${G.esc(P.ask)}"><span class="soft">${P.unit || ""}</span></span></label>`;
        c.innerHTML = `${input}
          <div class="row" style="margin-top:.7rem">
            <button type="button" class="btn primary" data-a="check">Check my answer</button>
            <button type="button" class="btn sm" data-a="hint" ${k >= n ? "disabled" : ""}>${k ? "Another hint" : "Hint: show step 1"}</button>
            <button type="button" class="btn sm quiet" data-a="new">New numbers</button>
          </div><p class="feedback ${fb ? "bad" : ""}" data-fb aria-live="polite">${fb}</p>`;
        const inp = $("[data-ans]", c);
        if (inp) inp.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); act("check"); } });
      } else {
        showResult = true;
        c.innerHTML = `<p class="feedback ${res === "ok" ? "good" : "bad"}" role="status">${fb}</p>
          <div class="row">${opts.next ? '<button type="button" class="btn primary" data-a="nextp">Next problem ▶</button><button type="button" class="btn sm" data-a="new">New numbers, same skill</button>' : '<button type="button" class="btn primary" data-a="new">New numbers</button>'}
          <button type="button" class="btn sm quiet" data-a="again">Try this one again</button></div>`;
      }
      q("[data-res]").innerHTML = showResult ? result() : "";
      const f = focus === "ans" ? ($("[data-ans]", c) || $("[data-c]", c)) : focus === "primary" ? ($(".btn.primary:not([disabled])", c) || $("[data-a]:not([disabled])", c)) : null;
      if (f) f.focus({ preventScroll: true });
    }

    function act(a) {
      const n = P.steps.length;
      if (a === "next" || a === "hint") k = Math.min(n, k + 1);
      else if (a === "back") k = Math.max(0, k - 1);
      else if (a === "all") k = n;
      else if (a === "restart") k = 0;
      else if (a === "new") fresh();
      else if (a === "nextp") { opts.next(); return; }
      else if (a === "again") { k = 0; res = null; pick = null; fb = ""; }
      else if (a === "check") {
        let v, ok;
        if (P.choices) {
          if (pick === null) { fb = "Choose an answer first."; paint(); return; }
          ok = pick === P.ans;
          v = pick;
        } else {
          const inp = q("[data-ans]");
          v = parseFloat(String(inp.value).replace(/,/g, "").replace(/[−–]/g, "-"));
          if (!isFinite(v)) { fb = "Type your answer as a number first."; paint("ans"); return; }
          ok = Math.abs(v - P.ans) <= tolOf(P);
        }
        if (!P.counted) { P.counted = true; Store.learn.drill(def.id, ok); rec(); if (opts.onAnswer) opts.onAnswer(ok); }
        res = ok ? "ok" : "no"; k = n;
        if (ok) fb = `Right: ${P.ask} = ${ansText(P)}. Check the steps against how you got there.`;
        else if (P.choices) fb = `Not quite. The answer is “${P.choices[P.ans]}”. The steps below show why.`;
        else {
          const close = Math.abs(v - P.ans) <= Math.max(0.05 * Math.abs(P.ans), 3 * tolOf(P));
          fb = `${close ? "Close, but outside the tolerance (check your rounding or table lookup)." : "Not quite."} You typed ${G.sig(v, 6)}; the answer is ${ansText(P)}. Find the step where yours differs.`;
        }
        paint("primary");
        return;
      }
      paint(a === "new" || a === "again" ? "ans" : "primary");
    }

    el.addEventListener("click", (e) => {
      const m = e.target.closest("[data-m]");
      if (m && el.contains(m)) {
        if (m.dataset.m === mode) return;
        mode = m.dataset.m;
        if (mode === "go") fresh(); else example();
        paint(mode === "go" ? "ans" : "primary");
        return;
      }
      const c = e.target.closest("[data-c]");
      if (c && el.contains(c)) { pick = +c.dataset.c; $$("[data-c]", el).forEach((b) => b.setAttribute("aria-checked", String(+b.dataset.c === pick))); return; }
      const b = e.target.closest("[data-a]");
      if (b && el.contains(b) && !b.disabled) act(b.dataset.a);
    });
    if (mode === "go") fresh(); else example();
    rec();
    paint();
  }

  /* =====================================================================
     The Trainer page (#/trainer): every skill, your record on each, mixed practice
     ===================================================================== */
  const PHASES = [["Organization", "--ph-org", 1, 3], ["Define", "--ph-define", 4, 9], ["Measure", "--ph-measure", 10, 15], ["Analyze", "--ph-analyze", 16, 18], ["Improve", "--ph-improve", 19, 21], ["Control", "--ph-control", 22, 24]];
  const status = (r) => (!r ? "new" : r.last.length >= 3 && r.last.slice(-3).every((x) => x === 1) ? "solid" : "shaky");
  const STATUS = { new: "New", shaky: "Keep going", solid: "Solid" };
  const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;

  function summary() {
    const ids = Object.keys(G.index.skills), st = Store.learn.drillStats();
    const tried = ids.filter((i) => st[i]).length, solid = ids.filter((i) => status(st[i]) === "solid").length;
    return `<b>${tried}</b> of ${plural(ids.length, "skill")} tried · <b>${solid}</b> solid · <b>${Store.learn.drillCount().toLocaleString("en-US")}</b> ${Store.learn.drillCount() === 1 ? "problem" : "problems"} answered`;
  }
  function tile(id, st) {
    const m = G.index.skills[id], r = st[id], s = status(r);
    return `<button type="button" class="trn-tile st-${s}" data-skill="${id}" style="--tc: var(--c${m.ch})">
      <span class="trn-tt">${m.t}</span>
      <span class="trn-tm">Chapter ${m.ch}</span>
      <span class="trn-ts"><span class="trn-badge">${STATUS[s]}</span>${r ? T.dots(r.last) : ""}</span></button>`;
  }
  T.pageHtml = () => {
    const sk = G.index.skills, st = Store.learn.drillStats(), chs = [...new Set(Object.values(sk).map((m) => m.ch))].sort((a, b) => a - b);
    return `<h1>Trainer</h1>
      <p class="lede">Every calculation in the handbook, drawn and solved one step at a time. Watch a worked example, then try one with new numbers. Each answer is saved with your progress, so the skills you miss come back first.</p>
      <p class="trn-sum" data-trn-sum>${summary()}</p>
      <div class="row noprint">
        <button type="button" class="btn primary" data-trn-mix>Mixed practice, weakest first</button>
        <label class="field" style="display:inline-grid;grid-auto-flow:column;align-items:center;gap:.5rem"><span>from</span><select data-trn-ch aria-label="Chapters to practise"><option value="">all chapters</option>${chs.map((c) => `<option value="${c}">Chapter ${c}</option>`).join("")}</select></label>
      </div>
      <div id="trn-run" class="trn-run" tabindex="-1" aria-live="polite"></div>
      ${PHASES.map(([name, col, a, b]) => {
        const ids = Object.keys(sk).filter((i) => sk[i].ch >= a && sk[i].ch <= b).sort((x, y) => sk[x].ch - sk[y].ch || sk[x].t.localeCompare(sk[y].t));
        return ids.length ? `<h3 class="phase-h" style="--tc: var(${col})">${name} · Chapters ${a}–${b}</h3><div class="trn-tiles" data-trn-tiles>${ids.map((i) => tile(i, st)).join("")}</div>` : "";
      }).join("")}
      <p class="foot">Pictures and numbers are computed, not typed in: a problem's answer comes from the same code that draws its steps. Your record is saved with the rest of your progress.</p>`;
  };

  const weakness = (r) => { const l = r ? r.last : []; return 1 - (l.reduce((a, x) => a + x, 0) + 1) / (l.length + 2); };
  function pickWeak(chap, not) {
    const st = Store.learn.drillStats(), sk = G.index.skills;
    const ids = Object.keys(sk).filter((i) => (!chap || sk[i].ch === +chap) && i !== not);
    if (!ids.length) return not;
    ids.sort((a, b) => weakness(st[b]) - weakness(st[a]));
    const top = ids.slice(0, 5);
    return top[Math.floor(Math.random() * top.length)];
  }
  T.pageMount = (sheet) => {
    const host = $("#trn-run", sheet);
    const refresh = () => T.refresh(sheet);
    async function open(id, start, mix) {
      host.innerHTML = '<p class="loading" role="status">Loading…</p>';
      try { await G.loadScripts([G.index.skills[id].f]); } catch (e) { host.innerHTML = '<p class="feedback bad">Couldn’t load this skill. Check your connection and try again.</p>'; return; }
      host.innerHTML = `<div class="row trn-runbar"><button type="button" class="btn sm" data-trn-close>← All skills</button>${mix ? '<span class="soft small">Mixed practice: your weakest skills come first</span>' : ""}</div><div class="bench"></div>`;
      const chap = $("[data-trn-ch]", sheet).value;
      G.W["tr-" + id]($(".bench", host), { start, onAnswer: refresh, next: mix ? () => open(pickWeak(chap, id), "go", true) : null });
      host.scrollIntoView({ block: "start", behavior: "auto" });
      host.focus({ preventScroll: true });
    }
    sheet.addEventListener("click", (e) => {
      const t = e.target.closest("[data-skill]");
      if (t) { open(t.dataset.skill, "ex", false); return; }
      if (e.target.closest("[data-trn-mix]")) { open(pickWeak($("[data-trn-ch]", sheet).value, ""), "go", true); return; }
      if (e.target.closest("[data-trn-close]")) { host.innerHTML = ""; }
    });
  };
  // Progress changed (a problem answered, or another laptop synced): redraw the tiles and the totals.
  T.refresh = (sheet) => {
    const s = $("[data-trn-sum]", sheet);
    if (!s) return;
    s.innerHTML = summary();
    const st = Store.learn.drillStats();
    $$("[data-skill]", sheet).forEach((b) => { const n = document.createElement("div"); n.innerHTML = tile(b.dataset.skill, st); b.replaceWith(n.firstElementChild); });
  };
})();
