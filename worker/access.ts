// Controle van Cloudflare Access-tokens.
//
// Cloudflare Access staat vóór /admin en /api/admin/*. Wie daar binnenkomt, heeft
// bij Access ingelogd en Access voegt een ondertekend token (JWT) toe in de header
// Cf-Access-Jwt-Assertion. We vertrouwen die header niet blind: we controleren
// de handtekening met de publieke sleutels van jouw Access-team, het publiek
// (AUD), de uitgever en de geldigheidsduur, en of het e-mailadres op de lijst
// van beheerders staat.

export interface AccessEnv {
  ACCESS_TEAM_DOMAIN?: string; // bv. "kasper.cloudflareaccess.com"
  ACCESS_AUD?: string; // "Application Audience (AUD) Tag" van de Access-app
  ADMIN_EMAILS?: string; // komma-gescheiden lijst van toegelaten e-mailadressen
  DEV_ADMIN_EMAIL?: string; // ALLEEN lokaal (in .dev.vars), nooit in productie
}

interface Jwk extends JsonWebKey {
  kid?: string;
}

type FetchLike = (input: string) => Promise<Response>;

let certCache: { team: string; keys: Jwk[]; fetchedAt: number } | null = null;
const CERT_TTL_MS = 60 * 60 * 1000;

export function resetCertCache() {
  certCache = null;
}

function b64urlToBytes(s: string): Uint8Array {
  const b64 = s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4);
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

function decodeJson<T>(part: string): T {
  return JSON.parse(new TextDecoder().decode(b64urlToBytes(part))) as T;
}

function normalizeTeam(domain: string): string {
  return domain.replace(/^https?:\/\//, "").replace(/\/+$/, "");
}

async function getKeys(team: string, fetchFn: FetchLike, forceRefresh = false): Promise<Jwk[]> {
  const now = Date.now();
  if (!forceRefresh && certCache && certCache.team === team && now - certCache.fetchedAt < CERT_TTL_MS) {
    return certCache.keys;
  }
  const res = await fetchFn(`https://${team}/cdn-cgi/access/certs`);
  if (!res.ok) throw new Error(`Access-sleutels ophalen mislukt: ${res.status}`);
  const body = (await res.json()) as { keys?: Jwk[] };
  const keys = body.keys ?? [];
  certCache = { team, keys, fetchedAt: now };
  return keys;
}

/**
 * Geeft het e-mailadres van de ingelogde beheerder terug, of null als het
 * verzoek niet van een geldige beheerder komt.
 */
export async function getAdminEmail(
  request: Request,
  env: AccessEnv,
  fetchFn: FetchLike = (u) => fetch(u),
): Promise<string | null> {
  const url = new URL(request.url);

  // Lokale ontwikkeling: alleen op localhost én alleen als DEV_ADMIN_EMAIL gezet is.
  if (env.DEV_ADMIN_EMAIL && (url.hostname === "localhost" || url.hostname === "127.0.0.1")) {
    return env.DEV_ADMIN_EMAIL;
  }

  const token = request.headers.get("Cf-Access-Jwt-Assertion");
  if (!token || !env.ACCESS_TEAM_DOMAIN || !env.ACCESS_AUD) return null;
  const team = normalizeTeam(env.ACCESS_TEAM_DOMAIN);

  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [h, p, s] = parts;

  let header: { alg?: string; kid?: string };
  let payload: { aud?: string | string[]; iss?: string; exp?: number; nbf?: number; email?: string };
  try {
    header = decodeJson(h);
    payload = decodeJson(p);
  } catch {
    return null;
  }
  if (header.alg !== "RS256" || !header.kid) return null;

  let keys = await getKeys(team, fetchFn);
  let jwk = keys.find((k) => k.kid === header.kid);
  if (!jwk) {
    // Sleutels worden af en toe vernieuwd: één keer opnieuw ophalen.
    keys = await getKeys(team, fetchFn, true);
    jwk = keys.find((k) => k.kid === header.kid);
  }
  if (!jwk) return null;

  const key = await crypto.subtle.importKey(
    "jwk",
    { kty: jwk.kty, n: jwk.n, e: jwk.e, alg: "RS256", ext: true },
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["verify"],
  );
  const valid = await crypto.subtle.verify(
    "RSASSA-PKCS1-v1_5",
    key,
    b64urlToBytes(s),
    new TextEncoder().encode(`${h}.${p}`),
  );
  if (!valid) return null;

  const nowSec = Math.floor(Date.now() / 1000);
  const aud = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
  if (!aud.includes(env.ACCESS_AUD)) return null;
  if (payload.iss !== `https://${team}`) return null;
  if (typeof payload.exp !== "number" || payload.exp < nowSec) return null;
  if (typeof payload.nbf === "number" && payload.nbf > nowSec + 60) return null;

  const email = payload.email?.toLowerCase();
  if (!email) return null;

  const allowed = (env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  // Zonder lijst laten we niemand toe: liever te streng dan te los.
  if (!allowed.includes(email)) return null;

  return email;
}
