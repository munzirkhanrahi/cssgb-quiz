#!/usr/bin/env node
/* Builds js/index.js: the small file the site loads first.
   It lists every chapter (title, topics, question counts), says which script bundles each chapter
   needs, and holds the answer key of both question banks so progress can be scored without
   downloading the banks. Run after changing a chapter, a widget bundle or a question bank:
       node tools/build_index.js
   Add --check to fail (instead of writing) when js/index.js is out of date. */
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const crypto = require("crypto");

const root = path.join(__dirname, "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");

/* ---- load core.js and the chapter files in a sandbox, just to read their definitions ---- */
const sandbox = { addEventListener() {}, localStorage: { getItem: () => null, setItem() {} }, document: {}, console };
sandbox.window = sandbox; // scripts assign window.G and then use the global G
const ctx = vm.createContext(sandbox);
vm.runInContext(read("js/core.js"), ctx, { filename: "core.js" });
const G = sandbox.G;
const files = fs.readdirSync(path.join(root, "js"));
const chapterFiles = files.filter((f) => /^ch\d+\.js$/.test(f)).sort((a, b) => parseInt(a.slice(2)) - parseInt(b.slice(2)));
for (const f of chapterFiles) vm.runInContext(read("js/" + f), ctx, { filename: f });
// the trainer: its helpers, engine and every family file (to read the skill list and run each family on many seeds)
const exFiles = files.filter((f) => /^ex-ch\d+\.js$/.test(f)).sort((a, b) => parseInt(a.slice(5)) - parseInt(b.slice(5)));
for (const f of ["stats.js", "lib.js", "trainer.js"].concat(exFiles)) vm.runInContext(read("js/" + f), ctx, { filename: f });

