/**
 * Wersja hiszpańska modułu src/data/droga-do-pwz.ts (narzędzie `droga-do-zawodu/LicenseRoutes`): te same drogi i liczby
 * (importowane), tylko teksty po hiszpańsku. Budowa i kursy jak w src/data/en/droga-do-pwz.ts.
 * `more.id` to kotwice nagłówków w src/content/es/articles/trabajar-como-medico-en-polonia.mdx.
 */
import { FEES, type Citizenship, type Diploma, type Fact, type LicenseRoute, type Question, type RouteStep, type RouteTexts, type Specialist } from '@/data/droga-do-pwz';
import { INTERN_FLOOR, MEDIANS, NON_SPECIALIST_FLOOR, SPECIALIST_FLOOR } from '@/data/rozklad-wynagrodzen';
import { eurEs, plnEs, withEurEs } from '@/i18n/money-es';
import { getRatesFor } from '@/i18n/rates';

const rates = await getRatesFor(2026);

/** „8458 PLN” — dopisek; dużą kwotą na karcie jest euro (narzędzie jest dla lekarzy spoza Polski) */
const pln = (n: number, to?: number) => plnEs(Math.round(n), { to });
const eur = (n: number, to?: number) => eurEs(n, rates, to);
/** „1990 € (8458 PLN)” — kwota w zdaniu */
const both = (n: number) => withEurEs(Math.round(n), rates);

export const QUESTIONS: Question[] = [
  { name: 'dyplom', legend: '¿De dónde es tu título?', options: [['pl', 'De Polonia'], ['ue', 'De otro país de la UE'], ['non', 'De fuera de la UE']] },
  { name: 'obywatelstwo', legend: '¿Qué ciudadanía tienes?', options: [['ue', 'De un país de la UE'], ['non', 'De un país de fuera de la UE']] },
  { name: 'specjalista', legend: '¿Eres especialista?', options: [['nie', 'No'], ['tak', 'Sí, desde hace al menos 3 años']] },
];

const FROM_DIPLOMA = { pl: 'título polaco', ue: 'título de otro país de la UE', non: 'título de fuera de la UE' };
const FROM_CITIZENSHIP = { ue: 'ciudadanía de la UE', non: 'ciudadanía de fuera de la UE' };
export const TEXTS: RouteTexts = {
  yourRoute: (r) => `Tu vía: ${FROM_DIPLOMA[r.diploma]}, ${FROM_CITIZENSHIP[r.citizenship]}`,
  documents: 'Documentos que debes preparar',
  more: 'Detalles y fuentes:',
  note: 'Los salarios son brutos. Los importes en euros son aproximados. El tiempo no incluye el aprendizaje del polaco.',
};

const languageStep = (eu: boolean): RouteStep =>
  eu
    ? {
        title: 'Acredita que sabes polaco',
        text: 'Con un documento de la lista del ministro, estudios de Medicina en polaco o el examen del Consejo Médico Nacional.',
        meta: `Gratis o ${eur(FEES.language)}`,
        metaNote: pln(FEES.language),
      }
    : {
        title: 'Aprueba el examen de polaco',
        text: 'Ante el Consejo Médico Nacional. No lo necesitas si estudiaste Medicina en polaco.',
        meta: eur(FEES.language),
        metaNote: pln(FEES.language),
      };

const internship = (diploma: Diploma): RouteStep => ({
  title: 'Haz las prácticas de posgrado',
  text: `Empiezan el 1 de marzo o el 1 de octubre. El colegio médico concede una licencia aparte para ese período.${diploma === 'pl' ? '' : ' El ministro puede reconocer las prácticas o el ejercicio fuera de Polonia.'}`,
  meta: '13 meses',
  metaNote: `salario mensual: ${both(INTERN_FLOOR.monthly)}`,
});

