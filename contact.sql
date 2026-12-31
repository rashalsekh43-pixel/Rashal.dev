CREATE TABLE IF NOT EXISTS contact_limit (
 id TEXT PRIMARY KEY,
 bucket INTEGER NOT NULL,
 hits INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS contact_expiry ON contact_limit(bucket);
