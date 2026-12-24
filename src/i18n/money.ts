/**
 * Kwoty na stronach angielskich: zapis w walucie źródła i przybliżenie w euro (./rates.ts) — po średniej
 * rocznej NBP, gdy kwota dotyczy zamkniętego roku, inaczej po kursie z buildu. Kwot nie wykrywamy w tekście —
 * autor stawia je jawnie: w MDX komponentem ui/Money (`year`), w propsach i danych funkcją `withEur()`
 * z kursami z `getRatesFor(rok)`, w keyPoints znacznikiem `{{PLN 189.8 billion|2020-2022}}` (`moneyTokens()`).
 *
 *   money(12910.16, 'PLN')                     → „PLN 12,910.16”
 *   money(1_600_000, 'PLN', { scale: 'million' }) → „PLN 1.6 million”
 *   money(3300, 'PLN', { to: 8300 })           → „PLN 3,300–8,300”
 *   money(7552.19, 'EUR')                      → „€7,552.19”
 *   withEur(12910.16, 'PLN', rates)            → „€2,930 (PLN 12,910.16)”
 */
import { formatDateIn, formatEN } from '@/lib/format';
import { getRatesFor, toEur, type Rates } from './rates';

const NBSP = ' ';

export type Scale = 'thousand' | 'million' | 'billion' | 'trillion';
const SCALE: Record<Scale, number> = { thousand: 1e3, million: 1e6, billion: 1e9, trillion: 1e12 };

/** waluty pisane symbolem przed kwotą; pozostałe — kodem ISO („PLN 100”, „CZK 52,000”) */
const SYMBOL: Record<string, string> = { EUR: '€', GBP: '£', USD: 'US$' };

export interface MoneyOptions {
  /** miejsca po przecinku; domyślnie 2 dla kwot z groszami, 0 dla całkowitych, 1 przy `scale` */
  decimals?: number;
  scale?: Scale;
  /** górna granica przedziału: „PLN 3,300–8,300”, „PLN 5–9 billion” */
  to?: number;
}

export function money(amount: number, currency: string, { decimals, scale, to }: MoneyOptions = {}): string {
  const format = (n: number) => formatEN(scale ? n / SCALE[scale] : n, decimals ?? (scale ? 1 : Number.isInteger(n) ? 0 : 2));
  const number = `${format(amount)}${to === undefined ? '' : `–${format(to)}`}${scale ? `${NBSP}${scale}` : ''}`;
  return SYMBOL[currency] ? `${SYMBOL[currency]}${number}` : `${currency}${NBSP}${number}`;
}

/** Przybliżenie do 3 cyfr znaczących: 2932,4 → 2930; 199 881 → 200 000. */
function round3(value: number): number {
  if (value === 0) return 0;
  const factor = 10 ** (Math.floor(Math.log10(Math.abs(value))) - 2);
  return Math.round(value / factor) * factor;
}

const scaleOf = (eur: number): Scale | undefined =>
  eur >= 1e12 ? 'trillion' : eur >= 1e9 ? 'billion' : eur >= 1e6 ? 'million' : undefined;

/** Tyle miejsc po przecinku, ile trzeba do 3 cyfr znaczących (1.21, 16.4, 364), bez zer na końcu (1.00 → 1, 20.0 → 20). */
function eurDecimals(eur: number, scale: Scale | undefined): number {
  if (!scale) return 0;
  const value = eur / SCALE[scale];
  const digits = Math.max(0, 2 - Math.floor(Math.log10(value)));
  return value.toFixed(digits).replace(/\.?0+$/, '').split('.')[1]?.length ?? 0;
}

/**
 * „≈ €2,930”, „≈ €1.21 million”, „≈ €16.4 billion”, „≈ €723–1,820” — kwota w euro (3 cyfry znaczące) po kursach
 * z `rates`: tabeli z buildu albo średniej rocznej z `getRatesFor()`. Przedział ma wspólną skalę wyższej kwoty.
 * Poniżej 10 euro — z centami („≈ €0.24”, „≈ €1.89”), bo pełne euro gubiłoby wartość („PLN 1” to nie „€0”).
 */
export function eurApprox(amount: number, currency: string, rates: Rates, to?: number): string {
  const raw = toEur(amount, currency, rates);
  const rawTo = to === undefined ? undefined : toEur(to, currency, rates);
  if ((rawTo ?? raw) < 10) {
    const cents = (n: number) => Math.round(n * 100) / 100;
    return `≈${NBSP}${money(cents(raw), 'EUR', { decimals: 2, to: rawTo === undefined ? undefined : cents(rawTo) })}`;
  }
  const eur = round3(raw);
  const eurTo = rawTo === undefined ? undefined : round3(rawTo);
  const scale = scaleOf(eurTo ?? eur);
  const decimals = Math.max(eurDecimals(eur, scale), eurTo === undefined ? 0 : eurDecimals(eurTo, scale));
  return `≈${NBSP}${money(eur, 'EUR', { scale, decimals, to: eurTo })}`;
}

