/**
 * Zapisy czasu, których kod nie rozumie. W połowie grudnia 2026 r. portal zmienił „powyżej 2 godzin” na „powyżej
 * 60 minut”; odczyt pomijał nowy zapis bez błędu i przez dwa tygodnie mapa pokazywała 0 SOR-ów ponad normę.
 * Dlatego odczyt D1 (lib/sor/history) sprawdza zapisy z ostatniej doby, a przebieg nocny zgłasza nieznane
 * w GitHub Issues (tools/sor/zgloszenie.mjs).
 *
 * W etapach, z których liczymy czas (żółty, zielony, niebieski), zrozumiały jest tylko zapis dający liczbę minut:
 * „poniżej 60 minut” też trzeba zgłosić, bo taki odczyt wypadłby ze statystyk. W pozostałych dochodzą teksty normy
 * („natychmiast”, „poniżej 10 minut”).
 *
 * „-” albo pusty zapis znaczy, że portal nie podał czasu. W etapach, z których liczymy czas, to normalne tylko
 * wtedy, gdy nikt nie czeka (w migawkach z 17.10 i 30.12.2026 ani jednego innego przypadku na ok. 400). Worker zapisuje
 * jako brak także czas, który nie jest tekstem. Pojedyncze braki to sprawa szpitala, ale od MISSING_SHARE
 * trafiają do raportu jak nieznany zapis.
 */
import { lowerMinutes, STAGES, type Entry } from './measure';

/** Raport dla tools/sor/zgloszenie.mjs; bez nazw szpitali, bo zgłoszenia są publiczne. */
export interface UnreadReport {
  /** ile zapisów czasu sprawdzono */
  sprawdzone: number;
  /** wzór = zapis z liczbami zamienionymi na N, żeby „1 godz. 5 min” i „2 godz. 10 min” były jedną pozycją */
  nieznane: Unknown[];
}
interface Unknown {
  wzor: string;
  przyklad: string;
  etapy: string[];
  ile: number;
}

/** Zbierane z porcji uruchomień; raport robi z tego `unreadReport`. */
export interface Unread extends UnreadReport {
  /** odczyty z etapów, z których liczymy czas, gdy ktoś czeka: wszystkie i te bez czasu */
  czeka: number;
  brak: Unknown;
}

const NORM_TEXT = /^(natychmiast|poniżej\s+\d+\s+minut)$/;
/** Od tej części odczytów brak czasu przestaje być sprawą pojedynczych SOR (jeden z 244 to ok. 0,5%). */
const MISSING_SHARE = 0.01;
const timed = (stage: number) => (STAGES[stage]?.norm ?? 0) > 10;

/** Czy zapis czasu w etapie jest zrozumiały; `stage` −1 = etap spoza listy. */
export const readable = (stage: number, wait: string) => lowerMinutes(wait) != null || (!timed(stage) && NORM_TEXT.test(wait));

export const newUnread = (): Unread => ({ sprawdzone: 0, nieznane: [], czeka: 0, brak: { wzor: 'brak czasu, choć ktoś czeka', przyklad: '-', etapy: [], ile: 0 } });

export const unreadReport = ({ sprawdzone, nieznane, czeka, brak }: Unread): UnreadReport => ({
  sprawdzone,
  nieznane: brak.ile > czeka * MISSING_SHARE ? [...nieznane, brak] : nieznane,
});

/** Dopisuje do raportu zapisy z uruchomień crona. */
export function addUnread(to: Unread, runs: Iterable<{ sor: Record<string, Entry> }>) {
  const note = (hit: Unknown, label: string) => {
    hit.ile++;
    if (!hit.etapy.includes(label)) hit.etapy.push(label);
  };
  const check = (stage: number, label: string, count: number | null, wait: string | null) => {
    const text = wait?.trim();
    const none = !text || text === '-';
    const needed = timed(stage) && !!count;
    if (needed) to.czeka++;
    if (none && !needed) return;
    to.sprawdzone++;
    if (none) return note(to.brak, label);
    if (readable(stage, text)) return;
    const wzor = text.replace(/\d+/g, 'N');
    let hit = to.nieznane.find((x) => x.wzor === wzor);
    if (!hit) to.nieznane.push((hit = { wzor, przyklad: text, etapy: [], ile: 0 }));
    note(hit, label);
  };
  for (const { sor } of runs)
    for (const entry of Object.values(sor)) {
      entry.e?.forEach(([count, wait], i) => check(i, STAGES[i]?.label ?? '?', count, wait));
      entry.inne?.forEach(([, count, wait]) => check(-1, 'etap spoza listy', count, wait));
    }
  return to;
}
