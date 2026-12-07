-- Woordenlijsten: één pagina per doel en niveau waar de leerlijn naar een woordenlijst verwijst.
-- 'scope' bewaart wat de leerlijn over de lijst zegt; 'words' en 'intro' vul je in via beheer.

CREATE TABLE word_lists (
  id TEXT PRIMARY KEY,
  goal_id TEXT NOT NULL REFERENCES goals(id) ON DELETE CASCADE,
  level TEXT NOT NULL CHECK (level IN ('ALFA', 'A1', 'A2', 'B1')),
  title TEXT NOT NULL,
  intro TEXT,
  scope TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(scope)),
  words TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(words)),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (goal_id, level)
);

INSERT INTO word_lists (id, goal_id, level, title, scope) VALUES ('bijwoord-a2', 'bijwoord', 'A2', 'Woordenlijst bijwoord A2', '["Fase 1: 8 categorieën: plaats, tijd, vragend, modaliteit, frequentie, graad, hoedanigheid, ontkenning"]');
INSERT INTO word_lists (id, goal_id, level, title, scope) VALUES ('bijwoord-b1', 'bijwoord', 'B1', 'Woordenlijst bijwoord B1', '["Fase 2: uitbreiding woordenschat alle categorieën"]');
INSERT INTO word_lists (id, goal_id, level, title, scope) VALUES ('lidwoord-b1', 'lidwoord', 'B1', 'Woordenlijst lidwoord B1', '["Fase 2: 100 meest frequente het-woorden"]');
INSERT INTO word_lists (id, goal_id, level, title, scope) VALUES ('onbepaald-vnw-a1', 'onbepaald-vnw', 'A1', 'Woordenlijst onbepaald voornaamwoord A1', '["Fase 3: bijvoeglijk: ieder(e), elk(e); zelfstandig: ieder, elk, alles, wat, wie, allemaal"]');
INSERT INTO word_lists (id, goal_id, level, title, scope) VALUES ('onbepaald-vnw-a2', 'onbepaald-vnw', 'A2', 'Woordenlijst onbepaald voornaamwoord A2', '["Fase 1: uitbreiding set", "Fase 2: iedereen, iemand, men, niemand, iets, niets…"]');
INSERT INTO word_lists (id, goal_id, level, title, scope) VALUES ('scheidbare-ww-b1', 'scheidbare-ww', 'B1', 'Woordenlijst scheidbare werkwoorden B1', '["Fase 1: vorm + plaats + niet-scheidbaar"]');
INSERT INTO word_lists (id, goal_id, level, title, scope) VALUES ('sterke-ww-a2', 'sterke-ww', 'A2', 'Woordenlijst sterke werkwoorden A2', '["Fase 2: OVT + VTT"]');
INSERT INTO word_lists (id, goal_id, level, title, scope) VALUES ('sterke-ww-b1', 'sterke-ww', 'B1', 'Woordenlijst sterke werkwoorden B1', '["Fase 1"]');
INSERT INTO word_lists (id, goal_id, level, title, scope) VALUES ('tw-a2', 'tw', 'A2', 'Woordenlijst telwoord A2', '["Fase 1 – hoofdtelwoord: 1000–1.000.000.000; uitspraak + gebruik (jaartallen, bedrag, maten, tijd…); veelvoud (-dubbel, -maal, -voudig)", "Fase 2 – onbepaald telwoord: een paar, enige, genoeg, sommige, veel, wat, weinig", "Fase 3 – onbepaald telwoord: enkele, geen, menige, verscheidene, verschillende, zat"]');
INSERT INTO word_lists (id, goal_id, level, title, scope) VALUES ('tw-b1', 'tw', 'B1', 'Woordenlijst telwoord B1', '["Fase 1 – onbepaald telwoord: brede set onbepaalde telwoorden"]');
INSERT INTO word_lists (id, goal_id, level, title, scope) VALUES ('voegwoord-b1', 'voegwoord', 'B1', 'Woordenlijst voegwoord B1', '["Fase 2 – nevenschikkend: uitbreiding"]');
INSERT INTO word_lists (id, goal_id, level, title, scope) VALUES ('voorzetsel-a1', 'voorzetsel', 'A1', 'Woordenlijst voorzetsel A1', '["Fase 1: plaats (13) + tijd (9)", "Fase 2: richting (8)", "Fase 3: andere (8)"]');
INSERT INTO word_lists (id, goal_id, level, title, scope) VALUES ('voorzetsel-a2', 'voorzetsel', 'A2', 'Woordenlijst voorzetsel A2', '["Fase 2: alle categorieën (plaats, tijd, richting, andere)"]');
INSERT INTO word_lists (id, goal_id, level, title, scope) VALUES ('voorzetsel-b1', 'voorzetsel', 'B1', 'Woordenlijst voorzetsel B1', '["Fase 2: uitbreiding: reden, oorzaak, doel, middel + omtrent, qua, volgens, zonder; + positiewerkwoorden in woordenlijst plaats"]');
