/* Run with: npm install && npm test   (inside server/). Runs the real Worker and a real D1 database locally with Miniflare. */
import { Miniflare } from "miniflare";
import fs from "node:fs";
import zlib from "node:zlib";
import assert from "node:assert/strict";

const script = fs.readFileSync(new URL("../worker.js", import.meta.url), "utf8");
const mf = new Miniflare({
  modules: true, script, compatibilityDate: "2025-01-01",
  bindings: { ACCESS_KEY: "test-key-123", ALLOW_LOCALHOST: "1" },
  d1Databases: { DB: "test-db" },
});
const call = (path, { method = "GET", key = "test-key-123", headers = {}, body, origin } = {}) =>
  mf.dispatchFetch("http://worker.test" + path, {
    method, body, headers: Object.assign({}, key ? { Authorization: "Bearer " + key } : {}, origin ? { Origin: origin } : {}, headers),
  });
let n = 0;
const ok = (name) => console.log("  ok", ++n, name);

// a secret pasted with stray whitespace still works
{
  const padded = new Miniflare({ modules: true, script, compatibilityDate: "2025-01-01", bindings: { ACCESS_KEY: "  padded-key-1 \n" }, d1Databases: { DB: "padded-db" } });
  let r = await padded.dispatchFetch("http://worker.test/ping", { headers: { Authorization: "Bearer padded-key-1" } });
  assert.equal(r.status, 200);
  r = await padded.dispatchFetch("http://worker.test/ping", { headers: { Authorization: "Bearer padded-key" } });
  assert.equal(r.status, 401);
  const blank = new Miniflare({ modules: true, script, compatibilityDate: "2025-01-01", bindings: { ACCESS_KEY: "   " }, d1Databases: { DB: "blank-db" } });
  r = await blank.dispatchFetch("http://worker.test/ping", { headers: { Authorization: "Bearer " } });
  assert.equal(r.status, 401);
  await padded.dispose(); await blank.dispose();
  console.log("  ok 0 whitespace around the secret is ignored; an empty secret never matches");
}

// public landing + auth
let r = await call("/", { key: null }); assert.equal(r.status, 200); ok("landing page is public");
r = await call("/ping", { key: null }); assert.equal(r.status, 401); ok("ping without key -> 401");
r = await call("/ping", { key: "wrong" }); assert.equal(r.status, 401); ok("ping wrong key -> 401");
r = await call("/state", { key: "test-key-12" }); assert.equal(r.status, 401); ok("prefix of the key -> 401");
r = await call("/ping"); assert.equal(r.status, 200); let j = await r.json(); assert.deepEqual(j, { app: "green-belt-drill", ok: true, rev: 0 }); ok("ping with key");

// empty server
r = await call("/state"); assert.equal(r.status, 404); assert.equal(r.headers.get("X-Rev"), "0"); ok("empty server -> 404, X-Rev 0");

// first save needs If-Match
r = await call("/state", { method: "PUT", body: "{}" }); assert.equal(r.status, 428); ok("PUT without If-Match -> 428");
r = await call("/state", { method: "PUT", headers: { "If-Match": "0" }, body: "not json" }); assert.equal(r.status, 400); ok("PUT garbage -> 400");

const rec1 = JSON.stringify({ app: "green-belt-drill", v: 3, data: { attempts: [[1, "ov1", 2]] } });
r = await call("/state", { method: "PUT", headers: { "If-Match": "0", "Content-Type": "application/json" }, body: rec1 });
assert.equal(r.status, 200); assert.deepEqual(await r.json(), { rev: 1 }); ok("first save -> rev 1");
r = await call("/state", { method: "PUT", headers: { "If-Match": "0" }, body: rec1 });
assert.equal(r.status, 412); j = await r.json(); assert.equal(j.rev, 1); assert.equal(r.headers.get("X-Rev"), "1"); ok("second save with stale rev -> 412 and current rev");

