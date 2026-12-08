/* CSSGB Prep sync server: one Cloudflare Worker and one D1 database.
   It stores a single record (your progress), a revision number that goes up with every save, and one
   saved copy per day for the last 60 days. The site sends and receives the record as it is; this
   server never needs to read it.

     GET  /            a plain "it's running" note (no data)
     GET  /ping        { app, ok, rev }                      needs the access key
     GET  /state       the record; header X-Rev = revision   200, 204 (nothing newer than ?since=N), 404 (empty)
     PUT  /state       replace the record; header If-Match = the revision you last saw
                       200 { rev } saved, 412 { rev } someone saved first (pull, merge, send again)
     GET  /history     [{ day, rev, bytes }] newest first
     GET  /history/YYYY-MM-DD   that day's saved copy

   Needs: a D1 database bound as DB, and a secret named ACCESS_KEY.
   Optional: ALLOWED_ORIGINS (comma separated; default is the GitHub Pages site), ALLOW_LOCALHOST=1 for testing. */

const APP = "green-belt-drill";
const DEFAULT_ORIGINS = ["https://munzirkhanrahi.github.io"];
const MAX_BODY = 6 * 1024 * 1024;   // as sent (compressed when the site compresses it)
const MAX_ROW_TEXT = 1900000;       // D1 allows 2 MB per row
const KEEP_DAYS = 60;

let schemaReady = null;
function ensureSchema(db) {
  if (!schemaReady) {
    schemaReady = db.batch([
      db.prepare("CREATE TABLE IF NOT EXISTS state (id INTEGER PRIMARY KEY CHECK (id = 1), rev INTEGER NOT NULL, updated INTEGER NOT NULL, enc TEXT NOT NULL, body TEXT NOT NULL)"),
      db.prepare("CREATE TABLE IF NOT EXISTS snapshots (day TEXT PRIMARY KEY, rev INTEGER NOT NULL, enc TEXT NOT NULL, body TEXT NOT NULL, bytes INTEGER NOT NULL)"),
    ]).catch((e) => { schemaReady = null; throw e; });
  }
  return schemaReady;
}

function originAllowed(origin, env) {
  const list = (env.ALLOWED_ORIGINS ? String(env.ALLOWED_ORIGINS).split(",") : DEFAULT_ORIGINS).map((s) => s.trim()).filter(Boolean);
  if (list.includes(origin)) return true;
  return env.ALLOW_LOCALHOST === "1" && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
}
function corsHeaders(request, env) {
  const origin = request.headers.get("Origin");
  if (!origin || !originAllowed(origin, env)) return {};
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Headers": "Authorization, Content-Type, If-Match, X-Body-Encoding",
    "Access-Control-Allow-Methods": "GET, PUT, OPTIONS",
    "Access-Control-Expose-Headers": "X-Rev",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}
function reply(request, env, body, status = 200, extra = {}, init = {}) {
  return new Response(body, Object.assign({
    status,
    headers: Object.assign({ "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" }, corsHeaders(request, env), extra),
  }, init));
}
const json = (request, env, obj, status = 200, extra = {}) =>
  reply(request, env, JSON.stringify(obj), status, Object.assign({ "Content-Type": "application/json" }, extra));

// Compare keys without leaking, through timing, how much of a guess was right.
async function keyOk(request, env) {
  const h = request.headers.get("Authorization") || "";
  const given = h.startsWith("Bearer ") ? h.slice(7) : "";
  const want = String(env.ACCESS_KEY || "").trim(); // a stray space or newline from pasting the secret must not lock you out
  if (!want || !given) return false;
  const enc = new TextEncoder();
  const [a, b] = await Promise.all([
    crypto.subtle.digest("SHA-256", enc.encode(given)),
    crypto.subtle.digest("SHA-256", enc.encode(want)),
  ]);
  const x = new Uint8Array(a), y = new Uint8Array(b);
  let d = 0;
  for (let i = 0; i < x.length; i++) d |= x[i] ^ y[i];
  return d === 0;
}

