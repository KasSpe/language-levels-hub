#!/usr/bin/env node
// Zet CSV-exports van de tabellen om naar SQL voor Cloudflare D1 (SQLite).
//
//   node scripts/csv-to-sql.mjs <map-met-csv-bestanden> <uitvoerbestand.sql>
//
// Verwacht domains.csv, goals.csv, phase_content.csv en goal_level_detail.csv.
// Komma- en puntkomma-gescheiden CSV werken allebei. Elke rij wordt een aparte
// INSERT ... ON CONFLICT DO UPDATE, zodat het bestand meerdere keren mag draaien
// en geen enkele SQL-opdracht te groot wordt voor D1.

import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [, , inDir, outFile] = process.argv;
if (!inDir || !outFile) {
  console.error("Gebruik: node scripts/csv-to-sql.mjs <csv-map> <uitvoer.sql>");
  process.exit(1);
}

// Volgorde is belangrijk vanwege foreign keys.
const TABLES = [
  { name: "domains", json: [], int: ["sort_order"], notNull: ["name"] },
  { name: "goals", json: [], int: ["sort_order"], notNull: ["name", "domain_id"] },
  { name: "phase_content", json: ["bullets", "examples"], int: ["weight"], notNull: [] },
  {
    name: "goal_level_detail",
    json: ["examples", "exercises", "explicit_contexts", "implicit_contexts"],
    int: [],
    notNull: [],
  },
];

function parseCsv(text) {
  const firstLine = text.slice(0, text.indexOf("\n"));
  const sep = (firstLine.match(/;/g) ?? []).length > (firstLine.match(/,/g) ?? []).length ? ";" : ",";
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; }
        else inQuotes = false;
      } else field += c;
    } else if (c === '"') inQuotes = true;
    else if (c === sep) { row.push(field); field = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field); field = "";
      if (row.length > 1 || row[0] !== "") rows.push(row);
      row = [];
    } else field += c;
  }
  if (field !== "" || row.length) { row.push(field); rows.push(row); }
  return rows;
}

const q = (s) => "'" + s.replace(/'/g, "''") + "'";

// "2026-04-21 11:50:02.472533+00" -> "2026-04-21T11:50:02.472Z"
function isoTimestamp(raw) {
  const d = new Date(raw.replace(" ", "T").replace(/\+00$/, "Z"));
  if (Number.isNaN(d.getTime())) throw new Error(`Ongeldige datum: ${raw}`);
  return d.toISOString();
}

function sqlValue(table, col, raw) {
  if (table.json.includes(col)) {
    const v = raw === "" ? "[]" : raw;
    const parsed = JSON.parse(v);
    if (!Array.isArray(parsed)) throw new Error(`${table.name}.${col}: geen JSON-lijst`);
    return q(JSON.stringify(parsed));
  }
  if (table.int.includes(col)) {
    if (raw === "") return "NULL";
    if (!/^-?\d+$/.test(raw)) throw new Error(`${table.name}.${col}: geen geheel getal: ${raw}`);
    return raw;
  }
  if (col === "created_at" || col === "updated_at") return q(isoTimestamp(raw));
  if (raw === "") return table.notNull.includes(col) ? "''" : "NULL";
  return q(raw);
}

let out = `-- Inhoud van de Language Levels Hub-database (SQLite / Cloudflare D1).
-- Gegenereerd door scripts/csv-to-sql.mjs uit ${inDir.replace(/\\/g, "/")}.
`;

for (const table of TABLES) {
  const text = readFileSync(join(inDir, `${table.name}.csv`), "utf8").replace(/^﻿/, "");
  const [header, ...data] = parseCsv(text);
  for (const [i, r] of data.entries()) {
    if (r.length !== header.length)
      throw new Error(`${table.name}.csv rij ${i + 2}: ${r.length} kolommen, verwacht ${header.length}`);
  }
  const updates = header.filter((c) => c !== "id").map((c) => `${c} = excluded.${c}`).join(", ");
  out += `\n-- ${table.name} (${data.length} rijen)\n`;
  for (const r of data) {
    const values = r.map((v, j) => sqlValue(table, header[j], v)).join(", ");
    out += `INSERT INTO ${table.name} (${header.join(", ")}) VALUES (${values}) ON CONFLICT (id) DO UPDATE SET ${updates};\n`;
  }
  console.log(`${table.name}: ${data.length} rijen`);
}

writeFileSync(outFile, out);
console.log(`Geschreven: ${outFile}`);
