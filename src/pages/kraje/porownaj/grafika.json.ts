/**
 * /kraje/porownaj/grafika.json — dane do grafiki z porównywarki (lib/infografiki/porownanie.ts). Kraje z listy porównywarki
 * (nazwa jak w nagłówku kolumny, adres flagi) i wiersze, które da się wybrać na grafikę: liczby i zasady, bez opisów
 * „Model w jednym zdaniu” i „Co jest jawne”. Tekst komórek jak w tabeli (src/pages/kraje/porownaj.astro), liczba bez roku —
 * rok stoi w podpisie wiersza. Skrypt strony pobiera plik dopiero po kliknięciu „Zrób grafikę”.
 */
import type { APIRoute } from 'astro';
import { METRICS, formatMetric, metricValue } from '@/data/kraje';
import { COMPARE_COUNTRIES, COMPARE_GROUPS, COMPARE_POINTS, RULES, compareMetricLabel, compareName, metricGap, pointId, ruleCell, ruleGap } from '@/data/kraje-zasady';
import { site } from '@/data/navigation';
import { flagUrl } from '@/lib/flags';
import type { CompareData, CompareDataCell } from '@/lib/infografiki/porownanie';

// źródło liczby w stopce grafiki: nazwa instytucji bez nazwy tabeli i raportu („Eurostat, hlth_sha11_hf” → „Eurostat”)
const shortSource = (label: string) => label.split(',')[0].replace(/ (Health Statistics|Health Service Report|Health Report).*$/, '');

export const GET: APIRoute = () => {
  const data: CompareData = {
    date: new Intl.DateTimeFormat('pl-PL', { timeZone: 'Europe/Warsaw', day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date()),
    handle: site.twitter,
    points: COMPARE_POINTS,
    countries: Object.fromEntries(COMPARE_COUNTRIES.map((c) => [c.code, { name: compareName(c), flag: flagUrl(c.flag) }])),
    rows: COMPARE_GROUPS.flatMap((g) =>
      g.rows.flatMap((row): CompareData['rows'] => {
        if (row.kind === 'metric') {
          const meta = METRICS[row.key];
          const cells = Object.fromEntries(COMPARE_COUNTRIES.map((c): [string, CompareDataCell] => {
            const v = metricValue(c.code, row.key);
            return [c.code, v ? { t: formatMetric(c.code, row.key, false), v: v.value, ...(v.year ? { y: v.year } : {}) } : { t: metricGap(c.code, row.key)?.label ?? 'brak danych', gap: true }];
          }));
          return [{ key: row.key, id: pointId(row.key), label: compareMetricLabel(row.key).replace(/% /g, '%\u00a0'), numeric: true, src: shortSource(meta.source.label), ...(meta.year ? { year: meta.year } : {}), cells }];
        }
        if (row.kind === 'rule') {
          const cells = Object.fromEntries(COMPARE_COUNTRIES.map((c): [string, CompareDataCell] => {
            const cell = ruleCell(c.code, row.key);
            return [c.code, cell ? { t: cell.value } : { t: ruleGap(c.code), gap: true }];
          }));
          return [{ key: row.key, id: pointId(row.key), label: RULES[row.key].label, numeric: false, cells }];
        }
        return [];
      }),
    ),
  };
  return new Response(JSON.stringify(data), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
};
