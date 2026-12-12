/**
 * Strona /analizy/: opisy działów. Same analizy to wpisy kolekcji `articles` z polem `topic`
 * — spis buduje lib/content.ts → getTopicGroups(ANALYSIS_TOPICS, analysisTopics, outsideHub): opisy krajów są na /kraje/.
 */
import type { ANALYSIS_TOPICS, TopicInfo } from '@/types';
import { KRAJE_PUBLISHED } from '@/data/kraje';

export const analizyPage = {
  title: 'Analizy',
  eyebrow: 'Pogłębione tematy',
  lead: 'Dłuższe analizy, które wychodzą poza pojedynczą liczbę: porównania międzynarodowe, przepisy, mechanika niedoboru lekarzy i kształcenia. Każda teza z linkiem do źródła.',
  /** meta description (lead jest dłuższy niż 160 znaków) */
  description: 'Analizy, które wychodzą poza pojedynczą liczbę: porównania międzynarodowe, przepisy, niedobór lekarzy i kształcenie. Każda teza z linkiem do źródła.',
};

export const analysisTopics: Record<(typeof ANALYSIS_TOPICS)[number], TopicInfo> = {
  rejestr: {
    label: 'Jawność i rejestr',
    lead: 'Co państwo już wie, czego nie publikuje i jak mogłyby wyglądać jawne dane o wynagrodzeniach.',
    more: { label: 'Ustawy na stronie', href: '/ustawy/' },
  },
  pieniadz: {
    label: 'Pieniądz publiczny i wynagrodzenia',
    lead: 'Droga publicznej złotówki: od składki i refundacji po kontrakt, którego nikt nie sumuje.',
  },
  ksztalcenie: {
    label: 'Kształcenie i kadry',
    lead: 'Limity, odsiew, puste rezydentury, wyjazdy i starzejące się kadry — dlaczego miejsc jest dużo, a lekarzy i pielęgniarek brakuje.',
  },
  porownania: {
    label: 'Polska na tle innych krajów',
    // bez opublikowanej strony „Kraje” opisy krajów zostają w tym dziale (lib/hubs.ts → outsideHub)
    ...(KRAJE_PUBLISHED
      ? {
          lead: 'Porównania wielu krajów w jednej mierze — zarobki lekarzy, zadowolenie z ochrony zdrowia — i co z nich wynika dla Polski. Opisy systemów kraj po kraju są na stronie „Kraje”.',
          more: { label: 'Ochrona zdrowia w innych krajach', href: '/kraje/' },
        }
      : { lead: 'Jak płacą lekarzom i co publikują inne systemy — i co z tego wynika dla Polski. Każdy kraj opisujemy według tego samego schematu.' }),
  },
};
