-- GrillIt D1 schema (draft blueprint shared-backend 0.1.0, plus GrillIt's own tables).
-- Apply with: npx wrangler d1 execute grillit --remote --file=schema.sql
-- Secrets, invite tokens and creator codes are stored only as SHA-256 hashes.
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS devices (
  id TEXT PRIMARY KEY,
  secret_hash TEXT UNIQUE NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS creator_codes (
  code_hash TEXT PRIMARY KEY,
  note TEXT,                      -- who it was issued to
  created_at INTEGER NOT NULL,
  used_at INTEGER,
  revoked_at INTEGER
);
CREATE TABLE IF NOT EXISTS channels (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  context TEXT NOT NULL DEFAULT ''   -- what the channel is for, set by its owners; sent to the AI with every grill (1.1.0)
);
CREATE TABLE IF NOT EXISTS members (
  id TEXT PRIMARY KEY,
  channel_id TEXT NOT NULL REFERENCES channels(id) ON DELETE CASCADE,
  device_id TEXT NOT NULL REFERENCES devices(id),
  display_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('owner', 'coowner', 'member')),
  joined_at INTEGER NOT NULL,
  removed_at INTEGER,             -- a removed member keeps the row: their posts show as "former member"
  UNIQUE (channel_id, device_id)
);
CREATE TABLE IF NOT EXISTS invites (
  token_hash TEXT PRIMARY KEY,
  channel_id TEXT NOT NULL REFERENCES channels(id) ON DELETE CASCADE,
  created_by TEXT NOT NULL REFERENCES members(id),
  created_at INTEGER NOT NULL,
  used_at INTEGER,
  used_by TEXT,
  revoked_at INTEGER
);
CREATE TABLE IF NOT EXISTS ideas (
  id TEXT PRIMARY KEY,
  channel_id TEXT NOT NULL REFERENCES channels(id) ON DELETE CASCADE,
  author_id TEXT NOT NULL REFERENCES members(id),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,    -- the latest version's time: what counts as new
  current_version INTEGER NOT NULL,
  icon TEXT,                      -- the idea's icon, as JSON: an emoji and a colour (server 1.4.0)
  share_code TEXT,                -- the code of its web link, while it has one (server 1.5.0; the Worker adds its index)
  status TEXT                     -- done or cancelled; empty: raw at version 1, wip after that (server 1.6.0)
);
CREATE TABLE IF NOT EXISTS versions (
  idea_id TEXT NOT NULL REFERENCES ideas(id) ON DELETE CASCADE,
  version INTEGER NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  rewritten INTEGER NOT NULL DEFAULT 0,   -- 1: the text started as the AI write-up of the author's answers
  created_at INTEGER NOT NULL,
  tldr TEXT,                      -- the version's TL;DR for the whole team, as JSON (server 1.3.0)
  PRIMARY KEY (idea_id, version)
);
CREATE TABLE IF NOT EXISTS grill_cards (
  idea_id TEXT NOT NULL REFERENCES ideas(id) ON DELETE CASCADE,
  version INTEGER NOT NULL,
  items TEXT NOT NULL,            -- JSON: [{ q, why, rec, a, src: own|accepted|open, branch, raisedBy }]
  n_own INTEGER NOT NULL, n_accepted INTEGER NOT NULL, n_open INTEGER NOT NULL,
  provider TEXT, model TEXT, summary TEXT,
  PRIMARY KEY (idea_id, version)
);
CREATE TABLE IF NOT EXISTS comments (
  id TEXT PRIMARY KEY,
  idea_id TEXT NOT NULL REFERENCES ideas(id) ON DELETE CASCADE,
  version INTEGER NOT NULL,       -- the version it was written on: a regrill takes the comments since its version
  member_id TEXT NOT NULL REFERENCES members(id),
  body TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  parent_id TEXT,                 -- a reply: the comment it answers (server 1.2.0)
  card TEXT                       -- a grilled answer's card, as JSON (server 1.2.0)
);
CREATE TABLE IF NOT EXISTS votes (
  idea_id TEXT NOT NULL REFERENCES ideas(id) ON DELETE CASCADE,
  member_id TEXT NOT NULL REFERENCES members(id),
  value INTEGER NOT NULL CHECK (value IN (-1, 1)),
  PRIMARY KEY (idea_id, member_id)
);
CREATE INDEX IF NOT EXISTS ideas_by_channel ON ideas (channel_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS members_by_device ON members (device_id);
CREATE INDEX IF NOT EXISTS comments_by_idea ON comments (idea_id, created_at);
