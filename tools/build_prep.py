#!/usr/bin/env python3
"""Build data/prep.json, the Prep Questions bank, from the seven Pocket Prep study files.

    python3 tools/build_prep.py <folder with the source files> data/prep.json

The source files are matched by name (Overview_93_Questions_1 and _2, Define_203, Measure_199,
Analyze_187, Improve_168, Control_150). Nothing is guessed: every answer letter is checked against
the option text it points at, counts must match the numbers in the file names, and any mismatch
stops the build with the question number.
"""
import glob
import json
import os
import re
import sys

UNESC = re.compile(r"\\([!-/:-@\[-`{-~])")  # Markdown backslash escapes: \$ \= \+ \< ...
GROUPS = [
    # id, roman numeral, title, source-name fragment, expected count
    ("ov", "I", "Six Sigma and the Organization", "Overview_93_Questions", 93),
    ("df", "II", "Define", "Define_203", 203),
    ("ms", "III", "Measure", "Measure_199", 199),
    ("an", "IV", "Analyze", "Analyze_187", 187),
    ("im", "V", "Improve", "Improve_168", 168),
    ("ct", "VI", "Control", "Control_150", 150),
]
LETTERS = "ABCD"


def fail(msg):
    sys.exit("build_prep: " + msg)


def clean(s):
    s = UNESC.sub(r"\1", s)
    s = re.sub(r"\*\*(.+?)\*\*", r"\1", s)  # **bold** -> bold
    s = re.sub(r"[ \t]+", " ", s)
    return s.strip()


def norm(s):
    """Loose form used only to compare an answer line with its option text. Keeps every symbol
    (subscripts, powers, <, >, minus, Greek) because they are often the only difference between options."""
    s = clean(s).lower().replace("\u2212", "-").replace("\u2013", "-")
    s = re.sub(r"[\s.,;:\"'`\u2018\u2019\u201c\u201d]+", " ", s)
    return s.strip()


def find_source(folder, frag):
    hits = sorted(glob.glob(os.path.join(folder, "*" + frag + "*")))
    if not hits:
        fail("no file matching *%s* in %s" % (frag, folder))
    return hits


def read(path):
    with open(path, encoding="utf-8") as f:
        return f.read().replace("\r\n", "\n")


def paragraphs(block):
    """Split on blank lines and on Markdown hard breaks (a line ending in two spaces)."""
    out, cur = [], []
    for raw in block.split("\n"):
        line = raw.rstrip("\n")
        if not line.strip():
            if cur:
                out.append(" ".join(cur))
                cur = []
            continue
        hard = line.endswith("  ")
        cur.append(line.strip())
        if hard:
            out.append(" ".join(cur))
            cur = []
    if cur:
        out.append(" ".join(cur))
    return [clean(p) for p in out if clean(p)]


def split_sections(text, pattern):
    """Return [(number, body)] for each header matching pattern (group 1 = number)."""
    marks = list(re.finditer(pattern, text, re.M))
    out = []
    for i, m in enumerate(marks):
        end = marks[i + 1].start() if i + 1 < len(marks) else len(text)
        out.append((int(m.group(1)), text[m.end():end]))
    return out


# --------------------------------------------------------------------------- Define
def parse_define(text):
    qs = []
    for n, body in split_sections(text, r"^### \*\*Question (\d+)\*\*\s*$"):
        lines = body.strip("\n").split("\n")
        opt_at = next((i for i, l in enumerate(lines) if re.match(r"^A\. ", l)), None)
        ans_at = next((i for i, l in enumerate(lines) if "Correct answer:" in l), None)
        exp_at = next((i for i, l in enumerate(lines) if l.strip().startswith("**Explanation:**")), None)
        if None in (opt_at, ans_at, exp_at):
            fail("Define Q%d: missing options, answer or explanation" % n)
        stem = " ".join(paragraphs("\n".join(lines[:opt_at])))
        opts = []
        for L, line in zip(LETTERS, lines[opt_at:opt_at + 4]):
            m = re.match(r"^%s\. (.*)$" % L, line.strip())
            if not m:
                fail("Define Q%d: option %s not where expected" % (n, L))
            opts.append(clean(m.group(1)))
        am = re.search(r"Correct answer:\s*([A-D])\.\s*(.*?)\*{0,2}\s*$", lines[ans_at].strip())
        if not am:
            fail("Define Q%d: can't read the answer line" % n)
        letter, atext = am.group(1), clean(am.group(2))
        exp_lines = lines[exp_at:]
        exp_lines[0] = re.sub(r"^\*\*Explanation:\*\*\s*", "", exp_lines[0].strip())
        paras = paragraphs("\n".join(exp_lines))
        qs.append(dict(n=n, q=stem, o=opts, letter=letter, atext=atext, x=paras[:1], w=paras[1:], r=None))
    return qs


