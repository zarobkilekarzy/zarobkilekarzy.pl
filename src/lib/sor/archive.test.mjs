// Testy archiwum miesięcy SOR (lib/sor/archive) i odczytów w lib/sor/history — bez sieci i bez D1, na sztucznych
// uruchomieniach crona. Moduły TS ładuje Vite (zależność Astro), jak w buildzie.
// Uruchomienie z katalogu głównego repo:  node --test src/lib/sor/archive.test.mjs
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { createServer } from 'vite';

const root = process.cwd();
let vite;
/** świeże moduły: `load()` w history.ts trzyma wynik w pamięci modułu */
async function modules() {
  vite.moduleGraph.invalidateAll();
  return {
    h: await vite.ssrLoadModule('/src/lib/sor/history.ts'),
    a: await vite.ssrLoadModule('/src/lib/sor/archive.ts'),
    places: await vite.ssrLoadModule('/src/lib/sor/places.ts'),
  };
}

before(async () => {
  vite = await createServer({
    root,
    configFile: false,
    logLevel: 'error',
    server: { middlewareMode: true, hmr: false },
    resolve: { alias: { '@': join(root, 'src') } },
    define: { 'import.meta.env.SITE': JSON.stringify('https://zarobkilekarzy.test') },
    optimizeDeps: { noDiscovery: true, include: [] },
  });
});
after(() => vite.close());

const STEP = 10 * 60 * 1000;
/** Uruchomienia co 10 minut od `from` do `to` (ISO z przesunięciem), dla podanych numerów TOPSOR. */
function runs(keys, from, to) {
  const out = [];
  for (let at = Date.parse(from), i = 0; at < Date.parse(to); at += STEP, i++) {
    const sor = {};
    keys.forEach((key, k) => {
      const t = new Date(at).toISOString();
      if ((i + k) % 17 === 0) sor[key] = { t, blad: 'brak danych' };
      else if ((i + k) % 23 === 0) sor[key] = { t, blad: 'HTTP 503' };
      else {
        const n = (i * 7 + k * 3) % 11;
        sor[key] = {
          t,
          e: [[1, null], [0, null], [0, null], [1, null], [n, `${(n * 13) % 90} min`], [n % 3, n % 4 ? `${n * 20} min` : 'powyżej 4 godzin'], [1, n % 5 ? '30 min' : 'powyżej 6 godzin']],
        };
      }
    });
    out.push({ at, sor });
  }
  return out;
}

const clone = (x) => JSON.parse(JSON.stringify(x));

test('dopisanie dni do archiwum = archiwum liczone od zera; dzień niepełny i dzień ostatniego pomiaru poza archiwum', async () => {
  const { h, a, places } = await modules();
  const keys = [...places.sorByKey.keys()].slice(0, 3);
  // jeden ciągły zapis 25.10 (doba 25-godzinna) – 6.11
  const all = runs(keys, '2026-10-24T15:00:00+02:00', '2026-11-06T09:00:00+01:00');
  const cut = (from, to) => all.filter((r) => r.at >= Date.parse(from) && r.at < Date.parse(to));

  // pierwszy odczyt od południa 24.10 (24.10 niepełny), urywa się 1.11 rano — zamknięte 25–31.10
  const first = h.addRuns(h.newDays('2026-10-25'), cut('2026-10-24T12:00:00Z', '2026-11-01T08:00:00+01:00'));
  const prev = a.mergeArchive(null, first, h.closedDays(first));
  assert.deepEqual(prev.days, ['2026-10-25', '2026-10-26', '2026-10-27', '2026-10-28', '2026-10-29', '2026-10-30', '2026-10-31']);
  assert.ok(a.isArchive(clone(prev)));
  assert.equal(prev.months['2026-10'][keys[0]][1], 6 * 24 * 6 + 150, 'pomiary: 6 zwykłych dób i doba 25-godzinna');

  // drugi odczyt zachodzi na pierwszy (okno), zaczyna się 28.10 w środku dnia
  const second = h.addRuns(h.newDays('2026-10-29'), cut('2026-10-28T10:00:00Z', '2026-11-06T09:00:00+01:00'));
  const merged = a.mergeArchive(clone(prev), second, h.closedDays(second));
  assert.equal(merged.days.at(-1), '2026-11-05', '6.11 = dzień ostatniego pomiaru, jeszcze otwarty');

  const whole = h.addRuns(h.newDays('2026-10-25'), all);
  assert.deepEqual(merged, a.mergeArchive(null, whole, h.closedDays(whole)), 'dopisanie = liczenie od zera');
  assert.deepEqual(a.mergeArchive(clone(merged), second, h.closedDays(second)), merged, 'ponowne dopisanie niczego nie zmienia');

  // „najwięcej” = maksimum z dni, nie suma
  const row = a.archiveMonths(merged).find((m) => m.month === '2026-10' && m.key === keys[0]);
  let max = 0;
  for (const day of merged.days.filter((d) => d.startsWith('2026-10'))) max = Math.max(max, whole.perDay.get(day).get(keys[0]).waitMax);
  assert.equal(row.waitingMax, max);
  assert.equal(row.days, 7);
});

