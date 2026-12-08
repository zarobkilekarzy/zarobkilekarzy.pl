/**
 * Publiczne nakłady na ochronę zdrowia według art. 131c ustawy o świadczeniach — kwota, którą rząd musi
 * zaplanować na zdrowie: co najmniej ustalony odsetek PKB sprzed dwóch lat (od 2027 r. 7%). Używane na
 * /dane/budzet-nfz/ (sekcja i tabela) i na infografice „Pieniądze rosną. Kolejka nie maleje.”.
 *
 * SKŁADNIKI (art. 131c ust. 3): wydatki budżetu w części 46 (minister zdrowia, w tym dotacja dla NFZ),
 * dział 851 „Ochrona zdrowia” w innych częściach budżetu, koszty NFZ PO ODJĘCIU pieniędzy przekazanych
 * z budżetu państwa i Funduszu Medycznego oraz drobne pozycje (setki mln zł).
 *
 * NIE MIESZAĆ:
 * - nie dodawać kosztów z planu NFZ (np. projekt planu na 2027 r., 237,3 mld zł) — NFZ już tu jest, netto;
 * - plan ≠ wykonanie: wykonanie było co roku wyższe o 5–21 mld zł; w jednej linii tylko z oznaczeniem
 *   (wykonanie do ostatniego roku zamkniętego, potem plan linią przerywaną);
 * - odsetek PKB liczy się od PKB sprzed dwóch lat — to nie „wydatki na zdrowie jako % PKB” z porównań
 *   międzynarodowych (Eurostat/OECD: wydatki publiczne i prywatne, PKB z tego samego roku).
 *
 * ŹRÓDŁA (research/db, mierniki naklady_oz_131c_*; zastrzeżenia: research/naklady-oz-131c.md):
 * - 2019–2024 plan i wykonanie: GUS/MZ, „Wydatki na ochronę zdrowia w latach …”, tabl. 2 i 3 (plan =
 *   „zgodnie z ustawą budżetową”, czyli kwota z początku roku); każdy rok z najnowszego wydania, które go zamyka;
 * - 2025: plan wyliczony z wystąpień MZ na Komisji Zdrowia: 247,8 − 25,5 (16.10.2025) = 274,1 − 51,8 (21.10.2026);
 * - 2026 i 2027: uzasadnienia projektów ustaw budżetowych (druki 1749 i 3150), to samo MZ na Komisji Zdrowia;
 * - progi: art. 131c ust. 1 (tekst jednolity Dz.U. 2025 poz. 1461).
 *
 * AKTUALIZACJA: wydanie GUS „… w latach 2023–2025” (plan i wykonanie 2025; zwykle koniec lipca, na 8.12.2026
 * jeszcze go nie ma); ustawa budżetowa na 2027 r. po Senacie (status `draft` → `plan`).
 */

const GUS = 'https://stat.gov.pl/obszary-tematyczne/zdrowie/zdrowie';

export const LINKS = {
  /** ustawa o świadczeniach, tekst jednolity: art. 131c */
  act: 'https://api.sejm.gov.pl/eli/acts/DU/2025/1461/text.pdf',
  gus1820: `${GUS}/wydatki-na-ochrone-zdrowia-w-latach-2018-2020,27,1.html`,
  gus1921: `${GUS}/wydatki-na-ochrone-zdrowia-w-latach-2019-2021,27,2.html`,
  gus2022: `${GUS}/wydatki-na-ochrone-zdrowia-w-latach-2020-2022,27,3.html`,
  gus2123: `${GUS}/wydatki-na-ochrone-zdrowia-w-latach-2021-2023,27,4.html`,
  gus2224: `${GUS}/wydatki-na-ochrone-zdrowia-w-latach-2022-2024,27,5.html`,
  /** Komisja Zdrowia nr 103 (16.10.2025): MZ o projekcie budżetu na 2026 r. — 247,8 mld zł, o 25,5 mld zł więcej niż w 2025 r. */
  kz103: 'https://api.sejm.gov.pl/sejm/term10/committees/ZDR/sittings/103/pdf',
  /** Komisja Zdrowia nr 171 (21.10.2026): MZ o projekcie budżetu na 2027 r. — 274,1 mld zł, o 51,8 mld zł więcej niż w 2025 r. */
  kz171: 'https://api.sejm.gov.pl/sejm/term10/committees/ZDR/sittings/171/pdf',
  /** uzasadnienie projektu ustawy budżetowej na 2026 r. (druk 1749) */
  druk1749: 'https://api.sejm.gov.pl/sejm/term10/prints/1749/1749-uzasadnienie.pdf',
  /** uzasadnienie projektu ustawy budżetowej na 2027 r. (druk 3150), s. 18: minimum 273,9 mld zł, zaplanowano 274,1 mld zł */
  druk3150: 'https://api.sejm.gov.pl/sejm/term10/prints/3150/3150-uzasadnienie.pdf',
};