# --------------------------------------------------------------------------- Overview (two files)
def parse_overview(t1, t2):
    items = {}
    for n, body in split_sections(t1, r"^## \*\*Question (\d+)\*\*\s*$"):
        lines = [l for l in body.strip("\n").split("\n")]
        opt_at = next((i for i, l in enumerate(lines) if re.match(r"^A\. ", l)), None)
        if opt_at is None:
            fail("Overview Q%d: no options" % n)
        stem = " ".join(paragraphs("\n".join(lines[:opt_at])))
        opts = []
        for L, line in zip(LETTERS, [l for l in lines[opt_at:] if l.strip()][:4]):
            m = re.match(r"^%s\. (.*)$" % L, line.strip())
            if not m:
                fail("Overview Q%d: option %s not where expected" % (n, L))
            opts.append(clean(m.group(1)))
        items[n] = dict(n=n, q=stem, o=opts)

    # the double-check notes at the top of the key file
    notes = {}
    head = t2.split("## **Questions and answers**")[0]
    for m in re.finditer(r"\*\*Question (\d+)[^*]*\*\*:?\s*(.*?)(?=\n>\s*\*|\Z)", head, re.S):
        pass  # handled below with a simpler pass
    for line in head.split("\n"):
        m = re.match(r">\s*\*\s*\*\*Questions? (\d+)(?: and (\d+))?[^*]*\*\*[:\s]*(.*)", line)
        if m:
            txt = clean(re.sub(r"\s+", " ", m.group(3)))
            for g in (m.group(1), m.group(2)):
                if g:
                    notes[int(g)] = txt

    for n, body in split_sections(t2, r"^### \*\*Q(\d+)\.[^\n]*\*\*\s*$"):
        am = re.search(r"\*\*Answer:\*\*\s*([A-D])\.\s*(.*?)\s*$", body, re.M)
        em = re.search(r"\*\*Explanation:\*\*\s*(.*?)(?=\n\*\*Reference:\*\*|\Z)", body, re.S)
        rm = re.search(r"\*\*Reference:\*\*\s*(.*?)\s*$", body, re.S | re.M)
        if not (am and em):
            fail("Overview Q%d: answer or explanation missing in the key file" % n)
        it = items.get(n)
        if not it:
            fail("Overview Q%d is in the key file but not in the question file" % n)
        it.update(letter=am.group(1), atext=clean(am.group(2)), x=paragraphs(em.group(1)), w=[],
                  r=clean(rm.group(1)) if rm else None)
        if n in notes:
            it["check"] = notes[n]
    missing = [n for n, it in items.items() if "letter" not in it]
    if missing:
        fail("Overview questions without a key: %s" % missing)
    return [items[n] for n in sorted(items)]


# --------------------------------------------------------------------------- condensed sets
OPT_SPLIT = re.compile(r";\s*(?=[BCD] )")

# Five questions arrived with options the source file had abbreviated beyond use ("B-D other
# arrangements", "95% risk of that", "the reverse", "... downtime instead of defects"). The key, the
# correct option and the explanation are always the source's. Only the abbreviated options are written
# out, to match what the source says about them, and each question carries a visible flag.
REBUILT = "Rebuilt options: your source file abbreviated this question's wrong options, so they were rewritten here. The correct answer and explanation are Pocket Prep's."
EXPANDED = "Options written out: your source file abbreviated some of this question's options, so they were spelled out in full here. The correct answer and explanation are Pocket Prep's."
OVERRIDES = {
    ("im", 113): (REBUILT, ["Available time \u00f7 (cycle time + tool change time)",
                           "(Available time + tool change time) \u00f7 cycle time",
                           "Cycle time \u00f7 (available time \u2212 tool change time)",
                           "Available time \u00d7 (cycle time + tool change time)"]),
    ("ct", 72): (REBUILT, ["Transportation, inventory, motion, waiting, overproduction, overprocessing, defects",
                          "Training, inventory, dispersion, waiting, overproduction, inspection, defects",
                          "Transportation, capital, motion, waiting, inspection, overprocessing, defects",
                          "Training, dispersion, motion, inspection, overproduction, capital, defects"]),
    ("an", 63): (EXPANDED, ["A 5% risk of failing to reject a false H\u2080",
                           "A 95% risk of failing to reject a false H\u2080",
                           "A 5% risk of rejecting a true H\u2080",
                           "A 95% risk of rejecting a true H\u2080"]),
    ("im", 79): (EXPANDED, ["Transportation, inventory, motion, waiting, overproduction, overprocessing, defects",
                           "Transportation, inventory, motion, waiting, overproduction, overprocessing, downtime",
                           "Transportation, inventory, materials, waiting, overproduction, overprocessing, defects",
                           "Transportation, inventory, materials, waiting, overproduction, overprocessing, downtime"]),
    ("im", 92): (EXPANDED, ["Kaikaku is revolutionary, not incremental",
                           "The reverse: kaikaku is incremental, not revolutionary",
                           "Complementary products only",
                           "New products only"]),
}