test('czasy ucięte przez portal: zapis w minutach (od połowy grudnia 2026) i dawny w godzinach', async () => {
  const { h, places } = await modules();
  const m = await vite.ssrLoadModule('/src/lib/sor/measure.ts');
  const { SOR_TEXT_PL, waitText } = await vite.ssrLoadModule('/src/lib/sor/text.ts');
  for (const [wait, minutes] of [['58 min', 58], ['powyżej 60 minut', 61], ['powyżej 240 minut', 241], ['powyżej 2 godzin', 121], ['poniżej 10 minut', null], ['natychmiast', null], ['-', null], [null, null],
    // spacje na brzegach nie zmieniają odczytu; zapis znajomy tylko na początku zostaje nieznany
    [' powyżej 60 minut', 61], ['\u00a058 min ', 58], ['60 min i więcej', null], ['powyżej 1 godziny', 61], ['powyżej 1 godziny 30 minut', null]])
    assert.equal(m.lowerMinutes(wait), minutes, String(wait));

  const queue = (yellow, green = [0, '-'], blue = [0, '-']) => [[0, '-'], [0, '-'], [0, '-'], [0, '-'], yellow, green, blue];
  assert.equal(m.measure(queue([3, '60 min'])).cls, 1, 'równo norma = w normie');
  assert.equal(m.measure(queue([3, 'powyżej 60 minut'])).cls, 2);
  assert.equal(m.measure(queue([3, 'powyżej 2 godzin'])).cls, 2);
  assert.equal(m.measure(queue([0, '-'])).cls, 0);
  const both = m.measure(queue([3, 'powyżej 60 minut'], [8, 'powyżej 120 minut'], [20, '15 min']));
  assert.equal(both.overCount, 11, 'suma osób z kategorii ponad normę');

  const en = { ...SOR_TEXT_PL, waits: { overMinutes: 'over {n} minutes', overHours: 'over {n} hours', underMinutes: 'under {n} minutes', now: 'immediately' } };
  assert.deepEqual(['powyżej 60 minut', 'powyżej 2 godzin', 'poniżej 10 minut', '58 min'].map((w) => waitText(w, en)), ['over 60 minutes', 'over 2 hours', 'under 10 minutes', '58 min']);
  assert.equal(waitText('powyżej 60 minut', SOR_TEXT_PL), 'powyżej 60 minut');

  // historia: każdy zapis to odczyt ponad normą i „powyżej…”
  const key = [...places.sorByKey.keys()][0];
  const at = Date.parse('2026-12-16T12:00:00+01:00');
  const waits = ['45 min', '90 min', 'powyżej 2 godzin', '\u00a0powyżej 60 minut'];
  const d = h.addRuns(h.newDays(), waits.map((wait, i) => ({ at: at + i * STEP, sor: { [key]: { t: '', e: queue([2, wait]) } } })));
  assert.deepEqual(d.perDay.get('2026-12-16').get(key).byColor, [[4, 3, 2], [0, 0, 0], [0, 0, 0]], '[odczyty, ponad normą, „powyżej…”]');
});

