# Database-inhoud (back-up)

De app gebruikt een Supabase-database (Lovable Cloud). De **structuur** daarvan
staat in `supabase/migrations/` (en één extra kolom, `offering`, in
`drizzle/migrations/`). De **inhoud** staat hier, zodat ze ook op GitHub bewaard
wordt en je elke wijziging kunt terugzien.

| Bestand | Inhoud |
|---|---|
| `domains.csv` | de domeinen (Naamwoorden, Voornaamwoorden, …) |
| `goals.csv` | de doelen per domein |
| `phase_content.csv` | inhoud per doel × niveau × fase |
| `goal_level_detail.csv` | uitleg, voorbeelden, oefeningen en contexten per doel × niveau |
| `../seed.sql` | alles hierboven als SQL, om in een database te laden |

`user_roles` staat hier bewust niet in: die tabel bevat gebruikersaccounts.

## Back-up bijwerken

1. In Lovable: **Cloud → Database**, exporteer de vier tabellen hierboven als CSV.
2. Vervang de bestanden in deze map (zelfde namen).
3. `node scripts/csv-to-seed.mjs` — dat maakt `supabase/seed.sql` opnieuw.
4. Commit en push.

## Terugzetten in een (nieuwe) database

Eerst de structuur (alle bestanden in `supabase/migrations/` op volgorde, daarna
`drizzle/migrations/0000_add_offering_to_goal_level_detail.sql`), dan
`supabase/seed.sql` uitvoeren, bijvoorbeeld in de SQL-editor van Supabase. De
seed mag meerdere keren draaien: bestaande rijen worden bijgewerkt. Daarna moet
je je beheerdersaccount opnieuw de rol `admin` geven in `user_roles`.
