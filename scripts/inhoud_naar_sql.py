"""Maakt een migratie uit scripts/inhoud_<niveau>.py (ALFA-stijl: titel, punten, voorbeelden).

Gebruik: python3 scripts/inhoud_naar_sql.py a2 migrations/0007_a2_alfastijl.sql
"""
import importlib, json, sys

niveau, out = sys.argv[1].lower(), sys.argv[2]
data = getattr(importlib.import_module(f"inhoud_{niveau}"), niveau.upper())
q = lambda v: "'" + v.replace("'", "''") + "'"
lines = [f"-- {niveau.upper()} in ALFA-stijl: per fase een korte titel, concrete punten en voorbeelden.",
         f"-- Gegenereerd uit scripts/inhoud_{niveau}.py. De opbouw per subdoel (subgoals) blijft ongewijzigd.", ""]
for (g, p), (t, b, e) in sorted(data.items()):
    lines.append(
        f"UPDATE phase_content SET title = {q(t)}, bullets = {q(json.dumps(b, ensure_ascii=False))}, "
        f"examples = {q(json.dumps(e, ensure_ascii=False))}, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') "
        f"WHERE goal_id = {q(g)} AND level = {q(niveau.upper())} AND phase = {q(p)};")
open(out, "w").write("\n".join(lines) + "\n")
print(f"{len(data)} fases -> {out}")
