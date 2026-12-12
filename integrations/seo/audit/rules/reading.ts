/**
 * Drogi do artykułów: z ilu innych artykułów czytelnik może przejść do tekstu — linkiem w treści albo z listy
 * „Czytaj dalej” (fakty `readingLinks`). Tekst, do którego prowadzi najwyżej jedno takie wejście, znajdzie tylko ktoś,
 * kto zna spis działu albo hub — sieroty w sensie reguły `links` (zero linków z całego serwisu) to osobna sprawa.
 * Naprawa: link w treści albo pozycja w `related` 2–3 starszych tekstów (README → „Nowa treść”).
 * Liczą się polskie artykuły w indeksie; wersja angielska nie ma list „Czytaj dalej”.
 */
import { contentPages, internalPath, type Finding, type Rule } from '../context';
import { isIndexable } from '../../facts';
import { withSlash } from '../../../../src/lib/seo/urls';

/** Najwięcej wejść z innych artykułów, przy którym tekst trafia do raportu. */
const MAX_WAYS = 1;

export const reading: Rule = (ctx) => {
  const articles = contentPages(ctx).filter((p) => p.article && isIndexable(p) && !p.path.startsWith('/en/'));
  const from = new Map(articles.map((p) => [p.path, new Set<string>()]));
  for (const source of articles)
    for (const href of source.readingLinks) {
      const path = internalPath(href, source.path, ctx.site);
      if (path === null) continue;
      const target = withSlash(path);
      if (target !== source.path) from.get(target)?.add(source.path);
    }

  const out: Finding[] = [];
  for (const [path, sources] of [...from].sort(([a], [b]) => a.localeCompare(b))) {
    if (sources.size > MAX_WAYS) continue;
    const via = sources.size ? `jedyne wejście: ${[...sources].join(', ')}` : 'bez wejścia z innych artykułów';
    out.push({
      rule: 'reading',
      level: 'warn',
      message: `do artykułu prowadzi najwyżej ${MAX_WAYS} wejście z innych tekstów (${via}) — dopisz go w treści albo w \`related\` starszych tekstów`,
      pages: [path],
    });
  }
  return out;
};
