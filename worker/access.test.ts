import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { getAdminEmail, resetCertCache } from "./access";

const TEAM = "testteam.cloudflareaccess.com";
const AUD = "aud-123";
const env = { ACCESS_TEAM_DOMAIN: TEAM, ACCESS_AUD: AUD, ADMIN_EMAILS: "kasper@example.be, ander@example.be" };

let privateKey: CryptoKey;
let publicJwk: JsonWebKey;
let otherPrivateKey: CryptoKey;

const b64url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const enc = (obj: unknown) => b64url(new TextEncoder().encode(JSON.stringify(obj)));

async function sign(payload: Record<string, unknown>, key = privateKey, header: Record<string, unknown> = { alg: "RS256", kid: "k1" }) {
  const data = `${enc(header)}.${enc(payload)}`;
  const sig = new Uint8Array(await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(data)));
  return `${data}.${b64url(sig)}`;
}

const now = () => Math.floor(Date.now() / 1000);
const goodPayload = () => ({ aud: [AUD], iss: `https://${TEAM}`, exp: now() + 600, iat: now(), email: "Kasper@Example.be" });

const fetchCerts = async (url: string) => {
  expect(url).toBe(`https://${TEAM}/cdn-cgi/access/certs`);
  return new Response(JSON.stringify({ keys: [{ ...publicJwk, kid: "k1" }] }));
};

const req = (token?: string, host = "hub.example.be") =>
  new Request(`https://${host}/api/admin/me`, token ? { headers: { "Cf-Access-Jwt-Assertion": token } } : {});

beforeAll(async () => {
  const params = { name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" };
  const pair = (await crypto.subtle.generateKey(params, true, ["sign", "verify"])) as CryptoKeyPair;
  privateKey = pair.privateKey;
  publicJwk = (await crypto.subtle.exportKey("jwk", pair.publicKey)) as JsonWebKey;
  otherPrivateKey = ((await crypto.subtle.generateKey(params, true, ["sign", "verify"])) as CryptoKeyPair).privateKey;
});

beforeEach(() => resetCertCache());

describe("getAdminEmail", () => {
  it("aanvaardt een geldig token van een beheerder", async () => {
    expect(await getAdminEmail(req(await sign(goodPayload())), env, fetchCerts)).toBe("kasper@example.be");
  });

  it("weigert zonder token", async () => {
    expect(await getAdminEmail(req(), env, fetchCerts)).toBeNull();
  });

  it("weigert een token ondertekend met een andere sleutel", async () => {
    expect(await getAdminEmail(req(await sign(goodPayload(), otherPrivateKey)), env, fetchCerts)).toBeNull();
  });

  it("weigert een gewijzigd token", async () => {
    const [h, , s] = (await sign(goodPayload())).split(".");
    const forged = `${h}.${enc({ ...goodPayload(), email: "indringer@example.be" })}.${s}`;
    expect(await getAdminEmail(req(forged), env, fetchCerts)).toBeNull();
  });

  it("weigert een verlopen token", async () => {
    expect(await getAdminEmail(req(await sign({ ...goodPayload(), exp: now() - 10 })), env, fetchCerts)).toBeNull();
  });

  it("weigert een ander publiek (AUD)", async () => {
    expect(await getAdminEmail(req(await sign({ ...goodPayload(), aud: ["iets-anders"] })), env, fetchCerts)).toBeNull();
  });

  it("weigert een andere uitgever", async () => {
    expect(await getAdminEmail(req(await sign({ ...goodPayload(), iss: "https://ander.cloudflareaccess.com" })), env, fetchCerts)).toBeNull();
  });

  it("weigert een e-mailadres dat niet op de lijst staat", async () => {
    expect(await getAdminEmail(req(await sign({ ...goodPayload(), email: "iemand@example.be" })), env, fetchCerts)).toBeNull();
  });

  it("weigert alles als er geen beheerderslijst is", async () => {
    expect(await getAdminEmail(req(await sign(goodPayload())), { ...env, ADMIN_EMAILS: "" }, fetchCerts)).toBeNull();
  });

  it("weigert alg 'none'", async () => {
    const t = `${enc({ alg: "none", kid: "k1" })}.${enc(goodPayload())}.`;
    expect(await getAdminEmail(req(t), env, fetchCerts)).toBeNull();
  });

  it("gebruikt DEV_ADMIN_EMAIL alleen op localhost", async () => {
    const devEnv = { ...env, DEV_ADMIN_EMAIL: "dev@example.be" };
    expect(await getAdminEmail(req(undefined, "localhost:8787"), devEnv, fetchCerts)).toBe("dev@example.be");
    expect(await getAdminEmail(req(undefined, "hub.example.be"), devEnv, fetchCerts)).toBeNull();
  });
});