# Characters the source files lost (superscripts flattened to plain digits). Each entry was found by
# scanning every question and confirmed against the neighbouring text.
TEXT_FIXES = [
    ("df", 4, "S2 x O x D", "S\u00b2 x O x D"),   # RPN distractor: severity squared
]

# Key checks that looked suspicious to the automatic comparison and were read by hand against the
# question: in every case the lettered option is the one the key text describes (the comparison is
# fooled by + versus -, by the order of terms, or by a reworded key line).
REVIEWED_OK = {
    ("ov", 68): "key file rewords option D; same meaning",
    ("ms", 31): "D is the + formula for 'or'; C is the - formula",
    ("ms", 124): "D = sample s in place of sigma",
    ("an", 33): "D = p > 0.05, not significant",
    ("an", 103): "D = H0 mu = 5, H1 mu != 5",
    ("an", 126): "C = time (horizontal), measured values (vertical)",
    ("an", 139): "D = sigma1^2 - sigma2^2 <= 25",
    ("an", 161): "B = all expected >= 1, at most 20% below 5",
    ("im", 67): "A = OFAT",
    ("ct", 92): "B = SPC",
}

def parse_condensed(text, label, gid):
    head, _, rest = text.partition("## **All questions**")
    if not rest:
        fail("%s: no 'All questions' section" % label)

    # "Questions to review first": "- **Q10** note"
    often = {}
    for m in re.finditer(r"^>\s*\*\s*\*\*Q(\d+)\*\*\s*(.*)$", head, re.M):
        often[int(m.group(1))] = clean(m.group(2))
    # "Patterns that came up repeatedly": bullets in that section
    pat = []
    pm = re.search(r"## \*\*Patterns that came up repeatedly\*\*\s*(.*?)(?=\n## |\Z)", head, re.S)
    if pm:
        for line in pm.group(1).split("\n"):
            m = re.match(r">\s*\*\s*(.*)$", line)
            if m:
                pat.append(clean(m.group(1)))
    sm = re.search(r"\*\*Score:\*\*\s*(\d+) of (\d+)", head)

    qs = []
    for n, body in split_sections(rest, r"^### \*\*Q(\d+)\.[^\n]*\*\*\s*$"):
        qm = re.search(r"\*\*Question:\*\*\s*(.*?)\s*\n\*\*Answer:\*\*", body, re.S)
        am = re.search(r"\*\*Answer:\*\*\s*([A-D])\.\s*(.*?)\s*\n\*\*Why:\*\*", body, re.S)
        wm = re.search(r"\*\*Why:\*\*\s*(.*?)\s*$", body, re.S)
        if not (qm and am and wm):
            fail("%s Q%d: a field is missing" % (label, n))
        qline = " ".join(qm.group(1).split())
        stem, sep, opts_s = qline.rpartition(" Options: ")
        if not sep:
            fail("%s Q%d: no Options: marker" % (label, n))
        if not opts_s.startswith("A "):
            fail("%s Q%d: options don't start with A" % (label, n))
        parts = OPT_SPLIT.split(re.sub(r"\\?\.$", "", opts_s[2:]))
        flag = None
        if (gid, n) in OVERRIDES:
            flag, opts = OVERRIDES[(gid, n)][0], list(OVERRIDES[(gid, n)][1])
            # the rewritten correct option must still be the one the source's key points at
            idx = LETTERS.index(am.group(1))
            a, b = set(norm(opts[idx]).split()), set(norm(am.group(2)).split())
            if len(a & b) / max(1, len(a | b)) < 0.3:
                fail("%s Q%d: rewritten option %s doesn't match the key text" % (label, n, am.group(1)))
        elif len(parts) == 4 and all(p.startswith(L + " ") for L, p in zip("BCD", parts[1:])):
            opts = [clean(parts[0])] + [clean(p[2:]) for p in parts[1:]]
        else:
            fail("%s Q%d: options aren't a clean A-D list: %r" % (label, n, opts_s[:120]))
        qs.append(dict(n=n, q=clean(stem), o=opts, letter=am.group(1), atext=clean(am.group(2)),
                       x=paragraphs(wm.group(1)), w=[], r=None))
        if flag:
            qs[-1]["check"] = flag
        if n in often:
            qs[-1]["often"] = often[n]
    stray = [n for n in often if n not in {q["n"] for q in qs}]
    if stray:
        fail("%s: 'review first' notes for questions that don't exist: %s" % (label, stray))
    return qs, pat, (int(sm.group(1)), int(sm.group(2))) if sm else None


