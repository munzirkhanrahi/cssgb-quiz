/* Quiz: practice questions for both banks (Claude Questions and Prep Questions) on one engine.
   Progress lives in Store; the question text is fetched from data/<bank>.json when a bank is opened.
   The site shell (core.js) calls Quiz.show() for #/claude and #/prep; the home page and the study
   chapters ask Quiz.panels() to fill their practice placeholders. */
(() => {
  "use strict";
  const { esc } = G;
  const S = () => Store.state;
  const IDX = G.index.banks;
  const LETTERS = ["A", "B", "C", "D"];
  const ATTEMPTS_MAX = 20000;

  /* ---------------- the two banks ---------------- */
  const CH_FIRST = { ov: "ch1", df: "ch4", ms: "ch10", an: "ch16", im: "ch19", ct: "ch22" };
  const CH_SPAN = { ov: "chapters 1 to 3", df: "chapters 4 to 9", ms: "chapters 10 to 15", an: "chapters 16 to 18", im: "chapters 19 to 21", ct: "chapters 22 to 24" };
  const BANK = {
    claude: {
      id: "claude", name: "Claude Questions", short: "Claude Qs", word: "chapter", Word: "Chapter",
      blurb: (n) => `${n} questions written from the handbook chapters, one chapter at a time, each with the reasoning behind the right and wrong options.`,
      num: (g) => String(g.n), label: (g) => `Chapter ${g.n}`, session: (g) => `Chapter ${g.n}: ${g.title}`,
      study: (g) => ({ href: `#/ch${g.n}`, text: "Notes", long: `Study Chapter ${g.n}: ${g.title}` }),
      tc: (g) => `--c${g.id}`,
      qid: (g, n) => `c${g}q${n}`,
    },
    prep: {
      id: "prep", name: "Prep Questions", short: "Prep Qs", word: "section", Word: "Section",
      blurb: (n) => `${n} questions in the six Body of Knowledge areas, with the reasoning for every option and the questions most often missed flagged.`,
      num: (g) => g.roman, label: (g) => g.title, session: (g) => g.title,
      study: (g) => ({ href: `#/${CH_FIRST[g.id]}`, text: "Notes", long: `Study ${CH_SPAN[g.id]}` }),
      tc: (g) => ({ ov: "--ph-org", df: "--ph-define", ms: "--ph-measure", an: "--ph-analyze", im: "--ph-improve", ct: "--ph-control" })[g.id] || "--cx",
      qid: (g, n) => `${g}${n}`,
    },
  };
  const groupsOf = (bank) => IDX[bank].groups;
  const groupOfId = (bank, gid) => groupsOf(bank).find((g) => g.id === gid);
  const idsOfGroup = (bank, gid) => {
    const g = groupOfId(bank, gid);
    return Array.from({ length: g ? g.count : 0 }, (_, i) => BANK[bank].qid(gid, i + 1));
  };

  /* ---------------- question files ---------------- */
  const loaded = {};
  function loadBank(bank) {
    if (!loaded[bank]) {
      loaded[bank] = fetch(`data/${bank}.json?v=${G.index.v["data/" + bank]}`)
        .then((r) => { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
        .then((d) => ({ data: d, byId: new Map(d.questions.map((q) => [q.id, q])), groups: new Map(d.groups.map((g) => [g.id, g])) }))
        .catch((e) => { delete loaded[bank]; throw e; });
    }
    return loaded[bank];
  }
  let cur = null; // { bank, data, byId, groups } for the view on screen
  let app = null; // the quiz view's container; the shell re-creates it on each visit

  /* ---------------- small helpers ---------------- */
  const pct = (a, b) => (b ? Math.round((100 * a) / b) : 0);
  const fmt = (n) => n.toLocaleString("en-US");
  const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
  const sum = (a) => a.reduce((x, y) => x + y, 0);
  function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }
  const bk = (bank) => Store.bank(bank);
  const liveSession = (bank) => { const s = bk(bank).session; return s && !s.done ? s : null; };
  const sessionResults = (s) => s.ids.filter((id) => id in s.picks).map((id) => (Store.isRight(id, s.picks[id]) ? 1 : 0));
  const missedIdsOf = (bank) => { const h = Store.history(); return Object.keys(h).filter((id) => Store.bankOf(id) === bank && h[id].l === 0); };
  const sortIds = (ids) => ids.slice().sort((a, b) => { const p = Store.parseId(a), q = Store.parseId(b); return groupsOf(p.bank).findIndex((g) => g.id === p.group) - groupsOf(q.bank).findIndex((g) => g.id === q.group) || p.n - q.n; });

  const ICON_SAVE = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v18l-6-4.5L6 21z" fill="currentColor"/></svg>`;
  const ICON_UNSAVED = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v18l-6-4.5L6 21z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>`;

  /* ---------------- run chart ----------------
     Drawn at a nominal width, then redrawn at the width it really gets (fitCharts), so axis labels
     keep their size on a phone instead of being squeezed. */
  const chartData = new Map();
  let chartSeq = 0;
  function runChart(results, opts = {}) {
    const id = ++chartSeq;
    chartData.set(id, [results, opts]);
    if (chartData.size > 12) chartData.delete(chartData.keys().next().value);
    return drawRunChart(results, opts, 600, id);
  }
  function fitCharts(root) {
    if (!root) return;
    root.querySelectorAll("svg.runchart[data-rc]").forEach((svg) => {
      const w = Math.round(svg.getBoundingClientRect().width);
      const d = chartData.get(Number(svg.dataset.rc));
      if (!d || w < 120 || Math.abs(w - Number(svg.dataset.w)) < 2) return;
      svg.outerHTML = drawRunChart(d[0], d[1], w, Number(svg.dataset.rc));
    });
  }
  let fitTimer = null;
  window.addEventListener("resize", () => { clearTimeout(fitTimer); fitTimer = setTimeout(() => fitCharts(document), 150); });

  function drawRunChart(results, { height = 120, label = "Running accuracy" } = {}, width = 600, id = 0) {
    const W = width, H = height, padL = 38, padR = 8, padT = 10, padB = 10;
    const target = Math.min(100, Math.max(0, Number(S().settings.target) || 0));
    const y = (v) => padT + (H - padT - padB) * (1 - v / 100);
    const n = results.length;
    let body = "";
    body += `<line class="axis" x1="${padL}" y1="${y(100)}" x2="${W - padR}" y2="${y(100)}"/>`;
    body += `<line class="axis" x1="${padL}" y1="${y(0)}" x2="${W - padR}" y2="${y(0)}"/>`;
    body += `<text class="target-label" x="0" y="${y(100) + 4}" style="fill:var(--ink-soft)">100%</text>`;
    body += `<text class="target-label" x="0" y="${y(0) + 4}" style="fill:var(--ink-soft)">0%</text>`;
    if (target > 0) {
      body += `<line class="target" x1="${padL}" y1="${y(target)}" x2="${W - padR}" y2="${y(target)}"/>`;
      if (target < 92 && target > 8) body += `<text class="target-label" x="0" y="${y(target) + 4}">${target}%</text>`;
    }
    let aria = `${label}: no answers yet`;
    if (n === 0) {
      const msg = W >= 420 ? "Answer a question and your run chart starts here" : "Answer a question to start the chart";
      body += `<text class="empty" x="${(padL + W - padR) / 2}" y="${H / 2 + 4}" text-anchor="middle">${msg}</text>`;
    } else {
      let ok = 0;
      const pts = results.map((r, i) => {
        ok += r;
        const x = n === 1 ? (padL + W - padR) / 2 : padL + 6 + ((W - padR - padL - 12) * i) / (n - 1);
        return { x, y: y((100 * ok) / (i + 1)), r };
      });
      body += `<polyline class="line" points="${pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ")}"/>`;
      const rad = n > 120 ? 2.2 : n > 60 ? 3 : 4;
      body += pts.map((p) => `<circle class="${p.r ? "pt-ok" : "pt-miss"}" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${rad}"/>`).join("");
      aria = `${label}: ${pct(ok, n)}% after ${plural(n, "answer")}`;
    }
    return `<svg class="runchart" data-rc="${id}" data-w="${W}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" style="height:${H}px" role="img" aria-label="${esc(aria)}">${body}</svg>`;
  }
  const chartKey = () => `<div class="chart-key" aria-hidden="true"><span class="k-ok">Right</span><span class="k-miss">Missed</span><span class="k-target">Your target</span></div>`;

  /* Your accuracy as a p-chart, the same chart Chapter 22 teaches. Each point is the share right in one batch of answers
     (both banks together). The shaded band is p-bar plus or minus 3 standard errors: how far batches wander by luck alone. */
  function trendHtml() {
    const all = Store.recent(null, 960);                // oldest first
    const total = all.length;
    const n = total < 100 ? 10 : total < 300 ? 20 : 40;  // answers per batch
    const nb = Math.min(24, Math.floor(total / n));
    const W = 640, H = 214, L = 40, R = 74, T = 14, B = 30;
    const x = (i) => L + (i * (W - L - R)) / Math.max(1, nb - 1);
    const y = (p) => T + (1 - p) * (H - T - B);
    const grid = [0, 0.25, 0.5, 0.75, 1].map((p) => `<line class="gl" x1="${L}" x2="${W - R}" y1="${y(p).toFixed(1)}" y2="${y(p).toFixed(1)}"/><text x="${L - 7}" y="${(y(p) + 4).toFixed(1)}" text-anchor="end">${p * 100}%</text>`).join("");
    const head = (right) => `<header class="trend-head"><div><h3>Your accuracy, plotted like a process</h3>
        <p>${nb >= 2 ? `Each point is the share right in a batch of ${n} answers, across both question banks. The shaded band is what luck alone would give.` : "Every answer you give is saved to your server and plotted here."}</p></div>${right}</header>`;
    if (nb < 2) {
      return `<section class="trend" aria-label="Your accuracy">${head("")}
        <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="No chart yet: answer 20 questions to see your first points">${grid}
          <text class="t-empty" x="${(L + W - R) / 2}" y="${H / 2 - 4}" text-anchor="middle">Answer ${Math.max(1, 20 - total)} more question${20 - total === 1 ? "" : "s"} and your first points appear here.</text></svg>
        </section>`;
    }
    const used = all.slice(total - nb * n);
    const ps = Array.from({ length: nb }, (_, i) => sum(used.slice(i * n, (i + 1) * n)) / n);
    const pbar = sum(used) / used.length;
    const se = Math.sqrt((pbar * (1 - pbar)) / n);
    const ucl = Math.min(1, pbar + 3 * se), lcl = Math.max(0, pbar - 3 * se);
    const target = Math.min(100, Math.max(0, Number(S().settings.target) || 0)) / 100;
    const hi = ps.filter((p) => p > ucl).length, lo = ps.filter((p) => p < lcl).length;
    const tail = ps.slice(-7);
    const runUp = nb >= 7 && tail.every((p) => p > pbar), runDown = nb >= 7 && tail.every((p) => p < pbar);
    let note;
    if (lo) note = `<b>${plural(lo, "batch")} fell below the band.</b> That is more than luck: something about those answers was different. Go back to the notes for the chapters you missed.`;
    else if (hi) note = `<b>${plural(hi, "batch")} rose above the band.</b> That is more than luck: your studying is showing.`;
    else if (runUp) note = `<b>The last 7 batches are all above your average.</b> That is a real shift up, not luck.`;
    else if (runDown) note = `<b>The last 7 batches are all below your average.</b> That is a real shift down, not luck. Review before you drill more.`;
    else note = `<b>Every batch is inside the band.</b> Your results are varying by chance alone. Keep practising: seven batches in a row above your average would be a real shift.`;

    // end-of-line labels, pushed apart so they never overlap
    const labs = [[pbar, `${Math.round(pbar * 100)}% average`, ""], [ucl, `Upper ${Math.round(ucl * 100)}%`, ""], [lcl, `Lower ${Math.round(lcl * 100)}%`, ""], [target, `Target ${Math.round(target * 100)}%`, "t-tgt"]]
      .map(([p, t, c]) => ({ y: y(p), t, c })).sort((a, b) => a.y - b.y);
    for (let i = 1; i < labs.length; i++) if (labs[i].y - labs[i - 1].y < 13) labs[i].y = labs[i - 1].y + 13;
    const pts = ps.map((p, i) => [x(i), y(p), p]);
    return `<section class="trend" aria-label="Your accuracy">
      ${head(`<div class="mini-big"><b>${Math.round(pbar * 100)}%</b><span>right, last ${used.length} answers</span></div>`)}
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Control chart of your accuracy: ${nb} batches of ${n} answers, average ${Math.round(pbar * 100)} percent, limits ${Math.round(lcl * 100)} to ${Math.round(ucl * 100)} percent. ${hi} above and ${lo} below the limits.">
        ${grid}
        <rect class="band" x="${L}" y="${y(ucl).toFixed(1)}" width="${W - L - R}" height="${Math.max(1, y(lcl) - y(ucl)).toFixed(1)}"/>
        <line class="ln-lim" x1="${L}" x2="${W - R}" y1="${y(ucl).toFixed(1)}" y2="${y(ucl).toFixed(1)}"/><line class="ln-lim" x1="${L}" x2="${W - R}" y1="${y(lcl).toFixed(1)}" y2="${y(lcl).toFixed(1)}"/>
        <line class="ln-tgt" x1="${L}" x2="${W - R}" y1="${y(target).toFixed(1)}" y2="${y(target).toFixed(1)}"/>
        <line class="ln-cl" x1="${L}" x2="${W - R}" y1="${y(pbar).toFixed(1)}" y2="${y(pbar).toFixed(1)}"/>
        <polyline class="ln-data" points="${pts.map(([px, py]) => `${px.toFixed(1)},${py.toFixed(1)}`).join(" ")}"/>
        ${pts.map(([px, py, p]) => `<circle class="pt${p < lcl ? " sig" : p > ucl ? " hi" : ""}" cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${p < lcl || p > ucl ? 5.5 : 4.5}"><title>${Math.round(p * 100)}% right</title></circle>`).join("")}
        ${labs.map((l) => `<text class="${l.c}" x="${W - R + 8}" y="${(l.y + 4).toFixed(1)}">${l.t}</text>`).join("")}
        <text x="${L}" y="${H - 8}">Oldest batch</text><text x="${W - R}" y="${H - 8}" text-anchor="end">Latest</text>
      </svg>
      <div class="trend-key" aria-hidden="true"><span class="k-cl">Your average</span><span class="k-lim">Limits: average ± 3 standard errors</span><span class="k-tgt">Your target</span><span class="k-sig">Outside the limits</span></div>
      <p class="trend-note">${note}</p>
    </section>`;
  }

  /* ---------------- sessions ---------------- */
  function startSession(bank, title, ids, { keepOrder = false } = {}) {
    ids = ids.filter((id) => Store.bankOf(id) === bank);
    if (!ids.length) { G.toast("There are no questions in that set yet."); return; }
    const st = S();
    const order = ids.slice();
    if (st.settings.shuffleQ && !keepOrder) shuffle(order);
    const perm = {};
    for (const id of order) perm[id] = st.settings.shuffleOpts ? shuffle([0, 1, 2, 3]) : [0, 1, 2, 3];
    bk(bank).session = { title, ids: order, perm, picks: {}, i: 0, done: false, t: Store.now() };
    Store.commit();
    go(bank, "quiz");
  }
  function answer(displayIdx) {
    const bank = cur.bank, s = bk(bank).session;
    if (!s) return;
    const id = s.ids[s.i];
    if (id in s.picks) return;
    const orig = s.perm[id][displayIdx];
    s.picks[id] = orig;
    const t = Store.now();
    s.t = t;
    const st = S();
    st.attempts.push([t, id, orig]);
    if (st.attempts.length > ATTEMPTS_MAX) st.attempts = st.attempts.slice(-ATTEMPTS_MAX);
    Store.commit();
    renderQuiz({ justAnswered: true });
  }
  function next() {
    const bank = cur.bank, s = bk(bank).session;
    if (!s) return;
    s.t = Store.now();
    if (s.i < s.ids.length - 1) {
      s.i += 1;
      Store.commit();
      renderQuiz();
      window.scrollTo(0, 0);
    } else {
      s.done = true;
      Store.commit();
      go(bank, "results");
    }
  }
  function toggleSave(id) {
    const was = Store.isSaved(id);
    S().saved[id] = { v: was ? 0 : 1, t: Store.now() };
    Store.commit();
    G.toast(was ? "Removed from saved" : "Saved for later");
  }

  const startMixed = (bank) => {
    const size = Number(S().settings.mixedSize) || 25;
    const all = groupsOf(bank).flatMap((g) => idsOfGroup(bank, g.id));
    startSession(bank, `Mixed set of ${Math.min(size, all.length)}`, shuffle(all).slice(0, size));
  };
  const startMissed = (bank) => startSession(bank, "Missed questions", missedIdsOf(bank));

  /* ---------------- routing ---------------- */
  const VIEWS = { home: "", quiz: "question", results: "results", saved: "Saved questions" };
  const title = (bank, view) => `${BANK[bank].name}${VIEWS[view] ? ": " + VIEWS[view] : ""}`;
  function go(bank, view) {
    const h = view === "home" ? `#/${bank}` : `#/${bank}/${view}`;
    if (location.hash !== h) location.hash = h;
    else show(bank, view);
  }
  const viewNow = () => {
    const m = location.hash.match(/^#\/(claude|prep)(?:\/([a-z]+))?\/?$/);
    return m ? { bank: m[1], view: m[2] || "home" } : null;
  };
  const onQuizPage = () => !!(viewNow() && app && document.body.contains(app));

  function renderView(view) {
    const bank = cur.bank;
    const s = bk(bank).session;
    if (view === "quiz" && s && !s.done) renderQuiz();
    else if (view === "results" && s) renderResults();
    else if (view === "saved") renderSaved();
    else renderHome();
  }

  async function show(bank, view, el) {
    if (el) app = el;
    if (!app || !document.body.contains(app)) return;
    view = view || "home";
    if (!VIEWS.hasOwnProperty(view)) { location.replace(`#/${bank}`); return; }
    const mine = app;
    if (!cur || cur.bank !== bank) {
      app.innerHTML = `<p class="loading" role="status">Loading ${esc(BANK[bank].name)}…</p>`;
      try {
        cur = Object.assign({ bank }, await loadBank(bank));
      } catch (e) {
        if (app === mine) {
          app.innerHTML = `<div class="panel"><h3>Couldn't load the questions</h3><p>Check your connection and try again. Your progress is safe.</p><button class="btn primary" data-act="retry">Try again</button></div>`;
          app.dataset.bank = bank;
        }
        return;
      }
      if (app !== mine || !document.body.contains(mine)) return; // the reader moved on while it loaded
    }
    app.dataset.bank = bank;
    // A saved quiz may mention questions this copy of the bank doesn't have: drop them.
    const s = bk(bank).session;
    if (s && s.ids.some((id) => !cur.byId.has(id))) {
      if (s.ids.every((id) => !cur.byId.has(id))) bk(bank).session = null;
    }
    const live = liveSession(bank);
    if ((view === "quiz" && !live) || (view === "results" && !bk(bank).session)) { location.replace(`#/${bank}`); return; }
    renderView(view);
    window.scrollTo(0, 0);
  }

  // Redraw after data arrived from the server, another tab or a backup file, keeping the scroll position.
  function rerender() {
    const here = viewNow();
    if (!here || !onQuizPage() || !cur || cur.bank !== here.bank) { refreshOutside(); return; }
    if (document.activeElement && /^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement.tagName)) return;
    const y = window.scrollY;
    const v = here.view;
    const s = bk(here.bank).session;
    if ((v === "quiz" && !(s && !s.done)) || (v === "results" && !s)) { go(here.bank, "home"); return; }
    renderView(v);
    window.scrollTo(0, y);
  }
  function refreshOutside() {
    if (G.refreshProgress) G.refreshProgress();
  }

  /* ---------------- views ---------------- */
  const qTitle = (q) => {
    const g = cur.groups.get(q.g);
    return cur.bank === "claude" ? `Chapter ${q.g}, question ${q.n}: ${g.title}` : `${g.title}, question ${q.n}`;
  };
  const shortTag = (q) => (cur.bank === "claude" ? `Ch ${q.g}, Q${q.n}` : `${cur.groups.get(q.g).title.replace(/^Six Sigma and the Organization$/, "Organization")}, Q${q.n}`);

  function masthead(bank) {
    const b = BANK[bank], t = Store.tally(bank).all;
    return `<header class="masthead">
        <div class="mast-title"><div><h1>${esc(b.name)}</h1><p>${esc(b.blurb(fmt(IDX[bank].total)))}</p></div></div>
        <div class="mast-stat"><b>${t.tried}</b><span>of ${fmt(t.total)} tried</span></div>
      </header>`;
  }

  function groupRows(bank, tally, sel) {
    const b = BANK[bank];
    return groupsOf(bank).map((g) => {
      const t = tally.groups[g.id];
      const meta = t.tried ? `${t.tried} of ${t.total} answered, ${pct(t.ok, t.tried)}% right on last try` : `${t.total} questions, not started`;
      const study = b.study(g);
      const notes = bank === "prep" && cur && cur.groups.get(g.id) && cur.groups.get(g.id).notes;
      return `<li class="grp" style="--tc: var(${b.tc(g)})">
        <label class="chapter">
          <input type="checkbox" data-g="${g.id}" ${sel.has(g.id) ? "checked" : ""}>
          <span class="num">${esc(b.num(g))}</span>
          <span class="title">${esc(g.title)}<span class="meta">${meta}</span></span>
          <span class="bar" aria-hidden="true"><i class="b-ok" style="width:${(100 * t.ok) / t.total}%"></i><i class="b-miss" style="width:${(100 * t.miss) / t.total}%"></i></span>
        </label>
        <a class="notes" href="${study.href}" aria-label="${esc(study.text)}: ${esc(study.long)}">${study.text}</a>
        ${notes && notes.length ? `<details class="patterns"><summary>Patterns that keep coming up</summary><ul>${notes.map((n) => `<li>${esc(n)}</li>`).join("")}</ul></details>` : ""}
      </li>`;
    }).join("");
  }

  function renderHome() {
    const bank = cur.bank, b = BANK[bank], st = S();
    const tally = Store.tally(bank);
    const recent = Store.recent(bank, 60);
    const recentOk = sum(recent);
    const sel = new Set(bk(bank).selected);
    const selCount = groupsOf(bank).filter((g) => sel.has(g.id)).reduce((a, g) => a + g.count, 0);
    const s = liveSession(bank);
    const nSaved = Store.savedIds(bank).length;
    const missed = tally.all.miss;

    app.innerHTML = `
      ${masthead(bank)}

      ${s ? `<section class="resume" aria-label="Unfinished quiz">
          <p><b>${esc(s.title)}</b><br>Question ${s.i + 1} of ${s.ids.length}, ${sum(sessionResults(s))} right so far</p>
          <button class="btn primary" data-act="resume">Resume quiz</button>
        </section>` : ""}

      <section class="chart-wrap" aria-label="Recent accuracy">
        <div class="chart-head">
          <h2>Your last ${recent.length ? plural(recent.length, "answer") : "answers"}</h2>
          ${recent.length ? `<span><span class="big">${pct(recentOk, recent.length)}%</span> <span class="muted">right, ${fmt(tally.all.tried)} of ${fmt(tally.all.total)} questions tried</span></span>` : ""}
        </div>
        ${runChart(recent)}
        ${chartKey()}
      </section>

      <nav class="quick" aria-label="Quick start">
        <button class="btn primary" data-act="mixed"><b>Mixed ${st.settings.mixedSize}</b><small>Random from all ${b.word}s</small></button>
        <button class="btn" data-act="saved"><b>Saved ${nSaved}</b><small>Review or practice</small></button>
        <button class="btn" data-act="missed" ${missed ? "" : "disabled"}><b>Missed ${missed}</b><small>Wrong on last try</small></button>
      </nav>

      <div class="section-head">
        <h2>${b.Word}s</h2>
        <div><button class="linkish" data-act="sel-all">Select all</button><button class="linkish" data-act="sel-none">Clear</button></div>
      </div>
      <ul class="chapters">${groupRows(bank, tally, sel)}</ul>

      <section class="options-panel" aria-label="Quiz options">
        <h3>Quiz options</h3>
        <label class="toggle"><input type="checkbox" data-set="shuffleQ" ${st.settings.shuffleQ ? "checked" : ""}>
          <span>Shuffle question order<small>Off keeps the source order within each ${b.word}.</small></span></label>
        <label class="toggle"><input type="checkbox" data-set="shuffleOpts" ${st.settings.shuffleOpts ? "checked" : ""}>
          <span>Shuffle the A–D choices<small>${bank === "claude" ? "In the source PDF, B is the right answer 56% of the time. Shuffling stops you learning the letter instead of the concept." : "Shuffling stops you learning which letter tends to be right instead of the concept."}</small></span></label>
        <div class="field"><label for="target">Target score</label><input id="target" type="number" min="0" max="100" step="1" data-set="target" value="${esc(st.settings.target)}"> <span>%</span></div>
        <div class="field"><label for="mixed">Mixed quiz size</label>
          <select id="mixed" data-set="mixedSize">${[10, 25, 50, 100].map((n) => `<option ${Number(st.settings.mixedSize) === n ? "selected" : ""}>${n}</option>`).join("")}</select></div>
      </section>

      <p class="footnote">Every answer, saved question and setting is stored as you go and saved to your server. <a href="#/sync">Sync and backup</a></p>

      <div class="startbar"><div class="inner">
        <p>${sel.size ? `${plural(sel.size, b.word)} selected, ${selCount} questions` : `Tick ${b.word}s to practice them`}</p>
        <button class="btn primary" data-act="start" ${sel.size ? "" : "disabled"}>Start quiz</button>
      </div></div>`;
    fitCharts(app);
  }

  function explanationHtml(paras) {
    return paras.map((p) => {
      const m = p.match(/^(Distractor DNA|Distractor logic|DNA trap|DNA mimicry|DNA|Ref|Reference|References)\s*:\s*/);
      if (!m) return `<p>${esc(p)}</p>`;
      const isRef = /^Ref/.test(m[1]);
      return `<p class="${isRef ? "ref" : ""}"><span class="lbl">${isRef ? "Source" : "Traps"}:</span> ${esc(p.slice(m[0].length))}</p>`;
    }).join("");
  }
  // Prep questions: the explanation, the reasoning for the other options, the source, and flags
  function prepExplanationHtml(q) {
    return `${q.x.map((p) => `<p>${esc(p)}</p>`).join("")}
      ${q.w && q.w.length ? `<div class="why-others"><h4>Why the others are wrong</h4>${q.w.map((p) => `<p>${esc(p)}</p>`).join("")}</div>` : ""}
      ${q.r ? `<p class="ref"><span class="lbl">Source:</span> ${esc(q.r)}</p>` : ""}
      ${q.m ? `<p class="flag often"><span class="lbl">Often missed:</span> ${esc(q.m)}</p>` : ""}
      ${q.c ? `<p class="flag keycheck"><span class="lbl">Check this:</span> ${esc(q.c)}</p>` : ""}`;
  }
  const explain = (q) => (cur.bank === "claude" ? explanationHtml(q.x) : prepExplanationHtml(q));
  const contextHtml = (q) => (q.ctx || []).map((c) => `<div class="context"><b>From question ${c.n}</b>${esc(c.q)}</div>`).join("");

  function renderQuiz({ justAnswered = false } = {}) {
    const bank = cur.bank, b = BANK[bank], s = bk(bank).session;
    if (!s || s.done) return go(bank, "home");
    const id = s.ids[s.i];
    const q = cur.byId.get(id);
    if (!q) { s.i = Math.min(s.i + 1, s.ids.length - 1); return renderQuiz(); }
    const perm = s.perm[id];
    const picked = id in s.picks ? s.picks[id] : null;
    const answered = picked !== null;
    const shuffled = perm.some((v, i) => v !== i);
    const results = sessionResults(s);
    const ok = sum(results);
    const last = s.i === s.ids.length - 1;
    const saved = Store.isSaved(id);
    const g = cur.groups.get(q.g);

    const choices = perm.map((orig, d) => {
      let cls = "choice";
      if (answered && orig === q.a) cls += " is-right";
      else if (answered && orig === picked) cls += " is-wrong";
      return `<li><button class="${cls}" data-act="answer" data-i="${d}" ${answered ? "disabled" : ""} aria-label="${LETTERS[d]}: ${esc(q.o[orig])}${answered && orig === q.a ? " (correct answer)" : ""}${answered && orig === picked && orig !== q.a ? " (your answer)" : ""}">
          <span class="key">${LETTERS[d]}</span><span>${esc(q.o[orig])}</span>${answered && shuffled ? `<span class="orig">was ${LETTERS[orig]}</span>` : ""}
        </button></li>`;
    }).join("");

    let verdict = "";
    if (answered) {
      const right = picked === q.a;
      const study = b.study(g);
      verdict = `<section class="verdict ${right ? "ok" : "miss"}" aria-live="polite">
          <h3>${right ? "Correct" : `Not quite. The answer is ${LETTERS[perm.indexOf(q.a)]}.`}</h3>
          ${explain(q)}
          ${shuffled ? `<p class="note">Letters inside the explanation follow the source's original order, shown as "was …" on each choice.</p>` : ""}
          <p class="study"><a href="${study.href}">${esc(study.long)}</a></p>
        </section>`;
    }

    app.innerHTML = `
      <div class="quizbar">
        <button class="btn quiet small" data-act="home">${esc(b.name)}</button>
        <span class="where">${esc(s.title)}</span>
        <button class="btn small save-btn" data-act="save" aria-pressed="${saved}">${saved ? ICON_SAVE : ICON_UNSAVED}<span>${saved ? "Saved" : "Save"}</span></button>
      </div>
      <div class="progress" aria-hidden="true"><i style="width:${(100 * (s.i + (answered ? 1 : 0))) / s.ids.length}%"></i></div>

      <article class="qsheet ${justAnswered ? "pop" : ""}" aria-labelledby="stem">
        <div class="qnum"><strong>${s.i + 1}</strong><span>of ${s.ids.length}. ${esc(qTitle(q))}</span></div>
        ${contextHtml(q)}
        <p class="stem" id="stem" tabindex="-1">${esc(q.q)}</p>
        <ul class="choices">${choices}</ul>
        ${verdict}
        <p class="keys-hint">Keys: <kbd>A</kbd>–<kbd>D</kbd> or <kbd>1</kbd>–<kbd>4</kbd> to answer, <kbd>Enter</kbd> for next, <kbd>S</kbd> to save.</p>
      </article>

      <div class="nextbar"><div class="inner">
        <span class="score">${ok} of ${results.length} right</span>
        ${answered
          ? `<button class="btn primary" data-act="next">${last ? "See results" : "Next question"}</button>`
          : `<button class="btn quiet" data-act="next">${last ? "Skip and finish" : "Skip"}</button>`}
      </div></div>`;

    if (justAnswered) {
      const v = app.querySelector(".verdict");
      if (v && v.getBoundingClientRect().top > window.innerHeight - 140) {
        v.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
      }
      const nb = app.querySelector('.nextbar [data-act="next"]');
      if (nb) nb.focus({ preventScroll: true });
    } else {
      const stem = document.getElementById("stem");
      if (stem) stem.focus({ preventScroll: true });
    }
  }

  function reviewItem(id, { showUnsave = false } = {}) {
    const q = cur.byId.get(id);
    if (!q) return "";
    return `<li><details>
        <summary><span class="tag">${esc(shortTag(q))}</span><span>${esc(q.q)}</span></summary>
        <div class="body">
          ${contextHtml(q)}
          <ol>${q.o.map((o, i) => `<li class="${i === q.a ? "right" : ""}">${esc(o)}${i === q.a ? " (answer)" : ""}</li>`).join("")}</ol>
          <div class="verdict" style="margin-top:0;border-top:0;padding-top:0">${explain(q)}</div>
          ${showUnsave ? `<button class="btn small quiet" data-act="unsave" data-id="${id}">Remove from saved</button>` : ""}
        </div>
      </details></li>`;
  }

  function reviewGroups(missed) {
    if (!missed.length) return "";
    const by = new Map();
    for (const id of missed) { const g = Store.groupOf(id); by.set(g, (by.get(g) || 0) + 1); }
    const b = BANK[cur.bank];
    const rows = groupsOf(cur.bank).filter((g) => by.has(g.id));
    return `<section class="panel" aria-label="Where to review">
        <h3>Go back to the notes</h3>
        <ul class="review-chs">${rows.map((g) => `<li><a href="${b.study(g).href}">${esc(b.study(g).long)}</a> <span class="muted-small">${plural(by.get(g.id), "question")} missed${cur.bank === "prep" ? ` in ${esc(g.title)}` : ""}</span></li>`).join("")}</ul>
      </section>`;
  }

  function renderResults() {
    const bank = cur.bank, b = BANK[bank], s = bk(bank).session;
    if (!s) return go(bank, "home");
    const results = sessionResults(s);
    const ok = sum(results);
    const missed = s.ids.filter((id) => id in s.picks && !Store.isRight(id, s.picks[id]));
    const skipped = s.ids.length - results.length;
    const p = pct(ok, results.length);
    const target = Number(S().settings.target) || 0;
    app.innerHTML = `
      <div class="quizbar"><button class="btn quiet small" data-act="home">${esc(b.name)}</button><span class="where">${esc(s.title)}</span><span></span></div>
      <header class="result-head">
        <h2>${ok} / ${results.length}</h2>
        <p>${results.length ? `${p}% right${target ? (p >= target ? `, at or above your ${target}% target` : `, below your ${target}% target`) : ""}.` : "No questions answered."}${skipped ? ` ${plural(skipped, "question")} skipped.` : ""}</p>
      </header>
      <section class="chart-wrap" aria-label="This quiz">
        <div class="chart-head"><h2>This quiz</h2></div>
        ${runChart(results)}
        ${chartKey()}
      </section>
      <div class="actions">
        ${missed.length ? `<button class="btn primary" data-act="retry-missed">Practice the ${missed.length} you missed</button>` : ""}
        <button class="btn" data-act="restart">Start this set again</button>
        <button class="btn quiet" data-act="home">Back to ${esc(b.name)}</button>
      </div>
      ${reviewGroups(missed)}
      ${missed.length ? `<div class="section-head"><h2>Missed in this quiz</h2></div><ul class="saved-list">${missed.map((id) => reviewItem(id)).join("")}</ul>` : ""}`;
    fitCharts(app);
  }

  function renderSaved() {
    const bank = cur.bank, b = BANK[bank];
    const ids = sortIds(Store.savedIds(bank)).filter((id) => cur.byId.has(id));
    app.innerHTML = `
      <div class="quizbar"><button class="btn quiet small" data-act="home">${esc(b.name)}</button><span class="where">Saved questions</span><span></span></div>
      <div class="section-head"><h2>Saved questions (${ids.length})</h2></div>
      ${ids.length
        ? `<div class="actions"><button class="btn primary" data-act="practice-saved">Practice saved questions</button></div>
           <ul class="saved-list">${ids.map((id) => reviewItem(id, { showUnsave: true })).join("")}</ul>`
        : `<div class="empty-state"><h3>Nothing saved yet</h3><p>During a quiz, press Save (or the <kbd>S</kbd> key) on any question you want to come back to. It will show up here.</p>
           <button class="btn primary" data-act="home">Pick ${b.word}s</button></div>`}`;
  }

  /* ---------------- events ----------------
     Listeners sit on the document because the quiz container is re-created on every visit. */
  const inQuiz = (e) => app && document.body.contains(app) && app.contains(e.target);

  document.addEventListener("click", (e) => {
    if (!inQuiz(e) || !cur) return;
    const t = e.target.closest("[data-act]");
    if (!t || t.disabled) return;
    const bank = cur.bank, st = S(), s = bk(bank).session;
    switch (t.dataset.act) {
      case "answer": answer(Number(t.dataset.i)); break;
      case "next": next(); break;
      case "save": if (s) { toggleSave(s.ids[s.i]); renderQuiz(); } break;
      case "unsave": toggleSave(t.dataset.id); renderSaved(); break;
      case "home": go(bank, "home"); break;
      case "resume": go(bank, "quiz"); break;
      case "saved": go(bank, "saved"); break;
      case "practice-saved": startSession(bank, "Saved questions", Store.savedIds(bank)); break;
      case "missed": startMissed(bank); break;
      case "mixed": startMixed(bank); break;
      case "retry": delete loaded[bank]; cur = null; show(bank, viewNow() ? viewNow().view : "home"); break;
      case "start": {
        const sel = new Set(bk(bank).selected);
        const gs = groupsOf(bank).filter((g) => sel.has(g.id));
        const name = gs.length === 1 ? BANK[bank].session(gs[0]) : `${gs.length} ${BANK[bank].word}s`;
        startSession(bank, name, gs.flatMap((g) => idsOfGroup(bank, g.id)));
        break;
      }
      case "sel-all": bk(bank).selected = groupsOf(bank).map((g) => g.id); bk(bank).selectedT = Store.now(); Store.commit(); renderHome(); break;
      case "sel-none": bk(bank).selected = []; bk(bank).selectedT = Store.now(); Store.commit(); renderHome(); break;
      case "retry-missed": if (s) startSession(bank, "Missed in last quiz", s.ids.filter((id) => id in s.picks && !Store.isRight(id, s.picks[id]))); break;
      case "restart": if (s) startSession(bank, s.title, s.ids.slice()); break;
    }
  });

  document.addEventListener("change", (e) => {
    if (!inQuiz(e) || !cur) return;
    const t = e.target, bank = cur.bank, st = S();
    if (t.dataset.g) {
      const sel = new Set(bk(bank).selected);
      t.checked ? sel.add(t.dataset.g) : sel.delete(t.dataset.g);
      bk(bank).selected = groupsOf(bank).map((g) => g.id).filter((id) => sel.has(id));
      bk(bank).selectedT = Store.now();
      Store.commit();
      const y = window.scrollY;
      renderHome();
      window.scrollTo(0, y);
      const again = app.querySelector(`input[data-g="${t.dataset.g}"]`);
      if (again) again.focus({ preventScroll: true });
    } else if (t.dataset.set) {
      const key = t.dataset.set;
      if (t.type === "checkbox") st.settings[key] = t.checked;
      else if (key === "target") st.settings.target = Math.min(100, Math.max(0, Math.round(Number(t.value) || 0)));
      else st.settings[key] = Number(t.value);
      Store.touchSettings();
      const y = window.scrollY;
      renderHome();
      window.scrollTo(0, y);
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || !cur) return;
    if (/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return;
    const here = viewNow();
    const s = here && bk(here.bank).session;
    if (!onQuizPage() || here.view !== "quiz" || here.bank !== cur.bank || !s || s.done) return;
    const id = s.ids[s.i];
    const answered = id in s.picks;
    const k = e.key.toLowerCase();
    const letters = ["a", "b", "c", "d"].indexOf(k);
    const idx = letters >= 0 ? letters : ["1", "2", "3", "4"].indexOf(k);
    if (idx >= 0 && !answered) {
      e.preventDefault();
      answer(idx);
    } else if ((k === "enter" || k === "arrowright" || k === "n") && answered) {
      if (k === "enter" && e.target.closest && e.target.closest("button") && !e.target.closest('[data-act="answer"]')) return;
      e.preventDefault();
      next();
    } else if (k === "s") {
      e.preventDefault();
      toggleSave(id);
      renderQuiz();
    }
  });

  /* =====================================================================
     Practice panels on the study pages: numbers only, so no question file is needed until a quiz starts
     ===================================================================== */
  function chapterStats(n) {
    const t = Store.tally("claude").groups[String(n)];
    return t ? Object.assign({ ids: idsOfGroup("claude", String(n)) }, t) : null;
  }
  const missedInGroup = (bank, gid) => missedIdsOf(bank).filter((id) => Store.groupOf(id) === gid);

  function panelHtml(bank) {
    const b = BANK[bank], st = S(), t = Store.tally(bank).all;
    const recent = Store.recent(bank, 60);
    const s = liveSession(bank);
    return `<section class="practice-panel" aria-label="${esc(b.name)}">
        <header>
          <div><h3><a href="#/${bank}">${esc(b.name)}</a></h3>
            <p class="muted">${t.tried ? `${fmt(t.tried)} of ${fmt(t.total)} tried, ${pct(t.ok, t.tried)}% right on the last try` : `${fmt(t.total)} questions, none tried yet`}</p></div>
          ${recent.length ? `<div class="mini-big"><b>${pct(sum(recent), recent.length)}%</b><span>last ${recent.length}</span></div>` : ""}
        </header>
        <span class="bar" aria-hidden="true"><i class="b-ok" style="width:${(100 * t.ok) / t.total}%"></i><i class="b-miss" style="width:${(100 * t.miss) / t.total}%"></i></span>
        <div class="actions">
          <button class="btn primary" data-dact="mixed" data-bank="${bank}">Mixed ${st.settings.mixedSize}</button>
          <button class="btn" data-dact="missed" data-bank="${bank}" ${t.miss ? "" : "disabled"}>Missed ${t.miss}</button>
          ${s ? `<button class="btn" data-dact="resume" data-bank="${bank}">Resume quiz</button>` : `<a class="btn" href="#/${bank}">Choose ${b.word}s</a>`}
        </div>
      </section>`;
  }

  function chapterPanelHtml(n) {
    const c = chapterStats(n);
    if (!c || !c.total) return "";
    const s = liveSession("claude");
    const unfinished = s && Object.keys(s.picks).length ? s : null;
    const line = c.tried
      ? `${c.tried} of ${c.total} tried: ${c.ok} right on the last try (${pct(c.ok, c.tried)}%), ${c.miss} missed.`
      : `${c.total} practice questions on this chapter, none tried yet.`;
    return `<div class="ch-drill">
        <p>${line}</p>
        <span class="bar" aria-hidden="true"><i class="b-ok" style="width:${(100 * c.ok) / c.total}%"></i><i class="b-miss" style="width:${(100 * c.miss) / c.total}%"></i></span>
        <div class="actions">
          <button class="btn primary" data-dact="chapter" data-ch="${n}">Drill all ${c.total}</button>
          <button class="btn" data-dact="chapter-missed" data-ch="${n}" ${c.miss ? "" : "disabled"}>${c.miss ? `Practice the ${c.miss} missed` : "No missed questions"}</button>
          <a class="btn quiet" href="#/claude">Mix with other chapters</a>
        </div>
        ${unfinished ? `<p class="muted-small">Starting replaces your unfinished quiz, “${esc(unfinished.title)}” (question ${unfinished.i + 1} of ${unfinished.ids.length}). <button class="linkish" data-dact="resume" data-bank="claude">Resume it instead</button></p>` : ""}
      </div>`;
  }
  function chapterStatText(n) {
    const c = chapterStats(n);
    if (!c) return "";
    return c.tried ? `${pct(c.ok, c.tried)}% right, ${c.tried} of ${c.total} tried` : `${c.total} questions`;
  }

  // Fill the placeholders a page leaves: data-drill="panel:claude" | "chapter:N" | "stat:N"
  function panels(root) {
    root.querySelectorAll("[data-drill]").forEach((el) => {
      const [kind, arg] = el.dataset.drill.split(":");
      if (kind === "panel") el.innerHTML = panelHtml(arg);
      else if (kind === "trend") el.innerHTML = trendHtml();
      else if (kind === "chapter") el.innerHTML = chapterPanelHtml(Number(arg));
      else if (kind === "stat") el.textContent = chapterStatText(Number(arg));
    });
  }

  // Buttons on the study pages and the home page
  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-dact]");
    if (!t || t.disabled) return;
    const bank = t.dataset.bank || "claude", n = Number(t.dataset.ch);
    const g = groupOfId("claude", String(n));
    switch (t.dataset.dact) {
      case "resume": go(bank, "quiz"); break;
      case "mixed": startMixed(bank); break;
      case "missed": startMissed(bank); break;
      case "chapter": startSession("claude", BANK.claude.session(g), idsOfGroup("claude", String(n))); break;
      case "chapter-missed": startSession("claude", `Chapter ${n}: missed questions`, missedInGroup("claude", String(n))); break;
    }
  });

  Store.on(rerender);

  window.Quiz = {
    show, panels, title, banks: BANK,
    count: (bank) => IDX[bank].total,
    chapterCount: (n) => { const g = groupOfId("claude", String(n)); return g ? g.count : 0; },
  };
})();
