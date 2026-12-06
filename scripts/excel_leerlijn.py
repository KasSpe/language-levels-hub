"""Zet de leerlijn-Excel (tabbladen 01_..09_) om naar een D1-migratie.

Gebruik:  python3 scripts/excel_leerlijn.py <leerlijn.xlsx> <migrations/NNNN_naam.sql> [--schema]

Per doel/niveau/fase wordt de info per subdoel bewaard in phase_content.subgoals
(status, expliciet/impliciet, woordenlijst, punten). Titels en bullets in de tabel
worden niet aangeraakt, zodat aanpassingen via de beheerpagina blijven staan.
Opmerkingen uit de kolom "Opmerkingen / knelpunten" komen in goals.remarks.
--schema voegt ook de kolommen toe (alleen de eerste keer nodig).
Vereist: pip install openpyxl
"""
import json, re, sys, uuid
import openpyxl

XLSX = sys.argv[1]
OUT = sys.argv[2]
WITH_SCHEMA = "--schema" in sys.argv[3:]
# Opmerkingen die over het Excel-bestand zelf gaan, niet over de leerlijn.
SKIP_REMARKS = {"[exp] weggelaten bij Inoefening"}
GOALS = {  # Excel-naam (deel vóór ' – ' of ' (') -> goal_id
    "Lidwoord": "lidwoord", "Zelfstandig naamwoord": "znw", "Bijvoeglijk naamwoord": "bn", "Telwoord": "tw",
    "Persoonlijk voornaamwoord": "persoonlijk-vnw", "Wederkerend voornaamwoord": "wederkerend-vnw",
    "Wederkerig voornaamwoord": "wederkerig-vnw", "Bezittelijk voornaamwoord": "bezittelijk-vnw",
    "Aanwijzend voornaamwoord": "aanwijzend-vnw", "Onbepaald voornaamwoord": "onbepaald-vnw",
    "Betrekkelijk voornaamwoord": "betrekkelijk-vnw", "Vragend voornaamwoord": "vragend-vnw",
    "Voorzetsel": "voorzetsel", "Bijwoord": "bijwoord", "Voegwoord": "voegwoord",
    "Onvoltooid tegenwoordige tijd": "ott", "Onvoltooid verleden tijd": "ovt", "Voltooid tegenwoordige tijd": "vtt",
    "Toekomende tijd": "ttt", "Voltooid tegenwoordige toekomende tijd": "vttt",
    "Onvoltooid verleden toekomende tijd": "ovtt", "Hebben en zijn": "hebben-zijn-ott",
    "Gaan + infinitief": "gaan-infinitief", "Onpersoonlijke werkwoorden": "onpersoonlijke-ww",
    "Gebiedende wijs": "gebiedende-wijs", "Sterke werkwoorden": "sterke-ww",
    "Eenlettergrepige werkwoorden": "eenlettergrepige-ww", "Modale werkwoorden": "modale-ww",
    "Scheidbare werkwoorden": "scheidbare-ww", "Bijzondere constructies": "bijzondere-constructies",
    "Wederkerende werkwoorden": "wederkerende-ww", "Lijdende vorm": "lijdende-vorm",
    "Enkelvoudige zinnen": "enkelvoudige-zinnen", "Samengestelde zinnen": "samengestelde-zinnen",
    "Vraagzinnen": "vraagzinnen", "Gebiedende wijs in zinsconstructies": "gebiedende-wijs-zin",
    "Zinsdelen benoemen / aanduiden": "zinsdelen-aanduiden", "Woordsoorten herkennen en benoemen": "woordsoorten-overig",
}
COLS = [("A1", "fase1"), ("A1", "fase2"), ("A1", "fase3"), ("A2", "fase1"), ("A2", "fase2"), ("A2", "fase3"),
        ("B1", "fase1"), ("B1", "fase2"), ("B1", "fase3")]
STATUS = {"🚩": "start", "🔄": "inoefening", "⬆": "verdieping"}

def split_name(raw):
    raw = raw.strip()
    if " – " in raw:
        g, sub = raw.split(" – ", 1)
        return g.strip(), sub.strip()
    m = re.match(r"^(.*?) \((.*)\)$", raw)
    if m:
        g = m.group(1).strip()
        if g == "Persoonlijk voornaamwoord":  # enige doel met subdoelen tussen haakjes
            return g, m.group(2).strip()
        return g, None  # bv. "(OTT)" of "(woordvolgorde / inversie)" is geen subdoel
    return raw, None

