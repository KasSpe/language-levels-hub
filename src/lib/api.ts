// Kleine helper om met de eigen API (/api/*, zie worker/index.ts) te praten.

async function handle<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let message = `Fout ${res.status}`;
    try {
      const body = (await res.json()) as { error?: string };
      if (body?.error) message = body.error;
    } catch {
      // geen JSON in de foutmelding
    }
    if (res.status === 401 || res.type === "opaqueredirect") message = "Je bent niet (meer) ingelogd. Log opnieuw in.";
    throw new Error(message);
  }
  return (await res.json()) as T;
}

export async function apiGet<T>(path: string): Promise<T> {
  return handle<T>(await fetch(path, { headers: { accept: "application/json" } }));
}

export async function apiPut<T>(path: string, body: unknown): Promise<T> {
  return handle<T>(
    await fetch(path, {
      method: "PUT",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify(body),
      // Als Cloudflare Access de sessie verlopen vindt, stuurt het een redirect
      // naar de loginpagina; die willen we als fout zien, niet volgen.
      redirect: "manual",
    }),
  );
}
