-- The Worker creates these itself on first use; this file is for reference.
CREATE TABLE IF NOT EXISTS state (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  rev INTEGER NOT NULL,        -- goes up by one with every save
  updated INTEGER NOT NULL,    -- milliseconds since 1970
  enc TEXT NOT NULL,           -- "gzip" (body is base64 of gzipped JSON) or "json"
  body TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS snapshots (
  day TEXT PRIMARY KEY,        -- YYYY-MM-DD (UTC); the last save of that day
  rev INTEGER NOT NULL,
  enc TEXT NOT NULL,
  body TEXT NOT NULL,
  bytes INTEGER NOT NULL
);