def parse_cell(v):
    if v is None or not str(v).strip():
        return None
    lines = [l.strip() for l in str(v).split("\n")]
    lines = [l for l in lines if l]
    status, aanbod, woordenlijst, punten = None, None, False, []
    for i, l in enumerate(lines):
        if l == "/":
            status = "niet"; continue
        first = l.split(" ")[0]
        if i == 0 and first in STATUS:
            status = STATUS[first]; continue
        if l.startswith("[exp]"):
            aanbod = "expliciet"; woordenlijst = woordenlijst or "📋" in l; continue
        if l == "[imp]":
            aanbod = "impliciet"; continue
        if l.startswith("[imp]"):
            aanbod = "impliciet"; l = l[len("[imp]"):].strip().lstrip("–").strip()
        if l.lower() == "komt impliciet voor":
            aanbod = "impliciet"; continue
        punten.append(l)
    if status is None and aanbod == "impliciet":
        status = "impliciet"
    if status in ("start", "verdieping") and aanbod is None:
        aanbod = "expliciet"
    if status == "inoefening" and aanbod is None:
        aanbod = "expliciet"  # legende: "[exp] weggelaten bij Inoefening"
    return {"status": status, "aanbod": aanbod, "woordenlijst": woordenlijst, "punten": punten}

wb = openpyxl.load_workbook(XLSX)
out = {"cells": {}, "remarks": {}, "subdoelen": {}}
for ws in wb.worksheets[2:]:
    for row in list(ws.iter_rows(values_only=True))[2:]:
        if not row[0]:
            continue
        gname, sub = split_name(row[0])
        if gname not in GOALS:
            gname2 = gname.split(" (")[0]
            if gname2 not in GOALS:
                raise SystemExit(f"Onbekend doel: {row[0]}")
            gname = gname2
        gid = GOALS[gname]
        out["subdoelen"].setdefault(gid, []).append(sub)
        if row[10] and str(row[10]).strip() not in SKIP_REMARKS:
            out["remarks"].setdefault(gid, []).append({"subdoel": sub, "tekst": str(row[10]).strip()})
        for (lvl, ph), v in zip(COLS, row[1:10]):
            c = parse_cell(v)
            if c:
                c["subdoel"] = sub
                out["cells"].setdefault(f"{gid}|{lvl}|{ph}", []).append(c)
q = lambda v: "'" + v.replace("'", "''") + "'"
sql = [f"-- Leerlijn grammatica ({XLSX.split('/')[-1]}): info per subdoel en opmerkingen.",
       "-- Gegenereerd door scripts/excel_leerlijn.py. Titels en bullets blijven ongewijzigd.", ""]
if WITH_SCHEMA:
    sql += ["ALTER TABLE phase_content ADD COLUMN subgoals TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(subgoals));",
            "ALTER TABLE goals ADD COLUMN remarks TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(remarks));", ""]
now = "strftime('%Y-%m-%dT%H:%M:%fZ', 'now')"
for key in sorted(out["cells"]):
    gid, lvl, ph = key.split("|")
    subs = json.dumps(out["cells"][key], ensure_ascii=False)
    sql.append(
        f"INSERT INTO phase_content (id, goal_id, level, phase, subgoals) VALUES "
        f"({q(str(uuid.uuid4()))}, {q(gid)}, {q(lvl)}, {q(ph)}, {q(subs)}) "
        f"ON CONFLICT (goal_id, level, phase) DO UPDATE SET subgoals = excluded.subgoals, updated_at = {now};")
sql.append("")
for gid in sorted(out["subdoelen"]):
    remarks = json.dumps(out["remarks"].get(gid, []), ensure_ascii=False)
    sql.append(f"UPDATE goals SET remarks = {q(remarks)}, updated_at = {now} WHERE id = {q(gid)};")
open(OUT, "w").write("\n".join(sql) + "\n")
print(f"{len(out['cells'])} fase-cellen, {sum(len(v) for v in out['remarks'].values())} opmerkingen -> {OUT}")