test('nieznane zapisy czasu: raport zależy od etapu, liczby w zapisie nie tworzą osobnych pozycji', async () => {
  await modules();
  const u = await vite.ssrLoadModule('/src/lib/sor/unread.ts');
  // zapisy z portalu (30.12.2026) i dawne ucięte
  const known = [[2, '20 min'], [1, '5 min'], [1, 'natychmiast'], [1, 'poniżej 10 minut'], [3, 'powyżej 60 minut'], [2, 'powyżej 4 godzin'], [0, '-']];
  const report = (...runs) => u.unreadReport(u.addUnread(u.newUnread(), runs));
  const clean = report({ sor: { a: { t: '', e: known, inne: [['Triaż ZRM', 1, '7 min'], ['Inny', 0, '-']] }, b: { t: '', blad: 'brak danych' }, c: { t: '', e: known.map(() => [null, null]) } } });
  assert.deepEqual(clean, { sprawdzone: 7, nieznane: [] });

  const odd = [[0, '-'], [0, '-'], [1, 'od razu'], [0, '-'], [3, '1 godz. 5 min'], [2, '2 godz. 10 min'], [1, 'poniżej 240 minut']];
  assert.deepEqual(report({ sor: { a: { t: '', e: odd } } }), {
    sprawdzone: 4,
    nieznane: [
      { wzor: 'od razu', przyklad: 'od razu', etapy: ['Najwyższy'], ile: 1 },
      { wzor: 'N godz. N min', przyklad: '1 godz. 5 min', etapy: ['Średni', 'Niski'], ile: 2 },
      { wzor: 'poniżej N minut', przyklad: 'poniżej 240 minut', etapy: ['Najniższy'], ile: 1 },
    ],
  });

  // zapis znajomy tylko na początku
  const yellow = (count, wait) => ({ sor: { a: { t: '', e: [[0, '-'], [0, '-'], [1, null], [1, null], [count, wait], [0, '-'], [0, null]] } } });
  assert.deepEqual(report(yellow(2, '60 min i więcej')).nieznane.map((x) => x.wzor), ['N min i więcej']);
  // brak czasu: tylko gdy ktoś czeka w kategorii, z której liczymy czas, i nie w pojedynczych odczytach
  const none = { sprawdzone: 1, nieznane: [{ wzor: 'brak czasu, choć ktoś czeka', przyklad: '-', etapy: ['Średni'], ile: 1 }] };
  assert.deepEqual(report(yellow(5, null)), none);
  assert.deepEqual(report(yellow(5, ' - ')), none);
  assert.deepEqual(report(yellow(0, null)), { sprawdzone: 0, nieznane: [] });
  assert.deepEqual(report(yellow(5, null), ...Array.from({ length: 99 }, () => yellow(5, '20 min'))), { sprawdzone: 100, nieznane: [] });
});

test('lista SOR porządkuje według wszystkich czekających ponad normę', async () => {
  await modules();
  const { adapt } = await vite.ssrLoadModule('/src/lib/sor/live.ts');
  const { ETAPY } = await vite.ssrLoadModule('/src/lib/sor/measure.ts');
  const t = '2026-12-30T12:00:00Z';
  const entry = (yellow, green, blue) => ({ t, w: 50, e: [[4, '5 min'], [0, '-'], [0, '-'], [0, '-'], yellow, green, blue] });
  const sor = {
    a: entry([31, 'powyżej 60 minut'], [9, '20 min'], [0, '-']),
    b: entry([19, 'powyżej 60 minut'], [18, 'powyżej 120 minut'], [3, 'powyżej 240 minut']),
    c: entry([40, '30 min'], [1, 'powyżej 120 minut'], [0, '-']),
    d: entry([40, '30 min'], [0, '-'], [0, '-']),
  };
  const keys = Object.keys(sor);
  const { top } = adapt({ zrodlo: '', aktualizacja: t, etapy: ETAPY, sor }, { keys, tips: keys.map((title) => ({ title, meta: 'Miasto · ulica' })) });
  assert.deepEqual(top.map((x) => [x.title, x.value, x.detail.replaceAll('\u00a0', ' ')]), [
    ['b', '40 osób', 'priorytet: średni 19, niski 18, najniższy 3'],
    ['a', '31 osób', 'priorytet: średni 31'],
    ['c', '1 osoba', 'priorytet: niski 1'],
  ]);
});