/** Samo euro bez „≈” — o przybliżeniu mówi nota o kursach pod treścią: „€2,930”, „€5,410–5,860”. */
export const eurOnly = (amount: number, currency: string, rates: Rates, to?: number) => eurApprox(amount, currency, rates, to).replace(/^≈\s/, '');

/** Euro na pierwszym miejscu, waluta źródła w nawiasie; kwoty w euro bez nawiasu. */
export const withEur = (amount: number, currency: string, rates: Rates, options?: MoneyOptions) =>
  currency === 'EUR' ? money(amount, currency, options) : `${eurOnly(amount, currency, rates, options?.to)} (${money(amount, currency, options)})`;

/**
 * Duża liczba StatRow w euro, z kwotą źródła na początku opisu: „€13.7 billion” / „PLN 58 billion, the cumulative cost…”.
 * `item.value` jest w walucie źródła i w skali `scale`; `per` — za co („a month”); opis zaczęty przecinkiem klei się do kwoty.
 */
export function eurStat<T extends { value: number; decimals?: number; prefix?: string; desc: string }>(
  item: T,
  { rates, currency = 'PLN', scale, per }: { rates: Rates; currency?: string; scale?: Scale; per?: string },
): T & { unit: string } {
  const amount = item.value * (scale ? SCALE[scale] : 1);
  const [, number, unit = ''] = eurOnly(amount, currency, rates).match(/^€([\d.,]+)(?:\s(\w+))?$/)!;
  const source = `${money(amount, currency, { scale, decimals: item.decimals ?? 0 })}${per ? ` ${per}` : ''}`;
  return {
    ...item,
    prefix: `${item.prefix ?? ''}€`,
    value: Number(number.replace(/,/g, '')),
    decimals: number.split('.')[1]?.length ?? 0,
    unit: [unit, per].filter(Boolean).join(' '),
    desc: `${source}${item.desc.startsWith(',') ? '' : ' '}${item.desc}`,
  };
}

/* ---------- Znaczniki kwot w napisach z frontmattera (keyPoints) ---------- */

const TOKEN = /\{\{([^{}|]+?)(?:\|([^{}]+?))?\}\}/g;
const AMOUNT = /^(?:([A-Z]{3})\s|(£|US\$|€))([\d,]+(?:\.\d+)?)(?:[–-]([\d,]+(?:\.\d+)?))?(?:\s(thousand|million|billion|trillion))?$/;
/** waluty pisane w znaczniku symbolem: „{{£60.0 billion|2024-2025}}” */
const BY_SYMBOL: Record<string, string> = { '£': 'GBP', 'US$': 'USD', '€': 'EUR' };

/** Waluta kwoty ze znacznika („PLN 189.8 billion” → PLN, „£164,200” → GBP); `undefined` — nieczytelna kwota. */
const amountOf = (raw: string) => {
  const m = raw.replace(/\s+/g, ' ').trim().match(AMOUNT);
  return m && { currency: m[1] ?? BY_SYMBOL[m[2]], from: m[3], to: m[4], scale: m[5] as Scale | undefined };
};

/**
 * Frontmatter nie przyjmuje komponentów, więc kwotę w keyPoints oznacza znacznik `{{PLN 189.8 billion|2020-2022}}`
 * (rok albo okres po kresce; bez niego — kurs z buildu). Euro staje na początku, a napis kwoty
 * w nawiasie, taki, jak go napisano: `{{PLN 23,666|2026}}` → „€5,330 (PLN 23,666)”.
 */
export async function moneyTokens(text: string): Promise<string> {
  const parts = await Promise.all(
    [...text.matchAll(TOKEN)].map(async ([, raw, period]) => {
      const m = amountOf(raw);
      if (!m) throw new Error(`[kwoty] nieczytelna kwota w znaczniku „${raw}” (np. {{PLN 189.8 billion|2020-2022}}, {{£164,200|2025}})`);
      const { currency, from, to, scale } = m;
      const factor = scale ? SCALE[scale] : 1;
      const num = (s: string) => Number(s.replace(/,/g, '')) * factor;
      if (currency === 'EUR') return raw;
      const rates = await getRatesFor(period?.trim(), currency);
      const upper = to === undefined ? undefined : num(to);
      return `${eurOnly(num(from), currency, rates, upper)} (${raw})`;
    }),
  );
  let i = 0;
  return text.replace(TOKEN, () => parts[i++]);
}

