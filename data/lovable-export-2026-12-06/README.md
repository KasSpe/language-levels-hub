# Export uit Lovable Cloud (6 december 2026)

De inhoud zoals ze in de oude Supabase-database (Lovable Cloud) stond, vlak voor
de overstap naar Cloudflare D1. Bewaard als historische momentopname.

Deze CSV's zijn met `node scripts/csv-to-sql.mjs data/lovable-export-2026-12-06 migrations/0002_inhoud.sql`
omgezet naar de startinhoud van de D1-database. `user_roles` is bewust niet
geëxporteerd (gebruikersaccounts); beheerders worden nu via Cloudflare Access
ingesteld.

Voor een actuele back-up van de live database: `npm run db:backup`.
