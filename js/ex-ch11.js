/* Trainer families for Chapter 11: choosing a probability rule, drawing without replacement, "given" with a two-way table,
   counting arrangements and groups, and the standard error of a mean. Format: see ex-ch15.js. Every number shown is computed
   from the inputs, and every step uses the numbers as printed, so redoing the arithmetic from the page gives the same result. */
(function () {
  "use strict";
  const T = G.tr, V = T.V, K = V.K, n = T.n, r = T.r;
  const f2 = (x) => n(x, 2), f4 = (x) => n(x, 4), ORD = ["1st", "2nd", "3rd", "4th"];

  /* ---------- which probability rule ---------- */
  const EVC = [
    { one: "part", A: "a surface flaw", B: "a dimension error" },
    { one: "order", A: "a late delivery", B: "a wrong item" },
    { one: "invoice", A: "a pricing error", B: "an address error" },
    { one: "circuit board", A: "a solder defect", B: "a failed electrical test" },
    { one: "call", A: "a wait over two minutes", B: "a dropped connection" },
  ];
  const OKC = [ // success-type events, for the independent "both" question
    { one: "part", A: "passes the visual check", B: "passes the dimension check" },
    { one: "order", A: "ships on time", B: "is picked correctly" },
    { one: "invoice", A: "is priced correctly", B: "has the right address" },
    { one: "circuit board", A: "passes the solder test", B: "passes the electrical test" },
    { one: "call", A: "is answered within 20 seconds", B: "is resolved on first contact" },
  ];
  const EXC = [ // two outcomes of one choice: they cannot both happen
    { one: "board", A: "comes from supplier B", B: "comes from supplier C", why: "A board has only one supplier" },
    { one: "order", A: "ships by road", B: "ships by air", why: "An order ships only one way" },
    { one: "part", A: "was made on line 1", B: "was made on line 2", why: "A part is made on only one line" },
    { one: "call", A: "is answered on the day shift", B: "is answered on the night shift", why: "A call is answered on only one shift" },
  ];
  const UNITS = ["molding machine", "pump", "sensor", "backup generator"], PS = [0.6, 0.7, 0.75, 0.8, 0.85, 0.9, 0.95];

  T.add({
    id: "probrule", ch: 11, title: "Choosing and using a probability rule", pg: "pp. 182–186",
    skill: "Read the cue words (or, and, at least one, given), pick the matching rule, and compute it with a Venn diagram beside you.",
    tab: "Tab the rules box (p. 183) and write the cue words beside it: “either… or” → add; “both… and” → multiply; “at least one” → 1 − P(none); “given” → divide by the condition.",
    ex: { kind: "red", pi: 0, pa: 0.8, pb: 0.8 },
    gen: (R) => {
      const kind = R.pick(["or", "or", "orx", "and", "red", "cond", "cond"]), ci = R.int(0, EVC.length - 1), pi = R.int(0, UNITS.length - 1);
      if (kind === "or") { const pa = R.step(0.12, 0.4, 0.01), pb = R.step(0.1, 0.35, 0.01); return { kind, ci, pa, pb, pab: R.step(0.03, r(Math.min(pa, pb) - 0.03, 2), 0.01) }; }
      if (kind === "orx") return { kind, ci: R.int(0, EXC.length - 1), pa: R.step(0.05, 0.4, 0.01), pb: R.step(0.05, 0.4, 0.01) };
      if (kind === "and") return { kind, ci: R.int(0, OKC.length - 1), pa: R.pick(PS), pb: R.pick(PS) };
      if (kind === "red") return { kind, pi, pa: R.pick(PS), pb: R.pick(PS) };
      const pa = R.pick([0.2, 0.25, 0.4, 0.5, 0.6]), pab = R.step(0.02, r(pa - 0.04, 2), 0.01), opts = [];
      // P(B) has to differ from P(A) enough that P(B | A) and P(A | B) are visibly different numbers
      for (let i = 2; i <= 15; i++) { const b = r(pab + i / 100, 2); if (Math.abs(b - pa) >= 0.03 && Math.abs(pab / pa - pab / b) >= 0.04) opts.push(b); }
      return { kind, ci, pa, pb: opts.length ? R.pick(opts) : r(pab + 0.15, 2), pab };
    },
    solve(p) {
      const k = p.kind, c = (k === "orx" ? EXC : k === "and" ? OKC : EVC)[p.ci || 0], { pa, pb } = p;
      if (k === "or") {
        const { pab } = p, sum = r(pa + pb, 2), ans = r(sum - pab, 2), oa = r(pa - pab, 2), ob = r(pb - pab, 2);
        return {
          p, chk: { ans, sum, oa, ob }, ans, dp: 2, tol: 0.004,
          story: `For one ${c.one} chosen at random, let A = ${c.A} and B = ${c.B}. P(A) = ${f2(pa)}, P(B) = ${f2(pb)}, and P(A and B) = ${f2(pab)}.`,
          ask: "P(A or B), the probability of at least one of the two", hint: "Give 2 decimals.",
          steps: [
            [`“Or” means at least one: A alone, B alone, or both. That is both circles together. The events can overlap, so use the general addition rule.`, `P(A or B) = P(A) + P(B) − P(A and B)`],
            [`Adding P(A) and P(B) counts the overlap twice, so take it away once.`, `${f2(pa)} + ${f2(pb)} = ${f2(sum)}<br>${f2(sum)} − ${f2(pab)} = ${f2(ans)}`],
            [`Check with the pieces in the picture: A only, both, and B only add up to the same total.`, `${f2(oa)} + ${f2(pab)} + ${f2(ob)} = ${f2(ans)}`],
          ],
          note: `P(A or B) = ${f2(ans)} · P(neither) = ${f2(r(1 - ans, 2))}`,
          trap: `Just adding gives ${f2(sum)}, which counts the ${f2(pab)} with both problems twice. “Add the probabilities” is the special rule for mutually exclusive events only.`,
          draw: (kk) => V.venn({ pa, pb, pab, hl: kk >= 2 ? ["or", "ab"] : kk >= 1 ? "or" : "", fmt: f2 }),
        };
      }
      if (k === "orx") {
        const ans = r(pa + pb, 2), none = r(1 - ans, 2);
        return {
          p, chk: { ans, none }, ans, dp: 2, tol: 0.004,
          story: `One ${c.one} is chosen at random. A = it ${c.A}; B = it ${c.B}. ${c.why}, so A and B cannot both happen. P(A) = ${f2(pa)} and P(B) = ${f2(pb)}.`,
          ask: "P(A or B)", hint: "Give 2 decimals.",
          steps: [
            [`The events cannot happen together, so P(A and B) = 0: the circles do not touch and the general addition rule loses its last term.`, `P(A or B) = P(A) + P(B) − 0`],
            [`Add.`, `${f2(pa)} + ${f2(pb)} = ${f2(ans)}`],
            [`Check with the complement: what is left over is the chance of neither.`, `1 − ${f2(ans)} = ${f2(none)}`],
          ],
          note: `P(A or B) = ${f2(ans)} · P(neither) = ${f2(none)}`,
          trap: `Mutually exclusive is not independent. If A happens, B cannot, so knowing A changes B's chance: the events are dependent. Multiplying ${f2(pa)} × ${f2(pb)} would be the independent-events rule, a different situation.`,
          draw: (kk) => V.venn({ pa, pb, pab: 0, apart: true, hl: kk >= 1 ? "or" : "", fmt: f2 }),
        };
      }
      if (k === "and") {
        const ans = r(pa * pb, 4), low = Math.min(pa, pb);
        return {
          p, chk: { ans }, ans, dp: 4, tol: 0.0006,
          story: `One ${c.one} is chosen at random. The chance it ${c.A} (A) is ${f2(pa)}, and the chance it ${c.B} (B) is ${f2(pb)}. The two are independent.`,
          ask: "P(A and B), the probability of both", hint: "Give 4 decimals.",
          steps: [
            [`“Both” means A and B together. Independent means knowing one tells you nothing about the other, so use the special multiplication rule.`, `P(A and B) = P(A) × P(B)`],
            [`Multiply.`, `${f2(pa)} × ${f2(pb)} = ${f4(ans)}`],
            [`Sense check: both together can never be more likely than either one alone. The smaller of the two is ${f2(low)}.`, `${f4(ans)} ≤ ${f2(low)}`],
          ],
          note: `P(A and B) = ${f4(ans)}`,
          trap: `Adding would give ${f2(r(pa + pb, 2))}, and a probability can never be above 1. With independent events, “and” shrinks the probability and “or” grows it.`,
          draw: (kk) => V.venn({ pa, pb, pab: ans, hl: kk >= 1 ? "ab" : "", fmt: f4 }),
        };
      }
      if (k === "red") {
        const q1 = r(1 - pa, 2), q2 = r(1 - pb, 2), none = r(q1 * q2, 4), ans = r(1 - none, 4), both = r(pa * pb, 4), chk = r(pa + pb - both, 4), u = UNITS[p.pi || 0];
        return {
          p, chk: { ans, none, both, chk }, ans, dp: 4, tol: 0.0006,
          story: `Two ${u}s work independently. The first works with probability ${f2(pa)} and the second with ${f2(pb)}. The system runs if at least one of them works.`,
          ask: "the probability that the system runs", hint: "Give 4 decimals.",
          steps: [
            [`“At least one” is awkward to add up directly, but its opposite, “none works”, is easy. Use the complement.`, `P(at least one) = 1 − P(none)`],
            [`Each one fails with probability 1 − p, and they fail independently, so multiply the failure chances.`, `P(first fails) = 1 − ${f2(pa)} = ${f2(q1)}<br>P(second fails) = 1 − ${f2(pb)} = ${f2(q2)}<br>P(none works) = ${f2(q1)} × ${f2(q2)} = ${f4(none)}`],
            [`Take that from 1.`, `P(at least one) = 1 − ${f4(none)} = ${f4(ans)}`],
            [`Check with the general addition rule: P(A) + P(B) − P(A and B).`, `P(both work) = ${f2(pa)} × ${f2(pb)} = ${f4(both)}<br>${f2(pa)} + ${f2(pb)} − ${f4(both)} = ${f4(chk)}`],
          ],
          note: `P(system runs) = ${f4(ans)} · P(both fail) = ${f4(none)}`,
          trap: `Redundancy: two ${f2(pa)} units do not give ${f2(r(pa + pb, 2))}. Adding probabilities without removing the overlap overshoots, and multiplying them gives the chance that both work, ${f4(both)}, which is lower than either unit alone.`,
          draw: (kk) => V.venn({ pa, pb, pab: both, na: "1st works", nb: "2nd works", hl: kk >= 3 ? "or" : kk >= 1 ? "not" : "", fmt: f4 }),
        };
      }
      // conditional probability
      const { pab } = p, ans = r(pab / pa, 3), rev = r(pab / pb, 3);
      return {
        p, chk: { ans, rev }, ans, dp: 3,
        story: `For one ${c.one}, let A = ${c.A} and B = ${c.B}. P(A) = ${f2(pa)}, P(B) = ${f2(pb)}, and P(A and B) = ${f2(pab)}.`,
        ask: "P(B | A), the probability of B given that A has happened", hint: "Round to 3 decimals.",
        steps: [
          [`“Given A” shrinks the world to circle A: only the ${c.one}s with ${c.A} count. So P(A), not 1, is the denominator.`, `P(B | A) = P(A and B) ÷ P(A)`],
          [`Take the part of A that also has B, and divide by all of A.`, `${f2(pab)} ÷ ${f2(pa)} = ${n(ans, 3)}`],
          [`Do not flip it. P(A | B) uses P(B) as the denominator and answers a different question.`, `P(A | B) = ${f2(pab)} ÷ ${f2(pb)} = ${n(rev, 3)}`],
        ],
        note: `P(B | A) = ${n(ans, 3)} · P(A | B) = ${n(rev, 3)}`,
        trap: `P(B | A) and P(A | B) share the numerator, P(A and B), but not the denominator: here ${n(ans, 3)} against ${n(rev, 3)}. The fact that follows “given” is the one you restrict to.`,
        draw: (kk) => V.venn({ pa, pb, pab, hl: kk >= 2 ? ["a", "ab"] : kk >= 1 ? "a" : "", fmt: f2 }),
      };
    },
  });

  /* ---------- drawing without replacement ---------- */
  const LOTS = [
    { pl: "parts", one: "part", bad: "defective", good: "good" },
    { pl: "circuit boards", one: "board", bad: "defective", good: "good" },
    { pl: "invoices", one: "invoice", bad: "wrong", good: "correct" },
    { pl: "samples", one: "sample", bad: "nonconforming", good: "conforming" },
  ];
  const WORDS = ["no", "one", "two", "three"];
  const lotP = (N, D, k, kind) => {
    if (kind === "gd") return ((N - D) / N) * (D / (N - 1));
    let q = 1; for (let i = 0; i < k; i++) q *= (kind === "alld" ? D - i : N - D - i) / (N - i);
    return q;
  };

  T.add({
    id: "draw", ch: 11, title: "Drawing without replacement", pg: "pp. 182–186",
    skill: "The chance of a specific run of draws from a small lot: each draw changes what is left, so the fractions shrink.",
    tab: "Tab the general multiplication rule, P(A and B) = P(A) × P(B | A), and write “no replacement: tops and bottoms both shrink” beside it.",
    ex: { ci: 0, N: 50, D: 10, k: 3, kind: "alld", s: 11 },
    gen: (R) => {
      const N = R.pick([20, 25, 30, 40, 50]), kind = R.pick(["alld", "alld", "allg", "gd"]), k = kind === "gd" ? 2 : R.pick([2, 3]);
      let D = Math.round(N * 0.25);
      for (let t = 0; t < 40; t++) { const d = R.int(Math.round(N * 0.12), Math.round(N * 0.4)), q = lotP(N, d, k, kind); if (q >= 0.003 && q <= 0.65) { D = d; break; } }
      return { ci: R.int(0, LOTS.length - 1), N, D, k, kind, s: R.int(1, 999999) };
    },
    solve(p) {
      const c = LOTS[p.ci], { N, D, k, kind } = p, R = T.R(p.s), idx = R.shuffle([...Array(N).keys()]), badL = idx.slice(0, D), goodL = idx.slice(D), bad = new Set(badL);
      const drawn = kind === "alld" ? badL.slice(0, k) : kind === "allg" ? goodL.slice(0, k) : [goodL[0], badL[0]];
      const want = kind === "alld" ? Array(k).fill(true) : kind === "allg" ? Array(k).fill(false) : [false, true]; // true = a defective one
      const tops = [], bots = [];
      for (let i = 0; i < k; i++) { const gone = want.slice(0, i); tops.push(want[i] ? D - gone.filter(Boolean).length : N - D - gone.filter((w) => !w).length); bots.push(N - i); }
      const nt = tops.reduce((a, b) => a * b, 1), nb = bots.reduce((a, b) => a * b, 1), ans = r(nt / nb, 4);
      const wr = kind === "alld" ? Math.pow(D / N, k) : kind === "allg" ? Math.pow((N - D) / N, k) : ((N - D) / N) * (D / N);
      const all = k === 2 ? "both are" : `all ${k} are`, what = kind === "alld" ? `${all} ${c.bad}` : kind === "allg" ? `${all} ${c.good}` : `the first is ${c.good} and the second is ${c.bad}`;
      const steps = tops.map((t, i) => {
        const wnt = want[i] ? c.bad : c.good;
        const say = i === 0 ? `${t} of the ${N} ${c.pl} are ${wnt}.`
          : kind === "gd" ? `The first draw was ${c.good}, so all ${D} ${c.bad} ones are still there, among ${bots[i]} left.`
            : `Nothing goes back: ${WORDS[i]} ${wnt} ${c.one}${i > 1 ? "s are" : " is"} already out, so ${t} ${wnt} are left among ${bots[i]}.`;
        return [say, `P(${ORD[i]} ${wnt}${i ? " | earlier draws" : ""}) = ${t}/${bots[i]}`];
      });
      steps.push([`All the draws must happen, one after another, so multiply (general multiplication rule): tops with tops, bottoms with bottoms.`, `${tops.join(" × ")} = ${n(nt, 0)}<br>${bots.join(" × ")} = ${n(nb, 0)}<br>P = ${n(nt, 0)} ÷ ${n(nb, 0)} = ${f4(ans)}`]);
      return {
        p, chk: { tops, bots, nt, nb, ans, bad: badL, drawn, wr }, ans, dp: 4,
        story: `A lot of ${N} ${c.pl} contains ${D} ${c.bad} ones. An inspector draws ${k} at random, one after another, without putting any back.`,
        ask: `the probability that ${what}`, hint: "Round to 4 decimals.",
        steps,
        note: `P = ${nt}/${nb} = ${f4(ans)}`,
        trap: `Putting each ${c.one} back would keep every fraction the same and give ${f4(r(wr, 4))}. Without replacement the lot shrinks, so the later fractions change, and that is exactly why the draws are dependent.`,
        draw: (kk) => {
          const shown = Math.min(kk, k), fills = {}, text = {};
          badL.forEach((i) => { fills[i] = "rgba(179,50,31,.38)"; });
          drawn.slice(0, shown).forEach((i, j) => { fills[i] = bad.has(i) ? K.bad : K.ok; text[i] = String(j + 1); });
          return V.grid({ n: N, cols: N <= 25 ? 5 : 10, fills, text, label: `A lot of ${N} ${c.pl}, ${D} of them ${c.bad}, with the draws so far numbered`, note: `${D} ${c.bad} (shaded red) among ${N}${shown ? ` · draws so far: ${shown}` : ""}` });
        },
      };
    },
  });

  /* ---------- conditional probability from a two-way table ---------- */
  const TB = [
    { row: "Line", rows: ["Line 1", "Line 2", "Line 3"], one: "part", bad: "defective" },
    { row: "Shift", rows: ["Day shift", "Evening shift", "Night shift"], one: "unit", bad: "defective" },
    { row: "Supplier", rows: ["Supplier A", "Supplier B", "Supplier C"], one: "board", bad: "defective" },
  ];

  T.add({
    id: "condprob", ch: 11, title: "“Given” and two-way tables", pg: "pp. 182–186",
    skill: "Read a conditional or joint probability off a count table: the word after “given” picks the denominator.",
    tab: "Tab the conditional-probability line, P(B | A) = P(A and B) ÷ P(A), and write “the denominator is the total of the ‘given’ group” beside it.",
    ex: { ci: 0, m: 3, tot: [120, 150, 90], def: [6, 12, 9], j: 1, kind: "bgA" },
    gen: (R) => {
      const m = R.pick([2, 3, 3]), tot = Array.from({ length: m }, () => R.step(60, 240, 10)), def = tot.map((t) => Math.max(3, Math.round(t * R.dec(0.04, 0.16, 3))));
      return { ci: R.int(0, TB.length - 1), m, tot, def, j: R.int(0, m - 1), kind: R.pick(["bgA", "bgA", "agB", "joint"]) };
    },
    solve(p) {
      const c = TB[p.ci], { m, tot, def, j, kind } = p, good = tot.map((t, i) => t - def[i]);
      const Gt = tot.reduce((a, b) => a + b, 0), Dt = def.reduce((a, b) => a + b, 0), Ot = Gt - Dt, row = c.rows[j], cell = def[j];
      const denom = kind === "bgA" ? tot[j] : kind === "agB" ? Dt : Gt, ans = r(cell / denom, 4);
      const den = kind === "bgA" ? [[j, 3]] : kind === "agB" ? [[m, 1]] : [[m, 3]], num = [[j, 1]];
      const rows = c.rows.slice(0, m).map((nm, i) => [nm, n(def[i], 0), n(good[i], 0), n(tot[i], 0)]).concat([["Total", n(Dt, 0), n(Ot, 0), n(Gt, 0)]]);
      const ask = kind === "bgA" ? `the probability that a ${c.one} is ${c.bad}, given that it came from ${row}`
        : kind === "agB" ? `the probability that a ${c.one} came from ${row}, given that it is ${c.bad}`
          : `the probability that a ${c.one} came from ${row} and is ${c.bad}`;
      const sym = kind === "bgA" ? "P(defective | " + row + ")" : kind === "agB" ? "P(" + row + " | defective)" : "P(" + row + " and defective)";
      const dsay = kind === "bgA" ? `“Given it came from ${row}” shrinks the world to ${row}'s row, so the denominator is that row's total, not the grand total.`
        : kind === "agB" ? `“Given it is ${c.bad}” shrinks the world to the Defective column, so the denominator is that column's total.`
          : `“And” with no “given” keeps the whole table, so the denominator is the grand total.`;
      const dtxt = kind === "bgA" ? `Denominator = total of ${row} = ${n(tot[j], 0)}` : kind === "agB" ? `Denominator = total defective = ${n(Dt, 0)}` : `Denominator = grand total = ${n(Gt, 0)}`;
      const other = kind === "bgA" ? r(cell / Dt, 4) : kind === "agB" ? r(cell / tot[j], 4) : null;
      return {
        p, chk: { Gt, Dt, Ot, denom, ans, other }, ans, dp: 4,
        story: `A plant counts ${c.one}s by ${c.row.toLowerCase()} and by result. The table shows the counts; ${n(Gt, 0)} ${c.one}s in all.`,
        ask, hint: "Round to 4 decimals.",
        steps: [
          [dsay, dtxt],
          [`The numerator is the cell where both facts are true: ${row} and ${c.bad}.`, `Numerator = ${row} and ${c.bad} = ${n(cell, 0)}`],
          [`Divide the numerator by the denominator.`, `${sym} = ${n(cell, 0)} ÷ ${n(denom, 0)} = ${f4(ans)}`],
        ],
        note: `${sym} = ${f4(ans)}`,
        trap: kind === "joint" ? `“And” is the whole table in the denominator; “given” shrinks it. The same cell, ${n(cell, 0)}, gives ${f4(ans)} here, ${f4(r(cell / tot[j], 4))} given ${row}, and ${f4(r(cell / Dt, 4))} given ${c.bad}.`
          : `Flipping the question changes the denominator: dividing the same ${n(cell, 0)} by ${n(kind === "bgA" ? Dt : tot[j], 0)} gives ${f4(other)}, the answer to the reverse question. Read which fact follows “given”.`,
        draw: (kk) => V.table({ head: [c.row, "Defective", "Good", "Total"], rows, hi: kk >= 2 ? num : [], hi2: kk >= 1 ? den : [], cap: kk >= 2 ? `<span class="trn-sw g"></span>denominator<span class="trn-sw a"></span>numerator` : kk >= 1 ? `<span class="trn-sw g"></span>denominator` : "" }),
      };
    },
  });

  /* ---------- counting: permutations and combinations ---------- */
  const PERM = [
    { s: (a, b) => `${a} engineers are available. ${b} different jobs must each go to a different engineer. How many ways can the jobs be assigned?`, cue: "each job is different, so swapping two people gives a different assignment" },
    { s: (a, b) => `A code is made of ${b} different letters chosen from ${a} letters, and the order of the letters matters. How many codes are possible?`, cue: "the order of the letters matters" },
    { s: (a, b) => `${a} teams enter a league. In how many ways can the top ${b} places be filled, in order?`, cue: "1st, 2nd and 3rd are different places" },
  ];
  const COMB = [
    { s: (a, b) => `A task force of ${b} people is chosen from ${a} volunteers. How many different task forces are possible?`, cue: "a task force is a group: who is on it matters, not the order" },
    { s: (a, b) => `An inspector pulls ${b} different units from a box of ${a}. How many different samples can she get?`, cue: "a sample is a set: the order the units were pulled does not matter" },
    { s: (a, b) => `${b} of ${a} machines will be tested this week. How many different sets of machines can be chosen?`, cue: "a set of machines has no order" },
  ];
  const fact = (x) => { let q = 1; for (let i = 2; i <= x; i++) q *= i; return q; };

  T.add({
    id: "counting", ch: 11, title: "Permutations and combinations", pg: "pp. 186–187",
    skill: "Decide whether order matters, then count: nPr for arrangements, nCr for groups.",
    tab: "Tab the two formulas (pp. 186–187) and write “order matters → nPr; order does not → nCr = nPr ÷ r!” beside them.",
    ex: { kind: "comb", ci: 0, nn: 10, rr: 3 },
    gen: (R) => { const nn = R.int(6, 12), rr = R.int(2, Math.min(4, nn - 2)), kind = R.pick(["perm", "comb"]); return { kind, ci: R.int(0, 2), nn, rr }; },
    solve(p) {
      const { kind, ci, nn, rr } = p, comb = kind === "comb", ctx = (comb ? COMB : PERM)[ci];
      const factors = Array.from({ length: rr }, (_, i) => nn - i), perm = factors.reduce((a, b) => a * b, 1), down = Array.from({ length: rr }, (_, i) => rr - i), rf = fact(rr), ans = comb ? perm / rf : perm;
      const sym = `${nn}${comb ? "C" : "P"}${rr}`;
      return {
        p, chk: { perm, rf, ans, nf: fact(nn), nrf: fact(nn - rr) }, ans, dp: 0, tol: 0.5,
        story: ctx.s(nn, rr),
        ask: "the number of ways", hint: "Give a whole number.",
        steps: comb ? [
          [`Does order matter? No: ${ctx.cue}. So this is a combination, nCr.`, `${sym} = ${nn}! ÷ [${rr}! × ${nn - rr}!]`],
          [`Start by counting ordered picks, as if order did matter: each pick uses one item up, so the next pick has one fewer to choose from.`, `${factors.join(" × ")} = ${n(perm, 0)}`],
          [`Every group of ${rr} was counted once for each order it can be lined up in, ${rr}! ways. Divide those repeats out.`, `${rr}! = ${down.join(" × ")} = ${n(rf, 0)}<br>${n(perm, 0)} ÷ ${n(rf, 0)} = ${n(ans, 0)}`],
        ] : [
          [`Does order matter? Yes: ${ctx.cue}. So this is a permutation, nPr.`, `${sym} = ${nn}! ÷ ${nn - rr}!`],
          [`Fill the places one at a time. The first can go to any of ${nn}; each choice uses one up, so every later place has one fewer to choose from.`, `${factors.join(" × ")} = ${n(perm, 0)}`],
          [`Check against the formula: the long factorials cancel down to the same product.`, `${nn}! ÷ ${nn - rr}! = ${n(fact(nn), 0)} ÷ ${n(fact(nn - rr), 0)} = ${n(ans, 0)}`],
        ],
        note: `${sym} = ${n(ans, 0)}`,
        trap: comb ? `Counting ordered picks (${n(perm, 0)}) overstates the groups by exactly ${rr}! = ${n(rf, 0)}. The two formulas are tied by nPr = nCr × r!, so the cue word decides, not the numbers.`
          : `If order did not matter you would divide by ${rr}! = ${n(rf, 0)} and get ${n(perm / rf, 0)}. The cue word decides which formula applies, not the numbers: 5P5 (the letters of SIGMA) and 10C3 both equal 120.`,
        draw: (kk) => {
          const boxes = factors.map((f, i) => ({ top: `${ORD[i]} ${comb ? "pick" : "place"}`, mid: kk >= 2 ? String(f) : "?", bot: kk >= 2 ? `running ${n(factors.slice(0, i + 1).reduce((a, b) => a * b, 1), 0)}` : undefined, c: K.main }));
          if (comb && kk >= 3) boxes.push({ top: "÷ repeats", mid: n(rf, 0), bot: `${rr}!`, c: K.lim });
          return V.flow({ boxes, H: 152, label: `The ${rr} choices, each from one fewer item`, over: (g) => (kk >= (comb ? 3 : 2) ? V.tx(230, 142 + g.dy, `${sym} = ${n(ans, 0)}`, { b: 1, s: 15, c: K.ok }) : "") });
        },
      };
    },
  });

  /* ---------- standard error and sample means ---------- */
  const SC = [
    { what: "bottle fill volume", unit: "ml", mu: 500, dec: 2 },
    { what: "shaft diameter", unit: "mm", mu: 25, dec: 2 },
    { what: "call handling time", unit: "min", mu: 12, dec: 2 },
    { what: "pallet weight", unit: "kg", mu: 820, dec: 2 },
    { what: "chemical fill weight", unit: "mg", mu: 10, dec: 3 }, // the handbook's example (p. 190: σ = 0.012 mg, n = 16, SE = 0.003 mg, average 10 mg)
  ];
  const SE_N = [4, 9, 16, 25, 36, 49], SE_V = [0.2, 0.4, 0.5, 0.6, 0.8, 1], SE_Z = [0.5, 1, 1.5, 2, 2.5];

  T.add({
    id: "se", ch: 11, title: "Standard error of the mean", pg: "pp. 188–191",
    skill: "Standard error σ/√n, then the chance that a sample mean lands beyond a value (and why a single value is different).",
    tab: "Tab the central limit theorem statements and the worked example (p. 190), and write “means use σ ÷ √n; single values use σ” beside them.",
    ex: { ci: 4, nn: 16, sigma: 0.012, kind: "se", z: 1 },
    gen: (R) => {
      const nn = R.pick(SE_N), se = R.pick(SE_V), kind = R.pick(["se", "gt", "lt"]);
      return { ci: R.int(0, 3), nn, sigma: r(se * Math.sqrt(nn), 3), kind, z: R.pick(SE_Z) };
    },
    solve(p) {
      const c = SC[p.ci], { nn, sigma, kind } = p, d = c.dec, rt = Math.sqrt(nn), se = r(sigma / rt, 4), tail = kind !== "se";
      const sg = (v) => n(v, d), mu = c.mu, z = tail ? p.z * (kind === "gt" ? 1 : -1) : 0, cc = tail ? r(mu + z * se, 3) : 0;
      const zr = tail ? r((cc - mu) / se, 2) : 0, A = tail ? r(T.sf(Math.abs(zr)), 5) : 0, ans = tail ? r(A, 4) : se;
      const zone = tail ? r(Math.abs(cc - mu) / sigma, 2) : 0, one = tail ? r(T.sf(zone), 4) : 0; // the trap quotes the table value at the printed z
      const sq = n(rt, 0); // n is always a perfect square here, so √n is a whole number
      const first = [`The standard error is the standard deviation of sample means, not of single values: σ divided by the square root of n.`, `SE = σ ÷ √n = ${sg(sigma)} ÷ √${nn} = ${sg(sigma)} ÷ ${sq} = ${sg(se)}`];
      const story = tail
        ? `A ${c.what} (${c.unit}) is normally distributed with mean ${n(mu, d)} and standard deviation σ = ${sg(sigma)}. Samples of n = ${nn} are taken and their means recorded.`
        : `A ${c.what} (${c.unit}) has standard deviation σ = ${sg(sigma)}. Samples of n = ${nn} are taken and their means recorded.`;
      return {
        p, chk: { se, cc, zr, A, one, zone }, ans, dp: tail ? 4 : d, tol: tail ? undefined : 0.51 * Math.pow(10, -d),
        story,
        ask: !tail ? "the standard error of the sample mean" : kind === "gt" ? `P(X̄ > ${sg(cc)}), the chance a sample mean is above ${sg(cc)}` : `P(X̄ < ${sg(cc)}), the chance a sample mean is below ${sg(cc)}`,
        hint: tail ? "Round to 4 decimals." : `Give ${d} decimals.`,
        steps: !tail ? [
          [`Which spread? A question about sample means wants the standard error, not σ. Averages are steadier than single values.`, `SE = σ ÷ √n`],
          [`Take the square root of the sample size.`, `√${nn} = ${sq}`],
          [`Divide.`, `SE = ${sg(sigma)} ÷ ${sq} = ${sg(se)}`],
          [`Check the direction: the standard error is ${sq} times smaller than σ, so the means cluster more tightly. To halve it you would need four times the sample size.`, `${sg(sigma)} ÷ ${sg(se)} = ${sq}`],
        ] : [
          first,
          [`Standardize the limit for a mean: how many standard errors is it from the mean?`, `z = (c − μ) ÷ SE = (${sg(cc)} − ${n(mu, d)}) ÷ ${sg(se)} = ${n(zr, 2)}`],
          [kind === "gt" ? `“Above” is the right-hand tail. Read the area to the right of z from the table (if yours lists the area to the left, subtract it from 1).` : `“Below” a limit under the mean is the left-hand tail, which by symmetry equals the right-hand area beyond ${n(Math.abs(zr), 2)}.`, kind === "gt" ? `P(Z > ${n(zr, 2)}) = ${n(A, 5)}` : `P(Z < ${n(zr, 2)}) = P(Z > ${n(Math.abs(zr), 2)}) = ${n(A, 5)}`],
          [`Round to 4 decimals.`, `P = ${n(ans, 4)}`],
        ],
        note: tail ? `SE ${sg(se)} · z ${n(zr, 2)} · P ${n(ans, 4)} (for one single value: ${n(one, 4)})` : `SE ${sg(se)} against σ ${sg(sigma)}`,
        trap: tail ? `Dividing by σ instead of σ ÷ √n treats a mean like one measurement: z would be ${n(zone, 2)} and the tail ${n(one, 4)}. For a single ${c.what} that is right; for the mean of ${nn} it overstates the chance.`
          : `The central limit theorem is about the distribution of averages. It does not make single values normal, and it does not change σ. The ${sg(sigma)} describes individuals; the ${sg(se)} describes the means.`,
        draw: (kk) => {
          const lo = mu - 3.3 * sigma, hi = mu + 3.3 * sigma, up = (v) => +v.toFixed(6);
          return V.dens({
            x0: lo, x1: hi, H: 276, B: 100, xlab: `${c.what} (${c.unit})`,
            label: "Single values and sample means on the same axis: the means curve is narrower by the square root of n",
            xticks: [up(mu - 2 * sigma), up(mu - sigma), mu, up(mu + sigma), up(mu + 2 * sigma)], xf: (v) => n(v, d),
            curves: [{ pdf: (x) => G.st.npdf((x - mu) / sigma) / sigma, c: "var(--ink-soft)", dash: true }, { pdf: (x) => G.st.npdf((x - mu) / se) / se, c: K.main }],
            shade: tail ? [kind === "gt" ? { a: cc, b: hi, c: K.bad, op: 0.55, curve: 1 } : { a: lo, b: cc, c: K.bad, op: 0.55, curve: 1 }] : [],
            marks: tail ? [{ x: cc, label: `c = ${sg(cc)}`, c: K.lim }] : [],
            over: (fr) => {
              let t = V.key(fr, [{ t: "single values", c: "var(--ink-soft)", dash: true }, { t: "sample means", c: K.main }]);
              if (kk >= 1) t += V.hspan(fr, mu, mu + sigma, fr.B + 42, `σ = ${sg(sigma)}`, "var(--ink-soft)");
              if (tail ? kk >= 1 : kk >= 3) t += V.hspan(fr, mu, mu + se, fr.B + 70, `SE = ${sg(se)}`, K.main, 1.9, { side: true });
              return t;
            },
          });
        },
      };
    },
  });
})();
