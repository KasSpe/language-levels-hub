-- Structuur van de database (Cloudflare D1 / SQLite).
-- Lijsten (bullets, voorbeelden, oefeningen, contexten) worden als JSON-tekst bewaard.
-- Tijdstempels zijn ISO 8601-tekst in UTC.

CREATE TABLE domains (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  icon TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE goals (
  id TEXT PRIMARY KEY,
  domain_id TEXT NOT NULL REFERENCES domains(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE phase_content (
  id TEXT PRIMARY KEY,
  goal_id TEXT NOT NULL REFERENCES goals(id) ON DELETE CASCADE,
  level TEXT NOT NULL CHECK (level IN ('ALFA', 'A1', 'A2', 'B1')),
  phase TEXT NOT NULL CHECK (phase IN ('fase1', 'fase2', 'fase3')),
  title TEXT,
  bullets TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(bullets)),
  examples TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(examples)),
  weight INTEGER,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (goal_id, level, phase)
);

CREATE TABLE goal_level_detail (
  id TEXT PRIMARY KEY,
  goal_id TEXT NOT NULL,
  level TEXT NOT NULL CHECK (level IN ('ALFA', 'A1', 'A2', 'B1')),
  explanation TEXT,
  examples TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(examples)),
  exercises TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(exercises)),
  explicit_contexts TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(explicit_contexts)),
  implicit_contexts TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(implicit_contexts)),
  offering TEXT CHECK (offering IN ('expliciet', 'impliciet', 'beide')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (goal_id, level)
);

CREATE INDEX idx_goals_domain ON goals(domain_id);
CREATE INDEX idx_goal_level_detail_goal ON goal_level_detail(goal_id);
