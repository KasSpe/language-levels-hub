#!/usr/bin/env node
// Zet CSV-exports van de database (supabase/data/*.csv) om naar supabase/seed.sql
// en supabase/setup/2-inhoud.sql.
//
// Gebruik:
//   1. Exporteer in Supabase (Table Editor → tabel → Export → CSV) de tabellen.
//      Komma- en puntkomma-gescheiden CSV werken allebei.
//   2. Vervang de bestanden in supabase/data/ (namen: domains.csv, goals.csv,
//      phase_content.csv, goal_level_detail.csv).
//   3. Voer uit:  node scripts/csv-to-seed.mjs
//
// De seed is idempotent: bestaande rijen (zelfde id) worden bijgewerkt.
// user_roles wordt bewust NIET meegenomen (bevat gebruikers-id's).

import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dataDir = join(root, "supabase", "data");
const outFile = join(root, "supabase", "seed.sql");
const setupFile = join(root, "supabase", "setup", "2-inhoud.sql");

// Volgorde is belangrijk vanwege foreign keys.
const TABLES = [
  { name: "domains", json: [], int: ["sort_order"] },
  { name: "goals", json: [], int: ["sort_order"] },
  { name: "phase_content", json: ["bullets", "examples"], int: ["weight"] },
  {
    name: "goal_level_detail",
    json: ["examples", "exercises", "explicit_contexts", "implicit_contexts"],
    int: [],
  },
];

// Kolommen die NOT NULL zijn: een lege waarde wordt dan '' i.p.v. NULL.
const NOT_NULL_TEXT = { domains: ["name"], goals: ["name", "domain_id"] };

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

function sqlValue(table, col, raw) {
  if (table.json.includes(col)) {
    const v = raw === "" ? "[]" : raw;
    JSON.parse(v); // valideer
    return q(v) + "::jsonb";
  }
  if (table.int.includes(col)) {
    if (raw === "") return "NULL";
    if (!/^-?\d+$/.test(raw)) throw new Error(`${table.name}.${col}: geen geheel getal: ${raw}`);
    return raw;
  }
  if (raw === "") {
    return (NOT_NULL_TEXT[table.name] ?? []).includes(col) ? "''" : "NULL";
  }
  return q(raw);
}

let out = `-- Inhoud van de Language Levels Hub-database.
-- AUTOMATISCH GEGENEREERD door scripts/csv-to-seed.mjs op basis van supabase/data/*.csv.
-- Niet met de hand bewerken: pas de CSV's aan en draai het script opnieuw.
-- Gegenereerd op: ${new Date().toISOString()}

BEGIN;
`;

for (const table of TABLES) {
  const rows = parseCsv(readFileSync(join(dataDir, `${table.name}.csv`), "utf8").replace(/^﻿/, ""));
  const [header, ...data] = rows;
  for (const [i, r] of data.entries()) {
    if (r.length !== header.length)
      throw new Error(`${table.name}.csv rij ${i + 2}: ${r.length} kolommen, verwacht ${header.length}`);
  }
  const updates = header.filter((c) => c !== "id").map((c) => `${c} = EXCLUDED.${c}`).join(", ");
  out += `\n-- ${table.name} (${data.length} rijen)\n`;
  out += `INSERT INTO public.${table.name} (${header.join(", ")}) VALUES\n`;
  out += data
    .map((r) => "  (" + r.map((v, j) => sqlValue(table, header[j], v)).join(", ") + ")")
    .join(",\n");
  out += `\nON CONFLICT (id) DO UPDATE SET ${updates};\n`;
  console.log(`${table.name}: ${data.length} rijen`);
}

out += "\nCOMMIT;\n";
writeFileSync(outFile, out);
writeFileSync(
  setupFile,
  "-- STAP 2 van 2: inhoud (domeinen, doelen, fase-inhoud, uitleg en oefeningen).\n" +
    "-- Pas uitvoeren NADAT 1-structuur.sql gelukt is, in een nieuwe query.\n\n" +
    out,
);
console.log(`Geschreven: ${outFile} en ${setupFile}`);