# --------------------------------------------------------------------------- checks
def best_option(q):
    """Which option's text is closest to the answer line? Used only to catch transcription errors."""
    a = set(norm(q["atext"]).split())
    best, score = None, -1.0
    for i, o in enumerate(q["o"]):
        b = set(norm(o).split())
        if not a or not b:
            continue
        j = len(a & b) / len(a | b)
        # an option fully contained in the answer text (the key spells it out) is a strong match
        if b <= a or a <= b:
            j = max(j, 0.6 + 0.4 * j)
        if j > score:
            best, score = i, j
    return best, score


def main():
    if len(sys.argv) != 3:
        fail("usage: build_prep.py <source folder> <output json>")
    folder, out = sys.argv[1], sys.argv[2]
    bank = {"id": "prep", "name": "Prep Questions", "groups": [], "questions": []}
    problems = []
    for gid, roman, title, frag, expect in GROUPS:
        files = find_source(folder, frag)
        pats, score = [], None
        if gid == "ov":
            f1 = next((f for f in files if f.endswith("_1")), None)
            f2 = next((f for f in files if f.endswith("_2")), None)
            if not (f1 and f2):
                fail("need both Overview_93_Questions_1 and _2")
            qs = parse_overview(read(f1), read(f2))
        elif gid == "df":
            qs = parse_define(read(files[0]))
        else:
            qs, pats, score = parse_condensed(read(files[0]), title, gid)
        if len(qs) != expect:
            fail("%s: expected %d questions, parsed %d" % (title, expect, len(qs)))
        if [q["n"] for q in qs] != list(range(1, expect + 1)):
            fail("%s: question numbers aren't 1..%d in order" % (title, expect))
        for q in qs:
            idx = LETTERS.index(q["letter"])
            b, s = best_option(q)
            # Full-text sets must match their option exactly; condensed sets only need to be close.
            exact = gid in ("ov", "df")
            if (gid, q["n"]) in REVIEWED_OK:
                pass
            elif exact and norm(q["o"][idx]) != norm(q["atext"]):
                problems.append("%s Q%d: key says %s but option %s reads %r, key text %r" % (title, q["n"], q["letter"], q["letter"], q["o"][idx], q["atext"]))
            elif not exact and b is not None and b != idx and s >= 0.5:
                problems.append("%s Q%d: key says %s, but option %s matches the key text better (%.2f) %r vs %r" % (title, q["n"], q["letter"], LETTERS[b], s, q["o"][b], q["atext"]))
            if len(set(norm(o) for o in q["o"])) != 4:  # identical options would make the question unanswerable
                problems.append("%s Q%d: two options read the same" % (title, q["n"]))
            for fg, fn, old, new in TEXT_FIXES:
                if (fg, fn) == (gid, q["n"]):
                    hit = 0
                    for key in ("q", "o", "x", "w"):
                        val = q.get(key)
                        if isinstance(val, list):
                            q[key] = [v.replace(old, new) for v in val]
                            hit += sum(v.count(old) for v in val)
                        elif isinstance(val, str):
                            q[key] = val.replace(old, new)
                            hit += val.count(old)
                    if not hit:
                        fail("%s Q%d: text fix %r matched nothing" % (title, fn, old))
            item = {"id": "%s%d" % (gid, q["n"]), "g": gid, "n": q["n"], "q": q["q"], "o": q["o"], "a": idx, "x": q["x"]}
            if q.get("w"):
                item["w"] = q["w"]
            if q.get("r"):
                item["r"] = q["r"]
            if q.get("often"):
                item["m"] = q["often"]
            if q.get("check"):
                item["c"] = q["check"]
            bank["questions"].append(item)
        g = {"id": gid, "roman": roman, "title": title, "count": expect}
        if pats:
            g["notes"] = pats
        bank["groups"].append(g)
        print("%-34s %3d questions%s" % (title, len(qs), "  (%d often-missed notes, %d pattern bullets)" % (sum(1 for q in qs if q.get('often')), len(pats)) if pats or any(q.get('often') for q in qs) else ""))
    total = len(bank["questions"])
    print("total", total)
    if total != 1000:
        fail("expected 1000 questions, built %d" % total)
    if problems:
        print("\n%d answer-key problems:" % len(problems))
        for p in problems:
            print("  -", p)
        sys.exit(1)
    os.makedirs(os.path.dirname(out) or ".", exist_ok=True)
    with open(out, "w", encoding="utf-8") as f:
        json.dump(bank, f, ensure_ascii=False, separators=(",", ":"))
    print("wrote", out, os.path.getsize(out), "bytes")


if __name__ == "__main__":
    main()
