// Cloudflare Worker: serveert de website (statische bestanden uit ./dist) en
// een kleine API op /api/* bovenop de D1-database.
//
// Publiek (alleen lezen):
//   GET  /api/grammar                       alle domeinen, doelen, fase-inhoud en contexten
//   GET  /api/goal-details/:goalId          uitleg/oefeningen voor alle niveaus van een doel
//   GET  /api/goal-details/:goalId/:level   uitleg/oefeningen voor één niveau
//   GET  /api/word-lists                    alle woordenlijsten (zonder woorden)
//   GET  /api/word-lists/:id                één woordenlijst
//   GET  /api/learning-paths/:level         leerlijn (geordende stappen) van een niveau
// Beheer (achter Cloudflare Access, zie access.ts):
//   GET  /api/admin/me                      wie is ingelogd
//   PUT  /api/admin/phase-content           fase-inhoud opslaan
//   PUT  /api/admin/goal-level-detail       uitleg/oefeningen opslaan
//   PUT  /api/admin/word-lists/:id          woordenlijst opslaan (titel, intro, woorden)
//   PUT  /api/admin/learning-paths/:level   leerlijn van een niveau opslaan

import { getAdminEmail, type AccessEnv } from "./access";

export interface Env extends AccessEnv {
  DB: D1Database;
  ASSETS: Fetcher;
}

const LEVELS = ["ALFA", "A1", "A2", "B1"] as const;
const PHASES = ["fase1", "fase2", "fase3"] as const;

class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });

