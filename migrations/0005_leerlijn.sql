-- Leerlijn per niveau: geordende stappen; een stap kan meerdere doel-fases tegelijk bevatten
-- en eigen contexten hebben. steps = [{"id", "title", "contexts": [...], "items": ["goalId|fase1", ...]}]
CREATE TABLE learning_paths (
  level TEXT PRIMARY KEY CHECK (level IN ('ALFA', 'A1', 'A2', 'B1')),
  steps TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(steps)),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
