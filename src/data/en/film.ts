/**
 * Film „Doba” po angielsku: tylko teksty — słowa lektora, stopki kadrów i podpisy źródeł. Pliki, adresy źródeł
 * i kolejność ujęć z src/data/film.ts (ujęcie N = transcript[N] polskiego filmu). Sam film ma polskiego lektora.
 */
import { filmDoba, filmLicytacja, type FilmData, type FilmSource } from '@/data/film';

interface BeatEn {
  text: string;
  note?: string;
  /** podpisy źródeł w kolejności z polskiego ujęcia */
  sources?: string[];
  /** strona, na której temat jest opisany szerzej — po angielsku albo z dopiskiem „(in Polish)” */
  more?: FilmSource;
}

const BEATS: BeatEn[] = [
  {
    text: 'This doctor has a full-time job paying PLN 20,000 a month. That is what the payslip shows. But it is only one of three contracts.',
    note: 'The doctor in the film is a model example: he does not exist, but each of his contracts complies with the rules in force. All amounts are gross.',
  },
  {
    text: 'In a second hospital he has a contract. He gets a percentage of every procedure he performs. Over a year that is almost PLN 400,000. On top of that, a civil-law contract: PLN 30,000 a month.',
    note: 'Pay calculated as a percentage of procedures billed to the NFZ is allowed today. The Sejm passed a ban on it on 22 October 2026; the act is awaiting the Senate and the President.',
    sources: ['Sejm, print No. 3157 — progress of work'],
    more: { label: 'Pay limits for health professionals', href: '/en/analysis/medical-pay-limits-act/' },
  },
  {
    text: 'Let’s add up the whole year. The job: 240 thousand. The contract: almost 400. The civil-law contract: 360. Total: PLN 999,999. One złoty short of a million. Formally, he is not a “millionaire”.',
    note: 'PLN 240,000 + 399,999 + 360,000. The percentage of procedures changes every month — on average approx. PLN 33,000.',
  },
  {
    text: 'And nobody sees this total. Each of the three workplaces knows only its own contract.',
  },
  {
    text: 'That was a model example. In a real case in Białystok a doctor received almost PLN 3 million for one year. The hospital explained it by a percentage of procedures.',
    note: 'Pay for 2024 at the Białystok Oncology Centre; the amount was revealed by an audit of the regional government.',
    sources: ['Kurier Poranny'],
    more: { label: 'Record doctor payments', href: '/en/data/record-doctor-payments/' },
  },
  {
    text: 'All of this is legal. And it is paid from the same fund that pays for patients’ treatment. Public hospitals already have PLN 34 billion of debt. A system that cannot see its own costs does not know how much more it can bear.',
    note: 'Liabilities of 562 public hospitals at the end of 2025: SPZOZ PLN 27 bn, companies PLN 4.1 bn, institutes PLN 2.9 bn.',
    sources: ['Rzeczpospolita'],
    more: { label: 'Hospital debt', href: '/en/data/hospital-debt/' },
  },
  {
    text: 'Now time. A day in the job and a duty shift after it make a full 24 hours. In the same 24 hours: a duty shift on the contract and a shift in an ambulance. On each contract he bills 24 hours. 72 in total. In one day. Three in the morning. According to the rosters he is in three places at once. So where will a patient find him?',
    note: 'The job: 7 h 35 min, and a medical duty shift: 16 h 25 min; duty time counts as working time (Article 95 of the Act on medical activity).',
    sources: ['Act on medical activity, consolidated text, Journal of Laws 2026 item 156'],
  },
  {
    text: 'According to reports, a doctor in Braniewo billed exactly such days.',
    note: 'In 2024: 11,577 hours, against 8,760 hours in a year. The investigation concerns the former president of the company running the hospital, not the doctor; it has been suspended, with no charges.',
    sources: ['Interia', 'Dziennik Elbląski', 'District Prosecutor’s Office in Elbląg'],
    more: { label: 'Record doctor payments', href: '/en/data/record-doctor-payments/' },
  },
  {
    text: 'Each of these places sees only its own hours. Nobody sees the whole. 73% of specialist doctors work on civil-law contracts. No register adds up their hours.',
    note: 'Precisely 73.16% of specialists are paid under a B2B contract or a contract of mandate (AOTMiT data).',
    sources: ['Rzeczpospolita, AOTMiT data'],
    more: { label: 'Contract or employment', href: '/en/mechanisms/contract-vs-employment/' },
  },
  {
    text: 'The state already knows who works where. Every year Statistics Poland links the register of doctors with social insurance data and NFZ contracts. Nobody adds up the amounts for one person.',
    sources: ['Statistics Poland (GUS), human resources in medical professions'],
  },
  {
    text: 'The June act allows the minister to ask for these amounts. It does not require them to be published or collected regularly. That is why an amendment is needed.',
    note: 'Act of 19 June 2026: the data are provided “at the minister’s request”, “within the time limit and in the manner indicated by him” (our translation). There is not a word in it about publication.',
    sources: ['Journal of Laws 2026 item 972'],
    more: { label: 'Draft amendment (in Polish)', href: '/postulat/projekt-ustawy/' },
  },
  {
    text: 'It is enough for the amounts of one person to add up in one place. Under a permanent identifier, without a name. One person. One sum. Anonymously. zarobkilekarzy.pl',
    more: { label: 'Our demand', href: '/en/demand/' },
  },
];

