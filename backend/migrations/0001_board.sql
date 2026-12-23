CREATE TABLE IF NOT EXISTS posts (
 id TEXT PRIMARY KEY, kind TEXT NOT NULL CHECK(kind IN ('free','tarot','sinryeong','lenormand')),
 nickname TEXT NOT NULL, title TEXT NOT NULL, body TEXT NOT NULL,
 password_hash TEXT NOT NULL, salt TEXT NOT NULL,
 created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS posts_date ON posts(created_at DESC,id DESC);
CREATE INDEX IF NOT EXISTS posts_kind_date ON posts(kind,created_at DESC,id DESC);
CREATE TABLE IF NOT EXISTS rate_limits (key TEXT PRIMARY KEY, count INTEGER NOT NULL, expires INTEGER NOT NULL);