test('okres ze zmianą w portalu: CSV bez kolumny 7 dni, uwagi przy tabeli i wykresach', async () => {
  await modules();
  const { grid } = await vite.ssrLoadModule('/src/components/sor/grid.ts');
  const { historyLabels } = await vite.ssrLoadModule('/src/data/kolejki-sor.ts');
  const en = await vite.ssrLoadModule('/src/data/en/kolejki-sor.ts');
  const period = (from, to) => ({ rows: [], window: { from, to, days: 28 }, week: { from: to, to } });
  const week = (h) => grid.csv.columns(h).some((c) => c.label.includes('7 dni'));
  const mixed = period('2026-12-17', '2027-01-13'), after = period('2026-12-18', '2027-01-14');
  assert.deepEqual([week(mixed), week(after)], [false, true]);
  assert.match(historyLabels.table.lead(mixed), /nie należy porównywać/);
  assert.doesNotMatch(historyLabels.table.lead(after), /nie należy porównywać/);
  assert.match(en.historyLabels.table.text(mixed), /should not be compared/);
  assert.doesNotMatch(en.historyLabels.table.text(after), /should not be compared/);
});

test('raport o zapisach powstaje po udanym odczycie, a po nieudanym odczycie D1 nie', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'sor-raport-'));
  try {
    const raport = join(dir, 'raport.json');
    await load({ CI: 'true', SOR_HISTORIA: 'd1', SOR_RAPORT: raport }, {});
    assert.equal(existsSync(raport), false);

    const { places } = await modules();
    const e = [[0, '-'], [0, '-'], [0, '-'], [0, '-'], [2, 'ponad godzinę'], [0, '-'], [0, '-']];
    const h = gzipSync(JSON.stringify({ sor: { [[...places.sorByKey.keys()][0]]: { t: '', e } } })).toString('hex');
    const dane = join(dir, 'dane');
    mkdirSync(dane);
    writeFileSync(join(dane, '1.json'), JSON.stringify([{ results: [{ uruchomienie: 1798700000, h }] }]));
    await load({ SOR_HISTORIA: dane, SOR_RAPORT: raport }, {});
    const text = readFileSync(raport, 'utf8');
    assert.ok(!text.includes('\n'), 'jeden wiersz: tak przechodzi do GITHUB_OUTPUT');
    assert.deepEqual(JSON.parse(text), { sprawdzone: 1, nieznane: [{ wzor: 'ponad godzinę', przyklad: 'ponad godzinę', etapy: ['Średni'], ile: 1 }] });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('odczyt od dnia zaczyna się przed jego północą czasu polskiego (także przy zmianie czasu)', async () => {
  const { h } = await modules();
  for (const day of ['2026-10-25', '2027-03-28', '2027-01-01', '2027-07-15']) {
    const d = h.addRuns(h.newDays(), [{ at: h.readFrom(day) * 1000, sor: {} }]);
    const start = [...d.perDay.keys()][0];
    assert.ok(start < day, `${day}: odczyt zaczyna się ${start}`);
    assert.ok(Date.parse(day) - Date.parse(start) <= 86_400_000, `${day}: najwyżej dzień wcześniej`);
  }
});

test('isArchive odrzuca plik, który wywróciłby build', async () => {
  const { h, a, places } = await modules();
  const keys = [...places.sorByKey.keys()].slice(0, 2);
  const d = h.addRuns(h.newDays(), runs(keys, '2026-11-02T00:00:00+01:00', '2026-11-04T01:00:00+01:00'));
  const good = clone(a.mergeArchive(null, d, h.closedDays(d)));
  assert.ok(a.isArchive(good));
  const bad = {
    'places: null': { ...good, places: null },
    'months: null': { ...good, months: null },
    'dzień nie jest datą': { ...good, days: ['2026-11-02', 'jutro'] },
    'dni nie rosną': { ...good, days: [...good.days].reverse() },
    'powtórzony dzień': { ...good, days: [good.days[0], good.days[0]] },
    'puste dni': { ...good, days: [] },
    'inne liczniki': { ...good, counters: good.counters.slice(1) },
    'krótka tablica liczników': { ...good, months: { '2026-11': { [keys[0]]: [1, 2, 3] } } },
    'licznik nie jest liczbą': { ...good, months: { '2026-11': { [keys[0]]: good.months['2026-11'][keys[0]].map(() => 'x') } } },
    'zły klucz miesiąca': { ...good, months: { listopad: good.months['2026-11'] } },
    'miejsce bez nazwy': { ...good, places: { [keys[0]]: null } },
    'inna wersja': { ...good, version: 2 },
  };
  for (const [name, v] of Object.entries(bad)) assert.equal(a.isArchive(v), false, name);
  assert.equal(a.isArchive(null), false);
  assert.equal(a.isArchive([]), false);
});

test('miesiące kalendarza: długość i luki', async () => {
  const { a } = await modules();
  assert.equal(a.daysInMonth('2027-02'), 28);
  assert.equal(a.daysInMonth('2028-02'), 29);
  assert.equal(a.daysInMonth('2026-10'), 31);
  assert.deepEqual(a.monthsBetween('2026-11', '2026-12'), []);
  assert.deepEqual(a.monthsBetween('2026-11', '2027-03'), ['2026-12', '2027-01', '2027-02']);
});

/* ---------- które buildy czytają D1 (load) ---------- */

const HISTORY = { version: 1, asOf: '2026-12-12T00:00:00Z', rows: [], facts: { regions: [] }, window: { from: '2026-11-14', to: '2026-12-11', days: 28 } };

/**
 * `load()` z podmienionym fetch i katalogiem roboczym bez node_modules — wrangler się nie uruchomi, więc odczyt D1
 * kończy się błędem i ostrzeżeniem „[sor] D1 niedostępne”, po którym poznajemy próbę odczytu.
 */
async function load(env, files, rows) {
  const saved = { fetch: globalThis.fetch, warn: console.warn, info: console.info, cwd: process.cwd(), env: { ...process.env } };
  const dir = mkdtempSync(join(tmpdir(), 'sor-test-'));
  const logs = [];
  // atrapa wranglera: oddaje podane wiersze z przedziału czasu z zapytania
  if (rows) {
    const bin = join(dir, 'node_modules/wrangler/bin');
    mkdirSync(bin, { recursive: true });
    writeFileSync(join(bin, 'wrangler.js'), `const [from, to] = process.argv.at(-1).match(/\\d{9,}/g).map(Number);
      console.log(JSON.stringify([{ results: ${JSON.stringify(rows)}.filter((r) => r.uruchomienie >= from && r.uruchomienie < to) }]));`);
  }
  globalThis.fetch = async (url) => {
    const body = files[new URL(url).pathname];
    return body === undefined ? new Response('', { status: 404 }) : Response.json(body);
  };
  console.warn = console.info = (m) => logs.push(String(m));
  Object.assign(process.env, env);
  for (const [k, v] of Object.entries(env)) if (v === undefined) delete process.env[k];
  try {
    const { h } = await modules();
    process.chdir(dir);
    return { history: await h.sorHistory(), archive: await h.sorArchive(), d1: logs.some((m) => m.startsWith('[sor] D1')) };
  } finally {
    process.chdir(saved.cwd);
    rmSync(dir, { recursive: true, force: true });
    Object.assign(globalThis, { fetch: saved.fetch });
    Object.assign(console, { warn: saved.warn, info: saved.info });
    for (const k of Object.keys(process.env)) if (!(k in saved.env)) delete process.env[k];
    Object.assign(process.env, saved.env);
  }
}

test('build po pushu w CI nie zakłada archiwum z D1, gdy produkcja ma historię', async () => {
  const r = await load({ CI: 'true', SOR_HISTORIA: undefined }, { '/prawa-pacjenta/sor/dane.json': HISTORY });
  assert.equal(r.d1, false);
  assert.equal(r.archive, null);
  assert.deepEqual(r.history, HISTORY);
});

test('lokalny build nigdy nie czyta D1', async () => {
  const r = await load({ CI: undefined, SOR_HISTORIA: undefined }, {});
  assert.equal(r.d1, false);
  assert.equal(r.history, null);
});

test('nieudany odczyt nocny zostawia historię i archiwum z produkcji', async () => {
  const { h, a, places } = await modules();
  const keys = [...places.sorByKey.keys()].slice(0, 2);
  const d = h.addRuns(h.newDays(), runs(keys, '2026-11-02T00:00:00+01:00', '2026-11-04T01:00:00+01:00'));
  const archive = clone(a.mergeArchive(null, d, h.closedDays(d)));
  const r = await load({ CI: 'true', SOR_HISTORIA: 'd1' }, { '/prawa-pacjenta/sor/dane.json': HISTORY, '/prawa-pacjenta/sor/archiwum.json': archive });
  assert.equal(r.d1, true, 'próba odczytu');
  assert.deepEqual(r.history, HISTORY);
  assert.deepEqual(r.archive, archive);
});

test('po zmianie odczytu czasu archiwum liczy od nowa przebieg nocny, a build po pushu zostawia stare', async () => {
  const { places, a } = await modules();
  const key = [...places.sorByKey.keys()][0];
  const e = [[0, '-'], [0, '-'], [0, '-'], [0, '-'], [2, 'powyżej 60 minut'], [0, '-'], [0, '-']];
  const h = gzipSync(JSON.stringify({ sor: { [key]: { t: '', e } } })).toString('hex');
  const now = Math.floor(Date.now() / 1000);
  // co godzinę od czterech dób
  const rows = Array.from({ length: 96 }, (_, i) => ({ uruchomienie: now - (96 - i) * 3600, h }));
  const url = '/prawa-pacjenta/sor/archiwum.json';
  const yellow = (x) => Object.values(x.months).reduce((sum, m) => sum + (m[key]?.[6] ?? 0), 0);

  const fresh = clone((await load({ CI: 'true', SOR_HISTORIA: 'd1' }, {}, rows)).archive);
  assert.ok(a.isArchive(fresh) && a.isCurrent(fresh) && yellow(fresh) > 0);

  // te same dni policzone odczytem, który nie znał zapisu: bez odczytów i bez znaku
  const old = clone(fresh);
  delete old.reading;
  for (const m of Object.values(old.months)) m[key] = m[key].map((v, i) => (i < 6 ? v : 0));
  assert.ok(a.isArchive(old));
  const push = await load({ CI: 'true', SOR_HISTORIA: undefined }, { [url]: old, '/prawa-pacjenta/sor/dane.json': HISTORY }, rows);
  assert.deepEqual(push.archive, old, 'plik nie znika ze spisu do nocy');
  assert.deepEqual((await load({ CI: 'true', SOR_HISTORIA: 'd1' }, { [url]: old }, rows)).archive, fresh);

  // build, który nadrabia historię z D1, dopisuje dni, ale nie udaje, że stare są poprawione
  const short = clone(old);
  short.days = short.days.slice(0, -1);
  const patched = (await load({ CI: 'true', SOR_HISTORIA: undefined }, { [url]: short }, rows)).archive;
  assert.equal(patched.days.length, old.days.length);
  assert.equal(a.isCurrent(patched), false);

  // archiwum z obecnym odczytem nie jest liczone od nowa
  const kept = clone(fresh);
  for (const m of Object.values(kept.months)) m[key][6] += 1000;
  assert.deepEqual((await load({ CI: 'true', SOR_HISTORIA: 'd1' }, { [url]: kept }, rows)).archive, kept);
});
