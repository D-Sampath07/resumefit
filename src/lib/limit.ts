// Best effort only: each serverless instance keeps its own memory.
const hits = new Map<string, number[]>();

/** Allows 10 requests a minute per IP address. */
export function limited(request: Request): boolean {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  const now = Date.now();
  if (hits.size > 5000) hits.clear();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 60_000);
  const blocked = recent.length >= 10;
  if (!blocked) recent.push(now);
  hits.set(ip, recent);
  return blocked;
}
