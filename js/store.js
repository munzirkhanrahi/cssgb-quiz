/* Store: the one progress record for the whole site, and its sync to your server.
   Everything you do is kept: every answer with its time, saved questions, settings, the quiz in
   progress for each question bank, and the study pages' progress. The browser keeps a copy so the
   site is instant and works offline; once a server is connected (see #/sync) every change is
   also saved there, and every laptop starts from what the server holds. */
(() => {
  "use strict";
  const G = window.G;
  const BANKS = G.index.banks;

  const STORE_KEY = "gbdrill.v1";      // the record in this browser (name kept so old progress carries over)
  const SERVER_KEY = "gbdrill.server"; // { url, key, rev, sig, lastSync }
  const LEGACY_SYNC = "gbdrill.sync";  // the old GitHub-gist sync, imported once when a server is connected
  const GIST_FILE = "green-belt-drill.json";
  const APP = "green-belt-drill";
  const ATTEMPTS_MAX = 20000;
  const DEFAULT_SETTINGS = { shuffleQ: true, shuffleOpts: true, target: 75, mixedSize: 25 };

  /* ---------------- question ids ----------------
     Claude questions are c{chapter}q{n}; Prep questions are {ov|df|ms|an|im|ct}{n}. The answer key
     for both lives in G.index, so scoring never needs the question files. */
  const ID_RE = /^(?:c(\d{1,2})q(\d{1,3})|(ov|df|ms|an|im|ct)(\d{1,3}))$/;
  function parseId(id) {
    const m = typeof id === "string" && ID_RE.exec(id);
    if (!m) return null;
    return m[1] ? { bank: "claude", group: m[1], n: +m[2] } : { bank: "prep", group: m[3], n: +m[4] };
  }
  function answerOf(id) {
    const p = parseId(id);
    if (!p) return -1;
    const k = BANKS[p.bank].keys[p.group];
    return k && p.n >= 1 && p.n <= k.length ? +k[p.n - 1] : -1;
  }
  const validId = (id) => answerOf(id) >= 0;
  const bankOf = (id) => (parseId(id) || {}).bank || null;
  const groupOf = (id) => (parseId(id) || {}).group || null;
  const isRight = (id, pick) => pick === answerOf(id);
  const groupIds = (bank) => BANKS[bank].groups.map((g) => g.id);

  /* =====================================================================
     Data model (nothing is ever thrown away)
       attempts: [[time, questionId, pickedOriginalIndex], ...]   every answer ever given
       saved:    { questionId: { v: 1 | 0, t } }                  1 = saved, 0 = removed
       settings + settingsT                                       last change wins
       banks:    { claude|prep: { selected: [groupId], selectedT, session } }
                 session = the quiz in progress, resumes on any laptop; last change wins
       learn:    rev { "ch10/maps": {v,t} }   best { ch10: 6 }    w { "ch10/pareto10": {e,t} }
                 check { ch10: {a,s,h,t} }    last {h,t}
                 drills [[time, skillId, 1 | 0], ...]   every trainer problem answered, right (1) or not (0)
     ===================================================================== */
  const blankBank = () => ({ selected: [], selectedT: 0, session: null });
  const blank = () => ({
    v: 3,
    attempts: [],
    saved: {},
    settings: Object.assign({}, DEFAULT_SETTINGS),
    settingsT: 0,
    banks: { claude: blankBank(), prep: blankBank() },
    learn: { rev: {}, best: {}, w: {}, check: {}, drills: [], last: null },
  });

  const num = (x) => (typeof x === "number" && isFinite(x) ? x : 0);
  const isObj = (x) => x && typeof x === "object" && !Array.isArray(x);

  function cleanSession(s, bank, fallbackT) {
    if (!isObj(s) || !Array.isArray(s.ids) || !s.ids.length || s.ids.length > 1200 || !isObj(s.perm) || !isObj(s.picks)) return null;
    if (!s.ids.every((id) => bankOf(id) === bank && validId(id))) return null;
    const perm = {};
    for (const id of s.ids) {
      const p = s.perm[id];
      if (!Array.isArray(p) || p.length !== 4 || [0, 1, 2, 3].some((k) => !p.includes(k))) return null;
      perm[id] = p.slice();
    }
    const picks = {};
    for (const [id, p] of Object.entries(s.picks)) if (id in perm && Number.isInteger(p) && p >= 0 && p <= 3) picks[id] = p;
    return {
      title: String(s.title || "Quiz").slice(0, 120),
      ids: s.ids.slice(),
      perm,
      picks,
      i: Math.min(Math.max(0, Number.isInteger(s.i) ? s.i : 0), s.ids.length - 1),
      done: !!s.done,
      t: num(s.t) || fallbackT,
    };
  }

  const PATH_RE = /^(\d{1,4}(\.\d{1,4}){0,24})?$/;
  function cleanToolLog(e) {
    if (!Array.isArray(e)) return null;
    const out = [];
    for (const ev of e.slice(0, 600)) {
      if (!Array.isArray(ev) || typeof ev[1] !== "string" || !PATH_RE.test(ev[1])) continue;
      if (ev[0] === "k" && ev.length === 2) out.push(["k", ev[1]]);
      else if (ev[0] === "c" && typeof ev[2] === "boolean") out.push(["c", ev[1], ev[2]]);
      else if (ev[0] === "v" && (ev[2] === "input" || ev[2] === "change") && typeof ev[3] === "string") out.push(["v", ev[1], ev[2], ev[3].slice(0, 200)]);
    }
    return out;
  }
  const DRILLS_MAX = 5000;
  function cleanLearn(raw) {
    const out = { rev: {}, best: {}, w: {}, check: {}, drills: [], last: null };
    if (!isObj(raw)) return out;
    if (Array.isArray(raw.drills)) {
      const seen = new Set();
      for (const d of raw.drills) {
        if (!Array.isArray(d) || typeof d[0] !== "number" || !isFinite(d[0]) || typeof d[1] !== "string" || !/^[a-z0-9]{2,24}$/.test(d[1]) || (d[2] !== 0 && d[2] !== 1)) continue;
        const key = d[0] + "|" + d[1];
        if (seen.has(key)) continue;
        seen.add(key);
        out.drills.push([d[0], d[1], d[2]]);
      }
      out.drills.sort((a, b) => a[0] - b[0]);
      if (out.drills.length > DRILLS_MAX) out.drills = out.drills.slice(-DRILLS_MAX);
    }
    if (isObj(raw.w)) {
      for (const [k, r] of Object.entries(raw.w)) {
        if (!/^[a-z0-9-]{1,20}\/[a-z0-9]{1,30}(-\d{1,2})?$/.test(k) || !r) continue;
        const e = cleanToolLog(r.e);
        if (e) out.w[k] = { e, t: num(r.t) };
      }
    }
    if (isObj(raw.check)) {
      for (const [k, r] of Object.entries(raw.check)) {
        if (!/^ch\d{1,2}$/.test(k) || !r || !Array.isArray(r.a) || r.a.length > 30) continue;
        const a = r.a.map((x) => (Number.isInteger(x) && x >= 0 && x <= 5 ? x : null));
        const h = Array.isArray(r.h) ? r.h.filter((x) => Array.isArray(x) && typeof x[0] === "number" && Number.isInteger(x[1]) && x[1] >= 0 && x[1] <= 30).slice(-30).map((x) => [x[0], x[1]]) : [];
        out.check[k] = { a, s: r.s === 1 ? 1 : 0, h, t: num(r.t) };
      }
    }
    if (raw.last && typeof raw.last.h === "string" && /^#\/[a-z0-9-]{1,20}(\/[a-z0-9-]{1,40})?$/.test(raw.last.h)) out.last = { h: raw.last.h, t: num(raw.last.t) };
    if (isObj(raw.rev)) {
      for (const [k, r] of Object.entries(raw.rev)) if (/^ch\d{1,2}\/[a-z0-9-]{1,40}$/.test(k) && r && (r.v === 0 || r.v === 1)) out.rev[k] = { v: r.v, t: num(r.t) };
    }
    if (isObj(raw.best)) {
      for (const [k, n] of Object.entries(raw.best)) if (/^ch\d{1,2}$/.test(k) && Number.isInteger(n) && n >= 0 && n <= 100) out.best[k] = n;
    }
    return out;
  }

  // Accepts the current format, older ones (v1, v2), backups and the server's copy.
  function sanitize(raw) {
    const out = blank();
    if (!isObj(raw)) return out;
    if (isObj(raw.data) && raw.app === APP) raw = raw.data;

    const sin = isObj(raw.settings) ? raw.settings : {};
    for (const k of Object.keys(DEFAULT_SETTINGS)) if (typeof sin[k] === typeof DEFAULT_SETTINGS[k]) out.settings[k] = sin[k];
    out.settings.target = Math.min(100, Math.max(0, Math.round(num(out.settings.target))));
    if (![10, 25, 50, 100].includes(out.settings.mixedSize)) out.settings.mixedSize = DEFAULT_SETTINGS.mixedSize;

    if (Array.isArray(raw.attempts)) {
      const seen = new Set();
      for (const a of raw.attempts) {
        if (!Array.isArray(a) || typeof a[0] !== "number" || !validId(a[1]) || !Number.isInteger(a[2]) || a[2] < -1 || a[2] > 3) continue;
        const key = a[0] + "|" + a[1];
        if (seen.has(key)) continue;
        seen.add(key);
        out.attempts.push([a[0], a[1], a[2]]);
      }
      if (isObj(raw.saved)) {
        for (const [id, r] of Object.entries(raw.saved)) if (validId(id) && r && (r.v === 0 || r.v === 1)) out.saved[id] = { v: r.v, t: num(r.t) };
      }
      out.settingsT = num(raw.settingsT);
    } else {
      // v1: saved was a list; history held counts. Rebuild an attempt log from the counts.
      let t = 1;
      if (Array.isArray(raw.saved)) for (const id of raw.saved) if (validId(id)) out.saved[id] = { v: 1, t: 1 };
      const hist = isObj(raw.history) ? raw.history : {};
      for (const [id, h] of Object.entries(hist)) {
        if (!validId(id) || !h || typeof h.s !== "number") continue;
        const s = Math.max(0, Math.floor(h.s));
        const c = Math.min(s, Math.max(0, Math.floor(num(h.c))));
        const results = [];
        if (h.l === 1) { for (let k = 0; k < s - c; k++) results.push(0); for (let k = 0; k < c; k++) results.push(1); }
        else { for (let k = 0; k < c; k++) results.push(1); for (let k = 0; k < s - c; k++) results.push(0); }
        for (const r of results) out.attempts.push([t++, id, r ? answerOf(id) : -1]);
      }
      out.settingsT = 1;
    }

    if (isObj(raw.banks)) {
      for (const b of Object.keys(BANKS)) {
        const rb = raw.banks[b];
        if (!isObj(rb)) continue;
        const ok = new Set(groupIds(b));
        out.banks[b] = {
          selected: Array.isArray(rb.selected) ? rb.selected.map(String).filter((g) => ok.has(g)) : [],
          selectedT: num(rb.selectedT),
          session: cleanSession(rb.session, b, 1),
        };
      }
    } else {
      // v1/v2 had a single drill (the Claude questions): chapter numbers and one session
      const ok = new Set(groupIds("claude"));
      out.banks.claude = {
        selected: Array.isArray(raw.selected) ? raw.selected.map(String).filter((g) => ok.has(g)) : [],
        selectedT: num(raw.selectedT) || (Array.isArray(raw.selected) ? 1 : 0),
        session: cleanSession(raw.session, "claude", 1),
      };
    }
    out.learn = cleanLearn(raw.learn);
    out.attempts.sort((a, b) => a[0] - b[0]);
    if (out.attempts.length > ATTEMPTS_MAX) out.attempts = out.attempts.slice(-ATTEMPTS_MAX);
    return out;
  }

  const newer = (a, b) => (!a ? b : !b ? a : b.t > a.t ? b : a); // last change wins (a wins ties)
  function lww(a, b) {
    const out = Object.assign({}, a);
    for (const [k, r] of Object.entries(b)) if (!out[k] || r.t > out[k].t) out[k] = r;
    return out;
  }

  // Combine two copies of the data without losing anything.
  function merge(a, b) {
    const out = blank();
    const byKey = new Map();
    for (const x of a.attempts) byKey.set(x[0] + "|" + x[1], x);
    for (const x of b.attempts) if (!byKey.has(x[0] + "|" + x[1])) byKey.set(x[0] + "|" + x[1], x);
    out.attempts = Array.from(byKey.values()).sort((p, q) => p[0] - q[0]).slice(-ATTEMPTS_MAX);
    out.saved = lww(a.saved, b.saved);
    const sb = b.settingsT > a.settingsT ? b : a;
    out.settings = Object.assign({}, sb.settings);
    out.settingsT = sb.settingsT;
    for (const k of Object.keys(BANKS)) {
      const x = a.banks[k], y = b.banks[k], pick = y.selectedT > x.selectedT ? y : x;
      out.banks[k] = { selected: pick.selected.slice(), selectedT: pick.selectedT, session: newer(x.session, y.session) };
    }
    const L = out.learn;
    L.rev = lww(a.learn.rev, b.learn.rev);
    L.w = lww(a.learn.w, b.learn.w);
    L.check = lww(a.learn.check, b.learn.check);
    L.best = Object.assign({}, a.learn.best);
    for (const [k, n] of Object.entries(b.learn.best)) if (n > (L.best[k] || 0)) L.best[k] = n;
    L.last = newer(a.learn.last, b.learn.last);
    const dk = new Map();
    for (const d of a.learn.drills) dk.set(d[0] + "|" + d[1], d);
    for (const d of b.learn.drills) if (!dk.has(d[0] + "|" + d[1])) dk.set(d[0] + "|" + d[1], d);
    L.drills = Array.from(dk.values()).sort((p, q) => p[0] - q[0]).slice(-DRILLS_MAX);
    return out;
  }

  // A cheap fingerprint: differs whenever anything differs (every change carries a newer time).
  function signature(s) {
    const maxT = (o) => { let m = 0; for (const r of Object.values(o)) if (r.t > m) m = r.t; return m; };
    const L = s.learn;
    const bankPart = Object.keys(BANKS).map((k) => { const b = s.banks[k]; return [b.selectedT, b.session ? b.session.t : 0].join(","); });
    return [
      s.attempts.length, s.attempts.length ? s.attempts[s.attempts.length - 1][0] : 0,
      Object.keys(s.saved).length, maxT(s.saved), s.settingsT, bankPart.join(";"),
      Object.keys(L.rev).length, maxT(L.rev), Object.keys(L.best).length, Object.values(L.best).reduce((a, n) => a + n, 0),
      Object.keys(L.w).length, maxT(L.w), Object.keys(L.check).length, maxT(L.check), L.last ? L.last.t : 0,
      L.drills.length, L.drills.length ? L.drills[L.drills.length - 1][0] : 0,
    ].join("|");
  }

  function maxStamp(s) {
    const L = s.learn;
    let m = s.attempts.length ? s.attempts[s.attempts.length - 1][0] : 0;
    const eat = (o) => { for (const r of Object.values(o)) if (r.t > m) m = r.t; };
    eat(s.saved); eat(L.rev); eat(L.w); eat(L.check);
    m = Math.max(m, s.settingsT, L.last ? L.last.t : 0, L.drills.length ? L.drills[L.drills.length - 1][0] : 0);
    for (const b of Object.values(s.banks)) m = Math.max(m, b.selectedT, b.session ? b.session.t : 0);
    return m;
  }

  /* ---------------- this browser's copy ---------------- */
  let storageOk = true;
  function readLocal() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      return raw ? sanitize(JSON.parse(raw)) : blank();
    } catch (e) {
      storageOk = false;
      return blank();
    }
  }
  let state = readLocal();
  let lastStamp = maxStamp(state);
  // Times only ever go up, even when this laptop's clock is behind the one that wrote the data.
  const now = () => (lastStamp = Math.max(Date.now(), lastStamp + 1));
  const adopt = (s) => { state = s; lastStamp = Math.max(lastStamp, maxStamp(s)); };

  function writeLocal() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(state));
      storageOk = true;
    } catch (e) {
      if (storageOk) G.toast && G.toast("This browser refused to store your progress. Connect your server so nothing is lost.");
      storageOk = false;
    }
  }

  const listeners = [];
  const emit = () => listeners.slice().forEach((fn) => { try { fn(); } catch (e) { console.error(e); } });

  // Every change goes through here: keep it in this browser right away, then send it to the server.
  function commit() {
    writeLocal();
    Sync.markDirty();
  }
  let soonTimer = null;
  function commitSoon(ms = 400) {
    clearTimeout(soonTimer);
    soonTimer = setTimeout(() => { soonTimer = null; commit(); }, ms);
  }
  const flushSoon = () => { if (soonTimer) { clearTimeout(soonTimer); soonTimer = null; commit(); } };

  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (e) { /* ignore */ }

  // Another tab of this site changed the data: fold it in.
  window.addEventListener("storage", (e) => {
    if (e.key !== STORE_KEY || !e.newValue) return;
    try {
      const other = sanitize(JSON.parse(e.newValue));
      if (signature(other) === signature(state)) return;
      adopt(merge(state, other));
      emit();
    } catch (err) { /* ignore */ }
  });

  /* ---------------- derived data ---------------- */
  let histCache = { key: "", map: {} };
  // id -> { s: tries, c: right, l: result of the last try (1 or 0) }
  function history() {
    const A = state.attempts;
    const key = A.length + ":" + (A.length ? A[A.length - 1][0] : 0);
    if (histCache.key === key) return histCache.map;
    const m = {};
    for (const [, id, pick] of A) {
      const ok = isRight(id, pick) ? 1 : 0;
      const h = m[id] || (m[id] = { s: 0, c: 0, l: 0 });
      h.s++; h.c += ok; h.l = ok;
    }
    histCache = { key, map: m };
    return m;
  }
  const isSaved = (id) => !!(state.saved[id] && state.saved[id].v === 1);
  const savedIds = (bank) => Object.entries(state.saved).filter(([id, r]) => r.v === 1 && (!bank || bankOf(id) === bank)).sort((x, y) => x[1].t - y[1].t).map(([id]) => id);

  // Per-group tallies for one bank: { groupId: { total, tried, ok, miss, missedIds } }, plus overall
  function tally(bank) {
    const hist = history();
    const out = {};
    const all = { total: BANKS[bank].total, tried: 0, ok: 0, miss: 0 };
    for (const g of BANKS[bank].groups) {
      const t = { total: g.count, tried: 0, ok: 0, miss: 0 };
      for (let n = 1; n <= g.count; n++) {
        const id = bank === "claude" ? `c${g.id}q${n}` : `${g.id}${n}`;
        const h = hist[id];
        if (!h) continue;
        t.tried++;
        if (h.l === 1) t.ok++; else t.miss++;
      }
      out[g.id] = t;
      all.tried += t.tried; all.ok += t.ok; all.miss += t.miss;
    }
    return { groups: out, all };
  }
  // The most recent n results (1 right, 0 missed) for one bank (or every bank when bank is null), oldest first
  function recent(bank, n) {
    const out = [];
    for (let i = state.attempts.length - 1; i >= 0 && out.length < n; i--) {
      const [, id, pick] = state.attempts[i];
      if (!bank || bankOf(id) === bank) out.push(isRight(id, pick) ? 1 : 0);
    }
    return out.reverse();
  }

  /* ---------------- study-page progress (used by core.js) ---------------- */
  const L = () => state.learn;
  const learn = {
    isReviewed: (k) => !!(L().rev[k] && L().rev[k].v === 1),
    setReviewed(k, on) { L().rev[k] = { v: on ? 1 : 0, t: now() }; commit(); },
    best: (ch) => L().best[ch] || 0,
    raiseBest(ch, n) { if (n > (L().best[ch] || 0)) { L().best[ch] = n; commit(); } },
    tool: (k) => (L().w[k] && L().w[k].e) || null,
    setTool(k, e) { L().w[k] = { e: e.slice(), t: now() }; commitSoon(); },
    check: (ch) => L().check[ch] || null,
    setCheck(ch, rec) { L().check[ch] = Object.assign({}, rec, { t: now() }); commitSoon(150); },
    last: () => L().last,
    setLast(h) { L().last = { h, t: now() }; commitSoon(1500); },
    // Trainer problems (see trainer.js): every answer is kept, right or not.
    drill(id, ok) { L().drills.push([now(), id, ok ? 1 : 0]); if (L().drills.length > DRILLS_MAX) L().drills.shift(); commitSoon(300); },
    // { skillId: { n: tries, ok: right, last: [most recent results, oldest first, up to 5] } }
    drillStats() {
      const m = {};
      for (const [, id, ok] of L().drills) {
        const r = m[id] || (m[id] = { n: 0, ok: 0, last: [] });
        r.n++; r.ok += ok; r.last.push(ok); if (r.last.length > 5) r.last.shift();
      }
      return m;
    },
    drillCount: () => L().drills.length,
  };

  /* =====================================================================
     Server sync. The server keeps one copy and a revision number. We pull and merge when the page
     opens or comes back to the front, and push after a change; a push that finds a newer revision
     is answered with "pull first", so two laptops can't overwrite each other.
     ===================================================================== */
  const clock = (t) => new Date(t).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

  const Sync = (() => {
    let cfg = {};
    try { cfg = JSON.parse(localStorage.getItem(SERVER_KEY) || "{}") || {}; } catch (e) { cfg = {}; }
    let status = cfg.url && cfg.key ? { s: "idle" } : { s: "off" };
    let timer = null, running = null, again = false, wantPull = true;

    const saveCfg = () => { try { localStorage.setItem(SERVER_KEY, JSON.stringify(cfg)); } catch (e) { /* ignore */ } };
    const enabled = () => !!(cfg.url && cfg.key);
    const base = () => cfg.url.replace(/\/+$/, "");

    function setStatus(s, msg) {
      status = { s, msg };
      paintChip();
    }

    async function call(path, { method = "GET", body, headers = {}, keepalive = false } = {}) {
      const res = await fetch(base() + path, {
        method, body, keepalive, cache: "no-store",
        headers: Object.assign({ Authorization: "Bearer " + cfg.key }, headers),
      });
      return res;
    }
    function fail(res) {
      const err = new Error("Server said " + res.status);
      err.status = res.status;
      return err;
    }

    const payload = () => JSON.stringify({ app: APP, v: 3, updated: new Date().toISOString(), data: state });
    async function gzip(text) {
      const stream = new Blob([text]).stream().pipeThrough(new CompressionStream("gzip"));
      return new Response(stream).arrayBuffer();
    }
    async function encode(text) {
      if (typeof CompressionStream === "function" && text.length > 2000) {
        return { body: await gzip(text), headers: { "Content-Type": "application/octet-stream", "X-Body-Encoding": "gzip" } };
      }
      return { body: text, headers: { "Content-Type": "application/json" } };
    }

    // The server's reply is the saved record itself; its revision travels in the X-Rev header.
    // 200 = the record, 204 = nothing newer than ?since, 404 = the server is still empty.
    async function pull() {
      const res = await call("/state" + (cfg.rev != null ? "?since=" + cfg.rev : ""));
      const rev = Number(res.headers.get("X-Rev") || 0);
      if (res.status === 204) return { rev, unchanged: true };
      if (res.status === 404) return { rev, data: null };
      if (!res.ok) throw fail(res);
      return { rev, data: await res.json() };
    }
    async function push() {
      const { body, headers } = await encode(payload());
      const res = await call("/state", { method: "PUT", body, headers: Object.assign({ "If-Match": String(cfg.rev == null ? 0 : cfg.rev) }, headers) });
      if (res.status === 412) return { conflict: true };
      if (!res.ok) throw fail(res);
      return res.json();
    }

    // One round: pull and merge if needed, then push if the server is missing anything.
    async function syncOnce() {
      let changedHere = false;
      for (let round = 0; round < 4; round++) {
        if (wantPull || cfg.rev == null) {
          const r = await pull();
          if (!r.unchanged) {
            const remote = sanitize(r.data);
            const before = signature(state);
            const merged = r.data ? merge(state, remote) : state;
            adopt(merged);
            if (signature(merged) !== before) { changedHere = true; writeLocal(); }
            cfg.sig = r.data ? signature(remote) : "";
          }
          cfg.rev = r.rev;
          wantPull = false;
        }
        if (signature(state) === cfg.sig) break;
        const res = await push();
        if (res.conflict) { wantPull = true; continue; }
        cfg.rev = res.rev;
        cfg.sig = signature(state);
        break;
      }
      cfg.dirty = signature(state) !== cfg.sig;
      cfg.lastSync = Date.now();
      saveCfg();
      return changedHere;
    }

    async function run() {
      if (!enabled()) return;
      if (running) { again = true; return running; }
      if (!navigator.onLine) { setStatus("offline"); return; }
      setStatus("syncing");
      running = (async () => {
        try {
          const changedHere = await syncOnce();
          if (cfg.dirty) { setStatus("pending"); schedule(5000); } // another laptop kept winning the race; try again shortly
          else setStatus("ok");
          if (changedHere) emit();
        } catch (e) {
          handleError(e);
        } finally {
          running = null;
          if (again) { again = false; schedule(500); }
        }
      })();
      return running;
    }

    function handleError(e) {
      if (e.status === 401 || e.status === 403) setStatus("error", "The server didn't accept this laptop's access key. Open your setup link again, or paste the key on the Sync screen.");
      else if (e.status === 429 || e.status === 503) setStatus("error", "The server is busy. Your progress is safe here and will be saved there shortly.");
      else if (!navigator.onLine) setStatus("offline");
      else setStatus("error", "Couldn't reach your server. Your progress is safe in this browser and will be saved there when the connection is back.");
    }

    function schedule(ms = 1500) {
      if (!enabled()) return;
      clearTimeout(timer);
      timer = setTimeout(run, ms);
    }
    function markDirty() {
      if (!enabled()) return;
      cfg.dirty = true;
      saveCfg();
      if (status.s !== "syncing") setStatus("pending");
      schedule();
    }

    // Leaving the page: send what hasn't gone yet without waiting for the timer.
    let flushedSig = "";
    async function flush() {
      flushSoon();
      const sig = signature(state);
      if (!enabled() || sig === cfg.sig || sig === flushedSig) return;
      flushedSig = sig;
      clearTimeout(timer);
      try {
        const text = payload();
        const small = text.length < 60000;
        const { body, headers } = small ? { body: text, headers: { "Content-Type": "application/json" } } : await encode(text);
        if (!small && body.byteLength > 60000) return; // too big to send while closing; the next visit sends it
        call("/state", { method: "PUT", body, keepalive: true, headers: Object.assign({ "If-Match": String(cfg.rev == null ? 0 : cfg.rev) }, headers) })
          .then(async (r) => {
            if (r.ok) { const j = await r.json(); cfg.rev = j.rev; cfg.sig = sig; cfg.dirty = false; cfg.lastSync = Date.now(); saveCfg(); }
            else { flushedSig = ""; schedule(2000); } // e.g. another laptop saved first: the normal round pulls, merges and sends
          })
          .catch(() => { flushedSig = ""; schedule(2000); });
      } catch (e) { flushedSig = ""; /* the next visit sends it */ }
    }

    // Import the old GitHub-gist copy once, so nothing saved there is lost when moving to a server.
    async function importGist() {
      let old = {};
      try { old = JSON.parse(localStorage.getItem(LEGACY_SYNC) || "{}") || {}; } catch (e) { old = {}; }
      if (!old.token || !old.gistId) return 0;
      try {
        const res = await fetch("https://api.github.com/gists/" + old.gistId, { cache: "no-store", headers: { Accept: "application/vnd.github+json", Authorization: "Bearer " + old.token } });
        if (!res.ok) return 0;
        const g = await res.json();
        const f = g.files && g.files[GIST_FILE];
        if (!f) return 0;
        const text = f.truncated && f.raw_url ? await (await fetch(f.raw_url, { cache: "no-store" })).text() : f.content;
        const before = state.attempts.length;
        adopt(merge(state, sanitize(JSON.parse(text))));
        localStorage.removeItem(LEGACY_SYNC);
        return state.attempts.length - before;
      } catch (e) { return 0; }
    }

    // Try a server address and key; on success keep them and do the first sync.
    async function connect(url, key) {
      url = String(url || "").trim().replace(/\/+$/, "");
      key = String(key || "").trim();
      if (!/^https:\/\/[^\s/]+(\/[^\s]*)?$/.test(url) && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(url)) return { ok: false, msg: "That doesn't look like a server address. It should start with https://." };
      if (!key) return { ok: false, msg: "Paste the access key too." };
      const prev = cfg;
      cfg = { url, key };
      try {
        const res = await call("/ping");
        if (res.status === 401 || res.status === 403) throw Object.assign(new Error("key"), { status: 401 });
        if (!res.ok) throw fail(res);
        const info = await res.json();
        if (!info || info.app !== APP) throw new Error("not ours");
      } catch (e) {
        cfg = prev;
        return { ok: false, msg: e.status === 401 ? "The server didn't accept that key. Check you copied all of it." : "Couldn't reach that server. Check the address and your connection." };
      }
      saveCfg();
      setStatus("syncing");
      wantPull = true;
      const fromGist = await importGist();
      try {
        const changedHere = await syncOnce();
        setStatus("ok");
        if (changedHere || fromGist) emit();
        return { ok: true, merged: changedHere, fromGist };
      } catch (e) {
        handleError(e);
        return { ok: true, merged: false, fromGist, pending: true };
      }
    }

    function disconnect() {
      clearTimeout(timer);
      cfg = {};
      try { localStorage.removeItem(SERVER_KEY); } catch (e) { /* ignore */ }
      setStatus("off");
    }

    async function history() {
      const res = await call("/history");
      if (!res.ok) throw fail(res);
      return res.json();
    }
    async function snapshot(day) {
      const res = await call("/history/" + encodeURIComponent(day));
      if (!res.ok) throw fail(res);
      return res.json();
    }

    window.addEventListener("online", () => { wantPull = true; schedule(300); });
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") flush();
      else { wantPull = true; schedule(300); } // back in front: pick up what another laptop did
    });
    window.addEventListener("pagehide", flush);

    return {
      start: () => { if (enabled()) { wantPull = true; run(); } },
      run: () => { wantPull = true; return run(); },
      markDirty, connect, disconnect, enabled, history, snapshot,
      info: () => ({ url: cfg.url, lastSync: cfg.lastSync, status }),
    };
  })();

  function chipHtml() {
    const { status, lastSync } = Sync.info();
    const map = {
      off: ["warn", "Set up server sync", "Your progress is only in this browser. Open this to connect your server."],
      idle: ["", "Server connected", ""],
      pending: ["", "Saving…", ""],
      syncing: ["", "Saving…", ""],
      ok: ["good", lastSync ? `Saved ${clock(lastSync)}` : "Saved", "Saved to your server"],
      offline: ["warn", "Offline, will sync", "Offline. Saved in this browser and sent to your server when you are back online."],
      error: ["bad", "Sync problem", "Your server did not accept the last save. Open this for details."],
    };
    const [cls, text, tip] = map[status.s] || map.idle;
    return `<a class="sync-chip ${cls}" href="#/sync" data-sync-chip title="${G.esc(tip || text)}"><i aria-hidden="true"></i><span>${G.esc(text)}</span></a>`;
  }
  function paintChip() {
    document.querySelectorAll("[data-sync-chip]").forEach((el) => { el.outerHTML = chipHtml(); });
    const panel = document.getElementById("sync-status");
    if (panel && window.SyncPage) panel.innerHTML = window.SyncPage.statusHtml();
  }

  /* ---------------- backup file ---------------- */
  const exportJSON = () => JSON.stringify({ app: APP, v: 3, exported: new Date().toISOString(), data: state });
  // Merge a backup (or a server snapshot) into what's here. Returns how many answers were added.
  function importData(raw) {
    if (!isObj(raw) || raw.app !== APP) throw new Error("not ours");
    const before = state.attempts.length;
    const learnBefore = JSON.stringify(state.learn);
    adopt(merge(state, sanitize(raw)));
    commit();
    emit();
    return { added: state.attempts.length - before, learnChanged: JSON.stringify(state.learn) !== learnBefore };
  }

  // Settings, selections and sessions: small helpers the quiz uses so every change is stamped
  const touchSettings = () => { state.settingsT = now(); commit(); };
  const bank = (id) => state.banks[id];

  // One-time move of the first study guide's progress (kept under gbLearn.v1) into the record, so a
  // laptop that never opened the merged site doesn't lose its ticks and best scores.
  (function migrateOldGuide() {
    try {
      if (localStorage.getItem("gbLearn.migrated")) return;
      const old = JSON.parse(localStorage.getItem("gbLearn.v1") || "{}") || {};
      const L = state.learn;
      for (const [k, on] of Object.entries(isObj(old.rev) ? old.rev : {})) {
        if (on === true && /^ch\d{1,2}\/[a-z0-9-]{1,40}$/.test(k) && !L.rev[k]) L.rev[k] = { v: 1, t: 1 };
      }
      for (const [k, n] of Object.entries(isObj(old.best) ? old.best : {})) {
        if (/^ch\d{1,2}$/.test(k) && Number.isInteger(n) && n >= 0 && n <= 100 && n > (L.best[k] || 0)) L.best[k] = n;
      }
      localStorage.setItem("gbLearn.migrated", "1");
    } catch (e) { /* the old progress stays where it was */ }
  })();

  writeLocal(); // migrate an old record to the current format straight away
  const out = {
    get state() { return state; },
    now, commit, commitSoon, flushSoon, on: (fn) => listeners.push(fn),
    parseId, answerOf, bankOf, groupOf, isRight, validId, groupIds,
    history, tally, recent, isSaved, savedIds, bank, touchSettings, learn,
    sync: Sync, chipHtml, paintChip, exportJSON, importData, clock,
    _t: { blank, sanitize, merge, signature }, // for the test suite
  };
  window.Store = out;
  Sync.start();
})();