const FINAL_EXAM: RouteStep = {
  title: 'Aprueba el Examen Final para Médicos (LEK)',
  text: '200 preguntas; se aprueba con el 56%. Se celebra dos veces al año.',
  meta: 'Gratis',
  metaNote: 'el primer intento en polaco',
};
const FULL_LICENSE: RouteStep = {
  title: 'Recibe la licencia completa (PWZ)',
  text: 'No te limita a un solo centro ni a determinadas actividades.',
};
const SPECIALTY: RouteStep = {
  title: 'Pide el reconocimiento de tu especialidad',
  text: 'A un ciudadano de la UE se le reconoce como equivalente el título que figura en la lista de la UE. En los demás casos decide el ministro de Salud.',
  meta: 'solicitud a través del CMKP',
};

const HEALTH = 'Documento sobre tu estado de salud';
const CAPACITY = 'Declaración de plena capacidad jurídica';
const ETHICS = 'Documento sobre tu conducta ética';

const facts = (time: [string, string], cost: [string, string], pay: [string, string]): Fact[] => [
  { label: 'Tiempo', value: time[0], note: time[1] },
  { label: 'Exámenes y tarifas', value: cost[0], note: cost[1] },
  { label: 'Primer salario', value: pay[0], note: pay[1] },
];
const LANGUAGE_COST: [string, string] = [eur(0, FEES.language), `${pln(0, FEES.language)}, según si haces o no el examen de polaco`];
const INTERN_PAY: [string, string] = [eur(INTERN_FLOOR.monthly), `${pln(INTERN_FLOOR.monthly)} al mes durante las prácticas; después, desde ${both(NON_SPECIALIST_FLOOR.monthly)}`];

