/**
 * Kolekcje treści. Artykuły i pojęcia słowniczka to jedno źródło prawdy
 * dla strony głównej, wyszukiwarki i podstron artykułów.
 */
import { defineCollection, reference, type SchemaContext } from 'astro:content';
import { glob, file } from 'astro/loaders';
import { z } from 'astro/zod';
import { CATEGORIES, DATA_FORMATS, TOPICS } from './types';
import { ogSchema } from './lib/og/schema';

/**
 * Wpis „Historii zmian” (article/Changelog): zmiana merytoryczna widoczna dla czytelnika — nowe dane,
 * zmiana opisywanej sprawy, nowa sekcja, poprawka błędu. Literówek, układu i kodu nie odnotowujemy.
 * Zapis tekstu: lib/inline (**b**, [a](href)).
 */
const changelogEntry = z.object({
  date: z.coerce.date(),
  text: z.string(),
  /** poprawka naszego błędu w opublikowanej treści — etykieta „Poprawka” przy wpisie. */
  correction: z.boolean().default(false),
});

const DAY = 24 * 60 * 60 * 1000;

const articles = defineCollection({
  // .md dla prostych tekstów, .mdx gdy artykuł osadza komponenty (wykresy, ramki)
  loader: glob({ base: './src/content/articles', pattern: '**/*.{md,mdx}' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      category: z.enum(CATEGORIES),
      /** data publikacji; brak = materiał stały */
      date: z.coerce.date().optional(),
      /**
       * wycofane: datę aktualizacji wyznacza najnowszy wpis `changelog` (transformacja niżej) — bez opisu zmiany
       * nie ma nowej daty, więc data nie może obiecać przeglądu, którego nie było
       */
      updated: z.never({ error: 'Pole `updated` jest wycofane: data aktualizacji to data najnowszego wpisu `changelog` — dopisz, co zmieniło się merytorycznie.' }).optional(),
      /** lead: jedno–dwa zdania pod tytułem, też opis w wynikach wyszukiwania i meta description */
      summary: z.string(),
      /** „W skrócie” — najważniejsze tezy artykułu */
      keyPoints: z.array(z.string()).optional(),
      /** wycofane: źródła to przypisy `[^id]` w treści — pole zostaje, żeby stary wzorzec nie przechodził po cichu */
      sources: z.never({ error: 'Pole `sources` jest wycofane: źródła zapisuj jako przypisy [^id] (README → „Nowa treść”).' }).optional(),
      /**
       * „Dlaczego to nasz temat” — stanowisko redakcji pod treścią (akapity).
       * Opcjonalne: tylko przy tematach, w których redakcja zajmuje stanowisko.
       */
      editorial: z.array(z.string()).min(1).optional(),
      /**
       * „Historia zmian” pod treścią (article/Changelog): każda zmiana merytoryczna po publikacji, jeden wpis na dzień.
       * Najnowszy wpis = data „Aktualizacja” w nagłówku, w JSON-LD (dateModified), w sitemapie i w RSS.
       */
      changelog: z.array(changelogEntry).min(1).optional(),
      /**
       * ręcznie wskazane powiązania na liście „Czytaj dalej” (najwyżej trzy): dwa pierwsze stoją na niej zawsze, trzecie —
       * gdy żaden tekst nie linkuje tutaj. Resztę miejsc dostają teksty, które linkują do tego artykułu (lib/content.ts → getRelated)
       */
      related: z.array(reference('articles')).max(3).optional(),
      /** tymczasowy adres dla materiałów bez treści — zob. lib/content.ts → articleHref */
      href: z.string().optional(),
      featured: z.boolean().default(false),
      cover: image().optional(),
      coverAlt: z.string().optional(),
      coverPosition: z.string().optional(),
      /** krótka etykieta na zdjęciu, np. „1 358 placówek” */
      badge: z.string().optional(),
      kicker: z.string().optional(),
      /**
       * dział na stronie-indeksie (/dane/, /mechanizmy/, /analizy/) — materiał pojawia się w jej spisie;
       * lista, gdy materiał należy do kilku stron (np. porównanie jest i w danych, i w analizach)
       */
      topic: z.union([z.enum(TOPICS), z.array(z.enum(TOPICS))]).optional(),
      /** forma zestawienia (etykieta w spisie): wykresy, tabela, wyszukiwarka… */
      format: z.enum(DATA_FORMATS).optional(),
      /** liczba na karcie w spisie, np. { value: '1 358', unit: 'placówek' } */
      stat: z.object({ value: z.string(), unit: z.string() }).optional(),
      /** kolejność w dziale (mniejsza = wyżej); bez niej — alfabetycznie, na końcu */
      order: z.number().optional(),
      /** obrazek OG: nadpisania presetu artykułu */
      og: ogSchema({ image }),
      /**
       * SEO. `seoTitle`: tytuł w wynikach wyszukiwania, gdy tytuł H1 jest
       * za długi (audyt ostrzega > 60 znaków z nazwą serwisu) albo nie zawiera frazy, której ludzie szukają.
       */
      seoTitle: z.string().optional(),
      /** meta description, gdy `summary` ma ponad 160 znaków; domyślnie `summary` */
      description: z.string().optional(),
      /** materiał z treścią, który nie ma trafić do wyszukiwarek (noindex, poza sitemapą) */
      noindex: z.boolean().default(false),
      /** `false` ukrywa czas czytania w nagłówku i na OG — gdy główna treść stoi w komponencie z danymi, którego licznik słów nie widzi */
      readingTime: z.boolean().default(true),
      /**
       * Tekst gościnny: podpis w nagłówku zamiast „Redakcja” i karta X pod treścią zamiast noty „Jak powstał ten tekst”.
       * `role` = etykieta podpisu („Autorka”, „Autor”); `name`, `bio`, `avatar` — tylko to, co jest w profilu X.
       */
      author: z
        .object({ name: z.string(), handle: z.string(), role: z.string(), bio: z.string().optional(), avatar: image().optional() })
        .optional(),
      /** schema.org/Dataset dla działu Dane — uzupełnienia domyślnych wartości (licencja, zasięg) */
      dataset: z
        .object({
          temporalCoverage: z.string().optional(),
          spatialCoverage: z.string().optional(),
          license: z.url().optional(),
        })
        .optional(),
    })
      .superRefine((data, ctx) => {
        const now = Date.now();
        for (const entry of data.changelog ?? []) {
          if (data.date && entry.date < data.date)
            ctx.addIssue({ code: 'custom', path: ['changelog'], message: `wpis z ${entry.date.toISOString().slice(0, 10)} jest starszy niż publikacja (\`date\`)` });
          if (entry.date.getTime() > now + DAY)
            ctx.addIssue({ code: 'custom', path: ['changelog'], message: `wpis z ${entry.date.toISOString().slice(0, 10)} ma datę z przyszłości` });
        }
      })
      // data aktualizacji = najnowszy wpis historii zmian; reszta serwisu czyta ją jak dawne pole `updated`
      .transform((data) => ({ ...data, updated: newest(data.changelog) })),
});

