/**
 * Zapisy czasu, których kod nie rozumie. W połowie grudnia 2026 r. portal zmienił „powyżej 2 godzin” na „powyżej
 * 60 minut”; odczyt pomijał nowy zapis bez błędu i przez dwa tygodnie mapa pokazywała 0 SOR-ów ponad normę.
 * Dlatego odczyt D1 (lib/sor/history) sprawdza zapisy z ostatniej doby, a przebieg nocny zgłasza nieznane
 * w GitHub Issues (tools/sor/zgloszenie.mjs).
 *
 * W etapach, z których liczymy czas (żółty, zielony, niebieski), zrozumiały jest tylko zapis dający liczbę minut:
 * „poniżej 60 minut” też trzeba zgłosić, bo taki odczyt wypadłby ze statystyk. W pozostałych dochodzą teksty normy
 * („natychmiast”, „poniżej 10 minut”). „-” znaczy, że portal nie podał czasu.
 */
import { lowerMinutes, STAGES, type Entry } from './measure';

/** Raport dla tools/sor/zgloszenie.mjs; bez nazw szpitali, bo zgłoszenia są publiczne. */
export interface UnreadReport {
  /** ile zapisów czasu sprawdzono */
  sprawdzone: number;
  /** wzór = zapis z liczbami zamienionymi na N, żeby „1 godz. 5 min” i „2 godz. 10 min” były jedną pozycją */
  nieznane: { wzor: string; przyklad: string; etapy: string[]; ile: number }[];
}

const NORM_TEXT = /^(natychmiast|poniżej\s+\d+\s+minut)$/;
const timed = (stage: number) => (STAGES[stage]?.norm ?? 0) > 10;

/** Czy zapis czasu w etapie jest zrozumiały; `stage` −1 = etap spoza listy. */
export const readable = (stage: number, wait: string) => lowerMinutes(wait) != null || (!timed(stage) && NORM_TEXT.test(wait));

export const newUnread = (): UnreadReport => ({ sprawdzone: 0, nieznane: [] });

/** Dopisuje do raportu zapisy z uruchomień crona. */
export function addUnread(to: UnreadReport, runs: Iterable<{ sor: Record<string, Entry> }>) {
  const check = (stage: number, label: string, wait: string | null) => {
    const text = wait?.trim();
    if (!text || text === '-') return;
    to.sprawdzone++;
    if (readable(stage, text)) return;
    const wzor = text.replace(/\d+/g, 'N');
    let hit = to.nieznane.find((x) => x.wzor === wzor);
    if (!hit) to.nieznane.push((hit = { wzor, przyklad: text, etapy: [], ile: 0 }));
    hit.ile++;
    if (!hit.etapy.includes(label)) hit.etapy.push(label);
  };
  for (const { sor } of runs)
    for (const entry of Object.values(sor)) {
      entry.e?.forEach(([, wait], i) => check(i, STAGES[i]?.label ?? '?', wait));
      entry.inne?.forEach(([, , wait]) => check(-1, 'etap spoza listy', wait));
    }
  return to;
}