/* ---- which script defines which tool, and which scripts lean on each other's helpers ---- */
const scripts = ["stats", "lib", "trainer"].concat(files.filter((f) => /^(w-ch[\d-]+|ex-ch\d+)\.js$/.test(f)).map((f) => f.replace(/\.js$/, "")));
const tools = {};   // widget name -> script
const helpers = {}; // G.helper -> script (helpers shared between scripts, e.g. G.classifier, G.st)
for (const name of scripts) {
  const t = read(`js/${name}.js`);
  for (const m of t.matchAll(/\bC\("([\w-]+)"/g)) tools[m[1]] = name;
  for (const m of t.matchAll(/G\.W(?:\.(\w+)|\["([\w-]+)"\])\s*=/g)) tools[m[1] || m[2]] = name;
  for (const m of t.matchAll(/\bT\.add\(\{\s*id:\s*"([a-z0-9]+)"/g)) tools["tr-" + m[1]] = name; // trainer families (see trainer.js)
  for (const m of t.matchAll(/\bG\.(\w+)\s*=(?!=)/g)) helpers[m[1]] = name;
}
delete helpers.W;
const leansOn = (src, self) => {
  const out = new Set();
  for (const [h, owner] of Object.entries(helpers)) if (owner !== self && new RegExp(`\\bG\\.${h}\\b`).test(src)) out.add(owner);
  return out;
};
const deps = {};
for (const name of scripts) deps[name] = leansOn(read(`js/${name}.js`), name);
// every other file may only use helpers from core.js, or this map would be missing a script
for (const f of files.filter((f) => /^ch\d+\.js$/.test(f))) {
  const bad = leansOn(read("js/" + f), f);
  if (bad.size) throw new Error(`${f} uses helpers from ${[...bad]}: list them as widgets instead`);
}
// scripts needed by a set of tools, dependencies first
function order(names) {
  const seen = new Set(), out = [];
  const visit = (n) => { if (seen.has(n)) return; seen.add(n); [...deps[n]].sort().forEach(visit); out.push(n); };
  [...names].sort().forEach(visit);
  return out;
}
// pages.js shares one file between pages; two pages need more than core.js: the formula sheet (lib) and the Trainer (its engine)
const PAGE_SCRIPTS = { formulas: ["lib"], trainer: ["trainer"] };
const pageSrc = read("js/pages.js");
const pageNeeds = {};
const covered = new Set([].concat(...Object.values(PAGE_SCRIPTS)));
for (const d of leansOn(pageSrc, "pages")) if (!covered.has(d)) throw new Error(`pages.js uses helpers from ${d}: add its page to PAGE_SCRIPTS in tools/build_index.js`);
for (const [pg, list] of Object.entries(PAGE_SCRIPTS)) pageNeeds[pg] = order(list);

const chapters = {};
const bundles = {};
for (const f of chapterFiles) {
  const id = f.replace(/\.js$/, "");
  const ch = G.chapters[id];
  if (!ch) throw new Error(`${f} did not register ${id}`);
  chapters[id] = {
    num: ch.num, title: ch.title, bok: ch.bok, pages: ch.pages, drill: ch.drill || 0,
    nCheck: ch.check.length,
    sections: ch.sections.map((s) => ({ id: s.id, title: s.title })),
  };
  const used = new Set();
  const src = read("js/" + f);
  for (const m of src.matchAll(/G\.w\("([\w-]+)"/g)) used.add(m[1]);
  for (const m of src.matchAll(/data-w="([\w-]+)"/g)) used.add(m[1]);
  const need = new Set();
  for (const name of used) {
    if (!tools[name]) throw new Error(`${f} uses the tool "${name}", which no widget script defines`);
    need.add(tools[name]);
  }
  bundles[id] = order(need);
}

/* ---- trainer skills: the list the Trainer page shows, and a test run of every family ---- */
const skills = {};
const BAD = /NaN|undefined|Infinity|\[object/;
for (const [id, d] of Object.entries(G.tr ? G.tr.fam : {})) {
  const file = tools["tr-" + id];
  if (!file) throw new Error(`trainer family "${id}" is not registered with T.add({ id: "${id}", ... }) in an ex-ch file`);
  if (!(d.ch >= 1 && d.ch <= 24) || !d.title || !d.ex || typeof d.gen !== "function" || typeof d.solve !== "function") throw new Error(`trainer family "${id}" is incomplete (needs ch, title, ex, gen, solve)`);
  skills[id] = { ch: d.ch, t: d.title, f: file };
  const cases = [["example", () => G.tr.example(id)]];
  for (let seed = 1; seed <= 60; seed++) cases.push([`seed ${seed}`, () => G.tr.make(id, seed * 7919)]);
  for (const [label, make] of cases) {
    let P;
    try { P = make(); } catch (e) { throw new Error(`trainer "${id}" ${label}: ${e.message}`); }
    const fail = (why) => { throw new Error(`trainer "${id}" ${label}: ${why}`); };
    if (!P.steps || !P.steps.length) fail("no steps");
    if (P.choices ? !(Number.isInteger(P.ans) && P.ans >= 0 && P.ans < P.choices.length) : !isFinite(P.ans)) fail("answer is not valid: " + P.ans);
    for (const f of ["story", "ask"]) if (typeof P[f] !== "string" || BAD.test(P[f])) fail(`${f} is empty or contains ${P[f] && P[f].match(BAD)}`);
    P.steps.forEach((s, i) => { if (BAD.test(s[0] + (s[1] || ""))) fail(`step ${i + 1} contains ${(s[0] + s[1]).match(BAD)}`); });
    for (let k = 0; k <= P.steps.length; k++) { const h = P.draw(k); if (typeof h !== "string" || h.length < 40 || BAD.test(h)) fail(`picture at step ${k} is empty or contains ${typeof h === "string" && (h.match(BAD) || [""])[0]}`); }
  }
}

/* ---- question banks: group list + answer keys ---- */
const banks = {};
for (const id of ["claude", "prep"]) {
  const b = JSON.parse(read(`data/${id}.json`));
  const keys = {};
  for (const g of b.groups) {
    const qs = b.questions.filter((q) => q.g === g.id).sort((a, c) => a.n - c.n);
    if (qs.length !== g.count || qs.some((q, i) => q.n !== i + 1)) throw new Error(`${id} group ${g.id}: question numbers aren't 1..${g.count}`);
    if (qs.some((q) => q.id !== (id === "claude" ? `c${g.id}q${q.n}` : `${g.id}${q.n}`))) throw new Error(`${id} group ${g.id}: unexpected question ids`);
    if (qs.some((q) => !(q.a >= 0 && q.a <= 3) || q.o.length !== 4)) throw new Error(`${id} group ${g.id}: a question lacks four options or a valid key`);
    keys[g.id] = qs.map((q) => q.a).join("");
  }
  banks[id] = {
    name: b.name, total: b.questions.length,
    groups: b.groups.map((g) => Object.assign({}, g)), keys,
  };
  for (const g of banks[id].groups) delete g.notes; // pattern notes stay in the bank file
}

/* ---- version stamps: a changed file gets a new address, so a browser never mixes old and new ---- */
const hash = (p) => crypto.createHash("sha1").update(fs.readFileSync(path.join(root, p))).digest("hex").slice(0, 8);
const v = {};
for (const f of files.filter((f) => /^(ch\d+|w-ch[\d-]+|ex-ch\d+|stats|lib|trainer|sync)\.js$/.test(f))) v[f.replace(/\.js$/, "")] = hash("js/" + f);
for (const id of Object.keys(banks)) v["data/" + id] = hash(`data/${id}.json`);

const out = "/* Generated by tools/build_index.js. Do not edit by hand. */\n" +
  "G.index = " + JSON.stringify({ chapters, bundles, pageNeeds, skills, banks, v }) + ";\n";
const target = path.join(root, "js", "index.js");

// index.html points at the first-load files by content hash too (index.js is hashed from what is written)
function stampHtml(indexJsText) {
  let html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  const h = (rel) => rel === "js/index.js" ? crypto.createHash("sha1").update(indexJsText).digest("hex").slice(0, 8) : hash(rel);
  html = html.replace(/(src|href)="((?:js\/[\w-]+\.js|site\.css))(?:\?v=\w+)?"/g, (m, attr, rel) => `${attr}="${rel}?v=${h(rel)}"`);
  return html;
}
if (process.argv.includes("--check")) {
  const cur = fs.existsSync(target) ? fs.readFileSync(target, "utf8") : "";
  const htmlCur = fs.readFileSync(path.join(root, "index.html"), "utf8");
  if (cur !== out || htmlCur !== stampHtml(out)) { console.error("js/index.js or index.html is out of date: run node tools/build_index.js"); process.exit(1); }
  console.log("js/index.js and index.html are up to date");
} else {
  fs.writeFileSync(target, out);
  fs.writeFileSync(path.join(root, "index.html"), stampHtml(out));
  console.log(`wrote js/index.js (${out.length} bytes): ${Object.keys(chapters).length} chapters, ` +
    Object.entries(banks).map(([k, b]) => `${k} ${b.total} questions`).join(", ") + "; stamped index.html");
}