r = await call("/state"); assert.equal(r.status, 200); assert.equal(r.headers.get("X-Rev"), "1"); assert.equal(await r.text(), rec1); ok("GET returns the record as sent");
r = await call("/state?since=1"); assert.equal(r.status, 204); assert.equal(r.headers.get("X-Rev"), "1"); ok("since = current rev -> 204");
r = await call("/state?since=0"); assert.equal(r.status, 200); ok("since older -> full record");

// gzip round trip (what the site sends once the record is bigger than 2 kB)
const big = JSON.stringify({ app: "green-belt-drill", v: 3, data: { attempts: Array.from({ length: 5000 }, (_, i) => [1700000000000 + i, "ov" + (1 + i % 90), i % 4]) } });
const gz = zlib.gzipSync(big);
r = await call("/state", { method: "PUT", headers: { "If-Match": "1", "X-Body-Encoding": "gzip", "Content-Type": "application/octet-stream" }, body: gz });
assert.equal(r.status, 200); assert.deepEqual(await r.json(), { rev: 2 }); ok(`gzip save (${big.length} bytes -> ${gz.length}) -> rev 2`);
r = await call("/state"); assert.equal(r.status, 200);
// the client library decodes Content-Encoding: gzip itself, exactly as a browser's fetch does
assert.equal(await r.text(), big); ok("gzip record comes back identical (decoded by fetch)");
r = await call("/state", { method: "PUT", headers: { "If-Match": "2", "X-Body-Encoding": "gzip" }, body: "plain text pretending to be gzip" });
assert.equal(r.status, 400); ok("fake gzip -> 400");

// history
r = await call("/history"); j = await r.json(); assert.equal(j.length, 1); assert.equal(j[0].rev, 2);
const day = new Date().toISOString().slice(0, 10); assert.equal(j[0].day, day); ok("one snapshot per day, latest save wins");
r = await call("/history/" + day); assert.equal(r.status, 200); assert.equal(await r.text(), big); ok("snapshot downloads");
r = await call("/history/2020-01-01"); assert.equal(r.status, 404); ok("missing snapshot -> 404");
r = await call("/history/%2e%2e%2fstate"); assert.equal(r.status, 404); r = await call("/history/2026-13-45x"); assert.equal(r.status, 404); ok("path tricks -> 404");

// CORS
r = await call("/state", { method: "OPTIONS", key: null, origin: "https://munzirkhanrahi.github.io", headers: { "Access-Control-Request-Method": "PUT" } });
assert.equal(r.status, 204); assert.equal(r.headers.get("Access-Control-Allow-Origin"), "https://munzirkhanrahi.github.io");
assert.match(r.headers.get("Access-Control-Allow-Headers"), /If-Match/); assert.match(r.headers.get("Access-Control-Allow-Headers"), /X-Body-Encoding/); ok("preflight from the site is allowed");
r = await call("/state", { method: "OPTIONS", key: null, origin: "https://evil.example" });
assert.equal(r.headers.get("Access-Control-Allow-Origin"), null); ok("preflight from another site gets no CORS headers");
r = await call("/state?since=2", { origin: "http://localhost:8765" }); assert.equal(r.headers.get("Access-Control-Allow-Origin"), "http://localhost:8765"); assert.match(r.headers.get("Access-Control-Expose-Headers"), /X-Rev/); ok("localhost allowed only when ALLOW_LOCALHOST=1, X-Rev exposed");

// concurrent writers: exactly one wins
const body3 = JSON.stringify({ app: "green-belt-drill", v: 3, data: { attempts: [] } });
const results = await Promise.all([1, 2, 3, 4].map(() => call("/state", { method: "PUT", headers: { "If-Match": "2" }, body: body3 })));
const codes = results.map((x) => x.status).sort(); assert.deepEqual(codes, [200, 412, 412, 412]); ok("4 simultaneous saves with the same revision: one 200, three 412");
r = await call("/ping"); assert.equal((await r.json()).rev, 3); ok("revision advanced exactly once");

await mf.dispose();
console.log("worker tests passed:", n);