const parseList = (v: unknown): string[] => {
  if (typeof v !== "string") return [];
  try {
    const parsed = JSON.parse(v);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const nowIso = () => new Date().toISOString();

// ---------- invoercontrole ----------

function asStringList(v: unknown, field: string): string[] {
  if (v === undefined || v === null) return [];
  if (!Array.isArray(v) || !v.every((x) => typeof x === "string")) {
    throw new HttpError(400, `${field} moet een lijst van teksten zijn`);
  }
  return v;
}

function asOptionalString(v: unknown, field: string): string | null {
  if (v === undefined || v === null) return null;
  if (typeof v !== "string") throw new HttpError(400, `${field} moet tekst zijn`);
  return v;
}

function asLevel(v: unknown): (typeof LEVELS)[number] {
  if (!LEVELS.includes(v as never)) throw new HttpError(400, `Ongeldig niveau: ${String(v)}`);
  return v as (typeof LEVELS)[number];
}

function asPhase(v: unknown): (typeof PHASES)[number] {
  if (!PHASES.includes(v as never)) throw new HttpError(400, `Ongeldige fase: ${String(v)}`);
  return v as (typeof PHASES)[number];
}

interface PathStep {
  id: string;
  title: string | null;
  contexts: string[];
  items: string[];
}

function asSteps(v: unknown): PathStep[] {
  if (!Array.isArray(v)) throw new HttpError(400, "steps moet een lijst zijn");
  if (v.length > 500) throw new HttpError(400, "Te veel stappen");
  const seen = new Set<string>();
  return v.map((raw, i) => {
    if (!raw || typeof raw !== "object") throw new HttpError(400, `Stap ${i + 1} is ongeldig`);
    const s = raw as Record<string, unknown>;
    const id = asOptionalString(s.id, "id");
    if (!id || id.length > 64) throw new HttpError(400, `Stap ${i + 1} heeft geen geldige id`);
    const title = asOptionalString(s.title, "title")?.trim() || null;
    const contexts = asStringList(s.contexts, "contexts").map((c) => c.trim()).filter(Boolean);
    const items = asStringList(s.items, "items");
    for (const it of items) {
      if (!/^[a-z0-9-]+\|fase[123]$/.test(it)) throw new HttpError(400, `Ongeldig onderdeel: ${it}`);
      if (seen.has(it)) throw new HttpError(400, `Onderdeel staat dubbel: ${it}`);
      seen.add(it);
    }
    return { id, title, contexts, items };
  });
}

async function readBody(request: Request): Promise<Record<string, unknown>> {
  try {
    const body = await request.json();
    if (body && typeof body === "object" && !Array.isArray(body)) return body as Record<string, unknown>;
  } catch {
    // val door naar de fout hieronder
  }
  throw new HttpError(400, "Ongeldige JSON");
}

async function assertGoalExists(db: D1Database, goalId: string) {
  const row = await db.prepare("SELECT id FROM goals WHERE id = ?").bind(goalId).first();
  if (!row) throw new HttpError(400, `Onbekend doel: ${goalId}`);
}

// ---------- rijen omzetten ----------

type Row = Record<string, unknown>;

const phaseRow = (r: Row) => ({
  ...r,
  bullets: parseList(r.bullets),
  examples: parseList(r.examples),
  subgoals: parseList(r.subgoals),
});

const goalRow = (r: Row) => ({ ...r, remarks: parseList(r.remarks) });

const wordListRow = (r: Row) => ({ ...r, scope: parseList(r.scope), words: parseList(r.words) });

const detailRow = (r: Row) => ({
  ...r,
  examples: parseList(r.examples),
  exercises: parseList(r.exercises),
  explicit_contexts: parseList(r.explicit_contexts),
  implicit_contexts: parseList(r.implicit_contexts),
});

// ---------- routes ----------

async function handleApi(request: Request, env: Env, url: URL): Promise<Response> {
  const path = url.pathname.replace(/\/+$/, "");
  const method = request.method;
  const db = env.DB;

  if (path.startsWith("/api/admin/")) {
    const email = await getAdminEmail(request, env);
    if (!email) throw new HttpError(401, "Niet ingelogd als beheerder");

    if (path === "/api/admin/me" && method === "GET") return json({ email });

    if (path === "/api/admin/phase-content" && method === "PUT") {
      const b = await readBody(request);
      const goalId = asOptionalString(b.goal_id, "goal_id");
      if (!goalId) throw new HttpError(400, "goal_id ontbreekt");
      const level = asLevel(b.level);
      const phase = asPhase(b.phase);
      const title = asOptionalString(b.title, "title");
      const bullets = asStringList(b.bullets, "bullets");
      const examples = asStringList(b.examples, "examples");
      let weight: number | null = null;
      if (b.weight !== undefined && b.weight !== null) {
        if (!Number.isInteger(b.weight)) throw new HttpError(400, "weight moet een geheel getal zijn");
        weight = b.weight as number;
      }
      await assertGoalExists(db, goalId);
      const now = nowIso();
      const row = await db
        .prepare(
          `INSERT INTO phase_content (id, goal_id, level, phase, title, bullets, examples, weight, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT (goal_id, level, phase) DO UPDATE SET
             title = excluded.title, bullets = excluded.bullets, examples = excluded.examples,
             weight = excluded.weight, updated_at = excluded.updated_at
           RETURNING *`,
        )
        .bind(crypto.randomUUID(), goalId, level, phase, title, JSON.stringify(bullets), JSON.stringify(examples), weight, now, now)
        .first<Row>();
      return json(row ? phaseRow(row) : null);
    }

    if (path === "/api/admin/goal-level-detail" && method === "PUT") {
      const b = await readBody(request);
      const goalId = asOptionalString(b.goal_id, "goal_id");
      if (!goalId) throw new HttpError(400, "goal_id ontbreekt");
      const level = asLevel(b.level);
      const explanation = asOptionalString(b.explanation, "explanation");
      const examples = asStringList(b.examples, "examples");
      const exercises = asStringList(b.exercises, "exercises");
      const explicitContexts = asStringList(b.explicit_contexts, "explicit_contexts");
      const implicitContexts = asStringList(b.implicit_contexts, "implicit_contexts");
      await assertGoalExists(db, goalId);
      const now = nowIso();
      const row = await db
        .prepare(
          `INSERT INTO goal_level_detail
             (id, goal_id, level, explanation, examples, exercises, explicit_contexts, implicit_contexts, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT (goal_id, level) DO UPDATE SET
             explanation = excluded.explanation, examples = excluded.examples, exercises = excluded.exercises,
             explicit_contexts = excluded.explicit_contexts, implicit_contexts = excluded.implicit_contexts,
             updated_at = excluded.updated_at
           RETURNING *`,
        )
        .bind(
          crypto.randomUUID(),
          goalId,
          level,
          explanation,
          JSON.stringify(examples),
          JSON.stringify(exercises),
          JSON.stringify(explicitContexts),
          JSON.stringify(implicitContexts),
          now,
          now,
        )
        .first<Row>();
      return json(row ? detailRow(row) : null);
    }

    const lp = path.match(/^\/api\/admin\/learning-paths\/([^/]+)$/);
    if (lp && method === "PUT") {
      const level = asLevel(decodeURIComponent(lp[1]));
      const b = await readBody(request);
      const steps = asSteps(b.steps);
      const now = nowIso();
      await db
        .prepare(
          `INSERT INTO learning_paths (level, steps, updated_at) VALUES (?, ?, ?)
           ON CONFLICT (level) DO UPDATE SET steps = excluded.steps, updated_at = excluded.updated_at`,
        )
        .bind(level, JSON.stringify(steps), now)
        .run();
      return json({ level, steps, updated_at: now });
    }

    const wl = path.match(/^\/api\/admin\/word-lists\/([^/]+)$/);
    if (wl && method === "PUT") {
      const id = decodeURIComponent(wl[1]);
      const b = await readBody(request);
      const title = asOptionalString(b.title, "title")?.trim();
      if (!title) throw new HttpError(400, "Titel ontbreekt");
      const intro = asOptionalString(b.intro, "intro");
      const words = asStringList(b.words, "words").map((w) => w.trim()).filter(Boolean);
      const row = await db
        .prepare("UPDATE word_lists SET title = ?, intro = ?, words = ?, updated_at = ? WHERE id = ? RETURNING *")
        .bind(title, intro, JSON.stringify(words), nowIso(), id)
        .first<Row>();
      if (!row) throw new HttpError(404, "Onbekende woordenlijst");
      return json(wordListRow(row));
    }

    throw new HttpError(404, "Onbekende beheerroute");
  }

  if (method !== "GET") throw new HttpError(405, "Methode niet toegestaan");

  if (path === "/api/grammar") {
    const [domains, goals, phases, offerings, wordLists] = await db.batch<Row>([
      db.prepare("SELECT * FROM domains ORDER BY sort_order"),
      db.prepare("SELECT * FROM goals ORDER BY sort_order"),
      db.prepare("SELECT * FROM phase_content"),
      db.prepare("SELECT goal_id, level, explicit_contexts, implicit_contexts FROM goal_level_detail"),
      db.prepare("SELECT id, goal_id, level, title FROM word_lists"),
    ]);
    return json({
      domains: domains.results,
      goals: goals.results.map(goalRow),
      phase_content: phases.results.map(phaseRow),
      offerings: offerings.results.map((r) => ({
        goal_id: r.goal_id,
        level: r.level,
        explicit_contexts: parseList(r.explicit_contexts),
        implicit_contexts: parseList(r.implicit_contexts),
      })),
      word_lists: wordLists.results,
    });
  }

  if (path === "/api/word-lists") {
    const { results } = await db
      .prepare(
        `SELECT w.id, w.goal_id, g.name AS goal_name, w.level, w.title, json_array_length(w.words) AS word_count
         FROM word_lists w JOIN goals g ON g.id = w.goal_id
         ORDER BY g.sort_order, CASE w.level WHEN 'ALFA' THEN 0 WHEN 'A1' THEN 1 WHEN 'A2' THEN 2 ELSE 3 END`,
      )
      .all<Row>();
    return json(results);
  }

  const lpm = path.match(/^\/api\/learning-paths\/([^/]+)$/);
  if (lpm) {
    const level = asLevel(decodeURIComponent(lpm[1]));
    const row = await db.prepare("SELECT * FROM learning_paths WHERE level = ?").bind(level).first<Row>();
    return json({ level, steps: row ? parseList(row.steps) : [], updated_at: row?.updated_at ?? null });
  }

  const wlm = path.match(/^\/api\/word-lists\/([^/]+)$/);
  if (wlm) {
    const row = await db.prepare("SELECT * FROM word_lists WHERE id = ?").bind(decodeURIComponent(wlm[1])).first<Row>();
    if (!row) throw new HttpError(404, "Woordenlijst niet gevonden");
    return json(wordListRow(row));
  }

  const m = path.match(/^\/api\/goal-details\/([^/]+)(?:\/([^/]+))?$/);
  if (m) {
    const goalId = decodeURIComponent(m[1]);
    if (m[2]) {
      const level = asLevel(decodeURIComponent(m[2]));
      const row = await db
        .prepare("SELECT * FROM goal_level_detail WHERE goal_id = ? AND level = ?")
        .bind(goalId, level)
        .first<Row>();
      return json(row ? detailRow(row) : null);
    }
    const { results } = await db.prepare("SELECT * FROM goal_level_detail WHERE goal_id = ?").bind(goalId).all<Row>();
    return json(results.map(detailRow));
  }

  throw new HttpError(404, "Onbekende route");
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/")) {
      try {
        return await handleApi(request, env, url);
      } catch (e) {
        if (e instanceof HttpError) return json({ error: e.message }, e.status);
        console.error(e);
        return json({ error: "Er ging iets mis op de server" }, 500);
      }
    }
    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