function toBase64(bytes) {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
function fromBase64(text) {
  const s = atob(text);
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}
// A stored record goes back out exactly as the site sent it (compressed ones stay compressed).
function recordResponse(request, env, row, extra = {}) {
  if (row.enc === "gzip") {
    // The bytes are already gzipped: say so, or the runtime would compress them a second time.
    return reply(request, env, fromBase64(row.body), 200, Object.assign({ "Content-Type": "application/json", "Content-Encoding": "gzip" }, extra), { encodeBody: "manual" });
  }
  return reply(request, env, row.body, 200, Object.assign({ "Content-Type": "application/json" }, extra));
}

async function readState(db) {
  return db.prepare("SELECT rev, enc, body FROM state WHERE id = 1").first();
}

async function putState(request, env) {
  const m = /^\d+$/.exec(request.headers.get("If-Match") || "");
  if (!m) return json(request, env, { error: "If-Match with the revision you last saw is required" }, 428);
  const expected = Number(m[0]);
  const declared = Number(request.headers.get("Content-Length") || 0);
  if (declared > MAX_BODY) return json(request, env, { error: "too large" }, 413);
  const buf = new Uint8Array(await request.arrayBuffer());
  if (!buf.length) return json(request, env, { error: "empty body" }, 400);
  if (buf.length > MAX_BODY) return json(request, env, { error: "too large" }, 413);

  let enc, body;
  if (request.headers.get("X-Body-Encoding") === "gzip") {
    if (buf[0] !== 0x1f || buf[1] !== 0x8b) return json(request, env, { error: "not gzip" }, 400);
    enc = "gzip";
    body = toBase64(buf);
  } else {
    enc = "json";
    body = new TextDecoder().decode(buf);
    if (body.trimStart()[0] !== "{") return json(request, env, { error: "not a record" }, 400);
  }
  if (body.length > MAX_ROW_TEXT) return json(request, env, { error: "too large" }, 413);

  const db = env.DB, now = Date.now();
  let changes;
  if (expected === 0) {
    const r = await db.prepare("INSERT INTO state (id, rev, updated, enc, body) VALUES (1, 1, ?, ?, ?) ON CONFLICT(id) DO NOTHING").bind(now, enc, body).run();
    changes = r.meta.changes;
  } else {
    const r = await db.prepare("UPDATE state SET rev = rev + 1, updated = ?, enc = ?, body = ? WHERE id = 1 AND rev = ?").bind(now, enc, body, expected).run();
    changes = r.meta.changes;
  }
  if (!changes) {
    const cur = await readState(db);
    return json(request, env, { error: "newer", rev: cur ? cur.rev : 0 }, 412, { "X-Rev": String(cur ? cur.rev : 0) });
  }
  const rev = expected + 1;
  const day = new Date(now).toISOString().slice(0, 10);
  const cutoff = new Date(now - KEEP_DAYS * 86400000).toISOString().slice(0, 10);
  await db.batch([
    db.prepare("INSERT INTO snapshots (day, rev, enc, body, bytes) VALUES (?, ?, ?, ?, ?) ON CONFLICT(day) DO UPDATE SET rev = excluded.rev, enc = excluded.enc, body = excluded.body, bytes = excluded.bytes").bind(day, rev, enc, body, buf.length),
    db.prepare("DELETE FROM snapshots WHERE day < ?").bind(cutoff),
  ]);
  return json(request, env, { rev }, 200, { "X-Rev": String(rev) });
}

async function handle(request, env) {
  const url = new URL(request.url);
  if (request.method === "OPTIONS") return reply(request, env, null, 204);
  if (url.pathname === "/" && request.method === "GET") {
    return reply(request, env, "CSSGB Prep sync server. It only talks to the CSSGB Prep site.\n", 200, { "Content-Type": "text/plain; charset=utf-8" });
  }
  if (!(await keyOk(request, env))) return json(request, env, { error: "unauthorized" }, 401);
  if (!env.DB) return json(request, env, { error: "database not connected" }, 500);
  await ensureSchema(env.DB);

  if (url.pathname === "/ping" && request.method === "GET") {
    const cur = await readState(env.DB);
    return json(request, env, { app: APP, ok: true, rev: cur ? cur.rev : 0 });
  }
  if (url.pathname === "/state") {
    if (request.method === "GET") {
      const row = await readState(env.DB);
      if (!row) return reply(request, env, null, 404, { "X-Rev": "0" });
      const since = url.searchParams.get("since");
      if (since !== null && Number(since) === row.rev) return reply(request, env, null, 204, { "X-Rev": String(row.rev) });
      return recordResponse(request, env, row, { "X-Rev": String(row.rev) });
    }
    if (request.method === "PUT") return putState(request, env);
    return json(request, env, { error: "method not allowed" }, 405);
  }
  if (url.pathname === "/history" && request.method === "GET") {
    const rows = await env.DB.prepare("SELECT day, rev, bytes FROM snapshots ORDER BY day DESC").all();
    return json(request, env, rows.results || []);
  }
  const h = /^\/history\/(\d{4}-\d{2}-\d{2})$/.exec(url.pathname);
  if (h && request.method === "GET") {
    const row = await env.DB.prepare("SELECT rev, enc, body FROM snapshots WHERE day = ?").bind(h[1]).first();
    return row ? recordResponse(request, env, row, { "X-Rev": String(row.rev) }) : json(request, env, { error: "no saved copy for that day" }, 404);
  }
  return json(request, env, { error: "not found" }, 404);
}

export default {
  async fetch(request, env) {
    try {
      return await handle(request, env);
    } catch (e) {
      console.error(e && e.stack || e);
      return json(request, env, { error: "server error" }, 500);
    }
  },
};
