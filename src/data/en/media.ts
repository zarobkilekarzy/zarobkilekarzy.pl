/**
 * /en/media/ — tłumaczenie /media/ (src/data/media.ts) w części, która ma wersję angielską: infografiki i zasady
 * wykorzystania. Filmy (z polskim lektorem), pliki CSV i logo zostają na polskiej stronie — link „(in Polish)”.
 * Zestawy i tematy bierze strona z polskiego modułu (`mediaPage.sets`, `mediaPage.topics`) i zostawia tylko te,
 * które mają wersję angielską w lib/infografiki/zestawy-en.ts; tu tylko tekst.
 */
export const mediaPageEn = {
  title: 'For the media',
  docTitle: 'For the media: infographics to download',
  /** <title> — docTitle jest za długi dla wyszukiwarki */
  seoTitle: 'Infographics to download',
  eyebrow: 'About',
  lead: 'Infographics in English for an article, a post or a presentation. The numbers come from the same data as the texts on the site, and the sources, the page address and a QR code to it are on every graphic.',
  description: 'Infographics on Polish healthcare and doctors’ pay in English: portrait and landscape, light and dark, with sources on each. Licence CC BY 4.0.',
  /** zdanie pod nagłówkiem; link „Terms of use” do #terms */
  license: 'You may publish and adapt them, also in commercial media. Credit the source: zarobkilekarzy.pl.',
  /** etykiety tematów filtra — klucze jak w `mediaPage.topics` */
  topics: {
    zarobki: 'Pay',
    kadry: 'Workforce and training',
    nfz: 'NFZ and hospitals',
    nadzor: 'Self-regulation and oversight',
  } as Record<string, string>,
};
