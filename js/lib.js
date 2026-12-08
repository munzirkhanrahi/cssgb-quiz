/* Shared helpers for the interactive tools: seeded random numbers, the chart frame, the
   classify-each-item game, the yes/no decision tree, and the control chart drawing and constants.
   Every widget script leans on some of these, so they live here once, in a small file, instead of
   inside the biggest widget script (which would drag whole chapters' tools along to every page). */
(function () {
  "use strict";
  const { $, $$, esc } = G;

  const rng = (seed) => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const gauss = (r) => { let u = 0, v = 0; while (u === 0) u = r(); while (v === 0) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  G.rng = rng; G.gauss = gauss;
  const nice = (lo, hi, n = 5) => {
    if (hi <= lo) hi = lo + 1;
    const span = hi - lo, step0 = span / n, mag = Math.pow(10, Math.floor(Math.log10(step0))), r = step0 / mag;
    const step = (r >= 5 ? 10 : r >= 2 ? 5 : r >= 1 ? 2 : 1) * mag, t = [];
    for (let v = Math.ceil(lo / step) * step; v <= hi + step * 1e-9; v += step) t.push(+v.toPrecision(12));
    return t;
  };
  // Shared plot frame: returns scale functions and the axis markup
  G.frame = (o) => {
    const W = o.W || 640, H = o.H || 260, L = o.L || 52, R = W - (o.R || 18), T = o.T || 14, B = H - (o.B || 40);
    const x = (v) => L + ((v - o.x0) / (o.x1 - o.x0)) * (R - L), y = (v) => B - ((v - o.y0) / (o.y1 - o.y0)) * (B - T);
    const xt = o.xticks || nice(o.x0, o.x1, 6), yt = o.yticks || nice(o.y0, o.y1, 4);
    const xf = o.xf || ((v) => G.sig(v, 4)), yf = o.yf || ((v) => G.sig(v, 4));
    const axes = `${yt.map((v) => `<line x1="${L}" x2="${R}" y1="${y(v)}" y2="${y(v)}" stroke="var(--rule-soft)"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end" font-size="11" class="t-soft">${yf(v)}</text>`).join("")}
      <line x1="${L}" x2="${R}" y1="${B}" y2="${B}" stroke="var(--ink-soft)"/>
      ${xt.map((v) => `<text x="${x(v)}" y="${B + 15}" text-anchor="middle" font-size="11" class="t-soft">${xf(v)}</text>`).join("")}
      ${o.xlab ? `<text x="${(L + R) / 2}" y="${H - 6}" text-anchor="middle" font-size="12" class="t-soft">${o.xlab}</text>` : ""}
      ${o.ylab ? `<text x="${L}" y="${T - 2}" font-size="11.5" class="t-soft" dy="-1">${o.ylab}</text>` : ""}`;
    const wide = o.wide !== false;
    return { W, H, L, R, T, B, x, y, axes, open: `${wide ? '<div class="vizscroll">' : ""}<svg class="viz${wide ? " wide" : ""}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.label || "chart")}">`, close: wide ? "</svg></div>" : "</svg>" };
  };
  G.nice = nice;


  /* ---------- Shared: classify-each-item game ---------- */
  // cfg: {title, hint, cats:[..], items:[{t, a (index or [indices]), why}], select:bool}
  G.classifier = (el, cfg) => {
    const done = new Array(cfg.items.length).fill(null);
    const ok = (it, j) => (Array.isArray(it.a) ? it.a.includes(j) : it.a === j);
    function draw() {
      el.innerHTML = `<h4><span>${cfg.title}</span><span class="soft small" data-score></span></h4>
        ${cfg.hint ? `<p class="hint">${cfg.hint}</p>` : ""}
        <div class="sort-list">${cfg.items.map((it, i) => `
          <div class="sort-item" data-i="${i}">
            <p>${it.t}</p>
            ${cfg.select
              ? `<select aria-label="Your answer for item ${i + 1}"><option value="">Choose…</option>${cfg.cats.map((c, j) => `<option value="${j}">${c}</option>`).join("")}</select>`
              : `<div class="chips" role="group" aria-label="Choose a category">${cfg.cats.map((c, j) => `<button type="button" class="chip" data-j="${j}">${c}</button>`).join("")}</div>`}
            <p class="why" hidden></p>
          </div>`).join("")}</div>
        <div class="row" style="margin-top:.8rem"><button type="button" class="btn sm" data-reset>Reset</button></div>`;
      $$(".sort-item", el).forEach((box) => {
        const i = +box.dataset.i, it = cfg.items[i];
        const answer = (j) => {
          if (done[i] !== null) return;
          done[i] = ok(it, j);
          box.classList.add(done[i] ? "ok" : "no");
          $$(".chip", box).forEach((c) => { const cj = +c.dataset.j; if (ok(it, cj)) c.classList.add("right"); else if (cj === j) c.classList.add("wrong"); c.disabled = true; });
          const sel = $("select", box); if (sel) sel.disabled = true;
          const right = Array.isArray(it.a) ? it.a.map((k) => cfg.cats[k]).join(" or ") : cfg.cats[it.a];
          const w = $(".why", box); w.hidden = false;
          w.innerHTML = `<b style="color:${done[i] ? "var(--belt-deep)" : "var(--ooc)"}">${done[i] ? "Right" : "Not quite"} — ${right}.</b> ${it.why || ""}`;
          score();
        };
        $$(".chip", box).forEach((c) => c.addEventListener("click", () => answer(+c.dataset.j)));
        const sel = $("select", box); if (sel) sel.addEventListener("change", () => sel.value !== "" && answer(+sel.value));
      });
      $("[data-reset]", el).addEventListener("click", () => { done.fill(null); draw(); });
      score();
    }
    function score() {
      const n = done.filter((d) => d !== null).length, r = done.filter((d) => d === true).length;
      $("[data-score]", el).textContent = n ? `${r} of ${n} right` : `${cfg.items.length} items`;
    }
    draw();
  };


  /* ---------- shared: control chart constants (AIAG / ASTM values) ---------- */
  const K = {
    2: { A2: 1.880, A3: 2.659, d2: 1.128, D3: 0, D4: 3.267, B3: 0, B4: 3.267, Am: 1.880 },
    3: { A2: 1.023, A3: 1.954, d2: 1.693, D3: 0, D4: 2.574, B3: 0, B4: 2.568, Am: 1.187 },
    4: { A2: 0.729, A3: 1.628, d2: 2.059, D3: 0, D4: 2.282, B3: 0, B4: 2.266, Am: 0.796 },
    5: { A2: 0.577, A3: 1.427, d2: 2.326, D3: 0, D4: 2.114, B3: 0, B4: 2.089, Am: 0.691 },
    6: { A2: 0.483, A3: 1.287, d2: 2.534, D3: 0, D4: 2.004, B3: 0.030, B4: 1.970, Am: 0.548 },
    7: { A2: 0.419, A3: 1.182, d2: 2.704, D3: 0.076, D4: 1.924, B3: 0.118, B4: 1.882, Am: 0.508 },
    8: { A2: 0.373, A3: 1.099, d2: 2.847, D3: 0.136, D4: 1.864, B3: 0.185, B4: 1.815, Am: 0.433 },
    9: { A2: 0.337, A3: 1.032, d2: 2.970, D3: 0.184, D4: 1.816, B3: 0.239, B4: 1.761, Am: 0.412 },
    10: { A2: 0.308, A3: 0.975, d2: 3.078, D3: 0.223, D4: 1.777, B3: 0.284, B4: 1.716, Am: 0.362 }
  };
  G.SPC_K = K;

  /* shared: control chart SVG */
  G.ctrlSVG = (o) => {
    const n = o.y.length, W = 600, H = o.h || 210, L = 58, R = W - 70, T = 14, B = H - 24;
    const arr = (v) => (Array.isArray(v) ? v : Array(n).fill(v));
    const U = arr(o.ucl), Lw = arr(o.lcl);
    const vals = [...o.y, ...U.filter(isFinite), ...Lw.filter(isFinite), o.cl];
    let lo = Math.min(...vals), hi = Math.max(...vals); const pad = (hi - lo) * 0.12 || 1; lo -= pad; hi += pad;
    const x = (i) => L + (n === 1 ? (R - L) / 2 : (i * (R - L)) / (n - 1)), y = (v) => T + (1 - (v - lo) / (hi - lo)) * (B - T);
    const step = (a) => a.map((v, i) => { const x0 = i === 0 ? x(0) : (x(i - 1) + x(i)) / 2, x1 = i === n - 1 ? x(n - 1) : (x(i) + x(i + 1)) / 2; return `M${x0} ${y(v)} H${x1}`; }).join(" ");
    const flags = o.flags || [];
    const f = o.fmt || ((v) => G.num(v, 3));
    const zone = o.sigma ? [1, 2].map((z) => `<rect x="${L}" y="${y(o.cl + z * o.sigma)}" width="${R - L}" height="${y(o.cl - z * o.sigma) - y(o.cl + z * o.sigma)}" fill="var(--acc)" opacity="${z === 1 ? 0.1 : 0.05}"/>`).join("") : "";
    return `<div class="vizscroll"><svg class="viz ctrl" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.title || "Control chart")}: ${flags.filter(Boolean).length} flagged points">
      ${o.title ? `<text x="${L}" y="11" font-size="12" font-weight="700">${esc(o.title)}</text>` : ""}
      ${zone}
      ${U.some(isFinite) ? `<path d="${step(U.map((v) => (isFinite(v) ? v : hi)))}" stroke="var(--ooc)" stroke-width="1.6" stroke-dasharray="6 4" fill="none"/><text x="${R + 6}" y="${y(U[n - 1]) + 4}" font-size="11" style="fill:var(--ooc)">UCL ${f(U[n - 1])}</text>` : ""}
      ${Lw.some((v) => isFinite(v) && v > lo) ? `<path d="${step(Lw.map((v) => (isFinite(v) ? v : lo)))}" stroke="var(--ooc)" stroke-width="1.6" stroke-dasharray="6 4" fill="none"/><text x="${R + 6}" y="${y(Lw[n - 1]) + 4}" font-size="11" style="fill:var(--ooc)">LCL ${f(Lw[n - 1])}</text>` : ""}
      <line x1="${L}" x2="${R}" y1="${y(o.cl)}" y2="${y(o.cl)}" stroke="#18283A" stroke-width="1.6"/><text x="${R + 6}" y="${y(o.cl) + 4}" font-size="11">CL ${f(o.cl)}</text>
      ${[lo + pad, (lo + hi) / 2, hi - pad].map((v) => `<text x="${L - 6}" y="${y(v) + 4}" text-anchor="end" font-size="10.5" class="t-soft">${f(v)}</text>`).join("")}
      <polyline points="${o.y.map((v, i) => `${x(i)},${y(v)}`).join(" ")}" fill="none" stroke="var(--ink-soft)" stroke-width="1.4"/>
      ${o.y.map((v, i) => `<circle cx="${x(i)}" cy="${y(v)}" r="${flags[i] ? 6 : 4}" fill="${flags[i] ? "var(--ooc)" : "var(--acc)"}" stroke="#fff" stroke-width="1.5"/>${flags[i] ? `<circle cx="${x(i)}" cy="${y(v)}" r="10" fill="none" stroke="var(--ooc)" stroke-width="1.5"/>` : ""}`).join("")}
      ${o.y.map((_, i) => (n <= 15 || i % 5 === 4 ? `<text x="${x(i)}" y="${B + 16}" text-anchor="middle" font-size="10" class="t-soft">${i + 1}</text>` : "")).join("")}
    </svg></div>`;
  };

  /* shared: yes/no decision tree */
  G.tree = (el, N, start, title, hint) => {
    let path = [start];
    function draw() {
      const cur = path[path.length - 1], node = N[cur];
      el.innerHTML = `<h4>${title}</h4>${hint ? `<p class="hint">${hint}</p>` : ""}
        <ol class="steps-v">${path.filter((p) => N[p].q).map((p, i) => { const nx = path[i + 1]; const lab = nx ? N[p].opts.find((o) => o[1] === nx)[0] : ""; return `<li><p><b>${N[p].q}</b>${lab ? `<br><span class="soft">${lab}</span>` : ""}</p></li>`; }).join("")}</ol>
        ${node.q ? `<div class="row" style="margin:.8rem 0 0 2.6rem">${node.opts.map((o, i) => `<button type="button" class="btn" data-o="${i}">${o[0]}</button>`).join("")}</div>`
          : `<div class="ro key" style="margin-top:.9rem"><div class="k">Use</div><div class="v">${node.r}</div><p class="small" style="margin:.3rem 0 0">${node.d}</p></div>`}
        <div class="row" style="margin-top:.8rem">${path.length > 1 ? '<button type="button" class="btn sm" data-a="back">Back</button><button type="button" class="btn sm" data-a="restart">Start over</button>' : ""}</div>`;
      $$("[data-o]", el).forEach((b) => b.addEventListener("click", () => { path.push(node.opts[+b.dataset.o][1]); draw(); }));
      $$("[data-a]", el).forEach((b) => b.addEventListener("click", () => { if (b.dataset.a === "back") path.pop(); else path = [start]; draw(); }));
    }
    draw();
  };

})();
