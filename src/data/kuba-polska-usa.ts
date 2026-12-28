/**
 * Polska, Kuba i USA obok siebie: liczby sześciu infografik „List z Hawany” (lib/infografiki/list.ts, zestaw
 * `kuba-ochrona-zdrowia`). Osobno od data/kraje.ts, bo Kuby nie ma w statystykach hubu krajów: definicje się różnią, a dane
 * o Kubie pochodzą głównie od jej ministerstwa zdrowia. Różnice i źródło stoją przy każdej mierze.
 */
export const CUBA_LINKS = {
  yearbook: { label: 'rocznik zdrowia Kuby 2025', href: 'https://files.sld.cu/dne/files/2026/10/AES-18-10-26.-Versi%C3%B3n-electr%C3%B3nica.pdf' },
  spending: { label: 'WHO, wydatki na zdrowie', href: 'https://ghoapi.azureedge.net/api/GHED_CHEGDP_SHA2011' },
  infants: { label: 'ONZ w bazie WHO, zgony niemowląt', href: 'https://ghoapi.azureedge.net/api/MDG_0000000001' },
  measles: { label: 'WHO i UNICEF, druga dawka szczepionki przeciw odrze', href: 'https://ghoapi.azureedge.net/api/MCV2' },
  access: { label: 'WHO, dostęp do podstawowych świadczeń', href: 'https://ghoapi.azureedge.net/api/UHC_INDEX_REPORTED' },
  hiv: { label: 'WHO, komunikat z 30.06.2015', href: 'https://www.who.int/news/item/30-06-2015-who-validates-elimination-of-mother-to-child-transmission-of-hiv-and-syphilis-in-cuba' },
  drugs: { label: 'Diario de Cuba, leki', href: 'https://diariodecuba.com/cuba/1788955189_68838.html' },
  eurostatDoctors: { label: 'Eurostat, lekarze', href: 'https://ec.europa.eu/eurostat/databrowser/view/hlth_rs_prs2/default/table?lang=en' },
  oecdDoctors: { label: 'OECD, lekarze', href: 'https://sdmx.oecd.org/public/rest/data/OECD.ELS.HD,DSD_HEALTH_EMP_REAC@DF_PHYS/all?startPeriod=2022&format=csvfilewithlabels' },
  oecdSpecialists: { label: 'OECD, lekarze według specjalizacji', href: 'https://sdmx.oecd.org/public/rest/data/OECD.ELS.HD,DSD_HEALTH_EMP_REAC@DF_PHYS_CAT,1.1/POL+USA..............?startPeriod=2019&dimensionAtObservation=AllDimensions&format=csvfilewithlabels' },
  oecdVisits: { label: 'OECD, wizyty lekarskie', href: 'https://sdmx.oecd.org/public/rest/data/OECD.ELS.HD,DSD_HEALTH_PROC@DF_CONSULT/POL+USA.................?startPeriod=2017&format=csvfile' },
  gusEmergency: { label: 'GUS, pomoc doraźna w 2025 r.', href: 'https://stat.gov.pl/obszary-tematyczne/zdrowie/zdrowie/pomoc-dorazna-i-ratownictwo-medyczne-w-2025-r-,14,10.html' },
  cdcEmergency: { label: 'CDC, wizyty na SOR', href: 'https://www.cdc.gov/nchs/products/databriefs/db503.htm' },
} as const;

/** wartość dla Polski, Kuby i USA; `year` — rok danych, gdy kraje mają różne */
export interface Trio { v: readonly [pl: number, cu: number, us: number]; year?: readonly [number, number, number] }

/** ludność Kuby na koniec 2025 r. (rocznik, tab. 1) */
const POPULATION = 9_591_301;

/** bieżące wydatki na zdrowie, % PKB, 2024 (WHO, GHED) */
export const SPENDING: Trio = { v: [7.8, 10.0, 17.2] };
/** zgony niemowląt na 1000 żywych urodzeń, 2024 (szacunek ONZ, UN IGME) */
export const INFANT_DEATHS: Trio = { v: [3.6, 6.8, 5.5] };
/** to samo dla Kuby w 2025 r. według jej ministerstwa (rocznik, tab. 23) */
export const INFANT_DEATHS_CUBA_2025 = 9.9;

/** wszyscy lekarze na Kubie, także w dydaktyce i kierownictwie oraz część na misjach (rocznik, tab. 102) */
export const CUBA_DOCTORS: readonly (readonly [year: number, doctors: number])[] = [
  [2015, 87982], [2016, 90161], [2017, 92084], [2018, 95487], [2019, 97202], [2020, 103835], [2021, 106131], [2022, 94066], [2023, 80763], [2024, 75364], [2025, 71635],
];
export const CUBA_DOCTORS_PEAK = 2021;
/** lekarze na 1000 mieszkańców: Polska i USA — pracujący z pacjentami (Eurostat, OECD), Kuba — wszyscy (rocznik, tab. 102) */
export const DOCTORS: Trio = { v: [3.862, 7.47, 2.71], year: [2024, 2025, 2022] };

/** % dzieci po drugiej dawce szczepionki przeciw odrze, 2025 (szacunek WHO i UNICEF) */
export const MEASLES: Trio = { v: [83, 99, 95] };
/** wskaźnik dostępu do podstawowych świadczeń (SDG 3.8.1), 0–100, 2023; mierzy zasięg, nie jakość */
export const ACCESS: Trio = { v: [82, 86, 88] };

/** wizyty lekarskie na mieszkańca: OECD (Polska z teleporadami, USA bez), Kuba bez pomocy doraźnej (rocznik, tab. 120) */
export const VISITS: Trio = { v: [8.8, 10.7, 3.6], year: [2024, 2025, 2023] };
/** lekarz rodzinny na Kubie, 2025 (rocznik, tab. 1, 104 i 124) */
export const FAMILY_DOCTOR = { peoplePerDoctor: POPULATION / 12_719, fieldVisits: 33_795_212, homeAdmissions: 750_356 };

/**
 * SOR i izby przyjęć na 1000 mieszkańców: GUS, „Pomoc doraźna i ratownictwo medyczne w 2025 r.” (osoby, którym udzielono
 * świadczeń, bez nocnej i świątecznej opieki), rocznik Kuby (dyżury w szpitalach: 43,6% z 10 804 716 wizyt; tab. 1, 120, 121),
 * CDC, NCHS Data Brief 503 (47 wizyt na 100 osób).
 */
export const EMERGENCY: Trio = { v: [177, Math.round((10_804_716 * 0.436) / (POPULATION / 1000)), 470], year: [2025, 2025, 2022] };
/** pomoc doraźna na Kubie: udział przychodni w %, wizyty w mln w 2025 i 2012 r., punkty intensywnej opieki poza szpitalami (tab. 115, 120–122) */
export const EMERGENCY_CUBA = { outsideHospitals: 56, visits: 10.8, visits2012: 21.3, intensiveUnits: 120 };

/** specjaliści bez medycyny rodzinnej na 1000 mieszkańców: OECD (DF_PHYS_CAT), Kuba — lekarze ze specjalizacją (rocznik, tab. 105), obliczenie własne */
export const SPECIALISTS: Trio = { v: [2.78, (47_947 - 23_982) / (POPULATION / 1000), 2.4], year: [2024, 2025, 2022] };
/** lekarze rodzinni na 1000 mieszkańców, te same źródła i lata */
export const FAMILY_DOCTORS: Trio = { v: [0.32, 23_982 / (POPULATION / 1000), 0.31], year: [2024, 2025, 2022] };
