-- Family Seminar Q&A — D1 schema
-- Run once against the D1 database (family-seminar-db):
--   wrangler d1 execute family-seminar-db --file=./schema.sql
-- (The API also creates this table automatically on first request,
--  so running this by hand is optional but recommended.)

CREATE TABLE IF NOT EXISTS questions (
  id         TEXT PRIMARY KEY,
  text       TEXT NOT NULL,
  category   TEXT DEFAULT '',
  created_at INTEGER NOT NULL  -- Unix epoch milliseconds
);

CREATE INDEX IF NOT EXISTS idx_questions_created_at
  ON questions (created_at DESC);