export interface PublicHealthYear {
  year: number;
  /** próg z art. 131c ust. 1, % PKB sprzed dwóch lat */
  threshold: number;
  /** plan, mld zł: ustawa budżetowa (początek roku); `derived` — wyliczony z wystąpień MZ; `draft` — projekt ustawy */
  plan: number;
  planStatus: 'budget' | 'derived' | 'draft';
  /** wykonanie, mld zł (GUS/MZ, tabl. 3) */
  executed?: number;
  /** wykonanie, % PKB sprzed dwóch lat (GUS/MZ, tabl. 2) */
  executedGdp?: number;
  href: string;
}

export const PUBLIC_HEALTH: PublicHealthYear[] = [
  { year: 2019, threshold: 4.86, plan: 97.571, planStatus: 'budget', executed: 102.617, executedGdp: 5.18, href: LINKS.gus1820 },
  { year: 2020, threshold: 5.03, plan: 107.813, planStatus: 'budget', executed: 116.307, executedGdp: 5.5, href: LINKS.gus1921 },
  { year: 2021, threshold: 5.3, plan: 120.525, planStatus: 'budget', executed: 141.318, executedGdp: 6.22, href: LINKS.gus2022 },
  { year: 2022, threshold: 5.75, plan: 133.629, planStatus: 'budget', executed: 151.032, executedGdp: 6.5, href: LINKS.gus2123 },
  { year: 2023, threshold: 6, plan: 165.537, planStatus: 'budget', executed: 184.824, executedGdp: 7.05, href: LINKS.gus2224 },
  // tabl. 2 podaje 210,6 mld zł, tabl. 3 — 210 650 mln zł; bierzemy kwotę z tabl. 2, żeby zaokrąglenie się zgadzało
  { year: 2024, threshold: 6.2, plan: 193.312, planStatus: 'budget', executed: 210.6, executedGdp: 6.85, href: LINKS.gus2224 },
  { year: 2025, threshold: 6.5, plan: 222.3, planStatus: 'derived', href: LINKS.kz171 },
  { year: 2026, threshold: 6.8, plan: 247.8, planStatus: 'budget', href: LINKS.druk1749 },
  { year: 2027, threshold: 7, plan: 274.1, planStatus: 'draft', href: LINKS.druk3150 },
];

export const publicHealth = (year: number): PublicHealthYear => {
  const row = PUBLIC_HEALTH.find((r) => r.year === year);
  if (!row) throw new Error(`Brak nakładów według art. 131c za ${year} r.`);
  return row;
};

/** ostatni rok z wykonaniem (GUS/MZ) */
export const LAST_EXECUTED = PUBLIC_HEALTH.filter((r) => r.executed !== undefined).at(-1)!;
/** ostatni rok serii: projekt ustawy budżetowej */
export const LAST_PLANNED = PUBLIC_HEALTH.at(-1)!;
/** wykonanie 2024 wobec PKB z tego samego roku, % (GUS/MZ, tabl. 2) — dla porównania z progiem liczonym od PKB sprzed dwóch lat */
export const EXECUTED_GDP_SAME_YEAR_2024 = 5.79;

/** o ile wykonanie przewyższało plan, mld zł: najmniej i najwięcej w latach z wykonaniem */
const overruns = PUBLIC_HEALTH.filter((r) => r.executed !== undefined).map((r) => r.executed! - r.plan);
export const OVERRUN = { min: Math.min(...overruns), max: Math.max(...overruns) };
