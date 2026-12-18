/**
 * /sklep/ — grafiki do samodzielnego druku. Od 18.12.2026 bez sklepu na CupSell (rezygnacja); adres strony został.
 * Pliki: src/data/sklep-grafiki.ts (generowany), źródła grafik: repo ../zarobkilekarzy-sklep.
 */
import type { ShopDesign } from '@/types';

export const shopPage = {
  title: 'Grafiki do druku',
  seoTitle: 'Grafiki do druku z hasłami serwisu',
  description: 'Grafiki z hasłami zarobkilekarzy.pl do samodzielnego druku na koszulce, kubku, torbie, body i podkładce. Pliki PNG na licencji CC BY 4.0.',
  lead: 'Serwis nie prowadzi już sklepu z gadżetami. Grafiki z hasłami nadal możesz pobrać i wydrukować sam.',
  catalog: {
    title: 'Grafiki do pobrania',
    lead: 'Pobierz plik i wydrukuj go w dowolnej drukarni: na koszulce, kubku, torbie albo na czym chcesz.',
  },
  print: {
    title: 'Jak wydrukować samodzielnie',
    items: [
      'Pliki PNG mają przezroczyste tło i 300 DPI przy pełnej wielkości nadruku: ok. 30 cm szerokości na koszulce, torbie i body. Kubek ma nadruk ok. 7 cm wysokości, w jeszcze wyższej rozdzielczości.',
      'Wersja „na jasne” ma ciemny napis i pasuje do białych i jasnych materiałów. Wersja „na ciemne” ma jasny napis: do czarnych i granatowych.',
      'Podkładka to pełny nadruk na całą powierzchnię, 25 × 19 cm, bez przezroczystości.',
      'W drukarni powiedz, na czym chcesz drukować. Koszulki i torby zwykle drukuje się techniką DTG albo sitodrukiem, kubki i podkładki sublimacją.',
    ],
    license: 'Grafiki są na licencji [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), jak cała strona. Możesz je drukować na własny użytek, dla znajomych i na sprzedaż. Podaj źródło: zarobkilekarzy.pl (na większości grafik adres już jest), a jeśli coś zmieniasz, zaznacz to.',
  },
};

export const shopDesigns: ShopDesign[] = [
  {
    key: 'koszulka-przed-wizyta',
    title: 'Przed wizytą skonsultuj się z księgowym',
    product: 'Koszulka',
    note: 'Nadruk ok. 30 cm szerokości. W pliku jest przezroczysty margines na wiszący przecinek i kropkę: środek pliku to środek napisu.',
  },
  {
    key: 'kubek-doba-40-godzin',
    title: 'Moja doba ma 40 godzin. Mam na to faktury',
    product: 'Kubek',
    note: 'Nadruk ok. 7 cm wysokości, z przodu kubka. Nie zmniejszaj: najmniejsze cyfry tarczy mają ok. 2 mm.',
  },
  {
    key: 'torba-termin-na-nfz',
    title: 'Na NFZ termin w 2035 r. Prywatnie po 16:00',
    product: 'Torba',
    note: 'Tablica z poczekalni. Najlepiej wygląda na czarnej torbie: wtedy tablicą jest sama tkanina.',
  },
  {
    key: 'body-w-kolejce',
    title: 'W kolejce do specjalisty od urodzenia',
    product: 'Body niemowlęce',
    note: 'Nadruk ok. 12 cm szerokości na body.',
  },
  {
    key: 'podkladka-dyzurcha',
    title: 'Udowodnij, że jesteś lekarzem',
    product: 'Podkładka pod mysz',
    note: 'Pełny nadruk 25 × 19 cm. Wersja pionowa to ten sam obraz obrócony o 90°, dla drukarni, które przyjmują podkładkę w pionie.',
  },
];