if (BEATS.length !== filmDoba.transcript.length) {
  throw new Error(`[film] „Doba” EN ma ${BEATS.length} ujęć, polski ${filmDoba.transcript.length} — popraw src/data/en/film.ts`);
}

export const filmDobaEn: FilmData = {
  ...filmDoba,
  lead: '2 min 37 s, with Polish narration. One doctor, three contracts: PLN 999,999 a year and 72 hours in a single day. The doctor is a model example, and each mechanism is illustrated by a real case.',
  size: '25.4 MB',
  vertical: filmDoba.vertical && { ...filmDoba.vertical, size: '22.5 MB' },
  transcript: filmDoba.transcript.map((beat, i) => {
    const en = BEATS[i];
    if ((en.sources?.length ?? 0) !== beat.sources.length) throw new Error(`[film] „Doba” EN, ujęcie ${i + 1}: inna liczba źródeł niż w polskim`);
    return {
      text: en.text,
      note: en.note,
      sources: beat.sources.map((s, j) => ({ label: en.sources![j], href: s.href })),
      more: en.more,
    };
  }),
};

/**
 * Film „Licytacja” po angielsku: tylko teksty, jak przy „Dobie” — ujęcie N = filmLicytacja.transcript[N].
 * Sam film ma polskiego lektora i polskie napisy w kadrze.
 */
