/**
 * Mapy krajów jako maski siatki (lib/siatka) — do obrazków OG artykułów o innych krajach.
 * Granice: Natural Earth 1:50m (domena publiczna), rasteryzowane skryptem research/geo-natural-earth/maski.py
 * (poza repozytorium, razem z plikami GeoJSON):
 * pole należy do jednostki, która pokrywa największą jego część (min. 30–35% pola lądem).
 * Kanada w odwzorowaniu stożkowym Lamberta (równoleżniki 49° i 77°); litery = rola prowincji
 * w artykule o Kanadzie: q Quebec, a Ontario i Alberta, j Kolumbia Brytyjska i Nowy Brunszwik,
 * o pozostałe. Tajwan: wyspa główna z wysepkami u wybrzeży; Kinmen i Matsu (przy wybrzeżu Chin) poza kadrem.
 */
export const KANADA = [
  '..................oo................',
  '.................ooo................',
  '................oooo................',
  '...............ooooo................',
  '............oo..ooo.................',
  '............ooooooo.................',
  '.....o....oo...oooo.................',
  '....oooo..oooo.ooooo................',
  '...ooooooo.ooo.ooooooo..............',
  '..oooooooooooo.oooooooo.............',
  '.oooooooooooooooo.ooooooo...........',
  '.ooooooooooooooooooo.ooooo..........',
  '.joooooooooooooooooo..ooo...........',
  '..jjoooooooooooooooo.ooooo..........',
  '..jjjoooooooooooooooo...oo..........',
  '..jjjjjoooooooooo....qqqq.q.........',
  'jjjjjjaaaaooooooo.....qqq.qo........',
  'jjjjjjaaaaoooooo......qqqqqqoo......',
  '.jjjjjaaaaoooooo......qqqqqqqoooo...',
  '.jjjjaaaaaooooooo......qqqqqooooo...',
  'jjjjjaaaaoooooooooa...qqqqqqoqqqooo.',
  '.jjjjjaaaooooooooaaaa.qqqqqqqqq.oooo',
  '..jjjjaaaoooooooaaaaaa.qqqqqq.q..o..',
  '.....jaaoooooooaaaaaaaaqqqqqqqq.....',
  '.......aoooooooaaaaaaaaqqqqqqjjoo...',
  '...........ooooaaaaaaaaqqqqq.jjo....',
  '.................aaaaaaqqqqq..oo....',
  '.....................aaaaaq.........',
  '......................aaaa..........',
  '......................aa............',
  '......................a.............',
  '....................................',
] as const;
