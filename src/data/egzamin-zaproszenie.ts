/**
 * „Sprawdź się” w przewodniku o pracy z zagranicznym dyplomem (egzamin/ExamInvite): jedno pytanie LEK w języku strony
 * i wejście do całego testu. Test jest po polsku, więc strony EN i ES otwierają go w Tłumaczu Google.
 * Pytanie po polsku, klucz i statystyka pochodzą z bazy CEM; tu są tylko tłumaczenia pytania i napisy.
 */
import type { Lang } from '@/i18n/locales';

/** LEK jesień 2026, nr 3 — brak pytania w danych zatrzymuje build */
export const INVITE_QUESTION = '20262:3';

/** Adres, pod którym Tłumacz Google pokazuje stronę; integrations/seo/headers.ts wpuszcza go do skryptów i pytań testu */
export const TRANSLATE_ORIGIN = 'https://zarobkilekarzy-pl.translate.goog';
export const translated = (path: string, lang: Lang) => `${TRANSLATE_ORIGIN}${path}?_x_tr_sl=pl&_x_tr_tl=${lang}&_x_tr_hl=${lang}`;

export interface InviteTexts {
  label: string;
  title: string;
  /** tłumaczenie pytania; bez niego — tekst z bazy */
  question?: { text: string; answers: [string, string, string, string, string] };
  source: string;
  /** po wyborze odpowiedzi: litera klucza i odsetek zdających, którzy ją wybrali */
  verdict: (letter: string, share: string) => string;
  cta: string;
  note: (questions: string) => string;
}

export const INVITE: Record<Lang, InviteTexts> = {
  pl: {
    label: 'Sprawdź się · pytanie z LEK',
    title: 'Zdasz LEK? Zacznij od jednego pytania',
    source: 'LEK, jesień 2026, pytanie nr 3 (CEM)',
    verdict: (letter, share) => `Prawidłowa odpowiedź: **${letter}**. Na egzaminie wybrało ją ${share}% zdających.`,
    cta: 'Rozwiąż test',
    note: (n) => `${n} pytań z prawdziwych egzaminów LEK i LDEK, za darmo i bez konta.`,
  },
  en: {
    label: 'Test yourself · a LEK question',
    title: 'Would you pass the LEK? Start with one question',
    question: {
      text: 'In a patient treated to eradicate Helicobacter pylori, follow-up tests to check whether the treatment worked should be done after:',
      answers: ['1 week.', '2 weeks.', '4 weeks.', '8 weeks.', '10 weeks.'],
    },
    source: 'LEK, autumn 2026, question 3 (CEM), our translation',
    verdict: (letter, share) => `The correct answer is **${letter}**. In the exam, ${share}% of candidates chose it.`,
    cta: 'Take the test in English',
    note: (n) => `${n} questions from real LEK and LDEK exams (LDEK is the exam for dentists), free and without an account. The test opens in Google Translate: the translation is automatic and may contain errors.`,
  },
  es: {
    label: 'Ponte a prueba · una pregunta del LEK',
    title: '¿Aprobarías el LEK? Empieza con una pregunta',
    question: {
      text: 'En un paciente tratado para erradicar Helicobacter pylori, las pruebas de control para comprobar si el tratamiento fue eficaz deben hacerse después de:',
      answers: ['1 semana.', '2 semanas.', '4 semanas.', '8 semanas.', '10 semanas.'],
    },
    source: 'LEK, otoño de 2026, pregunta n.º 3 (CEM), traducción nuestra',
    verdict: (letter, share) => `La respuesta correcta es la **${letter}**. En el examen la eligió el ${share}% de los candidatos.`,
    cta: 'Hacer la prueba en español',
    note: (n) => `${n} preguntas de exámenes reales LEK y LDEK (el LDEK es el de los dentistas), gratis y sin cuenta. La prueba se abre en el Traductor de Google: la traducción es automática y puede tener errores.`,
  },
};
