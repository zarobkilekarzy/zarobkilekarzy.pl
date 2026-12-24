/**
 * Wersja angielska modułu src/data/rekordy.ts: te same wiersze, w tej samej kolejności i z tymi samymi źródłami,
 * tylko teksty po angielsku. Kwoty w wierszach są w module polskim napisami („316 079 zł”, „ponad 2 mln zł”) —
 * `amountEN()` czyta je stamtąd i zapisuje po angielsku, a przybliżenie w euro stawia na początku linijki okresu —
 * po średniej rocznej NBP z roku wiersza (rok z okresu w module polskim albo z YEAR niżej), a dla 2026 r.
 * i wierszy bez roku po kursie z buildu (src/i18n/rates.ts).
 * Tabele z wieloma kolumnami kwot (Mazowsze, województwa; dane za 2025 r.) — same złote; przybliżenie kursu
 * daje PLN_HINT, a kurs — TABLE_RATES w podpisie.
 * Nowy wiersz albo zmieniony opis w module polskim → dopisz tekst tutaj (build przerwie się na brakującym id
 * albo na niezgodnej uwadze). Treść artykułu: src/content/en/articles/record-doctor-payments.mdx.
 */
import { MONTHS_EN } from '@/lib/format';
import type { CompareTable } from '@/types';
import { formatEN } from '@/lib/format';
import { getRates, getRatesFor, type Rates } from '@/i18n/rates';
import { chartRates, eurApprox, eurOnly, money, type Scale } from '@/i18n/money';
import { DAILY, MAZOWSZE, MONTHLY, RANKING_2025, REGIONS, YEARLY, type CaseStatus, type RecordRow } from '@/data/rekordy';

export { LINKS } from '@/data/rekordy';

const rates = await getRates();

/** Średnie roczne NBP dla lat, których dotyczą kwoty w wierszach (rok jako literał — zbiera go nota o kursach). */
const BY_YEAR: Record<number, Rates> = { 2024: await getRatesFor(2024), 2025: await getRatesFor(2025) };

/** Rok wiersza, którego nie ma w okresie modułu polskiego (dziś żaden wiersz tego nie potrzebuje). */
const YEAR: Record<string, number> = {};

/** Kursy do euro wiersza: rok z okresu („za 2025 r.”, „maj 2026 r.”) albo z YEAR; bez roku albo 2026 r. — kurs z buildu. */
function ratesOf(r: RecordRow): Rates {
  const year = YEAR[r.id] ?? Number(/(\d{4}) r\./.exec(r.period)?.[1] ?? 0);
  if (!year) return rates;
  const yearly = BY_YEAR[year];
  if (!yearly && year < new Date().getFullYear()) {
    throw new Error(`[en] rekordy: wiersz „${r.id}” dotyczy ${year} r. — dopisz getRatesFor(${year}) do BY_YEAR`);
  }
  return yearly ?? rates;
}

/* ── Kwoty z napisów modułu polskiego ─────────────────────────────────────────── */

const AMOUNT = /^(ponad |prawie |ok\. )?(\d{1,3}(?:[\s  ]\d{3})+|\d+)(?:,(\d+))?( tys\.| mln)? zł$/;
const PREFIX: Record<string, string> = { 'ponad ': 'over ', 'prawie ': 'almost ', 'ok. ': 'about ' };
const SCALE: Record<string, { scale: Scale; factor: number }> = {
  ' tys.': { scale: 'thousand', factor: 1e3 },
  ' mln': { scale: 'million', factor: 1e6 },
};

function parseAmount(pl: string) {
  const m = AMOUNT.exec(pl.trim());
  if (!m) throw new Error(`[en] nieznany zapis kwoty „${pl}” w src/data/rekordy.ts`);
  const [, prefix, int, frac = '', unit] = m;
  const s = unit ? SCALE[unit] : undefined;
  const value = Math.round(Number(`${int.replace(/\D/g, '')}.${frac || '0'}`) * (s?.factor ?? 1) * 100) / 100;
  return { prefix: prefix ? PREFIX[prefix] : '', value, options: { scale: s?.scale, decimals: frac.length } };
}

