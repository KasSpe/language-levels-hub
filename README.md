# Language Levels Hub

Overzicht van grammaticadoelen Nederlands per niveau (ALFA, A1, A2, B1) en fase,
met uitleg, voorbeelden, oefeningen en contexten per doel.

## Opbouw

- **Frontend**: React + Vite + TypeScript + Tailwind (shadcn/ui), in `src/`.
- **Database en login**: Supabase. De verbinding staat in `.env`
  (`VITE_SUPABASE_URL` en `VITE_SUPABASE_PUBLISHABLE_KEY`); die sleutel is
  publiek, de beveiliging zit in de Row Level Security-regels van de database.
- **Hosting**: Vercel, gekoppeld aan deze repo. Elke push naar `main` wordt
  automatisch online gezet.

## Database

| Map / bestand | Inhoud |
|---|---|
| `supabase/migrations/` | structuur van de database, in volgorde |
| `drizzle/migrations/` | één extra kolom (`offering`) |
| `supabase/setup/1-structuur.sql` | alle structuur samen, om een nieuw project op te zetten |
| `supabase/setup/2-inhoud.sql` | alle inhoud, om na de structuur te laden |
| `supabase/data/` | inhoud als CSV (back-up) — zie de README daar |

Een nieuwe database opzetten: voer in de SQL Editor van Supabase eerst
`1-structuur.sql` uit, daarna in een nieuwe query `2-inhoud.sql`.

Een wijziging aan de structuur (nieuwe tabel of kolom) zet je als nieuw bestand
in `supabase/migrations/` (naam begint met datum en tijd, bv.
`20261206120000_nieuwe_kolom.sql`) en voer je daarna uit in de SQL Editor.

## Beheer

Inloggen kan op `/auth`. Een account met de rol `admin` in de tabel
`user_roles` kan doelen en inhoud aanpassen via de site zelf.

## Lokaal draaien

```sh
npm install
npm run dev     # ontwikkelserver op http://localhost:8080
npm run build   # productiebuild
npm test        # tests
```
