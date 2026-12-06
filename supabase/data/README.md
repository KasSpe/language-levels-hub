# Database-inhoud (back-up)

De **structuur** van de database staat in `supabase/migrations/` (en één extra
kolom, `offering`, in `drizzle/migrations/`). De **inhoud** staat hier, zodat ze
ook op GitHub bewaard wordt en je elke wijziging kunt terugzien.

| Bestand | Inhoud |
|---|---|
| `domains.csv` | de domeinen (Naamwoorden, Voornaamwoorden, …) |
| `goals.csv` | de doelen per domein |
| `phase_content.csv` | inhoud per doel × niveau × fase |
| `goal_level_detail.csv` | uitleg, voorbeelden, oefeningen en contexten per doel × niveau |
| `../seed.sql` en `../setup/2-inhoud.sql` | alles hierboven als SQL |

`user_roles` staat hier bewust niet in: die tabel bevat gebruikersaccounts.

## Back-up bijwerken

1. In Supabase: **Table Editor**, open elke tabel hierboven en kies
   **Export → Export as CSV**.
2. Vervang de bestanden in deze map (zelfde namen: `domains.csv`, …).
3. `node scripts/csv-to-seed.mjs` — dat maakt `seed.sql` en `setup/2-inhoud.sql`
   opnieuw.
4. Commit en push.

## Terugzetten in een (nieuwe) database

In de SQL Editor van Supabase: eerst `supabase/setup/1-structuur.sql`, daarna in
een nieuwe query `supabase/setup/2-inhoud.sql`. De inhoud mag meerdere keren
geladen worden: bestaande rijen worden bijgewerkt. Daarna maak je een account
aan op `/auth` en geef je dat account de rol `admin`:

```sql
INSERT INTO public.user_roles (user_id, role)
SELECT id, 'admin' FROM auth.users WHERE email = 'JOUW-EMAIL';
```