/**
 * Kwota wiersza tabeli: „ponad 2 mln zł” → { amount: „over €470,000”, eur: „(PLN 2 million)” }.
 * Euro idzie do linijki okresu, a nie obok kwoty: kolumna kwoty jest wąska, a kwota się nie łamie.
 */
const amountEN = (pl: string, r: Rates) => {
  const a = parseAmount(pl);
  return { amount: `${a.prefix}${eurOnly(a.value, 'PLN', r)}`, eur: `(${money(a.value, 'PLN', a.options)})` };
};

/** „ponad 55 800 zł” → „over PLN 55,800” (bez euro — do tabel z wieloma kolumnami kwot) */
const plnEN = (pl: string) => {
  const a = parseAmount(pl);
  return `${a.prefix}${money(a.value, 'PLN', a.options)}`;
};

/** Przybliżenie kursu do podpisów tabel w samych złotych (dane za 2025 r.): „PLN 100,000 ≈ €23,500”. */
export const PLN_HINT = `${money(100000, 'PLN')} ${eurApprox(100000, 'PLN', BY_YEAR[2025])}`;
/** „Euro: NBP average rate 2025, 1 EUR = … PLN.” — do podpisów tych tabel */
export const TABLE_RATES = chartRates([BY_YEAR[2025]]);

/* ── Daty stanu sprawy ────────────────────────────────────────────────────────── */

const MONTHS_PL = ['styczeń', 'luty', 'marzec', 'kwiecień', 'maj', 'czerwiec', 'lipiec', 'sierpień', 'wrzesień', 'październik', 'listopad', 'grudzień'];

/** „16.10.2026” → „16 October 2026”, „lipiec 2026” → „July 2026” */
function dateEN(pl: string): string {
  const full = /^(\d{1,2})\.(\d{2})\.(\d{4})$/.exec(pl);
  if (full) return `${Number(full[1])} ${MONTHS_EN[Number(full[2]) - 1]} ${full[3]}`;
  const month = /^(\p{L}+) (\d{4})$/u.exec(pl);
  const i = month ? MONTHS_PL.indexOf(month[1]) : -1;
  if (month && i >= 0) return `${MONTHS_EN[i]} ${month[2]}`;
  throw new Error(`[en] nieznany zapis daty „${pl}” w src/data/rekordy.ts`);
}

/* ── Wiersze tabel rekordów ───────────────────────────────────────────────────── */

/** Etykieta wiersza bez postępowania (NONE w module polskim). */
const NONE_PL = 'źródła nie opisują postępowania';
const NONE_EN = 'no proceedings described in the sources';

interface RowText {
  place: string;
  what: string;
  period: string;
  note?: string;
  /** etykieta i dopowiedzenie stanu sprawy — wymagane, gdy wiersz ma inny stan niż „brak postępowania” */
  status?: { label: string; note?: string };
}

/** Podpisy źródeł, które nie są nazwą redakcji. */
const SOURCE_LABEL: Record<string, string> = {
  'Dziennik Łódzki — sprostowanie': 'Dziennik Łódzki — correction',
  Prokuratura: 'Prosecutor’s office',
  'Odpowiedź szpitala (Watchdog Polska)': 'Hospital’s reply (Watchdog Polska)',
};