/** Data najnowszego wpisu historii zmian (wpisy mogą stać w dowolnej kolejności). */
function newest(entries?: { date: Date }[]): Date | undefined {
  if (!entries?.length) return undefined;
  return new Date(Math.max(...entries.map((e) => e.date.getTime())));
}

/** Odnośnik z pola URL: adres bezwzględny (źródło) albo ścieżka serwisu zakończona „/” (strona). */
const glossaryLink = z.object({ label: z.string(), href: z.string() });

/** Słownik pojęć (/slownik/, moduł na stronie głównej, wyszukiwarka). Opis pól: nagłówek glossary.yaml. */
const glossary = defineCollection({
  loader: file('src/content/glossary.yaml'),
  schema: z.object({
    term: z.string(),
    full: z.string(),
    def: z.string(),
    /** „Więcej”: artykuł z kolekcji (adres i tytuł z lib/content) albo strona spoza kolekcji */
    more: z
      .array(
        z.union([
          z.object({ ref: reference('articles'), anchor: z.string().optional(), label: z.string().optional() }).strict(),
          glossaryLink.extend({ href: z.string().regex(/^\/.*\/$/, 'adres strony serwisu: /sciezka/') }).strict(),
        ]),
      )
      .min(1),
    /** podstawa prawna albo źródło definicji */
    sources: z.array(glossaryLink.extend({ href: z.url() }).strict()).min(1),
    /** pozycja w module „Słowniczek” na stronie głównej; brak = hasło tylko na /slownik/ */
    home: z.number().int().positive().optional(),
    /** krótsza etykieta zakładki na stronie głównej (domyślnie `term`) */
    tab: z.string().optional(),
  }),
});

/**
 * Aktualności (/aktualnosci/): krótkie komunikaty o tym, co dzieje się w projekcie — zmiany na stronie,
 * wysłane pisma, nowe etapy działań. Materiały merytoryczne to artykuły; tu tylko informacja „co i kiedy”.
 */
