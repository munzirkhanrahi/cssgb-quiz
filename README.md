# CSSGB Prep

One site for the ASQ Certified Six Sigma Green Belt (CSSGB) exam: a visual study guide to the whole Body of Knowledge, two practice banks (654 Claude Questions and 1,000 Prep Questions), and one progress record that lives on your own server, so any laptop picks up where the last one stopped.

**Live site:** https://munzirkhanrahi.github.io/cssgb-quiz/

Older addresses still work: `/learn/` redirects to the site, and `#/drill`, `#/quiz`, `#/saved` and `#/sync` open the matching screen.

## Study pages

Interactive, visual notes for all 24 handbook chapters: Chapters 1–3 (Six Sigma and the organization), 4–9 (Define), 10–15 (Measure), 16–18 (Analyze), 19–21 (Improve) and 22–24 (Control).

- A phase map shaded by cognitive level (Remember to Create), with your score for each chapter.
- A working tool for every calculation, classification drills and decision trees (which distribution, which test, which chart).
- A traps lab of close-difference pairs, a printable formula sheet with the control chart constants, and a binder tab map with handbook corrections.
- A blind check at the end of each chapter: answer everything, then see the key and why each wrong option is wrong.

## Practice questions

| Bank | Questions | Organised by |
| --- | --- | --- |
| Claude Questions | 654 | The 24 handbook chapters |
| Prep Questions | 1,000 | The six Body of Knowledge areas (Organization, Define, Measure, Analyze, Improve, Control) |

- Practice any groups, a random mixed set (10, 25, 50 or 100), only the questions you missed, or only the ones you saved. Each study chapter starts its own questions too.
- Answer with A–D (click, or press `A`–`D` / `1`–`4`). `Enter` is next, `S` saves. These keys work on the quiz screen only.
- Every question explains the right answer and why each wrong option is wrong. Questions flagged in the source as often missed, or needing a double-check, say so on screen.
- Five Prep questions had options that the source file had abbreviated (two were rewritten, three spelled out in full); each says so on screen. The right answer and explanation are the source's. Three more are flagged where the source's own answer keys conflict.
- The home page plots your accuracy as a control chart: each point is a batch of answers, the shaded band is what luck alone would give, and a point outside it is a real change.

## Where progress is stored

One record holds everything: every answer (with its time and the choice picked), saved questions, settings, the quiz in progress, the topics you marked "I can explain this", blind-check scores, tool settings and where you were reading.

1. **Your server** (a free Cloudflare Worker and D1 database, see `server/`). This is the copy of record. The site saves to it a few seconds after anything changes, and again when the tab is hidden or closed.
2. **This browser**, written the moment anything changes, so the site works offline and a failed save is retried.
3. **A backup file** you can download from *Sync and backup* and load back in.

Merging never loses answers: attempts from every laptop are combined, and for everything else the most recent change wins (blind-check bests keep the highest). The server also keeps one saved copy per day for 60 days (*Sync and backup → Show saved copies*).

### Connecting a laptop

Open the setup link once on each laptop: `https://munzirkhanrahi.github.io/cssgb-quiz/#/sync?server=<your worker address>&key=<your access key>`. The page connects, removes the key from the address bar and starts syncing. Anyone with the key can read and write your progress, so keep the link private. To change the key, set a new `ACCESS_KEY` secret on the Worker and open a new setup link on each laptop.

The storage keys (`gbdrill.v1`, `gbdrill.sync`) and the record format (`app: "green-belt-drill"`) are unchanged from the earlier versions, so progress from the old sites and old backups still loads. A GitHub gist sync from an earlier version is imported once when a server is connected.

## Files

| Path | Purpose |
| --- | --- |
| `index.html` | The page shell. No build step and no dependencies; script and style addresses carry a content hash so a browser never mixes old and new files |
| `site.css`, `fonts/` | Styles (light and dark) and the self-hosted IBM Plex fonts |
| `js/core.js` | Router, binder tabs, chapter renderer, blind check, theme |
| `js/index.js` | Generated: chapter list, script bundles per chapter, question-bank groups and answer keys |
| `js/store.js` | The progress record, merging, and the server connection |
| `js/quiz.js` | Both practice banks, saved questions, results and the accuracy charts |
| `js/sync.js` | The *Sync and backup* page (loaded when opened) |
| `js/pages.js` | Home map, traps lab, formula sheet, binder tab map |
| `js/ch1.js` … `js/ch24.js`, `js/w-*.js`, `js/stats.js` | Chapter content and interactive tools (each chapter loads its own, on demand) |
| `data/claude.json`, `data/prep.json` | The question banks (loaded when you open a bank) |
| `server/` | The Cloudflare Worker that stores your progress, with its tests and setup notes |
| `tools/build_index.js` | Regenerates `js/index.js` and the file hashes in `index.html` |
| `tools/build_prep.py` | Rebuilds `data/prep.json` from the Prep Questions source files |
| `learn/index.html` | Redirect from the old study-guide address |

After changing any script, stylesheet or question file, run `node tools/build_index.js` (add `--check` to only verify) and commit the result.

## Addresses inside the site

| Address | Screen |
| --- | --- |
| `#/` | Study map, accuracy chart and practice panels |
| `#/ch1` … `#/ch24` | Study chapters; add a section id to jump to it, e.g. `#/ch10/drill` |
| `#/traps`, `#/formulas`, `#/binder` | Traps lab, formula sheet, binder tab map |
| `#/claude`, `#/prep` | A question bank: pick groups and options |
| `#/claude/quiz`, `#/claude/results`, `#/claude/saved` | The quiz in progress, its results, saved questions (same for `#/prep/…`) |
| `#/sync` | Sync and backup |

## Rebuilding the Prep Questions

```bash
python3 tools/build_prep.py <folder with the six source .md files> data/prep.json
node tools/build_index.js
```

## Local preview

```bash
python3 -m http.server 8765
```

Then open http://localhost:8765/. Everything works offline from there except the server connection.
