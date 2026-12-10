/* CSSGB Prep — core: helpers, statistics, router, chapter renderer, blind check engine.
   Progress is kept by js/store.js; the practice questions (js/quiz.js) plug into the router under
   #/claude and #/prep; chapters and their tool scripts are loaded the first time they are opened. */
(function () {
  "use strict";
  const G = (window.G = { chapters: {}, W: {}, pages: {} });

  /* ---------- tiny helpers ---------- */
  G.esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  G.$ = (sel, root = document) => root.querySelector(sel);
  G.$$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  G.num = (x, d = 2) => {
    if (!isFinite(x)) return "—";
    return Number(x).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
  };
  G.sig = (x, s = 4) => (isFinite(x) ? Number(x.toPrecision(s)).toLocaleString("en-US", { maximumFractionDigits: 10 }) : "—");
  G.html = (el, s) => { el.innerHTML = s; return el; };
  G.LETTERS = ["A", "B", "C", "D", "E"];

  /* ---------- loading scripts on demand ---------- */
  const scriptJobs = {};
  G.loadScript = (name) => {
    if (!scriptJobs[name]) {
      scriptJobs[name] = new Promise((resolve, reject) => {
        const el = document.createElement("script");
        el.src = `js/${name}.js?v=${(G.index.v || {})[name] || ""}`;
        el.async = false; // all of a page's scripts download side by side, but run in the order they were added
        el.onload = resolve;
        el.onerror = () => { delete scriptJobs[name]; reject(new Error("Couldn't load " + name)); };
        document.head.appendChild(el);
      });
    }
    return scriptJobs[name];
  };
  // Scripts depend on each other (helpers first). They are added in that order and, being async = false, run in that order too,
  // while the downloads overlap instead of queueing one behind another.
  G.loadScripts = (names) => Promise.all(names.map((n) => G.loadScript(n)));
  G.loadChapter = (id) => (G.chapters[id] ? Promise.resolve(G.chapters[id]) : G.loadScripts(G.index.bundles[id].concat(id)).then(() => G.chapters[id]));

  /* ---------- small notices ---------- */
  let toastTimer;
  G.toast = (msg) => {
    let el = G.$(".toast");
    if (!el) {
      el = document.createElement("div");
      el.className = "toast";
      el.setAttribute("role", "status");
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 3200);
  };

  /* ---------- statistics ---------- */
  // Complementary error function, Numerical Recipes erfcc (fractional error < 1.2e-7 everywhere, good in the tails)
  G.erfc = (x) => {
    const z = Math.abs(x), t = 1 / (1 + 0.5 * z);
    const r = t * Math.exp(-z * z - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 +
      t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))));
    return x >= 0 ? r : 2 - r;
  };
  G.Phi = (z) => 0.5 * G.erfc(-z / Math.SQRT2);
  G.upperTail = (z) => 0.5 * G.erfc(z / Math.SQRT2); // P(Z > z) computed directly for precision
  // Inverse standard normal (Acklam), relative error ~1.15e-9
  G.PhiInv = (p) => {
    if (p <= 0) return -Infinity; if (p >= 1) return Infinity;
    const a = [-3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2, 1.383577518672690e2, -3.066479806614716e1, 2.506628277459239];
    const b = [-5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2, 6.680131188771972e1, -1.328068155288572e1];
    const c = [-7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
    const d = [7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996, 3.754408661907416];
    const pl = 0.02425;
    let q, r;
    if (p < pl) { q = Math.sqrt(-2 * Math.log(p)); return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
    if (p > 1 - pl) { q = Math.sqrt(-2 * Math.log(1 - p)); return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
    q = p - 0.5; r = q * q;
    return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
  };
  // Sigma level (short-term convention, adds the 1.5 shift) from DPMO
  G.sigmaFromDPMO = (dpmo) => G.PhiInv(1 - dpmo / 1e6) + 1.5;

  /* ---------- icons + callouts ---------- */
  const IC = {
    trap: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 2 19 18H1Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M10 8v4.5M10 14.6v.4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    tab: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 2h9l5 4v12H3Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12 2v4h5" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
    flag: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 3.5c2.5-1.5 4.5-1.5 7 0s4.5 1.5 7 0v8c-2.5 1.5-4.5 1.5-7 0s-4.5-1.5-7 0Zm0 0V19" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>'
  };
  G.trap = (body, head = "Exam trap") => `<aside class="callout trap" role="note"><p class="callout-h">${IC.trap}${head}</p>${body}</aside>`;
  G.tab = (body, head = "Tab it") => `<aside class="callout tabit" role="note"><p class="callout-h">${IC.tab}${head}</p>${body}</aside>`;
  G.flag = (body, head = "Handbook check") => `<aside class="callout flag" role="note"><p class="callout-h">${IC.flag}${head}</p>${body}</aside>`;
  G.table = (head, rows, opts = {}) => `<div class="tbl-wrap"><table class="tbl">${opts.caption ? `<caption class="vh">${opts.caption}</caption>` : ""}<thead><tr>${head.map((h) => `<th scope="col">${h}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c, i) => (i === 0 && opts.rowHead !== false ? `<th scope="row">${c}</th>` : `<td>${c}</td>`)).join("")}</tr>`).join("")}</tbody></table></div>`;
  G.w = (name, attrs = "") => `<div class="bench" data-w="${name}" ${attrs}></div>`;
  G.ro = (k, v, s = "", key = false) => `<div class="ro${key ? " key" : ""}"><div class="k">${k}</div><div class="v">${v}</div>${s ? `<div class="s">${s}</div>` : ""}</div>`;

  /* tooltip shared by SVG widgets */
  let tipEl;
  G.tip = (html, ev) => {
    if (!tipEl) { tipEl = document.createElement("div"); tipEl.className = "tip"; tipEl.setAttribute("role", "status"); document.body.appendChild(tipEl); }
    if (!html) { tipEl.style.display = "none"; return; }
    tipEl.innerHTML = html; tipEl.style.display = "block";
    const x = Math.min(ev.clientX + 14, window.innerWidth - tipEl.offsetWidth - 8);
    const y = Math.max(8, ev.clientY - tipEl.offsetHeight - 12);
    tipEl.style.left = x + "px"; tipEl.style.top = y + "px";
  };

  /* ---------- registration ---------- */
  G.chapter = (def) => { G.chapters[def.id] = def; };
  G.page = (id, def) => { G.pages[id] = def; };

  /* ---------- tabs ---------- */
  // The binder dividers. Every chapter in a DMAIC phase shares that phase's colour (--c1 … --c24).
  const TABS = [
    { id: "home", n: "Map", l: "Start here", c: "--cx", word: true },
    { id: "claude", n: "Claude", l: "Questions", c: "--belt", word: true },
    { id: "prep", n: "Prep", l: "Questions", c: "--belt", word: true },
    { id: "trainer", n: "Trainer", l: "Worked math", c: "--c16", word: true },
    { gap: "Organization" },
    { id: "ch1", n: "1", l: "Goals, history", c: "--c1" },
    { id: "ch2", n: "2", l: "Lean", c: "--c2" },
    { id: "ch3", n: "3", l: "DFSS, FMEA", c: "--c3" },
    { gap: "Define" },
    { id: "ch4", n: "4", l: "Project ID", c: "--c4" },
    { id: "ch5", n: "5", l: "VOC", c: "--c5" },
    { id: "ch6", n: "6", l: "Project mgmt", c: "--c6" },
    { id: "ch7", n: "7", l: "M&P tools", c: "--c7" },
    { id: "ch8", n: "8", l: "Results", c: "--c8" },
    { id: "ch9", n: "9", l: "Teams", c: "--c9" },
    { gap: "Measure" },
    { id: "ch10", n: "10", l: "Process maps", c: "--c10" },
    { id: "ch11", n: "11", l: "Probability", c: "--c11" },
    { id: "ch12", n: "12", l: "Distributions", c: "--c12" },
    { id: "ch13", n: "13", l: "Data, graphs", c: "--c13" },
    { id: "ch14", n: "14", l: "MSA", c: "--c14" },
    { id: "ch15", n: "15", l: "Capability", c: "--c15" },
    { gap: "Analyze" },
    { id: "ch16", n: "16", l: "Multi-vari, regression", c: "--c16" },
    { id: "ch17", n: "17", l: "Hypothesis tests", c: "--c17" },
    { id: "ch18", n: "18", l: "Gap, root cause", c: "--c18" },
    { gap: "Improve" },
    { id: "ch19", n: "19", l: "DOE", c: "--c19" },
    { id: "ch20", n: "20", l: "Pilots, PoC", c: "--c20" },
    { id: "ch21", n: "21", l: "Lean tools", c: "--c21" },
    { gap: "Control" },
    { id: "ch22", n: "22", l: "SPC", c: "--c22" },
    { id: "ch23", n: "23", l: "Sustain", c: "--c23" },
    { id: "ch24", n: "24", l: "TPM, visual", c: "--c24" },
    { gap: "All chapters" },
    { id: "traps", n: "Traps", l: "Close calls", c: "--ooc", word: true },
    { id: "formulas", n: "Math", l: "Formula sheet", c: "--cx", word: true },
    { id: "binder", n: "Binder", l: "What to tab", c: "--limit", word: true }
  ];
  G.colorOf = (id) => (TABS.find((t) => t.id === id) || { c: "--belt" }).c;

  function drawTabs(active) {
    const nav = G.$("#tabs");
    nav.innerHTML = TABS.map((t) => {
      if (t.gap) return `<span class="tab-gap" aria-hidden="true">${t.gap}</span>`;
      const best = Store.learn.best(t.id);
      const meta = G.index.chapters[t.id];
      const done = best && meta ? `<span class="done" title="Best blind-check score">${best}/${meta.nCheck}</span>` : "";
      return `<a class="tab" href="#/${t.id === "home" ? "" : t.id}" style="--tc: var(${t.c})" ${t.id === active ? 'aria-current="page"' : ""}>
        <span class="${t.word ? "tab-w" : "tab-n"}">${t.n}</span><span class="tab-l">${t.l}</span>${done}</a>`;
    }).join("");
  }
  G.drawTabs = drawTabs;

  /* ---------- chapter renderer ---------- */
  function renderChapter(ch) {
    const secs = ch.sections;
    const nDrill = Quiz.chapterCount(ch.num);
    const toc = secs.map((s) => `<li><a href="#/${ch.id}/${s.id}"><span class="lvdot lv-${s.level}" title="${s.level}"></span><span class="tl">${s.title}</span>${s.hy ? '<span class="hymark" title="High yield">HY</span>' : ""}</a></li>`).join("");
    const body = secs.map((s) => `
      <section class="topic" id="${ch.id}-${s.id}" aria-labelledby="${ch.id}-${s.id}-h">
        <h2 id="${ch.id}-${s.id}-h">${s.title}</h2>
        <div class="meta">
          <span class="pill">BoK ${s.bok}</span>
          <span class="pill lv-${s.level}">${s.level}</span>
          ${s.hy ? '<span class="pill hy">High yield</span>' : ""}
          ${s.pages ? `<span class="pill pg">Handbook p. ${s.pages}</span>` : ""}
        </div>
        ${s.html}
        <label class="reviewed noprint"><input type="checkbox" data-rev="${ch.id}/${s.id}" ${Store.learn.isReviewed(ch.id + "/" + s.id) ? "checked" : ""}> I can explain this without looking</label>
      </section>`).join("");
    return `
      <header class="ch-head">
        <div class="ch-num" aria-hidden="true">${ch.num}</div>
        <div><p class="soft small" style="margin:0 0 .3rem">Chapter ${ch.num}, BoK ${ch.bok}, handbook pages ${ch.pages}</p><h1>${ch.title}</h1></div>
        <p class="lede">${ch.lede}</p>
      </header>
      <div class="legend small" aria-hidden="true">${["Remember", "Understand", "Apply", "Analyze", "Evaluate", "Create"].filter((l) => secs.some((x) => x.level === l)).map((l) => `<span><i class="dot lvdot lv-${l}" style="width:10px;height:10px;border-radius:50%;display:inline-block"></i>${l}</span>`).join("")}<span><b>HY</b> high yield</span></div>
      <ul class="toc">${toc}<li><a href="#/${ch.id}/check"><span class="lvdot" style="background:var(--ink)"></span><span class="tl">Blind check (${ch.check.length} questions)</span></a></li>${nDrill ? `<li><a href="#/${ch.id}/drill"><span class="lvdot" style="background:var(--belt)"></span><span class="tl">Claude questions (${nDrill})</span></a></li>` : ""}</ul>
      ${body}
      <section class="check" id="${ch.id}-check" aria-labelledby="${ch.id}-check-h">
        <h2 id="${ch.id}-check-h">Blind check</h2>
        <p class="soft">Answer every question first. The key and the reasoning behind each wrong option appear only after you submit.</p>
        <div data-check="${ch.id}"></div>
      </section>
      ${nDrill ? `<section class="practice" id="${ch.id}-drill" aria-labelledby="${ch.id}-drill-h">
        <h2 id="${ch.id}-drill-h">Claude questions</h2>
        <p class="soft">For volume: the Claude Questions bank's Chapter ${ch.num} questions, scored and saved with the rest of your practice history.</p>
        <div data-drill="chapter:${ch.num}"></div>
      </section>` : ""}
      <p class="foot">Study notes written in plain language from the ASQ CSSGB Handbook chapter and the 2022 CSSGB Body of Knowledge. Page numbers match your handbook copy.</p>`;
  }

  /* ---------- blind check engine ---------- */
  G.mountCheck = (root, chId, qs) => {
    const saved = Store.learn.check(chId);
    const answers = new Array(qs.length).fill(null);
    let submitted = false;
    let hist = [];
    if (saved && Array.isArray(saved.a) && saved.a.length === qs.length) {
      saved.a.forEach((a, i) => { if (Number.isInteger(a) && a >= 0 && a < qs[i].o.length) answers[i] = a; });
      submitted = saved.s === 1 && answers.every((a) => a !== null);
      hist = Array.isArray(saved.h) ? saved.h.slice(-30) : [];
    }
    const remember = () => Store.learn.setCheck(chId, { a: answers.slice(), s: submitted ? 1 : 0, h: hist.slice(-30) });
    function draw() {
      root.innerHTML = `
        <form class="qs" novalidate>
          ${qs.map((q, i) => `
            <fieldset class="q" style="border:0;padding:0;margin:1.25rem 0">
              <legend class="q-stem"><span class="qn">${i + 1}</span><span>${q.q}</span></legend>
              <div class="q-opts">
                ${q.o.map((o, j) => {
                  let cls = "";
                  if (submitted) { if (j === q.a) cls = "is-right"; else if (answers[i] === j) cls = "is-wrong"; }
                  return `<label class="q-opt ${cls}"><span class="L">${G.LETTERS[j]}</span><input type="radio" name="${chId}-q${i}" value="${j}" ${answers[i] === j ? "checked" : ""} ${submitted ? "disabled" : ""}><span>${o}</span></label>`;
                }).join("")}
              </div>
            </fieldset>`).join("")}
        </form>
        <div class="check-bar noprint">
          ${submitted ? '<button class="btn" type="button" data-act="reset">Clear and retake</button>' : '<button class="btn primary" type="button" data-act="submit">Submit answers</button>'}
          <span class="count soft small" aria-live="polite"></span>
        </div>
        <div class="key" aria-live="polite"></div>`;
      const count = G.$(".count", root);
      const upd = () => { const n = answers.filter((a) => a !== null).length; count.textContent = submitted ? "" : `${n} of ${qs.length} answered`; };
      upd();
      G.$$("input[type=radio]", root).forEach((inp) => inp.addEventListener("change", () => {
        const i = +inp.name.split("-q")[1]; answers[i] = +inp.value; upd(); remember();
      }));
      const sub = G.$('[data-act="submit"]', root);
      if (sub) sub.addEventListener("click", () => {
        const n = answers.filter((a) => a !== null).length;
        if (n < qs.length) { count.textContent = `Answer all ${qs.length} first — ${qs.length - n} left. (The real exam has no penalty for guessing, so practise committing.)`; return; }
        submitted = true;
        const score = qs.reduce((s, q, i) => s + (answers[i] === q.a ? 1 : 0), 0);
        hist.push([Date.now(), score]);
        Store.learn.raiseBest(chId, score); remember(); Store.flushSoon(); drawTabs(chId);
        draw();
        renderKey(score);
      });
      const rst = G.$('[data-act="reset"]', root);
      if (rst) rst.addEventListener("click", () => { submitted = false; answers.fill(null); remember(); draw(); });
      if (submitted) renderKey(qs.reduce((s, q, i) => s + (answers[i] === q.a ? 1 : 0), 0));
    }
    function renderKey(score) {
      const pct = Math.round((score / qs.length) * 100);
      G.$(".key", root).innerHTML = `
        <hr>
        <p class="score">${score} / ${qs.length} <span class="soft" style="font-size:1rem">(${pct}%)</span></p>
        <h3>Answer key and psychometric breakdown</h3>
        ${qs.map((q, i) => `
          <div class="key-item">
            <h4>${i + 1}. ${G.LETTERS[q.a]} ${answers[i] === q.a ? '<span style="color:var(--belt-deep)">— you got it</span>' : `<span style="color:var(--ooc)">— you chose ${G.LETTERS[answers[i]]}</span>`}</h4>
            <p>${q.why}</p>
            <ul class="small">${q.o.map((o, j) => (j === q.a ? "" : `<li><b>${G.LETTERS[j]}.</b> ${q.d[j] || ""}</li>`)).join("")}</ul>
            ${q.ref ? `<p class="soft small" style="margin:.3rem 0 0">Handbook p. ${q.ref}</p>` : ""}
          </div>`).join("")}`;
    }
    draw();
  };

  /* ---------- tool memory ----------
     Every tool remembers what you did in it: the buttons and chips you pressed and the values you
     entered, in order. When the page opens again the steps are replayed, so sorting drills keep their
     answers, decision trees keep their path and calculators keep their numbers. Reset / Start over
     clears a tool's memory. Tools that draw random samples get fresh samples on replay. */
  const W_MAX = 600;
  let replaying = false;
  const pathOf = (root, node) => {
    const p = [];
    while (node && node !== root) {
      const par = node.parentElement;
      if (!par) return null;
      p.unshift(Array.prototype.indexOf.call(par.children, node));
      node = par;
    }
    return node === root ? p.join(".") : null;
  };
  const nodeAt = (root, path) => {
    let n = root;
    if (path) for (const i of path.split(".")) { n = n && n.children[+i]; if (!n) return null; }
    return n;
  };
  const isReset = (n) => n.hasAttribute("data-reset") || /^(reset|restart)$/.test(n.dataset.a || "") || /^(reset|start over|clear)$/i.test((n.textContent || "").trim());
  function clickable(root, t) {
    for (let n = t; n && n !== root; n = n.parentElement) {
      if (/^(INPUT|SELECT|TEXTAREA|OPTION|LABEL|A)$/.test(n.tagName)) return null; // values are recorded from their change events
      if (n.tagName === "BUTTON" || n.getAttribute("role") === "button" || Array.from(n.attributes).some((a) => a.name.startsWith("data-")) || n.classList.contains("chip")) return n;
    }
    return null;
  }
  function trackTool(el, key) {
    let log = (Store.learn.tool(key) || []).slice();
    const save = () => Store.learn.setTool(key, log);
    const push = (ev) => { if (log.length < W_MAX) { log.push(ev); save(); } };
    el.addEventListener("click", (e) => {
      if (replaying) return;
      const n = clickable(el, e.target);
      if (!n) return;
      if (isReset(n)) { log = []; save(); return; }
      const p = pathOf(el, n);
      if (p !== null) push(["k", p]);
    }, true); // capture: record before the tool redraws itself
    // Enter / Space on a focusable chart element does what a click does; buttons already fire a click.
    el.addEventListener("keydown", (e) => {
      if (replaying || (e.key !== "Enter" && e.key !== " ")) return;
      const n = e.target;
      if (n === el || /^(INPUT|SELECT|TEXTAREA|BUTTON|A)$/.test(n.tagName) || !n.hasAttribute("tabindex")) return;
      const p = pathOf(el, n);
      if (p !== null) push(["k", p]);
    }, true);
    const onValue = (e) => {
      if (replaying) return;
      const n = e.target;
      if (!/^(INPUT|SELECT|TEXTAREA)$/.test(n.tagName) || n.type === "file") return;
      const p = pathOf(el, n);
      if (p === null) return;
      if (n.type === "checkbox" || n.type === "radio") { if (e.type === "change") push(["c", p, !!n.checked]); return; }
      const ev = ["v", p, e.type, String(n.value).slice(0, 200)];
      const last = log[log.length - 1];
      if (last && last[0] === "v" && last[1] === p && last[2] === e.type) { log[log.length - 1] = ev; save(); }
      else push(ev);
    };
    el.addEventListener("input", onValue, true);
    el.addEventListener("change", onValue, true);
  }
  function replayTool(el, log) {
    replaying = true;
    try {
      for (const ev of log) {
        const n = nodeAt(el, ev[1]);
        if (!n) continue;
        if (ev[0] === "k") n.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
        else if (ev[0] === "c") { n.checked = ev[2]; n.dispatchEvent(new Event("change", { bubbles: true })); }
        else if (ev[0] === "v") { n.value = ev[3]; n.dispatchEvent(new Event(ev[2], { bubbles: true })); }
      }
    } catch (e) { console.warn("Could not restore a tool", e); }
    finally { replaying = false; }
  }

  /* ---------- mount widgets after render ---------- */
  G.mountAll = (root) => {
    const page = root.dataset.view || "page";
    const seen = {};
    G.$$("[data-w]", root).forEach((el) => {
      const name = el.dataset.w;
      const f = G.W[name];
      if (f) {
        try { f(el); } catch (e) { el.innerHTML = `<p class="feedback bad">This tool failed to load: ${G.esc(e.message)}</p>`; console.error(e); return; }
        seen[name] = (seen[name] || 0) + 1;
        if (el.hasAttribute("data-nomem")) return; // the tool keeps its own record (the Trainer does)
        const key = `${page}/${name}${seen[name] > 1 ? "-" + seen[name] : ""}`;
        const mem = Store.learn.tool(key);
        if (mem && mem.length) replayTool(el, mem);
        trackTool(el, key);
      }
      else el.innerHTML = `<p class="feedback bad">Missing tool: ${G.esc(name)}</p>`;
    });
    G.$$("[data-check]", root).forEach((el) => { const ch = G.chapters[el.dataset.check]; G.mountCheck(el, ch.id, ch.check); });
    G.$$("[data-rev]", root).forEach((el) => el.addEventListener("change", () => Store.learn.setReviewed(el.dataset.rev, el.checked)));
    Quiz.panels(root);
  };

  /* Progress changed elsewhere (another laptop, another tab, a backup file): update what's on screen
     without re-rendering, so open tools keep their state. */
  G.refreshProgress = () => {
    const sheet = G.$("#sheet");
    if (!sheet) return;
    drawTabs(sheet.dataset.view);
    G.$$("[data-rev]", sheet).forEach((el) => { el.checked = Store.learn.isReviewed(el.dataset.rev); });
    Quiz.panels(sheet);
    if (G.tr && G.tr.refresh) G.tr.refresh(sheet);
  };

  /* Where you were reading: the topic at the top of the screen, saved as you scroll. */
  let posTimer = null;
  function notePosition() {
    const sheet = G.$("#sheet");
    const key = sheet && sheet.dataset.view;
    if (!key || !G.index.chapters[key]) return;
    let sec = "";
    G.$$("section[id]", sheet).forEach((s) => { if (s.getBoundingClientRect().top < 140 && s.id.startsWith(key + "-")) sec = s.id.slice(key.length + 1); });
    const h = `#/${key}${sec ? "/" + sec : ""}`;
    const last = Store.learn.last();
    if (!last || last.h !== h) Store.learn.setLast(h);
  }
  window.addEventListener("scroll", () => { clearTimeout(posTimer); posTimer = setTimeout(notePosition, 400); }, { passive: true });

  /* The phone tab bar is fixed to the bottom; sticky bars sit just above it. */
  function syncTabbar() {
    const nav = G.$("#tabs");
    if (!nav) return;
    const cs = getComputedStyle(nav);
    const h = cs.position === "fixed" && cs.display !== "none" ? nav.getBoundingClientRect().height : 0;
    document.documentElement.style.setProperty("--tabbar-h", `${Math.round(h)}px`);
  }

  // The page's accent colour. --acc follows the light/dark theme; --acc-l is always the light-mode tone, for the light tool panels.
  function setAcc(name) {
    const st = document.documentElement.style;
    st.setProperty("--acc", `var(${name})`);
    st.setProperty("--acc-l", `var(${name}-l)`);
  }

  /* ---------- light / dark ---------- */
  const THEME_KEY = "gb.theme";
  const dark = () => document.documentElement.dataset.theme === "dark";
  function applyTheme(t) {
    document.documentElement.dataset.theme = t;
    const m = document.querySelector('meta[name="theme-color"]');
    if (m) m.content = t === "dark" ? "#0D1A24" : "#0D2F2B";
    const b = G.$("#theme-btn");
    if (b) { b.setAttribute("aria-pressed", String(t === "dark")); b.title = t === "dark" ? "Switch to light" : "Switch to dark"; }
  }
  G.toggleTheme = () => {
    const t = dark() ? "light" : "dark";
    try { localStorage.setItem(THEME_KEY, t); } catch (e) { /* ignore */ }
    applyTheme(t);
  };

  /* ---------- router ---------- */
  const BANKS = { claude: 1, prep: 1 };
  const OLD_DRILL = { quiz: 1, results: 1, saved: 1 }; // bookmarks from the stand-alone drill app
  let routeSeq = 0;
  const PLACE = (msg) => `<p class="loading" role="status">${msg}</p>`;

  async function route() {
    const seq = ++routeSeq;
    const raw = location.hash.replace(/^#\/?/, "");
    const [path, query] = raw.split("?");
    const parts = path.split("/").filter(Boolean);
    const id = parts[0] || "home";
    const sec = parts[1];
    const sheet = G.$("#sheet");

    if (id === "drill") { location.replace(sec === "sync" ? "#/sync" : `#/claude${sec ? "/" + sec : ""}`); return; }
    if (OLD_DRILL[id]) { location.replace(`#/claude/${id}`); return; }

    // The question banks and the sync page
    if (BANKS[id] || id === "sync") {
      const first = sheet.dataset.view !== id;
      document.documentElement.dataset.route = id + (BANKS[id] ? "-" + (sec || "home") : "");
      if (first) {
        sheet.dataset.view = id;
        setAcc(id === "sync" ? "--cx" : "--belt");
        sheet.innerHTML = '<div class="drill" id="quiz"></div>';
        drawTabs(id);
      }
      const host = G.$("#quiz", sheet);
      if (BANKS[id]) {
        document.title = `${Quiz.title(id, sec || "home")} | CSSGB Prep`;
        Quiz.show(id, sec, host);
      } else {
        document.title = "Sync and backup | CSSGB Prep";
        host.innerHTML = PLACE("Loading…");
        try { await G.loadScript("sync"); } catch (e) { host.innerHTML = PLACE("Couldn't load this page. Check your connection and reload."); return; }
        if (seq !== routeSeq) return;
        window.SyncPage.show(host, new URLSearchParams(query || ""));
      }
      if (first && (!BANKS[id] || sec !== "quiz")) sheet.focus({ preventScroll: true });
      syncTabbar();
      return;
    }

    // Chapters and pages
    const known = G.index.chapters[id] || G.pages[id];
    const key = known ? id : "home";
    document.documentElement.dataset.route = key;
    const needs = G.index.chapters[key] ? null : (G.index.pageNeeds || {})[key];
    if (sheet.dataset.view !== key) {
      sheet.dataset.view = key;
      setAcc(G.colorOf(key));
      drawTabs(key);
      if (G.index.chapters[key] && !G.chapters[key] || needs) sheet.innerHTML = PLACE("Loading…");
      try {
        if (G.index.chapters[key]) await G.loadChapter(key);
        else if (needs) await G.loadScripts(needs);
      } catch (e) {
        if (seq === routeSeq) sheet.innerHTML = PLACE("Couldn't load this page. Check your connection and reload.");
        sheet.dataset.view = "";
        return;
      }
      if (seq !== routeSeq) return;
      let html, title;
      if (G.chapters[key]) { html = renderChapter(G.chapters[key]); title = `Ch ${G.chapters[key].num} ${G.chapters[key].title}`; }
      else { const pg = G.pages[key] || G.pages.home; html = pg.render(); title = pg.title; }
      sheet.innerHTML = html;
      G.mountAll(sheet);
      if (G.pages[key] && G.pages[key].after) G.pages[key].after(sheet);
      document.title = `${title} | CSSGB Prep`;
      if (!sec) { window.scrollTo(0, 0); sheet.focus({ preventScroll: true }); }
    }
    if (sec) {
      const target = document.getElementById(`${key}-${sec}`);
      if (target) requestAnimationFrame(() => target.scrollIntoView({ block: "start" }));
    }
    syncTabbar();
    setTimeout(notePosition, 600);
  }

  // Small keyboard and screen-reader touches that no single page should have to remember: a box that scrolls sideways can be reached by keyboard,
  // a table's empty corner cell gets a name, a picture with controls inside it is a group rather than an image, and no heading skips a level.
  G.a11y = () => {
    const sheet = G.$("#sheet");
    if (!sheet) return;
    sheet.querySelectorAll("svg[role=img]").forEach((s) => { if (s.querySelector('[tabindex]:not([tabindex="-1"]), button, a[href]')) s.setAttribute("role", "group"); });
    sheet.querySelectorAll("th").forEach((h) => { if (!h.textContent.trim() && !h.hasAttribute("aria-label") && !h.querySelector("img, svg, button, input, select")) h.innerHTML = '<span class="vh">Row</span>'; });
    sheet.querySelectorAll('.tbl-wrap, .vizscroll, [style*="overflow"]').forEach((e) => {
      const scrolls = (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1) && /auto|scroll/.test(getComputedStyle(e).overflowX + getComputedStyle(e).overflowY);
      if (scrolls && !e.hasAttribute("tabindex") && !e.querySelector('a[href], button, input, select, textarea, [tabindex]')) {
        e.tabIndex = 0; e.dataset.kb = "1";
        if (!e.hasAttribute("role")) e.setAttribute("role", "group");
        if (!e.hasAttribute("aria-label")) e.setAttribute("aria-label", e.querySelector("table") ? "Table, scrolls sideways" : "Scrolls sideways");
      } else if (!scrolls && e.dataset.kb) { e.removeAttribute("tabindex"); delete e.dataset.kb; }
    });
    let prev = 0;
    document.querySelectorAll("h1, h2, h3, h4, h5, h6").forEach((h) => {
      if (!h.getClientRects().length) return;
      const lv = +h.tagName[1], want = prev && lv > prev + 1 ? prev + 1 : lv;
      if (want !== lv) h.setAttribute("aria-level", want); else h.removeAttribute("aria-level");
      prev = want;
    });
  };
  let a11yTimer = 0;
  const a11ySoon = () => { clearTimeout(a11yTimer); a11yTimer = setTimeout(G.a11y, 150); };

  G.boot = () => {
    G.meta = G.index.chapters;
    const sheetEl = G.$("#sheet");
    if (sheetEl) new MutationObserver(a11ySoon).observe(sheetEl, { childList: true, subtree: true });
    window.addEventListener("resize", a11ySoon);
    applyTheme(document.documentElement.dataset.theme || "light");
    const chip = G.$("#top-sync");
    if (chip) chip.innerHTML = Store.chipHtml();
    const tb = G.$("#theme-btn");
    if (tb) tb.addEventListener("click", G.toggleTheme);
    window.addEventListener("hashchange", route);
    window.addEventListener("resize", syncTabbar);
    route();
  };
})();