const news = defineCollection({
  // zawsze .mdx: tylko w MDX link w treści dostaje ProseLink (zakreślenie i dymek), w .md wyszedłby zwykły <a>
  loader: glob({ base: './src/content/aktualnosci', pattern: '**/*.{md,mdx}' }),
  schema: ({ image }) => z.object({
    title: z.string(),
    /** dzień, którego dotyczy komunikat; lista idzie od najnowszego */
    date: z.coerce.date(),
    /** jedno–dwa zdania: lead pod tytułem, opis na liście, w RSS i w meta description */
    summary: z.string(),
    /** szkic: strona wpisu tylko w `astro dev` (noindex, ramka „Szkic”); w buildzie wpisu nie ma — np. przed wysłaniem pism */
    draft: z.boolean().default(false),
    /** materiały serwisu, których dotyczy komunikat — odnośniki pod treścią */
    links: z.array(z.object({ label: z.string(), href: z.string() })).optional(),
    /** wpis o tym samym na X — zwykły link pod treścią, bez osadzania (osadzenie ładuje skrypty i śledzenie X) */
    x: z.url().optional(),
    /** zdjęcie wpisu: nad treścią i na obrazku OG; pliki w src/assets/aktualnosci/ (bez metadanych — zob. README) */
    cover: image().optional(),
    coverAlt: z.string().optional(),
    /** podpis pod zdjęciem wpisu */
    coverCaption: z.string().optional(),
    /** miniatura na listach zamiast `cover`, gdy wpis sam pokazuje obraz w treści (np. okładkę w odtwarzaczu): nie stoi nad tekstem */
    thumb: image().optional(),
  }).refine((d) => !d.cover || d.coverAlt, { message: 'Zdjęcie wpisu (`cover`) wymaga opisu `coverAlt`.', path: ['coverAlt'] }),
});

/**
 * Tłumaczenia artykułów na angielski (/en/<dział>/<id>/). Id pliku = angielski slug adresu.
 * Dział, daty i powiązania wynikają z polskiego oryginału (`translation.of`); tu tylko tekst.
 * Stempel `translation.hash` porównuje build — po zmianie oryginału strona EN dostaje ramkę
 * „oryginał się zmienił” (src/i18n/translations.ts). Odświeżenie: `npm run i18n:stamp <plik>`.
 */
const articleTranslation = ({ image }: SchemaContext) => z.object({
  title: z.string(),
  summary: z.string(),
  keyPoints: z.array(z.string()).optional(),
  editorial: z.array(z.string()).min(1).optional(),
  /** „Change history” — tłumaczenie `changelog` oryginału (te same daty i poprawki, tekst po angielsku) */
  changelog: z.array(changelogEntry).min(1).optional(),
  seoTitle: z.string().optional(),
  description: z.string().optional(),
  /** obrazek OG: nadpisania jak w `articles` (tekst po angielsku); grafika bez tekstu z polskiego `og` przechodzi sama */
  og: ogSchema({ image }),
  translation: z.object({
    /** polski oryginał */
    of: reference('articles'),
    /** inne polskie pliki, z których korzysta tłumaczenie (np. moduł danych strony) — też wchodzą do skrótu */
    files: z.array(z.string()).default([]),
    /** skrót źródła z chwili tłumaczenia (integrations/i18n/source.mjs) */
    hash: z.string().regex(/^[0-9a-f]{12}$/),
    /** dzień tłumaczenia albo ostatniego sprawdzenia oryginału */
    date: z.coerce.date(),
  }),
  /** szkic albo tłumaczenie poza indeksem: noindex i bez hreflang (przełącznik języka działa) */
  noindex: z.boolean().default(false),
});

const articlesEn = defineCollection({
  loader: glob({ base: './src/content/en/articles', pattern: '**/*.{md,mdx}' }),
  schema: articleTranslation,
});

/** Pojedyncze artykuły po hiszpańsku (/es/guias/<id>/) — te same pola; szkielet strony jest po angielsku (src/i18n/locales.ts → langOf). */
const articlesEs = defineCollection({
  loader: glob({ base: './src/content/es/articles', pattern: '**/*.{md,mdx}' }),
  schema: articleTranslation,
});

/**
 * Tłumaczenia aktualności (/en/news/<id>/). Id pliku = angielski slug adresu. Data, zdjęcie i szkic
 * wynikają z polskiego wpisu (`translation.of`); tu tylko tekst. Stempel jak przy artykułach (src/i18n/news.ts).
 * Wpis EN powstaje razem z polskim; wpisy sprzed startu EN przetłumaczone wszystkie (decyzja usera 27.10.2026).
 */
const newsEn = defineCollection({
  // zawsze .mdx, jak polskie wpisy (ProseLink)
  loader: glob({ base: './src/content/en/news', pattern: '**/*.{md,mdx}' }),
  schema: z.object({
    title: z.string(),
    summary: z.string(),
    /** meta description, gdy `summary` ma ponad 160 znaków (krótsza wersja leadu; sam lead zostaje wiernym tłumaczeniem); domyślnie `summary` */
    description: z.string().optional(),
    links: z.array(z.object({ label: z.string(), href: z.string() })).optional(),
    x: z.url().optional(),
    /** opis i podpis zdjęcia z polskiego wpisu (`cover`) */
    coverAlt: z.string().optional(),
    coverCaption: z.string().optional(),
    translation: z.object({
      of: reference('news'),
      files: z.array(z.string()).default([]),
      hash: z.string().regex(/^[0-9a-f]{12}$/),
      date: z.coerce.date(),
    }),
    /** tłumaczenie poza indeksem (jak w articlesEn): noindex i bez hreflang; na liście zostaje */
    noindex: z.boolean().default(false),
  }),
});

export const collections = { articles, glossary, news, articlesEn, articlesEs, newsEn };
