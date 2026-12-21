/**
 * Wersja angielska napisów do analizy /analizy/puste-miejsca-specjalizacyjne/ (tłumaczenie:
 * src/content/en/articles/empty-specialist-training-places.mdx, mapa: lib/puste-miejsca/map.ts, zestaw `puste-miejsca-en`).
 * Liczby bierzemy z modułu polskiego; tu tylko angielskie nazwy 83 dziedzin z listy CMKP (tam, gdzie się pokrywają,
 * te same co w src/data/en/dochody-w-pit.ts) i podpisy sesji. Brak nazwy dziedziny zatrzymuje build.
 */
import { FIELDS_2026 } from '@/data/puste-miejsca-specjalizacyjne';

const FIELD_EN: Record<string, string> = {
  Alergologia: 'Allergology',
  'Anestezjologia i intensywna terapia': 'Anaesthesiology and intensive care',
  Angiologia: 'Angiology',
  'Audiologia i foniatria': 'Audiology and phoniatrics',
  'Balneologia i medycyna fizykalna': 'Balneology and physical medicine',
  'Chirurgia dziecięca': 'Paediatric surgery',
  'Chirurgia klatki piersiowej': 'Thoracic surgery',
  'Chirurgia naczyniowa': 'Vascular surgery',
  'Chirurgia ogólna': 'General surgery',
  'Chirurgia onkologiczna': 'Surgical oncology',
  'Chirurgia plastyczna': 'Plastic surgery',
  'Chirurgia stomatologiczna': 'Oral surgery',
  'Chirurgia szczękowo-twarzowa': 'Maxillofacial surgery',
  'Choroby płuc': 'Pulmonology',
  'Choroby płuc dzieci': 'Paediatric pulmonology',
  'Choroby wewnętrzne': 'Internal medicine',
  'Choroby zakaźne': 'Infectious diseases',
  'Dermatologia i wenerologia': 'Dermatology and venereology',
  Diabetologia: 'Diabetology',
  'Diagnostyka laboratoryjna': 'Laboratory diagnostics',
  Endokrynologia: 'Endocrinology',
  'Endokrynologia ginekologiczna i rozrodczość': 'Gynaecological endocrinology and reproductive medicine',
  'Endokrynologia i diabetologia dziecięca': 'Paediatric endocrinology and diabetology',
  Epidemiologia: 'Epidemiology',
  'Farmakologia kliniczna': 'Clinical pharmacology',
  Gastroenterologia: 'Gastroenterology',
  'Gastroenterologia dziecięca': 'Paediatric gastroenterology',
  'Genetyka kliniczna': 'Clinical genetics',
  Geriatria: 'Geriatrics',
  'Ginekologia onkologiczna': 'Gynaecological oncology',
  Hematologia: 'Haematology',
  Hipertensjologia: 'Hypertensiology',
  'Immunologia kliniczna': 'Clinical immunology',
  'Intensywna terapia': 'Intensive care',
  Kardiochirurgia: 'Cardiac surgery',
  Kardiologia: 'Cardiology',
  'Kardiologia dziecięca': 'Paediatric cardiology',
  'Medycyna lotnicza': 'Aviation medicine',
  'Medycyna morska i tropikalna': 'Maritime and tropical medicine',
  'Medycyna nuklearna': 'Nuclear medicine',
  'Medycyna paliatywna': 'Palliative medicine',
  'Medycyna pracy': 'Occupational medicine',
  'Medycyna ratunkowa': 'Emergency medicine',
  'Medycyna rodzinna': 'Family medicine',
  'Medycyna sportowa': 'Sports medicine',
  'Medycyna sądowa': 'Forensic medicine',
  'Mikrobiologia lekarska': 'Medical microbiology',
  Nefrologia: 'Nephrology',
  'Nefrologia dziecięca': 'Paediatric nephrology',
  Neonatologia: 'Neonatology',
  Neurochirurgia: 'Neurosurgery',
  Neurologia: 'Neurology',
  'Neurologia dziecięca': 'Paediatric neurology',
  Neuropatologia: 'Neuropathology',
  Okulistyka: 'Ophthalmology',
  'Onkologia i hematologia dziecięca': 'Paediatric oncology and haematology',
  'Onkologia kliniczna': 'Clinical oncology',
  Ortodoncja: 'Orthodontics',
  'Ortopedia i traumatologia narządu ruchu': 'Orthopaedics and traumatology',
  Otorynolaryngologia: 'Otorhinolaryngology',
  'Otorynolaryngologia dziecięca': 'Paediatric otorhinolaryngology',
  Patomorfologia: 'Pathomorphology',
  Pediatria: 'Paediatrics',
  'Pediatria metaboliczna': 'Metabolic paediatrics',
  Perinatologia: 'Perinatology',
  Periodontologia: 'Periodontology',
  'Położnictwo i ginekologia': 'Obstetrics and gynaecology',
  'Protetyka stomatologiczna': 'Prosthodontics',
  Psychiatria: 'Psychiatry',
  'Psychiatria dzieci i młodzieży': 'Child and adolescent psychiatry',
  'Radiologia i diagnostyka obrazowa': 'Radiology and diagnostic imaging',
  'Radioterapia onkologiczna': 'Radiation oncology',
  'Rehabilitacja medyczna': 'Medical rehabilitation',
  Reumatologia: 'Rheumatology',
  Seksuologia: 'Sexology',
  'Stomatologia dziecięca': 'Paediatric dentistry',
  'Stomatologia zachowawcza z endodoncją': 'Conservative dentistry with endodontics',
  'Toksykologia kliniczna': 'Clinical toxicology',
  'Transfuzjologia kliniczna': 'Clinical transfusion medicine',
  'Transplantologia kliniczna': 'Clinical transplantology',
  Urologia: 'Urology',
  'Urologia dziecięca': 'Paediatric urology',
  'Zdrowie publiczne': 'Public health',
};

/** Angielska nazwa dziedziny z listy CMKP. */
export const fieldEn = (pl: string) => {
  const en = FIELD_EN[pl];
  if (!en) throw new Error(`[en/puste-miejsca] brak angielskiej nazwy dziedziny: ${pl}`);
  return en;
};
for (const f of FIELDS_2026) fieldEn(f.name);

/** „Jesień 2026” → „Autumn 2026”. */
export const sessionEn = (label: string) => label.replace('Jesień', 'Autumn');

/** Nazwa województwa po angielsku: polska, każdy człon wielką literą (jak w pozostałych tłumaczeniach: „Lubuskie”, „Warmińsko-Mazurskie”). */
export const regionEn = (pl: string) => pl.replace(/(^|-)\p{Ll}/gu, (c) => c.toUpperCase());
