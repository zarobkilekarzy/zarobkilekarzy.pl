/**
 * Wersja angielska modułu src/data/zarobki-pielegniarek.ts: te same liczby (importowane), tylko teksty po angielsku —
 * nazwy krajów, oś zdarzeń „How it came about” i tabela minimów pensji zasadniczej. Kwoty w złotych z przybliżeniem
 * w euro po kursie z buildu (withEur). Treść artykułu: src/content/en/articles/nurses-pay-in-the-eu.mdx.
 */
import type { CompareTable } from '@/types';
import type { CountryCode } from '@/data/kraje';
import type { ChronoEvent } from '@/data/kanada-lekarze-ustawa-specjalna';
import { countryNameEn } from '@/data/en/kraje';
import { minimum } from '@/data/personel-medyczny';
import { BASE as BASE_EN } from '@/data/en/personel-medyczny';
import { BASE_2024, COEFS, GUS_2024, HISTORY as HISTORY_PL } from '@/data/zarobki-pielegniarek';
import { getRates, getRatesFor } from '@/i18n/rates';
import { withEur, type MoneyOptions } from '@/i18n/money';
import type { Rates } from '@/i18n/rates';
import { formatEN } from '@/lib/format';

export {
  AOTMIT_GROUPS, BASE_2024, CIVIL_CONTRACTS_DOCTORS, CIVIL_CONTRACTS_NURSES, COEFS, COUNTRIES, DOCTORS_SERIES, EU23, GUS_2024,
  LINKS, NURSE_VS_SPECIALIST, PAY_STRUCTURE, POLAND, YEAR, nurseShare, rank,
} from '@/data/zarobki-pielegniarek';

/** Angielska nazwa kraju po kodzie flagi (te same nazwy co w hubie /en/countries/). */
export const countryName = (c: { flag: string }) => countryNameEn(c.flag.toUpperCase() as CountryCode);

/** Euro po średniej NBP z roku kwoty (rok literałem — zbiera go nota o kursach pod artykułem); minimum od lipca
 *  bieżącego roku — po kursie z buildu. */
export const RATES = { 2023: await getRatesFor(2023), 2024: await getRatesFor(2024), 2025: await getRatesFor(2025), now: await getRates() };
/** kwota w złotych z przybliżeniem w euro — do tekstu w propsach (opisy pod wykresami), gdzie nie wstawimy <Money> */
export const plnEn = (amount: number, rates: Rates, options?: MoneyOptions) => withEur(amount, 'PLN', rates, options);
const pln = (amount: number, rates: Rates) => plnEn(Math.round(amount), rates);

/** Oś zdarzeń: daty i źródła z modułu polskiego (ta sama kolejność), teksty po angielsku. */
const HISTORY_TEXT: { text: string; label: string }[] = [
  { text: 'Agreement of the nurses’ trade union and self-government with the minister of health and the president of the NFZ: rises of PLN 400 a year for four years (“4×400”).', label: 'Ministry of Health, reply to interpellation no. 21141' },
  { text: 'Regulation: the NFZ adds money to its contracts with providers so that the average pay of nurses, with allowances and contributions, rises every year, up to PLN 1,600 a month per full-time post from September 2018.', label: 'Dz.U. 2015 item 1628' },
  { text: 'The Sejm passes the act on minimum pay in healthcare providers. A nurse without a specialisation: coefficient 0.64, with a specialisation 0.73, a master’s degree with a specialisation 1.05 — multiplied by PLN 3,900 until the end of 2019. The minimum to be reached in stages by 2021.', label: 'Dz.U. 2017 item 1473' },
  { text: 'Regulation: of this money at least PLN 1,100 a month, and from July 2019 PLN 1,200, is to raise the base salary of a nurse on an employment contract.', label: 'Dz.U. 2018 item 1681' },
  { text: 'The act on medical staff during the epidemic adds an annual rise of the minimums on 1 July, from 2022.', label: 'Dz.U. 2020 item 2401, Article 13' },
  { text: 'Amendment: from 1 July 2021 the minimums are calculated from the average wage; nurses’ coefficients 0.73, 0.81 and 1.06.', label: 'Dz.U. 2021 item 1104' },
  { text: 'Amendment after an agreement in the Tripartite Team: from 1 July 2022 nurses’ coefficients 0.94, 1.02 and 1.29.', label: 'Dz.U. 2022 item 1352' },
];
if (HISTORY_TEXT.length !== HISTORY_PL.length) throw new Error('zarobki-pielegniarek EN: oś zdarzeń ma inną liczbę wpisów niż polska');
export const HISTORY: ChronoEvent[] = HISTORY_PL.map((e, i) => ({ ...e, text: HISTORY_TEXT[i].text, source: { label: HISTORY_TEXT[i].label, href: e.source.href } }));

/** Tabela minimów pensji zasadniczej (grupy 6, 5 i 2 załącznika do ustawy). */
const [c6, c5, c2] = COEFS[2022];
export const MINIMA: CompareTable = {
  caption: 'Statutory minimum base salary of a nurse on a full-time employment contract',
  columns: ['', 'Qualifications required for the post', 'Coefficient', 'From 1 July 2024', `From ${BASE_EN.from}`],
  rows: [
    { cells: ['Group 6', 'bachelor’s degree or secondary education, without a specialisation', formatEN(c6, 2), pln(c6 * BASE_2024, RATES[2024]), pln(minimum(c6), RATES.now)] },
    { cells: ['Group 5', 'master’s degree without a specialisation, or bachelor’s degree or secondary education with a specialisation', formatEN(c5, 2), pln(c5 * BASE_2024, RATES[2024]), pln(minimum(c5), RATES.now)] },
    { cells: ['Group 2', 'master’s degree with a specialisation', formatEN(c2, 2), pln(c2 * BASE_2024, RATES[2024]), pln(minimum(c2), RATES.now)] },
  ],
};

/** Tabela GUS (październik 2024 r., umowy o pracę, pełny etat): te same wiersze i kolumny co w wersji polskiej. */
const G = GUS_2024;
export const GUS_TABLE: CompareTable = {
  caption: 'Monthly gross pay on an employment contract in October 2024, converted to a full-time post',
  columns: ['', 'Median', 'Average', 'Lowest-paid 10%', 'Best-paid 10%', 'Average per hour'],
  rows: ([['Nurses', G.nurses], ['Midwives', G.midwives], ['Doctors', G.doctors], ['All employees', G.all]] as const).map(([name, g]) => ({
    cells: [name, pln(g.median, RATES[2024]), pln(g.avg, RATES[2024]), `up to ${pln(g.d1, RATES[2024])}`, `over ${pln(g.d9, RATES[2024])}`, plnEn(g.hourly, RATES[2024], { decimals: 2 })],
    marked: name === 'Nurses',
  })),
};