function route(diploma: Diploma, citizenship: Citizenship, specialist: Specialist): LicenseRoute {
  const eu = citizenship === 'ue';
  const isSpecialist = specialist === 'tak';
  const key = { diploma, citizenship, specialist };
  const language = languageStep(eu);
  const languageDoc = eu ? 'Prueba de que sabes polaco' : 'Certificado de aprobación del examen de polaco';
  const stay = eu ? [] : ['Visa o permiso de residencia que te permita trabajar'];
  const specialty = isSpecialist ? [SPECIALTY] : [];

  if (diploma === 'ue' && eu) {
    return {
      ...key,
      title: 'Sin prácticas ni examen final',
      facts: facts(
        ['hasta 1 mes', 'desde que entregas todos los documentos'],
        LANGUAGE_COST,
        isSpecialist
          ? [`desde ${eur(SPECIALIST_FLOOR.monthly)}`, `${pln(SPECIALIST_FLOOR.monthly)}, mínimo de un especialista con contrato laboral; mediana en hospitales: ${both(MEDIANS.specEtat)}`]
          : [`desde ${eur(NON_SPECIALIST_FLOOR.monthly)}`, `${pln(NON_SPECIALIST_FLOOR.monthly)}, mínimo de un médico con contrato laboral`],
      ),
      steps: [
        { title: 'Comprueba si tu título está en la lista del ministro', text: 'Si su nombre no aparece, necesitas un certificado del país que lo expidió.' },
        language,
        { title: 'Entrega los documentos en el colegio médico', text: 'En la región donde quieres trabajar. El colegio concede la licencia completa (PWZ).', meta: 'hasta 1 mes' },
        ...specialty,
      ],
      documents: [
        'Título y certificado que lo acompaña, si la lista lo exige',
        'Certificado de antecedentes penales y de conducta ética, con un máximo de 3 meses de antigüedad',
        HEALTH,
        CAPACITY,
        languageDoc,
      ],
      more: { id: 'titulo-de-otro-pais-de-la-ue-y-ciudadania-de-la-ue', label: 'Título de otro país de la UE y ciudadanía de la UE' },
    };
  }

  if (diploma !== 'non') {
    return {
      ...key,
      title: 'Sin homologación; después, prácticas y examen',
      facts: facts(['más de 13 meses', 'las prácticas y la espera hasta que empiecen'], LANGUAGE_COST, INTERN_PAY),
      steps: [language, internship(diploma), FINAL_EXAM, FULL_LICENSE, ...specialty],
      documents: ['Título de médico', languageDoc, HEALTH, CAPACITY, ETHICS, ...stay],
      more: { id: 'sin-homologacion-pero-con-practicas', label: 'Sin homologación, pero con prácticas' },
    };
  }

  if (isSpecialist) {
    return {
      ...key,
      title: 'Trabajo con autorización del ministro, sin prácticas ni LEK',
      facts: facts(
        ['depende del ministro', 'tras la autorización, hasta 30 días para la licencia del colegio médico'],
        ['Gratis', 'la solicitud; las traducciones y el documento de nivel B1 se pagan aparte'],
        [`desde ${eur(NON_SPECIALIST_FLOOR.monthly)}`, `${pln(NON_SPECIALIST_FLOOR.monthly)}, mínimo de un médico con contrato laboral; el salario lo acuerdas con el centro`],
      ),
      steps: [
        { title: 'Encuentra un centro que te contrate', text: 'El hospital o el centro ambulatorio expide un certificado que indica en qué consistirá tu trabajo.' },
        { title: 'Consigue un documento que acredite el nivel B1 de polaco', text: 'En esta vía basta con él, en lugar del examen del Consejo Médico Nacional.' },
        { title: 'Presenta la solicitud al ministro de Salud', text: 'Necesitas 3 años de trabajo como especialista en los últimos 5 años.', meta: 'gratis' },
        { title: 'Recibe una licencia limitada (PWZ)', text: 'Un solo centro, contrato laboral y el primer año bajo la supervisión de un tutor.', meta: '5 años como máximo', metaNote: 'sin prórroga' },
      ],
      warning: {
        title: 'Esta vía puede cerrarse.',
        text: 'Un proyecto de ley prevé dejar de admitir solicitudes. A 24 de diciembre de 2026 está en fase de consultas y siguen vigentes las reglas actuales. La licencia completa se obtiene aparte: homologación o LEW, examen de polaco y LEK. En lugar de las prácticas, el ministro puede reconocer 2 años de trabajo en Polonia.',
      },
      documents: [
        'Título de médico con apostilla o legalización',
        'Título de especialista con apostilla o legalización',
        'Prueba de 3 años de trabajo como especialista',
        'Certificado del centro de Polonia',
        'Documento que acredite el nivel B1 de polaco',
        ...stay,
      ],
      more: { id: 'autorizacion-del-ministro-para-especialistas', label: 'Autorización del ministro para especialistas' },
    };
  }

  const from = FEES.lew + (eu ? 0 : FEES.language);
  const to = FEES.recognition + FEES.language;
  return {
    ...key,
    title: 'Primero, el reconocimiento del título; después, prácticas y exámenes',
    facts: facts(
      ['aprox. 1,5 años', 'como mínimo; estimación nuestra'],
      [eur(from, to), `${pln(from, to)}, el LEW o la homologación y el examen de polaco`],
      INTERN_PAY,
    ),
    steps: [
      {
        title: 'Verifica tu título: LEW u homologación',
        text: 'El LEW es un examen tipo test en polaco, dos veces al año. La homologación la hace una universidad en un plazo de hasta 90 días, o más si exige exámenes.',
        meta: `LEW: ${both(FEES.lew)}`,
        metaNote: `homologación: hasta ${both(FEES.recognition)}`,
      },
      language,
      internship(diploma),
      FINAL_EXAM,
      FULL_LICENSE,
    ],
    documents: ['Título con apostilla o legalización', 'Traducciones juradas', languageDoc, HEALTH, CAPACITY, ETHICS, ...stay],
    more: { id: 'titulo-de-fuera-de-la-ue-paso-a-paso', label: 'Título de fuera de la UE paso a paso' },
  };
}

export const ROUTES: LicenseRoute[] = (['pl', 'ue', 'non'] as const).flatMap((d) =>
  (['ue', 'non'] as const).flatMap((c) => (['nie', 'tak'] as const).map((s) => route(d, c, s))),
);
