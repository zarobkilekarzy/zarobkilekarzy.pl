/**
 * Huby: strony, które zbierają artykuły o jednym temacie (kraje, ustawy). Artykuł należący do hubu ma w okruszkach
 * hub zamiast działu, żeby dało się do niego wrócić jednym kliknięciem.
 * Hub nieopublikowany (szkic, noindex) pojawia się tylko w okruszkach artykułów, które same są szkicami —
 * opublikowany tekst nie może prowadzić do strony spoza indeksu.
 * Tłumaczenie (`en`) wraca do angielskiego hubu, jeśli taki jest (kraje: /en/countries/); hub „Ustawy” jest tylko po polsku.
 * `homeOf` daje linię „Więcej” pod „Czytaj dalej” (ArticleLayout): hub, a bez hubu dział tematyczny strony sekcji.
 */
import { COUNTRIES, KRAJE_PUBLISHED, TOPIC_TEXTS } from '@/data/kraje';
import { COUNTRIES_HUB_EN } from '@/data/en/kraje';
import { series } from '@/data/serie';
import { analysisTopics } from '@/data/analizy';
import { dataTopics } from '@/data/dane';
import { mechanismTopics } from '@/data/mechanizmy';
import { analysisTopics as analysisTopicsEn } from '@/data/en/analizy';
import { dataTopics as dataTopicsEn } from '@/data/en/dane';
import { mechanismTopics as mechanismTopicsEn } from '@/data/en/mechanizmy';
import { englishEntries, englishGroups } from '@/data/en/spis';
import { getTopicGroups, type Article } from '@/lib/content';
import { ANALYSIS_TOPICS, DATA_TOPICS, MECHANISM_TOPICS, type TopicId } from '@/types';

export interface Hub {
  label: string;
  href: string;
  published: boolean;
}

const idOf = (href: string) => href.split('/').filter(Boolean).at(-1)!;

const KRAJE: Hub = { label: 'Kraje', href: '/kraje/', published: KRAJE_PUBLISHED };
const countryIds = new Set([
  ...COUNTRIES.filter((c) => c.text?.kind === 'profil').map((c) => idOf(c.text!.href)),
  ...TOPIC_TEXTS.map((t) => idOf(t.href)),
]);

const seriesHubs = series
  .filter((s) => s.href)
  .map((s) => ({ hub: { label: s.href === '/ustawy/' ? 'Ustawy' : s.title, href: s.href!, published: true }, ids: new Set(s.items.flatMap((i) => [i.ref, ...(i.guide ? [i.guide.ref] : [])])) }));

/** Hub artykułu o danym id (id polskiego oryginału); `draft` = artykuł jest szkicem (noindex), `en` = strona tłumaczenia. */
export function hubOf(id: string, draft: boolean, en = false): Hub | undefined {
  if (en) return countryIds.has(id) && (KRAJE_PUBLISHED || draft) ? { ...COUNTRIES_HUB_EN, published: KRAJE_PUBLISHED } : undefined;
  const hub = countryIds.has(id) ? KRAJE : seriesHubs.find((s) => s.ids.has(id))?.hub;
  return hub && (hub.published || draft) ? hub : undefined;
}

/**
 * Spis działu bez tekstów hubu, do którego dział odsyła (`more`): „Polska na tle innych krajów” na /analizy/ i /en/analysis/
 * pokazuje tylko porównania wielu krajów, a opisy krajów zastępuje odsyłacz do /kraje/. Trzeci argument getTopicGroups.
 */
export const outsideHub = (article: Article, topic: TopicId) => !(topic === 'porownania' && KRAJE_PUBLISHED && countryIds.has(article.id));

/** Dom tekstu na linii „Więcej” pod „Czytaj dalej”: hub albo dział tematyczny strony sekcji (z liczbą tekstów z jej spisu). */
export interface Home {
  label: string;
  href: string;
  /** teksty w dziale, tak jak w spisie strony sekcji; hub bez liczby (jego strona to nie lista) */
  count?: number;
}

/** Działy tematyczne (`topic`) jednej strony sekcji, z kotwicą #<dział>; dom tekstu z liczbą jak w spisie tej strony. */
function topicPage<T extends TopicId>(topics: readonly T[], info: Record<T, { label: string }>, infoEn: Record<T, { label: string }>, path: string, pathEn: string) {
  const has = (topic: TopicId): topic is T => (topics as readonly TopicId[]).includes(topic);
  return async (topic: TopicId, en: boolean): Promise<Home | undefined> => {
    if (!has(topic)) return undefined;
    const groups = await getTopicGroups(topics, info, outsideHub);
    const group = en
      ? englishGroups(groups, infoEn, await englishEntries()).find((g) => g.topic === topic)
      : groups.find((g) => g.topic === topic);
    if (!group || group.articles.length < 2) return undefined;
    return { label: group.info.label, href: `${en ? pathEn : path}#${topic}`, count: group.articles.length };
  };
}

const TOPIC_PAGES = [
  topicPage(DATA_TOPICS, dataTopics, dataTopicsEn, '/dane/', '/en/data/'),
  topicPage(MECHANISM_TOPICS, mechanismTopics, mechanismTopicsEn, '/mechanizmy/', '/en/mechanisms/'),
  topicPage(ANALYSIS_TOPICS, analysisTopics, analysisTopicsEn, '/analizy/', '/en/analysis/'),
];

/**
 * Dom tekstu (id polskiego oryginału): hub, jak w okruszkach, a bez hubu pierwszy dział z `topic` na stronie
 * sekcji. Liczba tekstów pochodzi z tego samego spisu co strona sekcji (po angielsku tylko teksty z tłumaczeniem).
 * Dział, w którym poza tym tekstem nic nie ma, i tekst bez hubu i działu — brak linii.
 */
export async function homeOf(source: Article, draft: boolean, en = false): Promise<Home | undefined> {
  const hub = hubOf(source.id, draft, en);
  if (hub) return { label: hub.label, href: hub.href };
  const topic = [source.data.topic ?? []].flat()[0];
  if (!topic) return undefined;
  for (const page of TOPIC_PAGES) {
    const home = await page(topic, en);
    if (home) return home;
  }
  return undefined;
}
