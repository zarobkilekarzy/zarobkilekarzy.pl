/**
 * Szpital (ZOZ) w Suchej Beskidzkiej: umowy na wycieczki pracowników, zobowiązania i zarobki lekarzy — dane infografiki
 * „Nad wodą wycieczki. Pod wodą dług.” (lib/infografiki/zestawy.ts → `sucha-beskidzka`). Szpital nie ma w serwisie osobnego
 * tekstu, więc źródła (SOURCES) stoją w podglądzie grafiki na /media/.
 *
 * Granice danych:
 * - wycieczki: wartość umów z biurami podróży razem z wpłatami uczestników, nie dopłata szpitala; zestawienie jest wstępne
 *   (autor: Konrad Krajewski, Nowa Nadzieja), jedna pozycja może się powtarzać — wtedy suma to ok. 3,49 mln zł, więc podajemy
 *   „ok. 3,5 mln”; 2027 = na razie jedna umowa;
 * - zapisać się mogą zatrudnieni na etacie; szpital nie podał, ilu wśród uczestników było lekarzy;
 * - zaległości i wycieczki to dwa osobne fakty: żadne źródło nie mówi, że jedno wynika z drugiego.
 */
import { monitoring } from '@/lib/monitoring';

/** stan danych na grafice */
export const AS_OF = '22.12.2026';

/** wartość umów na wycieczki w danym roku, zł */
export const TRIPS: { year: number; value: number }[] = [
  { year: 2021, value: 70500 },
  { year: 2022, value: 429750 },
  { year: 2023, value: 477500 },
  { year: 2024, value: 596070 },
  { year: 2025, value: 705250 },
  { year: 2026, value: 861750 },
  { year: 2027, value: 399750 },
];
export const TRIPS_TOTAL = TRIPS.reduce((sum, t) => sum + t.value, 0);

/** zobowiązania długo- i krótkoterminowe na 31.12, bez rezerw, zł — sprawozdania finansowe i raporty z BIP szpitala */
export const LIABILITIES: { year: number; value: number }[] = [
  { year: 2018, value: 25932199.17 },
  { year: 2019, value: 31697008.89 },
  { year: 2020, value: 38447053.18 },
  { year: 2021, value: 41657333.53 },
  { year: 2022, value: 40295941.29 },
  { year: 2023, value: 42635717.71 },
  { year: 2024, value: 41406191.32 },
  { year: 2025, value: 47719228.38 },
];

/** zobowiązania na koniec jednego roku */
export const suchaDebt = (year: number) => LIABILITIES.find((x) => x.year === year)!.value;
/** [najniższe, najwyższe] zobowiązania na koniec lat od–do */
export const suchaDebtRange = (from: number, to: number): [number, number] => {
  const values = LIABILITIES.filter((x) => x.year >= from && x.year <= to).map((x) => x.value);
  return [Math.min(...values), Math.max(...values)];
};

/** zobowiązania wymagalne (po terminie płatności), zł — pismo dyrekcji z 1.10.2026, za Medonetem */
export const OVERDUE = { dec2025: 3538473.1, jul2026: 8109330.67 };

/** dopłata funduszu socjalnego do czterech wyjazdów w 2026 r. i liczba zatrudnionych na etacie — według szpitala, w przybliżeniu */
export const SOCIAL_FUND_2026 = 450000;
export const EMPLOYEES = 600;

/** wynagrodzenia lekarzy za 2025 r. z odpowiedzi szpitala dla Sieci Obywatelskiej Watchdog Polska (te same co w monitoringu) */
const facility = monitoring.facilities.find((f) => f.id === 647);
if (!facility?.payroll) throw new Error('[sucha-beskidzka] brak wynagrodzeń szpitala (id 647) w danych monitoringu');
export const PAYROLL = facility.payroll;

/** źródła pod podglądem grafiki */
export const SOURCES: { label: string; labelEn: string; href: string }[] = [
  { label: 'BIP szpitala: sprawozdania finansowe', labelEn: 'Hospital’s public bulletin: financial statements', href: 'https://bip.malopolska.pl/zozsuchabeskidzka,m,323877,sprawozdania-finansowe.html' },
  { label: 'Watchdog Polska: zarobki lekarzy', labelEn: 'Watchdog Polska: doctors’ pay', href: facility.url },
  { label: 'beskidzka24.pl: zestawienie wycieczek', labelEn: 'beskidzka24.pl: list of trips', href: 'https://beskidzka24.pl/czy-szpital-w-suchej-beskidzkiej-zamowil-rejs-na-wyspy-kanaryjskie/' },
  { label: 'Super Express: umowy na wyjazdy', labelEn: 'Super Express: trip contracts', href: 'https://www.se.pl/krakow/kanary-norweskie-fiordy-i-all-inclusive-premium-oto-zamowienie-publiczne-jednego-ze-szpitali-aa-De4K-UCb5-yf17.html' },
  { label: 'Medonet: zaległości i najwyższa kwota', labelEn: 'Medonet: arrears and the highest amount', href: 'https://www.medonet.pl/zdrowie/wiadomosci/szpital-w-suchej-beskidzkiej-organizuje-rejsy-w-tle-milionowe-zaleglosci/jd5qlne' },
  { label: 'Radio Kraków: kto dopłaca i kto może jechać', labelEn: 'Radio Kraków: who pays and who can go', href: 'https://radiokrakow.pl/wiadomosci/sucha-beskidzka/wycieczki-dla-pracownikow-szpitala-w-suchej-beskidzkiej-sprawa-trafila-do-prokuratury/189254' },
  { label: 'WP: stanowisko szpitala i starosty', labelEn: 'WP: the hospital’s and the county head’s position', href: 'https://wiadomosci.wp.pl/lekarze-i-pielegniarki-na-luksusowych-rejsach-sprawdzilismy-kto-za-to-placi-7363985780779424a' },
];
