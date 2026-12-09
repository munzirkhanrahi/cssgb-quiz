/* Trainer families for Chapter 18: fault tree analysis (AND and OR gates).
   Format: see ex-ch15.js. Every number shown is computed here from the inputs, and every step uses the numbers as printed.
   The basic events are independent. Probabilities are decimals with one or two places, so every gate result is exact to at most four places (and, with these pools,
   at most 0.95: the independent checker asserts both). */
(function () {
  "use strict";
  const T = G.tr, V = T.V, K = V.K;

  const CTX = [
    { sys: "a packaging line", top: "Line stops", subs: ["Feeder down", "Sealer down"], leaves: ["Motor", "Sensor", "Operator", "Power", "Belt", "Software"] },
    { sys: "a cooling system", top: "Cooling lost", subs: ["Backup fails", "Control fails"], leaves: ["Pump", "Valve", "Power", "Sensor", "Filter", "Operator"] },
    { sys: "an order-entry system", top: "Orders lost", subs: ["Network down", "Server down"], leaves: ["Router", "Cable", "Database", "Power", "Software", "Backup"] },
    { sys: "a delivery process", top: "Late delivery", subs: ["Picking delay", "Truck delay"], leaves: ["Stock-out", "Scanner", "Driver", "Truck", "Traffic", "Dock"] },
    { sys: "a water treatment plant", top: "Unsafe water", subs: ["Filter failure", "Dosing failure"], leaves: ["Filter", "Pump", "Sensor", "Operator", "Valve", "Chlorine"] },
  ];
  const P2 = [0.02, 0.03, 0.04, 0.05, 0.06, 0.08, 0.1, 0.12, 0.15, 0.2, 0.25, 0.3]; // two inputs: two decimals
  const P1 = [0.1, 0.2, 0.3, 0.4, 0.5]; // three or more inputs, and the stacked trees: one decimal

  const rnd = (x) => Math.round(x * 1e8) / 1e8;
  const dc = (x) => { for (let d = 2; d <= 6; d++) if (Math.abs(x * Math.pow(10, d) - Math.round(x * Math.pow(10, d))) < 1e-7) return d; return 6; }; // decimals needed, never fewer than two
  const pf = (x) => x.toFixed(dc(x)).replace("-", "−"); // a probability as printed
  const cp = (p) => rnd(1 - p);
  const sum = (a) => rnd(a.reduce((s, v) => s + v, 0));
  const AND = (ps) => rnd(ps.reduce((a, b) => a * b, 1));
  const OR = (ps) => rnd(1 - ps.reduce((a, b) => a * (1 - b), 1));
  const RULE = { and: AND, or: OR }, OPP = { and: "or", or: "and" }, GN = { and: "AND", or: "OR" };
  const RULE_TXT = { and: "every input must occur, so multiply.", or: "find the chance that no input occurs, then subtract from 1." };
  const tolOf = (ans) => Math.max(0.5 * Math.pow(10, -dc(ans)), 0.002 * Math.abs(ans)); // the last printed digit, or 0.2%
  const bogus = (x) => (x < 0 ? "a negative number" : "a number above 1"); // the other gate's rule, run backwards, never lands on a probability
  const odd = (x) => (x < 0 ? " (negative, so not a probability)" : x > 1 ? " (above 1, so not a probability)" : "");
  const andLine = (label, ps) => `${label} = ${ps.map(pf).join(" × ")} = ${pf(AND(ps))}`;
  const orLine = (label, ps) => `${label} = 1 − ${ps.map((p) => `(1 − ${pf(p)})`).join("")} = 1 − ${ps.map((p) => pf(cp(p))).join(" × ")} = 1 − ${pf(AND(ps.map(cp)))} = ${pf(OR(ps))}`;
  const LINE = { and: andLine, or: orLine };

  // ---- the tree: basic events (circles) and events fed by a gate (boxes). Inputs are listed left to right.
  const leaf = (id, name, p) => ({ k: "leaf", id, name, p });
  const gate = (id, g, name, kids) => ({ k: "gate", id, g, name, kids });
  const build = (c, p) => {
    const L = (i) => leaf("l" + i, c.leaves[p.li[i]], p.ps[i]);
    if (p.shape === "S1") return gate("t", p.g1, c.top, p.ps.map((_, i) => L(i)));
    if (p.shape === "S2") { const sub = gate("s", p.g2, c.subs[0], [L(1), L(2)]), a = L(0); return gate("t", p.g1, c.top, p.flip ? [sub, a] : [a, sub]); }
    return gate("t", p.g1, c.top, [gate("s1", p.g2, c.subs[0], [L(0), L(1)]), gate("s2", p.g3, c.subs[1], [L(2), L(3)])]);
  };
  const evalWith = (nd, f) => (nd.k === "leaf" ? nd.p : f(nd.g, nd.kids.map((x) => evalWith(x, f))));
  const val = (nd) => (nd.k === "leaf" ? nd.p : (nd.v = RULE[nd.g](nd.kids.map(val))));
  const NAIVE = (g, v) => (g === "and" ? AND(v) : sum(v)), SWAP = (g, v) => RULE[OPP[g]](v);
  const leavesOf = (nd) => (nd.k === "leaf" ? [nd] : [].concat(...nd.kids.map(leavesOf)));
  // depth and horizontal place: the leaves share the width evenly, a gate's event sits midway over its inputs
  const lay = (root) => {
    let col = 0;
    const cols = (nd, d) => { nd.d = d; if (nd.k === "leaf") nd.col = col++; else nd.kids.forEach((x) => cols(x, d + 1)); };
    cols(root, 0);
    const xs = (nd) => { if (nd.k === "leaf") nd.x = (460 * (nd.col + 0.5)) / col; else { nd.kids.forEach(xs); const a = nd.kids.map((x) => x.x); nd.x = (Math.min(...a) + Math.max(...a)) / 2; } };
    xs(root);
    return root;
  };
  const r1 = (v) => Math.round(v * 10) / 10;
  const desc = (nd, o) => (nd.k === "leaf" ? `${nd.name} ${o.hide === nd.id ? "not known" : pf(nd.p)}` : `${nd.name}${o.given && nd.id === "t" ? " " + pf(nd.v) : ""} (${GN[nd.g]} gate of ${nd.kids.map((x) => desc(x, o)).join(", ")})`);

  // o: { show: ids of the events whose probability is written, use: ids drawn amber (inputs being used), gate: gates drawn amber, done: ids drawn green (just found), hide: the basic event still unknown }
  const pic = (root, o, c) => {
    const EH = 40, LV = 102, GH = 32, HW = 22, top = (d) => 8 + LV * d;
    const look = (id, isLeaf) => (o.use.has(id) ? { s: K.lim, f: K.lim, op: 0.22 } : o.done.has(id) ? { s: K.ok, f: K.ok, op: 0.2 } : isLeaf ? { s: K.ink, f: "#fff", op: 1 } : { s: K.ink, f: K.main, op: 0.12 });
    let out = "", H = 0;
    const walk = (nd) => {
      const y0 = top(nd.d), lk = look(nd.id, nd.k === "leaf");
      if (nd.k === "leaf") {
        const cy = y0 + 23, hide = o.hide === nd.id; // r 23: the value stays inside the circle even when a phone grows the text
        out += `<circle cx="${r1(nd.x)}" cy="${cy}" r="23" fill="${lk.f}" fill-opacity="${lk.op}" stroke="${lk.s}" stroke-width="2"${hide ? ' stroke-dasharray="4 3"' : ""}/>`
          + V.tx(nd.x, cy + 4.5, hide ? "?" : pf(nd.p), { s: 12, b: 1 }) + V.tx(nd.x, y0 + 60, nd.name, { s: 11.5, t: 1 });
        H = Math.max(H, y0 + 66);
        return;
      }
      const w = nd.id === "t" ? 156 : 132, gy = y0 + EH + 6, gx = nd.x, bus = gy + GH + 10, on = o.gate.has(nd.id);
      out += `<rect x="${r1(gx - w / 2)}" y="${y0}" width="${w}" height="${EH}" rx="4" fill="${lk.f}" fill-opacity="${lk.op}" stroke="${lk.s}" stroke-width="2"/>`
        + V.tx(gx, y0 + 16.5, nd.name, { s: 12, b: 1 }) + V.tx(gx, y0 + 32.5, `P = ${o.show.has(nd.id) ? pf(nd.v) : "?"}`, { s: 12 });
      const shape = nd.g === "and"
        ? `M${r1(gx - HW)},${gy + GH} L${r1(gx - HW)},${gy + 16} A${HW},16 0 0 1 ${r1(gx + HW)},${gy + 16} L${r1(gx + HW)},${gy + GH} Z`
        : `M${r1(gx - HW)},${gy + GH} Q${r1(gx - HW + 4)},${gy + 8} ${r1(gx)},${gy} Q${r1(gx + HW - 4)},${gy + 8} ${r1(gx + HW)},${gy + GH} Q${r1(gx)},${gy + GH - 10} ${r1(gx - HW)},${gy + GH} Z`;
      const xs = nd.kids.map((x) => x.x);
      out += V.ln(gx, y0 + EH, gx, gy, K.ink, 2) + `<path d="${shape}" fill="${on ? K.lim : "#fff"}" fill-opacity="${on ? 0.22 : 1}" stroke="${K.ink}" stroke-width="2"/>`
        + V.tx(gx + HW + 6, gy + 21, GN[nd.g], { a: "start", s: 12, b: 1 })
        + V.ln(gx, gy + GH, gx, bus, K.ink, 2) + V.ln(Math.min(...xs), bus, Math.max(...xs), bus, K.ink, 2) + nd.kids.map((x) => V.ln(x.x, bus, x.x, top(x.d), K.ink, 2)).join("");
      nd.kids.forEach(walk);
    };
    walk(root);
    return V.svg(460, H, `Fault tree for ${c.top}: ${desc(root, o)}`, out);
  };
  const S = (...ids) => new Set(ids);

  T.add({
    id: "ftagate", ch: 18, title: "Fault tree gates", pg: "pp. 332–333",
    skill: "AND gate: every input must occur, so multiply the probabilities. OR gate: any input is enough, so P = 1 − Π(1 − p). Work from the bottom of the tree up.",
    tab: "Write “AND × · OR 1 − Π(1 − p)” beside the fault-tree figure. The page says the probabilities “sum up” to the top event; that is only the OR rule for small probabilities, so use the gate rules.",
    ex: { want: "top", ci: 1, li: [0, 1, 2, 3, 4, 5], shape: "S2", g1: "or", g2: "and", ps: [0.2, 0.3, 0.4], flip: false },
    gen: (R) => {
      const want = R.pick(["top", "top", "top", "gate", "gate", "miss"]);
      for (let t = 0; t < 8000; t++) {
        const ci = R.int(0, CTX.length - 1), li = R.shuffle([0, 1, 2, 3, 4, 5]);
        if (want === "top") {
          const shape = R.f() < 0.65 ? "S2" : "S3", g1 = R.pick(["and", "or"]), ps = R.shuffle(P1).slice(0, shape === "S2" ? 3 : 4);
          const p = shape === "S2" ? { want, ci, li, shape, g1, g2: OPP[g1], ps, flip: R.f() < 0.5 } : { want, ci, li, shape, g1, g2: R.pick(["and", "or"]), g3: R.pick(["and", "or"]), ps };
          if (shape === "S3" && new Set([p.g1, p.g2, p.g3]).size < 2) continue;
          const root = build(CTX[ci], p), ans = val(root), tol = tolOf(ans);
          if (Math.abs(evalWith(root, NAIVE) - ans) < 2.5 * tol) continue; // adding at the OR gates must not land on the answer (the other typical slips never do)
          return p;
        }
        const k = want === "miss" ? R.pick([2, 3]) : R.pick([2, 2, 3, 3, 4]), g1 = R.pick(["and", "or"]), ps = R.shuffle(k === 2 ? P2 : P1).slice(0, k), p = { want, ci, li, shape: "S1", g1, ps };
        const ans = RULE[g1](ps);
        if (ans < 0.01) continue; // a result that small is mostly zeros
        if (want === "gate") {
          if (Math.abs(sum(ps) - ans) < 2.5 * tolOf(ans)) continue; // adding the probabilities must not land on the answer
          return p;
        }
        p.ui = R.int(0, k - 1); // the basic event whose probability is not given
        const u = ps[p.ui], known = ps.filter((_, i) => i !== p.ui), top = ans, tu = tolOf(u);
        if (Math.abs(rnd(top - sum(known)) - u) < 2.5 * tu) continue; // subtracting as if the probabilities added up must not land on the answer (the other gate's rule, run backwards, never gives a probability)
        return p;
      }
      throw new Error("ftagate: no tree found");
    },
    solve(p) {
      const c = CTX[p.ci], root = lay(build(c, p)), ans0 = val(root), want = p.want, g1 = p.g1;
      const story = `<p>A team builds a fault tree for the top event “${c.top}” in ${c.sys}. Each circle is a basic event, labelled with the probability that it occurs; the basic events are independent of one another. An <b>OR</b> gate occurs when any one of its inputs occurs; an <b>AND</b> gate occurs only when all of them occur.`
        + (want === "top" ? " The output of a lower gate is one input of the gate above it, so work from the bottom up.</p>" : want === "miss" ? " The probability of the top event is known, but one basic event has not been estimated (shown as ?).</p>" : "</p>");
      if (want === "miss") {
        const ps = p.ps, u = ps[p.ui], known = ps.filter((_, i) => i !== p.ui), top = ans0, k = ps.length, id = "l" + p.ui, leafU = leavesOf(root).find((l) => l.id === id);
        const kc = known.map(cp), pk = AND(known), pc = AND(kc), u1 = rnd(top - sum(known)), u2 = g1 === "and" ? rnd(1 - cp(top) / pc) : rnd(top / pk);
        const steps = g1 === "and" ? [
          [`An AND gate multiplies its inputs, so the probability of the top event is the product of all the inputs. Put in what you know and call the unknown p.`, `${pf(top)} = ${known.map(pf).join(" × ")} × p`],
          [`Divide the probability of the top event by the known inputs.`, `${known.length > 1 ? `Known inputs multiplied: ${known.map(pf).join(" × ")} = ${pf(pk)}<br>` : ""}p = ${pf(top)} ÷ ${pf(pk)} = ${pf(u)}`],
        ] : [
          [`An OR gate occurs unless no input occurs, so 1 minus the probability of the top event is the product of the complements (1 − p). Put in what you know and call the unknown p.`, `1 − ${pf(top)} = ${pf(cp(top))}<br>${pf(cp(top))} = ${known.map((x) => `(1 − ${pf(x)})`).join("")}(1 − p) = ${kc.map(pf).join(" × ")} × (1 − p)`],
          [`Divide by the known complements to find 1 − p, then subtract from 1.`, `${known.length > 1 ? `Known complements multiplied: ${kc.map(pf).join(" × ")} = ${pf(pc)}<br>` : ""}1 − p = ${pf(cp(top))} ÷ ${pf(pc)} = ${pf(cp(u))}<br>p = 1 − ${pf(cp(u))} = ${pf(u)}`],
        ];
        const trap = g1 === "and"
          ? `Solve the AND rule backwards: divide the top-event probability by the known inputs. Treating the probabilities as adding up (${pf(top)} minus the known inputs) would give ${pf(u1)}${odd(u1)}, and solving the OR rule instead gives ${bogus(u2)}, which cannot be a probability.`
          : `Solve the OR rule backwards: work with the complements (1 − p), divide, then subtract from 1. Treating the probabilities as adding up (${pf(top)} minus the known inputs) would give ${pf(u1)}${odd(u1)}, and dividing as for an AND gate gives ${bogus(u2)}, which cannot be a probability.`;
        const o0 = { show: S("t"), use: S(), gate: S(), done: S(), hide: id, given: true };
        return {
          p, chk: { top, u, u1, u2, known }, ans: u, dp: dc(u), tol: tolOf(u), story, ask: `the probability of “${leafU.name}”, the event marked ?`, hint: "A probability: a decimal between 0 and 1. Put what you know into the gate’s rule, then solve for the unknown.", steps,
          note: `P(${leafU.name}) = ${pf(u)}.`, trap,
          draw: (kk) => pic(root, kk === 0 ? o0 : kk === 1 ? { show: S("t"), use: S("t", ...leavesOf(root).filter((l) => l.id !== id).map((l) => l.id)), gate: S("t"), done: S(), hide: id, given: true } : { show: S("t"), use: S(), gate: S(), done: S(id), hide: null, given: true }, c),
        };
      }
      const ans = ans0, ps = p.ps;
      if (want === "gate") {
        const sm = sum(ps), sw = RULE[OPP[g1]](ps), ext = g1 === "and" ? Math.min(...ps) : Math.max(...ps), exL = leavesOf(root).find((l) => l.p === ext);
        const steps = g1 === "and" ? [
          [`An AND gate occurs only when every input occurs. For independent events, multiply their probabilities.`, andLine("P(top)", ps)],
          [`Check the size: an AND gate can never be more likely than its least likely input.`, `${pf(ans)} ≤ ${pf(ext)}`],
        ] : [
          [`An OR gate occurs when any one input occurs. Find the chance that none occurs (multiply the complements, 1 − p), then subtract from 1.`, orLine("P(top)", ps)],
          [`Check the size: an OR gate is at least as likely as its most likely input and at most the sum of the inputs.`, `${pf(ext)} ≤ ${pf(ans)} ≤ ${pf(sm)}`],
        ];
        const trap = g1 === "and"
          ? `Multiply at an AND gate: all the inputs must occur together, so the result is smaller than any one of them. Adding the probabilities would give ${pf(sm)}${odd(sm)}, and using the OR rule by mistake would give ${pf(sw)}${odd(sw)}.`
          : `At an OR gate use 1 − Π(1 − p). Simply adding the probabilities gives ${pf(sm)}${odd(sm)}: that is only an approximation, good when every probability is small. Multiplying, as at an AND gate, gives ${pf(sw)}${odd(sw)}.`;
        const all = leavesOf(root).map((l) => l.id);
        return {
          p, chk: { ans, sm, sw, ext }, ans, dp: dc(ans), tol: tolOf(ans), story, ask: "the probability of the top event", hint: "A probability: a decimal between 0 and 1.", steps, note: `P(top) = ${pf(ans)}.`, trap,
          draw: (kk) => pic(root, { show: kk >= 1 ? S("t") : S(), use: kk === 1 ? S(...all) : kk >= 2 ? S(exL.id) : S(), gate: kk === 1 ? S("t") : S(), done: kk >= 1 ? S("t") : S() }, c),
        };
      }
      // want === "top": one lower gate (S2) or two (S3), then the top gate
      const subs = root.kids.filter((x) => x.k === "gate"), inp = (nd) => nd.kids.map((x) => (x.k === "leaf" ? x.p : x.v));
      const naive = evalWith(root, NAIVE), swap = evalWith(root, SWAP), all = sum(ps);
      const steps = subs.map((s, i) => [subs.length === 1 ? `Start at the bottom of the tree. The lower gate is an ${GN[s.g]} gate: ${RULE_TXT[s.g]}` : i === 0 ? `Start at the bottom of the tree, with the left-hand lower gate, an ${GN[s.g]} gate: ${RULE_TXT[s.g]}` : `Next the right-hand lower gate, an ${GN[s.g]} gate: ${RULE_TXT[s.g]}`, LINE[s.g](`P(${s.name})`, inp(s))]);
      steps.push([subs.length === 1 ? `Now the top gate, an ${GN[g1]} gate. The lower event is one of its inputs, with the probability just found: ${RULE_TXT[g1]}` : `Now the top gate, an ${GN[g1]} gate. Its inputs are the two lower events, with the probabilities just found: ${RULE_TXT[g1]}`, LINE[g1]("P(top)", inp(root))]);
      const trap = `Work from the bottom up and apply each gate’s own rule: multiply at an AND gate, 1 − Π(1 − p) at an OR gate. Adding at the OR gates and multiplying at the AND gates gives ${pf(naive)}${odd(naive)}; using the opposite rule at every gate gives ${pf(swap)}${odd(swap)}; adding every probability in the tree gives ${pf(all)}${odd(all)}.`;
      const note = `${subs.map((s) => `P(${s.name}) = ${pf(s.v)}`).join(", ")}; P(top) = ${pf(ans)}.`;
      const lone = subs.length === 1 ? root.kids.find((x) => x.k === "leaf").id : null, kidsOf = (s) => s.kids.map((x) => x.id);
      const stage = (kk) => { // what each step has found, and which events and gate it is using
        const n = subs.length;
        if (kk === 0) return { show: S(), use: S(), gate: S(), done: S() };
        if (kk <= n) { const s = subs[kk - 1]; return { show: S(...subs.slice(0, kk).map((x) => x.id)), use: S(...kidsOf(s)), gate: S(s.id), done: S(...subs.slice(0, kk).map((x) => x.id)) }; }
        return { show: S("t", ...subs.map((x) => x.id)), use: S(...(lone ? [lone] : []), ...subs.map((x) => x.id)), gate: S("t"), done: S("t") };
      };
      return {
        p, chk: { ans, naive, swap, all, subs: subs.map((s) => s.v) }, ans, dp: dc(ans), tol: tolOf(ans), story, ask: "the probability of the top event", hint: "A probability: a decimal between 0 and 1. Work from the bottom of the tree up.", steps, note, trap,
        draw: (kk) => pic(root, stage(kk), c),
      };
    },
  });
})();
