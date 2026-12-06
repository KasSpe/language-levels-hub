# Cloudflare inrichten (eenmalig)

Volgorde is belangrijk. Waar "stuur door" staat, gaat het om waarden die in
`wrangler.jsonc` moeten komen. Geen van die waarden is geheim.

## 1. Database aanmaken

1. Cloudflare dashboard → **Storage & Databases → D1** → **Create database**.
2. Naam: `language-levels-hub`. Locatie: Western Europe.
3. Stuur door: het **Database ID**. Komt in `wrangler.jsonc` bij `database_id`.

De tabellen en inhoud hoef je niet zelf te laden: dat gebeurt bij de eerste deploy
(`migrations/0001_structuur.sql` en `0002_inhoud.sql`).

## 2. Worker koppelen aan GitHub

1. **Workers & Pages** → **Create** → **Import a repository** → kies
   `KasSpe/language-levels-hub`.
2. Projectnaam: `language-levels-hub` (moet gelijk zijn aan `name` in `wrangler.jsonc`).
3. **Build command**: `npm run build`
4. **Deploy command**: `npm run deploy`
5. **Production branch**: tijdens het testen `cloudflare`, later `main`.
6. **API token**: maak een nieuw token en zorg dat het deze rechten heeft
   (het standaardtoken mist D1, en dan mislukken de databasemigraties):
   - Account → Workers Scripts → Edit
   - Account → D1 → Edit
   - Account → Account Settings → Read
   - User → User Details → Read
   - User → Memberships → Read
7. Start de build. Daarna staat de site op
   `https://language-levels-hub.<jouw-subdomein>.workers.dev`.

## 3. Beheer afschermen met Cloudflare Access

1. Dashboard → **Zero Trust**. De eerste keer kies je een teamnaam en het gratis plan.
2. **Access → Applications → Add an application → Self-hosted**.
3. Voeg twee publieke hostnames toe, allebei met het workers.dev-adres van stap 2:
   - pad `admin`
   - pad `api/admin/*`
4. Policy: **Allow**, Include → **Emails** → je eigen e-mailadres.
5. Inlogmethode: **One-time PIN** (code per e-mail) volstaat.
6. Stuur door:
   - je **team domain** (bv. `kasper.cloudflareaccess.com`), komt in `ACCESS_TEAM_DOMAIN`
   - de **Application Audience (AUD) Tag** van de app (Overview van de app), komt in `ACCESS_AUD`
   - het e-mailadres/de e-mailadressen van beheerders, komt in `ADMIN_EMAILS`

Belangrijk: de Worker laat alleen beheerders toe als alle drie de waarden ingevuld
zijn én het e-mailadres in `ADMIN_EMAILS` staat. Wie Access op een of andere manier
omzeilt, kan dus nog steeds niets wijzigen.

## 4. Testen en overschakelen

1. Open de site, klik op **Inloggen**, vraag de code aan en pas iets aan.
2. Werkt alles: merge de pull request naar `main` en zet in de Worker-instellingen
   de **production branch** op `main`.
3. Eigen domein (optioneel): Worker → **Settings → Domains & Routes → Add → Custom domain**.
   Voeg dan in Access dezelfde twee paden toe voor dat domein.
4. Ruim op: Vercel-project verwijderen, en in Lovable de GitHub-koppeling verbreken.