const TEXT: Record<string, RowText> = {
  /* za miesiąc */
  mazowsze: {
    place: 'Regional hospital in Ciechanów',
    what: 'Orthopaedic surgeon — the highest contract in the compilation for the regional hospitals of Mazowsze',
    period: 'per month, 2025',
    note: 'An invoice from the end of the cooperation. According to the hospital director it included various settlement items, and the amount depended on the number of procedures — about 90 that month. The source does not say whether it is gross. The contract has been terminated.',
  },
  dolnoslaskie: {
    place: 'Hospitals run by the Dolnośląskie regional government',
    what: 'Highest contract in the regional government’s compilation',
    period: 'net, per month, 2025',
    note: 'The office gave all amounts net, so we do not compare them directly with gross amounts from other regions. The hospital was not named.',
  },
  lublin: {
    place: 'Uniwersytecki Szpital Kliniczny nr 4 w Lublinie (a university hospital)',
    what: 'Highest rate in the hospital’s list of monthly contract rates (neurosurgeon)',
    period: 'per month',
    note: 'The source does not say which month the rate refers to or whether it is gross.',
  },
  lubuskie: {
    place: 'Hospitals run by the Lubuskie regional government',
    what: 'Highest contract in the regional government’s compilation',
    period: 'gross, per month, 2025',
    note: 'Includes on-call duty and recurring allowances. The hospital was not named.',
  },
  'belchatow-urolog': {
    place: 'Regional hospital in Bełchatów',
    what: 'Urologist under contract: an hourly rate plus a percentage of procedures',
    period: 'per month',
  },
  'lodzkie-ortopeda': {
    place: 'A hospital in the Łódzkie region',
    what: 'Orthopaedic surgeon under contract — in a compilation of rates from Łódź-region hospitals',
    period: 'per month',
    note: 'The source does not say which hospital.',
  },
  'wloclawek-maj': {
    place: 'Regional hospital in Włocławek',
    what: 'Highest monthly payment to a doctor (hospital data)',
    period: 'gross, May 2026',
  },
  tarnobrzeg: {
    place: 'Regional hospital in Tarnobrzeg',
    what: 'Highest contract in the Podkarpackie regional government’s compilation',
    period: 'gross, per month, 2025',
    note: '“Over PLN 1.66 million a year” in the source’s headline is this amount times 12, not an annual payment.',
  },
  warmia: {
    place: 'Hospitals run by the Warmińsko-Mazurskie regional government',
    what: 'Highest contract in the regional government’s compilation',
    period: 'gross, per month, 2025',
    note: 'Amount from the office’s table; the article text gives “over PLN 132.5 thousand” and does not explain the difference. The hospital was not named.',
  },
  ostroda: {
    place: 'County hospital in Ostróda (a company owned by the county)',
    what: 'Highest monthly pay of a doctor in the compilation for a county councillor',
    period: 'February 2026, for 117 hours',
    note: 'Civil-law contract. Another payment (PLN 91,462.26 for 56 hours in April) was converted by the media into about PLN 1,600 an hour; the hospital disputes this calculation because it counts only hours on the ward and in primary care (POZ).',
  },
  pila: {
    place: 'Specialist hospital in Piła',
    what: 'Highest payment to a contract doctor in the TVN24 survey',
    period: 'one collective invoice, May 2026',
    note: 'This is not payment for one month. According to the hospital director, the invoice covers services from four months, because the doctor is paid for procedures only after the money arrives from the NFZ.',
  },
  zgierz: {
    place: 'Regional hospital in Zgierz',
    what: 'Highest contract “for one month” in the compilation for a city councillor',
    period: 'contract described as monthly, 2025',
    note: 'The period cannot be confirmed. The hospital corrected the employment-period column: in some rows the HR and payroll system entered the date of the last change in the data rather than the actual contract period.',
    status: { label: 'hospital corrected the periods in the compilation; no proceedings described in the sources' },
  },

  /* za dzień i za godzinę */
  neurochirurdzy: {
    place: 'Two hospitals in smaller towns (Kujawsko-Pomorskie and Pomorskie regions)',
    what: 'Bills from a neurosurgeons’ company for a day of operations',
    period: 'per day; as much as PLN 26 thousand an hour',
    note: 'Amounts according to the findings of Wirtualna Polska: the company may have issued such bills. The NFZ fined the hospitals over PLN 2.6 million (the hospital has appealed) and PLN 13.2 million.',
    status: {
      label: 'two investigations, no charges',
      note: 'Supervised by the regional prosecutor’s offices in Bydgoszcz (as of 8 July 2026) and Słupsk; the second is conducted by the Central Anti-Corruption Bureau (CBA). The second hospital filed for bankruptcy in August.',
    },
  },
  wmc: {
    place: 'Private hospital in Warsaw with an NFZ contract',
    what: 'Orthopaedic surgeon — payment divided by the hours worked',
    period: 'per hour; about PLN 337 thousand for 43 hours',
    note: 'The hospital gave the amounts and the number of hours without the settlement period. This is a calculated figure, not an agreed rate: according to experts, the payment more likely results from a percentage of the value of procedures. The money comes from the contract with the NFZ.',
  },

  /* za rok */
  bialystok: {
    place: 'Public oncology centre in Białystok',
    what: 'One contract doctor paid a percentage of procedures',
    period: 'for 2024',
    note: 'A threshold from the audit findings, not an exact amount. Another 16 people: from PLN 1 million to almost PLN 1.5 million.',
    status: {
      label: 'audit by the owner',
      note: 'Audit by the regional government at the end of 2025: 48 recommendations to be implemented by 14 August 2026. We found no information on whether they were implemented.',
    },
  },
  zamosc: {
    place: 'Regional hospital in Zamość',
    what: 'Radiologist on a civil-law contract — the highest pay in the hospital',
    period: 'for 2025',
    note: 'The amount was confirmed by the hospital director. The hospital’s reply to an MP’s parliamentary question gives PLN 2,693,719.58 — the sources do not explain the difference. Over PLN 1.77 million was for reporting on imaging studies, the rest for, among other things, readiness to perform procedures and hours outside regular working hours.',
  },
  koszalin: {
    place: 'Regional hospital in Koszalin',
    what: 'Highest-paid doctor',
    period: 'for 2025',
    note: 'On average over PLN 216 thousand a month. The data were disclosed by a councillor, citing Sieć Obywatelska Watchdog Polska.',
    status: {
      label: 'proceedings over the hospital’s billing to the NFZ, not this amount',
      note: 'The NFZ questioned 148 of 150 checked spine procedures from 2023–2024, imposed a penalty of PLN 8 million and notified prosecutors. The sources do not link this to the doctor in this row.',
    },
  },
  chojnice: {
    place: 'Specialist hospital in Chojnice',
    what: 'Highest pay of a doctor in the hospital, all forms of employment combined',
    period: 'for 2025',
    note: 'Amount from the hospital’s reply to Sieć Obywatelska Watchdog Polska; the document does not say whether it is gross.',
  },
  'krakow-dietl': {
    place: 'Szpital Specjalistyczny im. J. Dietla in Kraków (a specialist hospital)',
    what: 'Contract doctor — the highest pay in the hospital',
    period: 'for 2025',
    note: 'According to the hospital director, the payment is based on a percentage of the value of the procedures performed, not on the number of hours.',
  },
  gorzow: {
    place: 'Regional hospital in Gorzów Wielkopolski',
    what: 'Highest pay of a doctor in the hospital',
    period: 'for 2025',
    note: 'Amount from the hospital’s reply to Sieć Obywatelska Watchdog Polska; the document gives neither the form of contract nor whether it is gross.',
  },
  'jelenia-gora': {
    place: 'Regional hospital in Jelenia Góra',
    what: 'Highest pay of a doctor in the hospital',
    period: 'for 2025',
    note: 'Amount from the hospital’s reply to Sieć Obywatelska Watchdog Polska; the document gives neither the form of contract nor whether it is gross.',
  },
  starachowice: {
    place: 'County hospital in Starachowice',
    what: 'Highest doctor’s contract in the hospital',
    period: 'gross, for 2025',
    note: 'Amount from the hospital’s reply to Sieć Obywatelska Watchdog Polska. It lists employment contracts, civil-law contracts and B2B contracts separately, so it is not known whether the same person also had another contract.',
  },
  konin: {
    place: 'Regional hospital in Konin',
    what: 'Doctor of the electrophysiology lab on a civil-law contract — the highest pay in the hospital',
    period: 'for 2025',
    note: 'Amount from the marshal’s office’s reply to a regional councillor; the document does not say whether it is gross.',
  },
  'lublin-rok': {
    place: 'Uniwersytecki Szpital Kliniczny nr 4 w Lublinie (a university hospital)',
    what: 'Highest pay of a doctor in the hospital (data of Sieć Obywatelska Watchdog Polska)',
    period: 'for 2025',
  },
  sosnowiec: {
    place: 'Municipal hospital in Sosnowiec',
    what: 'ENT specialist (otorhinolaryngologist) under contract — the highest pay in the hospital',
    period: 'for 2025',
    note: 'Hospital data in reply to a councillor’s question. The source does not say whether the amount is gross.',
  },
  braniewo: {
    place: 'County hospital in Warmia and Mazury',
    what: 'Invoices from one contract doctor',
    period: 'for a year (2024)',
    note: 'In 2024 the doctor reported 11,577 hours of work — more than there are in a whole year.',
    status: {
      label: 'investigation suspended, no charges',
      note: 'The District Prosecutor’s Office in Elbląg is investigating the actions of the former CEO of the company running the hospital and those of the doctor. The investigation is waiting for an expert opinion.',
    },
  },
  'wloclawek-rok': {
    place: 'Regional hospital in Włocławek',
    what: 'Highest-paid doctor (hospital data)',
    period: 'for 2025',
    status: {
      label: 'investigation into the emergency department’s billing to the NFZ, not this amount; no charges',
      note: 'Since 29 October 2026 the Regional Prosecutor’s Office in Włocławek has been examining whether serious cases were reported as minor ones, which cost the hospital money.',
    },
  },
  wadowice: {
    place: 'County hospital in Wadowice',
    what: 'Anaesthetist — the highest pay in the hospital',
    period: 'for 2025',
    note: 'The hospital pays 89 doctors on civil-law contracts, over PLN 43 million a year in total. The next two amounts: about PLN 1.31 and 1.20 million.',
    status: {
      label: 'investigation into the hospital, not this amount, refused',
      note: 'An anonymous report concerned, among other things, orthopaedic services above the contract limit and catering costs. The police, supervised by prosecutors, found no features of an offence.',
    },
  },
  kalisz: {
    place: 'Regional hospital in Kalisz',
    what: 'Highest annual pay of a doctor: employment contract and B2B contract combined',
    period: 'for 2025',
    note: 'Amount from the marshal’s office’s reply to a regional councillor; the document does not say whether it is gross. The next three amounts in this hospital: PLN 3,497,936.20, 2,717,898.32 and 2,618,653.37.',
    status: {
      label: 'investigation, no charges',
      note: 'The Regional Prosecutor’s Office in Ostrów Wielkopolski is examining the period of the previous director, including a purchase of drugs and the record pay of several doctors. The investigation was extended to 14 December 2026; by 22 December 2026 we had found no information on what happened next.',
    },
  },
  'lublin-wojskowy': {
    place: '1. Wojskowy Szpital Kliniczny w Lublinie (a military teaching hospital)',
    what: 'Highest annual pay of a doctor in the data of Sieć Obywatelska Watchdog Polska',
    period: 'gross, for 2025',
    note: 'On average over PLN 248 thousand a month. The highest amount among the hospitals that replied to the organisation — about 12% of those asked.',
  },
};

