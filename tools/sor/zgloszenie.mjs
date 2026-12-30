// Zgłaszanie nieznanych zapisów czasu z portalu SOR w GitHub Issues: node tools/sor/zgloszenie.mjs
// (zmienne RAPORT, GITHUB_TOKEN, GITHUB_REPOSITORY, GITHUB_RUN_ID). Raport liczy build: src/lib/sor/unread.ts.
//   - nieznany zapis: otwiera zgłoszenie; gdy jest otwarte, dopisuje komentarz tylko o zapisach, których w nim nie ma;
//   - ostatnia doba bez nieznanych zapisów: zamyka zgłoszenie.
// Zgłoszenie zamknięte ręcznie bez poprawki w kodzie wróci następnej nocy jako nowe.
import { fileURLToPath } from 'node:url';

export const TYTUL = 'SOR: portal podaje czas w nieznanym zapisie';
const AUTOR = 'github-actions[bot]';
const MAKS_ZAPISOW = 20;

// Tekst pochodzi z portalu: w jednym wierszu i bez grawisów, żeby w zgłoszeniu był tylko kodem, nie linkiem ani @wzmianką.
const kod = (s) => `\`${String(s).replace(/[`\s\p{Cc}]+/gu, ' ').trim().slice(0, 80)}\``;

const wiersz = (z) => `- ${kod(z.wzor)}, np. ${kod(z.przyklad)}: ${z.ile} × (${z.etapy.join(', ')})`;

export function tresc(nieznane, link) {
  return [
    'Portal pacjent.gov.pl podał w ostatniej dobie czasy oczekiwania w zapisie, którego kod nie rozumie. Takie odczyty są pomijane, więc mapa i statystyki mogą zaniżać liczbę SOR-ów ponad normę.',
    '',
    ...nieznane.map(wiersz),
    '',
    'Do poprawy: `READS` w `src/lib/sor/measure.ts` i `waitText` w `src/lib/sor/text.ts`. Dni z ostatniej doby są już w archiwum miesięcznym (plik CSV) bez tych odczytów; po zmianie `READS` najbliższy przebieg nocny policzy je od nowa. „Brak czasu” znaczy, że portal nie podał go albo podał w innym typie niż tekst (`workers/sor`). Zgłoszenie zamknie się samo po dobie bez nieznanych zapisów.',
    ...(link ? ['', `Przebieg: ${link}`] : []),
  ].join('\n');
}

export async function zglos(raport, { repo, token, runId, fetchFn = fetch }) {
  if (!raport.sprawdzone) return 'brak zapisów do sprawdzenia, zgłoszenia bez zmian';
  const api = async (sciezka, metoda = 'GET', dane) => {
    const odp = await fetchFn(`https://api.github.com/repos/${repo}${sciezka}`, {
      method: metoda,
      headers: { authorization: `Bearer ${token}`, accept: 'application/vnd.github+json', 'x-github-api-version': '2022-11-28', 'user-agent': 'kolejki-sor' },
      body: dane ? JSON.stringify(dane) : undefined,
      signal: AbortSignal.timeout(20_000),
    });
    if (!odp.ok) throw new Error(`GitHub ${metoda} ${sciezka}: HTTP ${odp.status}`);
    return odp.json();
  };
  const link = runId ? `https://github.com/${repo}/actions/runs/${runId}` : '';
  const otwarte = await api('/issues?state=open&per_page=100');
  // Repozytorium jest publiczne: cudze zgłoszenie o tym samym tytule się nie liczy.
  const i = otwarte.find((x) => x.title === TYTUL && x.user?.login === AUTOR && !x.pull_request);
  const nieznane = [...raport.nieznane].sort((a, b) => b.ile - a.ile).slice(0, MAKS_ZAPISOW);

  if (!nieznane.length) {
    if (!i) return 'wszystkie zapisy znane';
    await api(`/issues/${i.number}/comments`, 'POST', { body: `W ostatniej dobie wszystkie zapisy czasu były zrozumiałe (${raport.sprawdzone}).${link ? ` ${link}` : ''}` });
    await api(`/issues/${i.number}`, 'PATCH', { state: 'closed' });
    return `zamknięto #${i.number}`;
  }
  if (!i) {
    await api('/issues', 'POST', { title: TYTUL, body: tresc(nieznane, link) });
    return `nowe zgłoszenie, zapisów: ${nieznane.length}`;
  }
  const komentarze = await api(`/issues/${i.number}/comments?per_page=100`);
  const znane = [i, ...komentarze].map((x) => x.body ?? '').join('\n');
  const nowe = nieznane.filter((z) => !znane.includes(`- ${kod(z.wzor)}`));
  if (!nowe.length) return `bez zmian w #${i.number}`;
  await api(`/issues/${i.number}/comments`, 'POST', { body: tresc(nowe, link) });
  return `komentarz w #${i.number}, nowych zapisów: ${nowe.length}`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { RAPORT, GITHUB_TOKEN: token, GITHUB_REPOSITORY: repo, GITHUB_RUN_ID: runId } = process.env;
  console.log(await zglos(JSON.parse(RAPORT), { repo, token, runId }));
}
