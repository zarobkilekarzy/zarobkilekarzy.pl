// Anonimowe liczniki gry „Następny, proszę” (public/nastepny-prosze/) w Workers Analytics Engine (binding GRA_LICZNIKI).
// Jedno zdarzenie = jeden wiersz. Bez IP, bez ciasteczek i bez identyfikatorów, więc wierszy nie da się połączyć w grę jednej osoby.
// Godzinę dopisuje Analytics Engine, a wiersze kasuje sam po trzech miesiącach. Opis dla graczy: /prywatnosc/#gra.
//
//   POST /api/gra {co, misja, poziom, …} -> 204 (zapisane albo brak bindingu) | 400 | 403 | 405
//     co: 'start' | 'wynik' (gwiazdki: 0 = przegrana, sek) | 'przerwanie' (etap, etapow, pacjent) | 'dyzur-start' | 'dyzur-koniec' (bez misji)
//     dyzur: 1, gdy misja jest częścią nocnego dyżuru (poziom narzuca wtedy dyżur)
//
// Wiersz: index1 = misja albo „dyzur”; blob1 = co, blob2 = misja, blob3 = poziom, blob4 = „dyzur” | „misja”;
//         double1 = gwiazdki, double2 = sek, double3 = etap, double4 = etapow, double5 = pacjent.
// Przy odczycie liczymy SUM(_sample_interval), nie COUNT(): przy dużym ruchu Cloudflare zapisuje próbkę.
const POZIOMY = new Set(['prosty', 'normalny', 'lekarz']);
const MISJA_RE = /^[a-z][a-z0-9-]{1,29}$/;
const MAKS_ZNAKOW = 400;
const odpowiedz = (status) => new Response(null, { status, headers: { 'Cache-Control': 'no-store' } });
const liczba = (v, max) => (v === undefined ? 0 : Number.isInteger(v) && v >= 0 ? Math.min(v, max) : NaN);

/** Zwraca wiersz do zapisu albo null, gdy zdarzenie ma zły kształt. */
export function wiersz(b) {
  if (!b || typeof b !== 'object' || !POZIOMY.has(b.poziom)) return null;
  if (b.co === 'dyzur-start' || b.co === 'dyzur-koniec') return { indexes: ['dyzur'], blobs: [b.co, '', b.poziom, 'dyzur'], doubles: [0, 0, 0, 0, 0] };
  if (typeof b.misja !== 'string' || !MISJA_RE.test(b.misja)) return null;
  const pola = { start: [0, 0, 0, 0, 0], wynik: [liczba(b.gwiazdki, 3), liczba(b.sek, 7200), 0, 0, 0], przerwanie: [0, 0, liczba(b.etap, 20), liczba(b.etapow, 20), liczba(b.pacjent, 20)] };
  const doubles = Object.hasOwn(pola, b.co) ? pola[b.co] : null;
  if (!doubles || doubles.some(Number.isNaN)) return null;
  return { indexes: [b.misja], blobs: [b.co, b.misja, b.poziom, b.dyzur ? 'dyzur' : 'misja'], doubles };
}

export async function handleGra(request, env) {
  if (request.method !== 'POST') return odpowiedz(405);
  // tylko z naszych stron; przeglądarka dodaje Origin do każdego POST
  if (request.headers.get('Origin') !== new URL(request.url).origin) return odpowiedz(403);
  if (Number(request.headers.get('Content-Length') ?? 0) > MAKS_ZNAKOW) return odpowiedz(400);
  let w = null;
  try {
    const t = await request.text();
    w = t.length <= MAKS_ZNAKOW ? wiersz(JSON.parse(t)) : null;
  } catch {}
  if (!w) return odpowiedz(400);
  env.GRA_LICZNIKI?.writeDataPoint(w);
  return odpowiedz(204);
}
