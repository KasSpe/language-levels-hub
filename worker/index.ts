// Cloudflare Worker: serveert de website (statische bestanden uit ./dist) en
// een kleine API op /api/* bovenop de D1-database.
//
// Publiek (alleen lezen):
//   GET  /api/grammar                       alle domeinen, doelen, fase-inhoud en contexten
//   GET  /api/goal-details/:goalId          uitleg/oefeningen voor alle niveaus van een doel
//   GET  /api/goal-details/:goalId/:level   uitleg/oefeningen voor één niveau
// Beheer (achter Cloudflare Access, zie access.ts):
//   GET  /api/admin/me                      wie is ingelogd
//   PUT  /api/admin/phase-content           fase-inhoud opslaan
//   PUT  /api/admin/goal-level-detail       uitleg/oefeningen opslaan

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

    throw new HttpError(404, "Onbekende beheerroute");
  }

  if (method !== "GET") throw new HttpError(405, "Methode niet toegestaan");

  if (path === "/api/grammar") {
    const [domains, goals, phases, offerings] = await db.batch<Row>([
      db.prepare("SELECT * FROM domains ORDER BY sort_order"),
      db.prepare("SELECT * FROM goals ORDER BY sort_order"),
      db.prepare("SELECT * FROM phase_content"),
      db.prepare("SELECT goal_id, level, explicit_contexts, implicit_contexts FROM goal_level_detail"),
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
    });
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
