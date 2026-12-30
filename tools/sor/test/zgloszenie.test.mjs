// Testy zgłoszeń o nieznanych zapisach czasu — bez sieci, na atrapie GitHuba:  node --test tools/sor/test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TYTUL, tresc, zglos } from '../zgloszenie.mjs';

const zapis = (wzor, ile = 5) => ({ wzor, przyklad: wzor.replaceAll('N', '60'), etapy: ['Średni'], ile });
const otwarte = (pola = {}) => ({ number: 7, title: TYTUL, user: { login: 'github-actions[bot]' }, body: tresc([zapis('ponad N minut')]), ...pola });

function atrapa(issues = [], komentarze = []) {
  const zmiany = [];
  const fetchFn = async (url, o) => {
    const sciezka = url.replace('https://api.github.com/repos/o/r', '');
    if (o.method !== 'GET') zmiany.push([o.method, sciezka, JSON.parse(o.body)]);
    return { ok: true, status: 200, json: async () => (o.method !== 'GET' ? {} : sciezka.includes('/comments') ? komentarze : issues) };
  };
  return { zmiany, zglos: (nieznane, sprawdzone = 100) => zglos({ sprawdzone, nieznane }, { repo: 'o/r', token: 't', runId: '1', fetchFn }) };
}

test('nieznany zapis otwiera zgłoszenie', async () => {
  const a = atrapa();
  await a.zglos([zapis('ponad N minut')]);
  assert.deepEqual(a.zmiany.map(([m, s, d]) => [m, s, d.title]), [['POST', '/issues', TYTUL]]);
  assert.match(a.zmiany[0][2].body, /`ponad N minut`, np\. `ponad 60 minut`: 5 × \(Średni\)/);
  assert.match(a.zmiany[0][2].body, /actions\/runs\/1/);
});

test('kolejna noc z tym samym zapisem nic nie dopisuje, nowy zapis dostaje komentarz', async () => {
  const a = atrapa([otwarte()]);
  await a.zglos([zapis('ponad N minut')]);
  assert.deepEqual(a.zmiany, []);
  await a.zglos([zapis('ponad N minut'), zapis('ok. N minut')]);
  assert.deepEqual(a.zmiany.map(([m, s]) => [m, s]), [['POST', '/issues/7/comments']]);
  assert.ok(!a.zmiany[0][2].body.includes('ponad N'), 'tylko nowy zapis');

  const b = atrapa([otwarte()], [{ body: a.zmiany[0][2].body }]);
  await b.zglos([zapis('ok. N minut')]);
  assert.deepEqual(b.zmiany, [], 'zapis z komentarza też jest już zgłoszony');
});

test('doba bez nieznanych zapisów zamyka zgłoszenie, a bez pomiarów nic nie zmienia', async () => {
  const a = atrapa([otwarte()]);
  await a.zglos([], 0);
  assert.deepEqual(a.zmiany, [], 'przerwa w źródle to nie dowód, że zapisy są dobre');
  await a.zglos([]);
  assert.deepEqual(a.zmiany.map(([m, s, d]) => [m, s, d.state]), [['POST', '/issues/7/comments', undefined], ['PATCH', '/issues/7', 'closed']]);
  const b = atrapa();
  await b.zglos([]);
  assert.deepEqual(b.zmiany, []);
});

test('cudze zgłoszenie o tym samym tytule się nie liczy', async () => {
  const a = atrapa([otwarte({ user: { login: 'ktos' } })]);
  await a.zglos([]);
  assert.deepEqual(a.zmiany, []);
  await a.zglos([zapis('ponad N minut')]);
  assert.equal(a.zmiany[0][1], '/issues');
});

test('tekst z portalu zostaje kodem: bez nowych wierszy, grawisów i długich wstawek', () => {
  const body = tresc([{ wzor: '`@ktos\n## Nagłówek', przyklad: 'x'.repeat(500), etapy: ['Niski'], ile: 1 }]);
  assert.match(body, /^- `@ktos ## Nagłówek`, np\. `x{80}`: 1 × \(Niski\)$/m);
});

test('błąd GitHuba kończy przebieg błędem', async () => {
  await assert.rejects(zglos({ sprawdzone: 1, nieznane: [zapis('N h')] }, { repo: 'o/r', token: 't', fetchFn: async () => ({ ok: false, status: 403 }) }), /HTTP 403/);
});
