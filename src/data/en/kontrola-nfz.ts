/**
 * Tłumaczenie „Kontrola NFZ” (src/content/en/articles/nfz-inspection-koszalin.mdx): liczby z modułu polskiego,
 * tu tylko tekst — podpisy punktów wykresu po angielsku i kwoty w złotych z przybliżeniem w euro po kursie okresu,
 * którego dotyczą (średnia roczna NBP dla zamkniętych lat, kurs z buildu dla 2026 r.).
 */
import { getRatesFor, type Rates } from '@/i18n/rates';
import { withEur, type MoneyOptions } from '@/i18n/money';
import { monthlyPoints } from '@/data/kontrola-nfz';

/** okresy kwot w treści: kontrola 1 (2024), kontrola 2 (2026), obie razem, rozliczenia z lat 2021–2025 */
const RATES = {
  '2024': await getRatesFor(2024),
  '2026': await getRatesFor(2026),
  '2024-2026': await getRatesFor('2024-2026'),
  '2021-2025': await getRatesFor('2021-2025'),
  '2024-2025': await getRatesFor('2024-2025'),
} satisfies Record<string, Rates>;

/** kwota w złotych z euro po kursie okresu `period` (klucz z RATES) */
export const pln = (amount: number, period: keyof typeof RATES, options?: MoneyOptions) => withEur(amount, 'PLN', RATES[period], options);

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** punkty wykresu z polskiego modułu: miesiąc po angielsku, dymek „approx. N” */
export const monthlyPointsEn = (jgp: 'H52' | 'H53') =>
  monthlyPoints(jgp).map((p) => {
    const year = Math.floor(p.x);
    return { ...p, label: `${MONTHS[Math.round((p.x - year) * 12 - 0.5)]} ${year}`, tip: `approx. ${p.v}` };
  });