/** Ten sam napis bez znaczników — do wyszukiwarki i wszędzie, gdzie nie ma euro. */
export const stripMoneyTokens = (text: string) => text.replace(TOKEN, (_, raw: string) => raw);

/** Okresy i waluty ze znaczników w napisie (`period: undefined` = znacznik bez roku, czyli kurs z buildu). */
export const tokenPeriods = (text: string): { period?: string; currency?: string }[] =>
  [...text.matchAll(TOKEN)].map(([, raw, period]) => ({ period: period?.trim(), currency: amountOf(raw)?.currency }));

/**
 * Linijka o kursach pod treścią strony, która część kwot liczy po średnich rocznych (`periods` — kursy z `getRatesFor()`
 * z ustawionym `period`), a resztę po tabeli z buildu (`day`). Bez średnich rocznych — zwykła `ratesNote()`.
 */
export function ratesNoteFor({ day, dayDate, periods, dayCurrencies = [] }: { day?: Rates; dayDate?: string; periods: Rates[]; dayCurrencies?: string[] }): string {
  // kursy innych walut, z których liczono euro: przy średnich rocznych — te, o które prosiła strona (są w `mid`),
  // przy kursie z buildu — tylko `dayCurrencies` (tabela dzienna ma wszystkie waluty)
  const one = (code: string, r: Rates) => `1${NBSP}${code}${NBSP}=${NBSP}${formatEN(r.mid[code]!, code === 'HUF' ? 6 : 4)}${NBSP}PLN`;
  const rate = (r: Rates, codes = Object.keys(r.mid).filter((c) => c !== 'EUR')) =>
    ['EUR', ...codes.filter((c) => r.mid[c])].map((c) => one(c, r)).join(', ');
  if (!periods.length) {
    if (!day || !dayDate) return '';
    return dayCurrencies.length
      ? `Euro amounts are approximate, converted at the National Bank of Poland mid rate of ${dayDate} (table ${day.table}): ${rate(day, dayCurrencies)}.`
      : ratesNote(day, dayDate);
  }
  const list = [...new Map(periods.map((r) => [r.period!, r])).values()]
    .sort((a, b) => a.period!.localeCompare(b.period!) || a.period!.length - b.period!.length)
    .map((r) => `${r.period}: ${rate(r)}`)
    .join('; ');
  const yearly = `Euro amounts are approximate. Amounts for past years are converted at the National Bank of Poland average mid rate for the year or period they refer to (${list}). Percentages and multiples comparing amounts from different years are calculated in the original currency, so the euro amounts may show a different change.`;
  return day && dayDate ? `${yearly} Other amounts are converted at the NBP mid rate of ${dayDate} (table ${day.table}): ${rate(day, dayCurrencies)}.` : yearly;
}

/**
 * Linijka pod wykresem albo tabelą w złotych (tam euro nie stoi przy każdej liczbie):
 * „Euro: NBP average rate 2020–2022, 1 EUR = 4.5665 PLN.” albo lista lat dla serii wieloletniej.
 */
export function chartRates(rates: Rates[]): string {
  const rate = (r: Rates) => `1${NBSP}EUR${NBSP}=${NBSP}${formatEN(r.mid.EUR!, 4)}${NBSP}PLN`;
  const day = (r: Rates) => formatDateIn(new Date(r.date), 'en');
  if (rates.length === 1) {
    const [r] = rates;
    return r.period ? `Euro: NBP average rate ${r.period}, ${rate(r)}.` : `Euro: NBP mid rate of ${day(r)}, ${rate(r)}.`;
  }
  // seria wieloletnia: zamknięte lata po średnich, rok bieżący (jedna tabela z buildu, bez powtórzeń) po kursie dnia
  const seen = new Set<string>();
  const items = rates.flatMap((r) => {
    const key = r.period ?? `day ${r.date}`;
    if (seen.has(key)) return [];
    seen.add(key);
    return [r.period ? `${r.period}: ${formatEN(r.mid.EUR!, 4)}` : `mid rate of ${day(r)}: ${formatEN(r.mid.EUR!, 4)}`];
  });
  const label = rates.every((r) => r.period) ? 'NBP average rates' : rates.some((r) => r.period) ? 'NBP average rates for past years' : 'NBP rates';
  return `Euro: ${label}, ${items.join('; ')} PLN per 1${NBSP}EUR.`;
}

/** Linijka o kursie pod treścią: z jakiej tabeli liczymy euro. */
export const ratesNote = (rates: Rates, date: string) =>
  `Euro amounts are approximate, converted at the National Bank of Poland mid rate of ${date} (table ${rates.table}): 1${NBSP}EUR${NBSP}=${NBSP}${formatEN(rates.mid.EUR!, 4)}${NBSP}PLN.`;