function statusEN(pl: CaseStatus, text: RowText['status'], id: string): CaseStatus {
  if (!text && pl.label !== NONE_PL) throw new Error(`[en] brak angielskiego stanu sprawy dla wiersza „${id}”`);
  if (Boolean(text?.note) !== Boolean(pl.note)) throw new Error(`[en] dopowiedzenie stanu sprawy „${id}” nie zgadza się z wersją polską`);
  return { stage: pl.stage, label: text?.label ?? NONE_EN, asOf: dateEN(pl.asOf), note: text?.note };
}

const rowsEN = (rows: RecordRow[]): RecordRow[] =>
  rows.map((r) => {
    const t = TEXT[r.id];
    if (!t) throw new Error(`[en] brak angielskiego tekstu dla wiersza „${r.id}” z src/data/rekordy.ts`);
    if (Boolean(t.note) !== Boolean(r.note)) throw new Error(`[en] uwaga wiersza „${r.id}” nie zgadza się z wersją polską`);
    const { amount, eur } = amountEN(r.amount, ratesOf(r));
    return {
      id: r.id,
      place: t.place,
      what: t.what,
      amount,
      period: `${eur} ${t.period}`,
      note: t.note,
      status: statusEN(r.status, t.status, r.id),
      sources: r.sources.map((s) => ({ label: SOURCE_LABEL[s.label] ?? s.label, href: s.href })),
    };
  });