const BEATS_LICYTACJA: BeatEn[] = [
  {
    text: 'There are 100 doctors on the board. Lighter pieces have more experience. There is one hospital. It is looking for 50 doctors. There are twice as many applicants as places. Doctors compete for the job, and the hospital picks the best. The rate depends on what a doctor can do. And when someone works less well, the hospital has someone to replace them with.',
    note: 'The board is a model example: the hospitals, doctors and rates are simplified. Gross rates per hour.',
  },
  {
    text: 'Now the same doctors, but there are three hospitals. Each is looking for 50. Nobody will fill 50 places. There is not a single free doctor on the market. Now it is the hospitals that compete for doctors. A pays PLN 150 an hour. B offers 200 and the doctors move. C offers more. A outbids both. And so on, round and round. The hospital no longer asks who is better, only who will come. The rate has more than tripled, and there are just as many doctors.',
    note: 'A model example. The lowest and highest rates come from documents: PLN 150 an hour is a 2021 contract for duty shifts in a hospital audited by NIK, PLN 500 is what candidates demanded in Iłża in 2026.',
    sources: ['NIK (Supreme Audit Office), outsourcing of medical services by public hospitals (P/22/046)', 'Rynek Zdrowia, 20 February 2026'],
  },
  {
    text: 'The bidding does not stop when the money runs out. A hospital without doctors closes a ward. To keep it open, it pays more than it has and borrows the difference.',
    note: 'A model example.',
  },
  {
    text: 'There is also a second way of dealing with the shortage of doctors. The same doctor ends up on the rosters of several hospitals at once. On paper every hospital is fully staffed. But a doctor can only be in one place. In the others, patients are cared for only on paper.',
    note: 'A model example. The documents on this practice are further down, in the part about rosters.',
    more: { label: 'Multiple jobs and parallel contracts', href: '/en/mechanisms/multiple-jobs-parallel-contracts/' },
  },
  {
    text: 'That is a model, but the figures are real. In Iłża, candidates for the internal medicine ward demanded up to PLN 500 an hour.',
    note: 'Recruitment of doctors for the internal medicine ward of the hospital in Iłża: candidates demanded PLN 350 to 500 an hour.',
    sources: ['Rynek Zdrowia, 20 February 2026'],
  },
  {
    text: 'The director of one hospital told Polsat News about young doctors: either PLN 400 an hour, or they will not come. 200 is too little, the minimum is 300, 350. Even — as he puts it — a lad who cannot hold a pen. The rate tells you how many are missing.',
    note: 'Statement by a hospital director in a Polsat News report of 25 October 2026, quotes according to the report’s subtitles (our translation). This is one side’s account.',
    sources: ['Polsat News, “Doctor millionaires: we reveal shocking earnings” (in Polish)'],
  },
  {
    text: 'In Ostrzeszów, 5 gynaecologists moved to neighbouring Kępno, and the ward was suspended. Ostrzeszów talks of higher rates, Kępno denies it.',
    note: 'According to reports; the hospitals describe the reasons for the doctors leaving differently.',
    sources: ['TVN24, 11 December 2025'],
  },
  {
    text: 'In the hospital in Choroszcz, staff costs exceeded revenue. The health minister spoke of hospitals where up to 106% of the budget goes on pay. By our estimate, the debt of public hospitals at the end of the year is close to PLN 46 billion. How much of this is the bidding and how much statutory pay rises for everyone, the data do not separate.',
    note: 'Choroszcz: staff costs for all personnel of PLN 130.1 million against revenue of PLN 127.2 million in January–August 2026. The debt at the end of 2026 is an estimate, not a measurement: PLN 45.8 billion based on Ministry of Health data on SPZOZ hospitals up to Q2 2026, plus companies and institutes, at the pace of the last 12 months (at the average pace of 2020–2025: PLN 43.1 billion).',
    sources: ['money.pl, citing “Gazeta Wyborcza”, 22 November 2026', 'Rynek Zdrowia, May 2026', 'Ministry of Health, SPZOZ liabilities'],
    more: { label: 'Hospital debt — counter and estimation method', href: '/en/data/hospital-debt/' },
  },
  {
    text: 'A doctor on several rosters at once is not only a model either. In July the Ministry of Health wrote about the same person being listed in different places at the same time. In a survey of young psychiatrists, only 3% look after a single ward during a duty shift. One in five is responsible for more than 300 patients at once.',
    note: 'Explanatory memorandum to a draft Ministry of Health regulation (MZ1925), July 2026. Survey by the Residents’ Agreement of the OZZL trade union among doctors specialising in psychiatry and up to 5 years after.',
    sources: ['Rzeczpospolita/PAP, 20 July 2026', 'Government Legislation Centre, draft MZ1925', 'Residents’ Agreement of OZZL, 6 July 2026'],
    more: { label: 'Multiple jobs and parallel contracts', href: '/en/mechanisms/multiple-jobs-parallel-contracts/' },
  },
  {
    text: 'After an audit of one hospital, the Supreme Audit Office wrote that the staff shortage “strengthened the doctors’ negotiating position” (our translation).',
    sources: ['NIK, post-audit statement LKA.410.018.04.2022'],
  },
  {
    text: 'It is not a matter of character. Anyone in that position would play the same way. The board sets the rules: how many doctors there are and how many places. And one more thing. There is no longer anyone to replace a weaker doctor. The bench is empty.',
    note: 'A model example.',
  },
  {
    text: 'In Poland, medical courts finally revoke the right to practise from roughly one doctor in 100,000 a year. In Norway and Sweden, about 110. Whether this is because of the shortages, the data cannot tell.',
    note: 'Annual average in 2020–2025, per 100,000 doctors: Norway 110.4, Sweden 110.3, United Kingdom 19.1, Poland 1.2. The systems are not directly comparable. On screen, a quote from the President of the Supreme Medical Council: revoking a licence is “the nuclear option”, “complete professional death” (our translation).',
    sources: ['RMF FM, 26 June 2026'],
    more: { label: 'Poland’s harshest penalty for doctors is almost never imposed', href: '/en/analysis/doctor-discipline-licence-revocation/' },
  },
  {
    text: 'Where does the shortage come from? In the late 1980s, more than 6,000 people a year were admitted to medicine. As was explained years later, politicians decided there were too many graduates. From the mid-1990s, admissions were just over 2,000.',
    note: 'More than 6,000 admissions in 1987, approx. 3,300 in 1990, from the mid-1990s “just over 2,000” a year, 2,090 in 2003. The figures for 1987–2003 are known only from the press, and for 1994–2000 without data for individual years.',
    sources: ['Rynek Zdrowia, 16 September 2019', 'Polityka Zdrowotna'],
    more: { label: 'Cutting medical school places: Poland has done it before', href: '/en/analysis/cutting-medical-school-places/' },
  },
  {
    text: 'The trace is visible to this day. There are 27% fewer doctors aged 46 to 50 than those a decade older. Part of this is emigration, but these year groups started their studies when admissions were at their lowest.',
    note: 'Doctors aged 46–50: 11,607; aged 56–60: 15,963 (as at 31 December 2025).',
    sources: ['Supreme Medical Chamber (NIL), Central Register of Doctors, table No. 3'],
  },
  {
    text: 'Today admission limits are high again. But it takes 12 to 13 years from admission to medical school to becoming a specialist.',
    note: 'Admission limit for medicine for the 2026/27 academic year: 7,158 places.',
    sources: ['Journal of Laws 2026 item 1167'],
    more: { label: 'Why Poland is short of doctors', href: '/en/analysis/why-poland-is-short-of-doctors/' },
  },
  {
    text: 'The board can balance in only two ways: more doctors or fewer places to fill. Fewer places means fewer wards and a longer way to hospital. There is no third way: a higher rate does not add a single doctor.',
    note: 'A model example.',
  },
  {
    text: 'When there are more doctors than places, the first board returns. The hospital chooses again, and the rate again reflects what a doctor can do. What falls is the premium for scarcity, not the pay for work. And doctors have someone to cover for them.',
    note: 'A model example.',
  },
  {
    text: 'To train as many doctors as patients need, we have to see what the bidding costs. Today no public authority publishes contract rates.',
    more: { label: 'On-call duty in a county hospital: who pays and how much', href: '/en/analysis/county-hospital-on-call-duty/' },
  },
  {
    text: 'More doctors. Less bidding. Public amounts. zarobkilekarzy.pl',
    more: { label: 'Our demand', href: '/en/demand/' },
  },
];

if (BEATS_LICYTACJA.length !== filmLicytacja.transcript.length) {
  throw new Error(`[film] „Licytacja” EN ma ${BEATS_LICYTACJA.length} ujęć, polski ${filmLicytacja.transcript.length} — popraw src/data/en/film.ts`);
}

export const filmLicytacjaEn: FilmData = {
  ...filmLicytacja,
  lead: '4 min 46 s, with Polish narration. Supply and demand for doctors on a game board: when hospitals have more places than there are doctors, they start bidding against each other, and the rate rises although no doctors are added. The board is a model; the figures next to it come from real cases and data.',
  size: '21.6 MB',
  vertical: filmLicytacja.vertical && { ...filmLicytacja.vertical, size: '22.6 MB' },
  transcript: filmLicytacja.transcript.map((beat, i) => {
    const en = BEATS_LICYTACJA[i];
    if ((en.sources?.length ?? 0) !== beat.sources.length) throw new Error(`[film] „Licytacja” EN, ujęcie ${i + 1}: inna liczba źródeł niż w polskim`);
    return {
      text: en.text,
      note: en.note,
      sources: beat.sources.map((s, j) => ({ label: en.sources![j], href: s.href })),
      more: en.more,
    };
  }),
};
