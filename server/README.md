# Sync server

A single Cloudflare Worker with one D1 database. It stores your progress record so every laptop sees the same answers, saved questions and study progress. The site does the merging; this server only keeps the latest copy, a revision number, and one saved copy per day for 60 days.

Free-plan limits (Cloudflare, as documented): Workers 100,000 requests a day and 10 ms CPU per request; D1 5 GB, 5 million rows read and 100,000 rows written a day. One person studying uses a tiny fraction.

## What it needs

- A D1 database bound to the Worker as `DB`.
- A secret named `ACCESS_KEY`: a long random string. Every request except the plain landing page must send it as `Authorization: Bearer <key>`.
- Optional: `ALLOWED_ORIGINS` (comma separated; default is the GitHub Pages site) and `ALLOW_LOCALHOST=1` for local testing.

The tables are created on first use. `schema.sql` is for reference.

## Deploy

With the dashboard: create a D1 database, create a Worker, paste `worker.js`, bind the database as `DB`, add the `ACCESS_KEY` secret, deploy.

With the command line, from this folder:

```bash
npx wrangler d1 create cssgb-sync        # copy the database_id into wrangler.toml
npx wrangler secret put ACCESS_KEY
npx wrangler deploy
```

Then open `https://<site>/#/sync?server=<worker address>&key=<access key>` on each laptop once.

## Rotating the key

Set a new `ACCESS_KEY` secret (`npx wrangler secret put ACCESS_KEY`), then open a new setup link on each laptop. Old links stop working at once.

## Endpoints

| Request | Meaning |
| --- | --- |
| `GET /` | Landing text, no data, no key needed |
| `GET /ping` | `{ app, ok, rev }` |
| `GET /state?since=N` | The record (header `X-Rev`); `204` if nothing is newer than revision N; `404` if empty |
| `PUT /state` with `If-Match: <rev>` | Replace the record. `200 { rev }`, or `412` if another laptop saved first (the site pulls, merges and sends again) |
| `GET /history`, `GET /history/YYYY-MM-DD` | The daily saved copies |

## Tests

```bash
npm install
npm test
```

Runs the Worker and a D1 database locally and checks keys, revisions, simultaneous saves, compressed saves, daily copies and CORS.