export const MONTHLY_EN = rowsEN(MONTHLY);
export const DAILY_EN = rowsEN(DAILY);
export const YEARLY_EN = rowsEN(YEARLY);

/** Rodzaj szpitala do rankingu na infografice — klucz = napis polski z RANK_LABELS. */
const KIND: Record<string, string> = {
  'szpital wojewódzki': 'regional hospital',
  'szpital wojskowy': 'military hospital',
  'szpital specjalistyczny': 'specialist hospital',
  'szpital im. Dietla': 'Dietl hospital',
  'szpital powiatowy': 'county hospital',
  'szpital kliniczny nr 4': 'university hospital 4',
};

export const RANKING_EN = RANKING_2025.map((r) => {
  const kind = KIND[r.kind];
  if (!kind) throw new Error(`[en] rekordy: brak nazwy „${r.kind}” w KIND`);
  return { ...r, kind };
});

/* ── Kontrakt a etat: Mazowsze i województwa ─────────────────────────────────── */

const pln = (n: number) => money(n, 'PLN');

export const MAZOWSZE_TABLE: CompareTable = {
  caption:
    'The ten highest monthly pay amounts in the regional hospitals of Mazowsze, 2025, separately for each form of employment. Employment contracts and civil-law contracts — gross; for B2B contracts the source gives a single amount.',
  columns: ['Rank', 'Employment contract', 'Contract (B2B)', 'Civil-law contract'],
  rows: MAZOWSZE.map((r, i) => ({
    cells: [`${i + 1}.`, pln(r.etat), r.rozwiazana ? `${pln(r.kontrakt)} (contract terminated)` : pln(r.kontrakt), pln(r.cywilna)],
    marked: i === 0,
  })),
};

/** „do 3,9” → „up to 3.9” */
function ratioEN(pl: string): string {
  const m = /^(do )?(\d+),(\d)$/.exec(pl);
  if (!m) throw new Error(`[en] nieznany zapis ilorazu „${pl}” w src/data/rekordy.ts`);
  return `${m[1] ? 'up to ' : ''}${formatEN(Number(`${m[2]}.${m[3]}`), 1)}`;
}

/** Nazwy województw zostają po polsku, wielką literą (jak w nazwach urzędów). */
const regionEN = (name: string) => name.replace(/(^|-)(\p{L})/gu, (_, sep: string, ch: string) => `${sep}${ch.toUpperCase()}`);

export const REGIONS_TABLE: CompareTable = {
  caption:
    'The highest monthly pay under a contract and under an employment contract in hospitals run by the regional government, 2025, gross, according to compilations from the marshal’s offices.',
  columns: ['Region (voivodeship)', 'Highest contract', 'Highest employment contract', 'Contract ÷ employment'],
  rows: REGIONS.map((r, i) => ({ cells: [regionEN(r.name), pln(r.kontrakt), plnEN(r.etat), `${ratioEN(r.ratio)}×`], marked: i === 0 })),
};
