/**
 * Kwoty na stronach hiszpańskich (/es/). Przeliczenie, zaokrąglenie i kolejność (euro, potem waluta źródła) są te same
 * co po angielsku — `./money.ts`; tu zmienia się tylko zapis gotowego napisu:
 *
 *   moneyEs('€5,330 (PLN 23,666)')       → „5330 € (23 666 PLN)”
 *   moneyEs('€235,000 (PLN 1 million)')  → „235 000 € (1 millón de PLN)”
 */
import { formatDateIn, formatES } from '@/lib/format';
import { eurOnly, money, withEur, type MoneyOptions } from './money';
import type { Rates } from './rates';

const NBSP = ' ';
const AMOUNT = /(?:(€)|(PLN)\s)(\d+(?:,\d{3})*(?:\.\d+)?)(?:–(\d+(?:,\d{3})*(?:\.\d+)?))?(?:\s(million|billion))?/g;

const number = (en: string) => formatES(Number(en.replace(/,/g, '')), en.split('.')[1]?.length ?? 0);

/** Kwoty z napisu po angielsku w zapisie hiszpańskim; reszta napisu bez zmian. */
export const moneyEs = (text: string) =>
  text.replace(AMOUNT, (_, euro: string | undefined, code: string, from: string, to: string | undefined, scale: string | undefined) => {
    // „billion” to po hiszpańsku „mil millones” („billón” = bilion)
    const unit = !scale ? '' : `${scale === 'billion' ? 'mil millones' : from === '1' && !to ? 'millón' : 'millones'}${NBSP}de${NBSP}`;
    return `${number(from)}${to ? `–${number(to)}` : ''}${NBSP}${unit}${euro ?? code}`;
  });

export const plnEs = (amount: number, options?: MoneyOptions) => moneyEs(money(amount, 'PLN', options));
export const eurEs = (amount: number, rates: Rates, to?: number) => moneyEs(eurOnly(amount, 'PLN', rates, to));
export const withEurEs = (amount: number, rates: Rates, options?: MoneyOptions) => moneyEs(withEur(amount, 'PLN', rates, options));

const eurRate = (r: Rates) => `1${NBSP}EUR${NBSP}=${NBSP}${formatES(r.mid.EUR!, 4)}${NBSP}PLN`;
const rateLabel = (r: Rates) =>
  r.period ? `media de ${r.period} del Banco Nacional de Polonia (NBP), ${eurRate(r)}` : `tipo medio del NBP del ${formatDateIn(new Date(r.date), 'es')}, ${eurRate(r)}`;

/** Linijka o kursach pod wykresem. */
export const chartRatesEs = (rates: Rates[]) => `Euros: ${rates.map(rateLabel).join('; ')}.`;

/** Linijka o kursach pod treścią — odpowiednik `ratesNoteFor()`; tylko złote na euro. */
export function ratesNoteEs({ day, periods }: { day?: Rates; periods: Rates[] }): string {
  const list = [...periods].sort((a, b) => a.period!.localeCompare(b.period!));
  const yearly = list.length
    ? ` Las cantidades de años pasados se convierten al tipo medio anual del Banco Nacional de Polonia (NBP) del año al que se refieren (${list.map((r) => `${r.period}: ${eurRate(r)}`).join('; ')}).`
    : '';
  const daily = day ? ` ${list.length ? 'Las demás' : 'Las cantidades'} se convierten al tipo medio del NBP del ${formatDateIn(new Date(day.date), 'es')} (tabla ${day.table}): ${eurRate(day)}.` : '';
  return yearly || daily ? `Los importes en euros son aproximados.${yearly}${daily}` : '';
}
