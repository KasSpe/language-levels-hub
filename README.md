# Language Levels Hub

Overzicht van grammaticadoelen Nederlands per niveau (ALFA, A1, A2, B1) en fase,
met uitleg, voorbeelden, oefeningen en contexten per doel.

## Opbouw

Alles draait op **Cloudflare**:

- **Website**: React + Vite + TypeScript + Tailwind (shadcn/ui), in `src/`.
  Wordt gebouwd naar `dist/` en geserveerd door een Cloudflare Worker.
- **API**: `worker/index.ts`, op `/api/*`. Publieke routes lezen; routes onder
  `/api/admin/*` schrijven en zijn alleen voor beheerders.
- **Database**: Cloudflare D1 (SQLite). Structuur en startinhoud in `migrations/`.
- **Inloggen (beheer)**: Cloudflare Access schermt `/admin` en `/api/admin/*` af.
  De Worker controleert zelf ook het Access-token en het e-mailadres
  (`worker/access.ts`). Instellingen in `wrangler.jsonc` onder `vars`.
- **Online zetten**: Cloudflare Workers Builds is gekoppeld aan deze repo. Bij elke
  push naar de productiebranch draait `npm run build` en daarna `npm run deploy`
  (eerst nieuwe databasemigraties, dan de Worker).

De eerste inrichting staat stap voor stap in [`docs/cloudflare-setup.md`](docs/cloudflare-setup.md).

## Database aanpassen

- **Inhoud** (uitleg, oefeningen, fases): via de beheerpagina's van de site.
- **Structuur** (nieuwe tabel of kolom): nieuw bestand in `migrations/` met het
  volgende nummer, bv. `0003_nieuwe_kolom.sql`. Wordt bij de volgende deploy
  automatisch uitgevoerd. Pas nooit een bestaand migratiebestand aan.
- **Leerlijn-Excel inlezen**: `python3 scripts/excel_leerlijn.py <leerlijn.xlsx> migrations/NNNN_leerlijn.sql`
  maakt een migratie met de info per subdoel (start/inoefening/verdieping, impliciet,
  woordenlijst) en de opmerkingen. Titels en bullets in de tabel blijven ongemoeid.
  Het Excel-bestand zelf staat niet in de repo.
- **Back-up**: `npm run db:backup` schrijft de huidige inhoud naar
  `data/backup.sql` (vraagt `npx wrangler login`). D1 bewaart daarnaast zelf
  7 dagen geschiedenis (Time Travel).

## Lokaal draaien

```sh
npm install
echo 'DEV_ADMIN_EMAIL=jij@voorbeeld.be' > .dev.vars   # optioneel: lokaal als beheerder
npm run cf:preview   # bouwt de site en start site + API + lokale database op http://localhost:8787
```

Voor ontwikkelen met automatisch herladen: `npm run dev:api` in één terminal en
`npm run dev` in een tweede (http://localhost:8080).

`.dev.vars` staat in `.gitignore` en werkt alleen op localhost.

Overige scripts: `npm test`, `npm run typecheck`, `npm run lint`.
