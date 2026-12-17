// Adres pliku flagi kraju (src/components/ui/flags/<kod>.svg) — dla ikon w listach wyboru (ui/Select).
// Mała flaga trafia do HTML jako `data:`, większa jako osobny plik — inaczej niż ui/CountryFlag, które zawsze
// wkleja SVG: lista krajów powtarza każdą flagę w każdym polu wyboru na stronie.
const flags = import.meta.glob<string>('../components/ui/flags/*.svg', { query: '?url', import: 'default', eager: true });

/** `code` = kod ISO 3166-1 alfa-2 („de”, „PL”; Unia: „eu”) */
export function flagUrl(code: string): string {
  const url = flags[`../components/ui/flags/${code.toLowerCase()}.svg`];
  if (!url) throw new Error(`flagUrl: brak pliku src/components/ui/flags/${code.toLowerCase()}.svg`);
  return url;
}
