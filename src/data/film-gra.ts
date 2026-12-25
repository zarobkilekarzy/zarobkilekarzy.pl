import type { FilmClip } from '@/components/blocks/Film.astro';

/** Trailer gry „Następny, proszę” — tylko we wpisie w aktualnościach, bez strony filmu i karty na /media/ (nie ma go w `films` w data/film.ts). */
export const filmGra: FilmClip = {
  title: 'Następny, proszę — trailer gry',
  src: '/film/gra/nastepny-prosze.mp4',
  hls: '/film/gra/hls/nastepny-prosze.m3u8',
  poster: '/film/gra/nastepny-prosze.webp',
  download: 'zarobkilekarzy-nastepny-prosze.mp4',
  width: 1920,
  height: 1080,
  seconds: 44,
  size: '12 MB',
  transcript: [
    {
      text: 'Proszę oddychać. Proszę się nie ruszać. Serce jak dzwon. To się wytnie. To się przykręci. Proszę nie mrugać. Proszę liczyć do dziesięciu. Proszę czekać.',
      note: 'Głos wzywa kolejne numery, a między nimi widać fragmenty gry: osłuchiwanie, USG płodu, stent w tętnicy serca, usunięcie pęcherzyka, złamaną kość, przeszczep rogówki, znieczulenie, zdjęcie RTG, rezonans i nocny dyżur.',
      sources: [],
    },
    {
      text: 'Następny, proszę.',
      note: 'Na końcu adres gry: zarobkilekarzy.pl/nastepny-prosze. Muzyka: „Waltz of Treachery”, Kevin MacLeod, CC BY 4.0. Modele anatomiczne: BodyParts3D, © The Database Center for Life Science, CC BY 4.0.',
      sources: [
        { label: 'Kevin MacLeod, incompetech.com', href: 'https://incompetech.com/' },
        { label: 'BodyParts3D', href: 'https://lifesciencedb.jp/bp3d/' },
      ],
    },
  ],
};

/** Ten sam trailer z tekstem po angielsku (głos w filmie jest po polsku). */
export const filmGraEn: FilmClip = {
  ...filmGra,
  title: 'Next, please — game trailer (in Polish)',
  transcript: [
    {
      text: 'Breathe, please. Don’t move, please. A heart like a bell. We’ll cut that out. We’ll screw that in. Don’t blink, please. Count to ten, please. Please wait.',
      note: 'A voice calls one number after another, with scenes from the game in between: listening to the chest, an ultrasound scan of a foetus, a stent in a coronary artery, gallbladder removal, a broken bone, a cornea transplant, anaesthesia, an X-ray, an MRI scan and the night shift.',
      sources: [],
    },
    {
      text: 'Next, please.',
      note: 'The film ends with the address of the game: zarobkilekarzy.pl/nastepny-prosze. Music: “Waltz of Treachery”, Kevin MacLeod, CC BY 4.0. Anatomical models: BodyParts3D, © The Database Center for Life Science, CC BY 4.0.',
      sources: filmGra.transcript[1].sources,
    },
  ],
};
