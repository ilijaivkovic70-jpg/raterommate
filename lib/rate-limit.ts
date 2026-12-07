// Ograničenje broja zahteva: najviše `limit` zahteva po ključu u prozoru od `windowMs`.
//
// Pažnja: brojač je u memoriji jednog servera. Na Vercel-u svaka instanca ima svoj brojač,
// pa je ovo zaštita od običnog spama, a ne od odlučnog napadača. Prava (tvrda) ograničenja
// za ocene dolaze iz baze u koracima 1.4 / 1.5.

const hits = new Map<string, number[]>();

export type RateLimitResult = { ok: true } | { ok: false; retryAfterSec: number };

export function rateLimit(
  key: string,
  limit: number,
  windowMs: number
): RateLimitResult {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);

  if (recent.length >= limit) {
    hits.set(key, recent);
    return { ok: false, retryAfterSec: Math.ceil((windowMs - (now - recent[0])) / 1000) };
  }

  recent.push(now);
  hits.set(key, recent);

  // Povremeno čistimo stare ključeve da mapa ne raste u nedogled.
  if (hits.size > 5000) {
    for (const [k, times] of hits) {
      if (times.every((t) => now - t >= windowMs)) hits.delete(k);
    }
  }
  return { ok: true };
}
