/**
 * Film „Doba” po angielsku: tylko teksty — słowa lektora, stopki kadrów i podpisy źródeł. Pliki, adresy źródeł
 * i kolejność ujęć z src/data/film.ts (ujęcie N = transcript[N] polskiego filmu). Sam film ma polskiego lektora.
 */
import { filmDoba, filmLicytacja, filmSzpital, type FilmData, type FilmSource } from '@/data/film';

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
    note: 'In 2024: 11,577 hours, against 8,784 hours in that year. Prosecutors are examining the actions of the former president of the company running the hospital and those of the doctor; the investigation has been suspended, with no charges.',
    sources: ['Interia', 'Dziennik Elbląski', 'District Prosecutor’s Office in Elbląg', 'Radio Gdańsk'],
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

/** Film „Szpital, duma powiatu” po angielsku: tylko teksty — ujęcie N = filmSzpital.transcript[N]. Lektor i napisy w kadrze są po polsku. */
const BEATS_SZPITAL: BeatEn[] = [
  {
    text: '59 hours. Remember this number, because we will keep coming back to it. That is how long the maternity ward in Lesko waited for one birth. The first half of 2025, 74 births. On average, one every two and a half days. And someone has to be on duty all the time: by day, by night and at Christmas. Let’s say one thing straight away: this is not a film about someone there doing a bad job. It is a film about how we have arranged all this. And about whether it can be done better.',
    note: '74 births from January to June 2025; the ward was suspended from 1 July. 4,344 hours divided by 74 is 59 on average. The ward also provided gynaecological care.',
    sources: ['NFZ, statement on the ward in Lesko, 21 March 2026'],
  },
  {
    text: 'There is a word that probably everyone who grew up in a small town knows. “Umieralnia” — a place where people go to die. It does not mean that someone there treats patients badly. It means that with a heart attack or a major operation you will go to a bigger city anyway. Those who stay are the ones nobody transfers anywhere any more. Old, very ill. They lie on the internal medicine ward, and on the whole floor there is one doctor and too few nurses. And that “too few” is not our word. The Supreme Audit Office inspected 22 county hospitals. In 18 there were fewer staff than the rules require. Most often, nurses were missing.',
    note: '“Umieralnia” is a colloquial expression, not a claim about mortality in these hospitals. NIK audited 22 county hospitals.',
    sources: ['NIK (Supreme Audit Office), “Functioning of county hospitals” (P/22/048)'],
  },
  {
    text: 'Let’s see how many of them there actually are. We take the lowest level of the NFZ hospital network, the smallest ones. 265. And now the question: how far is it from such a hospital to the next one? For more than half, 20 kilometres at most. Half an hour’s drive, and that is behind a tractor. To be fair: a hospital does not treat only its own town but the whole area. Except that in the area there is another town and another hospital. And sometimes two in the same county: Iłża and Pionki, Sokółka and Dąbrowa Białostocka, Czarnków and Trzcianka.',
    note: '143 of the 265 first-level hospitals have another network hospital within 20 km. Straight line between the centres of municipalities, our own calculations.',
    sources: ['NFZ regional branches, lists of network hospitals, December 2026'],
  },
  {
    text: 'Let’s go down to the Podkarpacie region. There are 26 hospitals of the basic NFZ network here. Look how close together they stand. Let’s zoom in on the very bottom of the map. Three towns, three counties, three hospitals. From Lesko to Sanok, 16 kilometres. From Lesko to Ustrzyki, 26. Let’s look at Lesko from three sides.',
    note: 'A point on the map is the centre of a municipality; distances are measured by road.',
    sources: ['NFZ regional branches, lists of network hospitals, December 2026', 'Routes: OSRM on OpenStreetMap data'],
  },
  {
    text: 'First, debt. More than PLN 130 million. This is a hospital in a town of some 5,000 people. Bailiffs have seized its accounts. Second, it is closing anyway. Only piece by piece. First the maternity ward. In December, planned admissions. Then the emergency department, because the company that staffed it withdrew. And for us this is the heart of the story. People are afraid of merging hospitals. But it is already happening. Only without a plan, ward by ward, in the order in which the money runs out.',
    note: 'As reported in December 2026. The hospital serves the whole county and its surroundings, not only the town. The remark about mergers is our opinion.',
    sources: ['“Super Express”, December 2026', 'TVN24, 29 June 2026', 'Sejm, parliamentary question No. 10572'],
  },
  {
    text: 'Third, our 59 hours. These three towns once had three maternity wards. Sanok lost its ward in 2017. Ustrzyki in 2020. Lesko at the end of 2025. Every town had its own. Zero are left. And it could not have broken even. The maternity ward in Lesko cost half a million złoty a month. For one birth the fund pays just under 5,000. To break even on births alone, it would need about 100 a month. There were 12.',
    note: 'PLN 500,000 is the figure given by the deputy head of the county, PLN 4,900 per birth by a head of ward. The calculation leaves out revenue from gynaecology.',
    sources: ['Sejm, parliamentary question No. 10572', 'TVN24, 29 June 2026', 'RMF24, 18 September 2025', 'TVN24, 17 April 2026'],
  },
  {
    text: 'Let’s work out what would have happened if they had once agreed on a single ward, in Lesko, because it lies in the middle. In 2025, women living in these three counties had 614 babies. If all of them gave birth there, the ward would wait 14 hours for a birth instead of 59. It would probably not pay for itself. But it would exist. And the journey? Today, from Ustrzyki to the maternity ward in Brzozów it is an hour and a quarter. To Lesko it would be 35 minutes. From Sanok it would also be closer than today. One shared maternity ward would be closer for all three towns than what is left after three separate ones.',
    note: 'An example: 614 births is an upper limit, because some women would choose another hospital. Driving times without traffic or winter conditions; from the southern Bieszczady it is much further.',
    sources: ['GUS (Statistics Poland), Local Data Bank', 'Routes: OSRM on OpenStreetMap data'],
  },
  {
    text: 'Let’s take a village between hospitals. Załuż, between Sanok and Lesko. It is 11 minutes from here to the hospital in Lesko and 14 to Sanok. We close the hospital in Sanok. How long does it take to reach the nearest one now? 11. The same as yesterday. And Załuż is no exception. For 223 places in these three counties we calculated how long it takes to reach the nearest hospital today, and how long it would take if only the one in Lesko were left. In 106 nothing changes, because Lesko is already their nearest. The area around Ustrzyki would lose the most, a little over half an hour.',
    note: 'An example calculation, not a proposal to close anything. It counts places, not residents; driving times without traffic or winter conditions.',
    sources: ['Routes: OSRM on OpenStreetMap data'],
    more: { label: 'Map: check every variant', href: '/en/analysis/county-hospitals/' },
  },
  {
    text: 'And here the same question always comes up. What if I don’t make it? It is a good question, so let’s stop at it. A birth rarely comes out of the blue. You know the due date months ahead, and from the first contractions to the baby it usually takes a few hours, with a first child often more than ten. 5 minutes to hospital or 20, in most cases it simply does not matter. In most, not always. The Dutch examined more than 700,000 births. Death or a very serious condition of the newborn occurred 6 times in 1,000. With a journey of 20 minutes or more, the risk was about a quarter higher. Small, but it is there.',
    note: '751,926 births in the Netherlands in 2000–2006. Odds ratio 1.27 (95% CI 1.17–1.38) for a journey of 20 minutes or more; 1.17 for mortality alone.',
    sources: ['WHO, intrapartum care recommendations, 2018', 'Ravelli et al., BJOG 2011'],
  },
  {
    text: 'That is why, in our opinion, there should be an ambulance in each of these towns. There can be one hospital; ambulances have to be everywhere. Because when something happens suddenly, first aid is not a building. It is a crew that comes to your home and gets to work at once. And here the state has work to do. NIK examined five regions. In each it found areas where more than half of the ambulances arrived after the maximum time. So the order is this: first ambulances, then mergers. Not the other way round.',
    note: 'An ambulance in every town is our opinion. The NIK finding concerns some areas in each of the five regions audited.',
    sources: ['NIK, audit P/25/042'],
  },
  {
    text: 'Let’s leave births. The most interesting things happen in an ordinary clinic. Take three small hospitals and 12 specialists, four in each. It is an example, but the numbers are ordinary. A year has 8,760 hours, and through all that time someone has to be on duty. And four doctors, at 48 hours a week, with holidays, will work 8,832. Subtract. 72 hours are left. For the whole year. For all the patients in the clinic.',
    note: 'A model example: 4 doctors × 48 hours × 46 weeks = 8,832 hours; one round-the-clock duty shift for a year = 8,760.',
  },
  {
    text: 'In real life it looks different, of course, because doctors take on more hours and the hospital buys in duty shifts from outside. So let’s calculate more cautiously. Let everyone work 60 hours a week. Three separate hospitals then have time for 13,700 appointments a year. And now the same people in one hospital. Let’s even put two doctors on duty there instead of one, to be safer. It comes to 31,000. The same people, the same hours. More than twice as many appointments. Because instead of three people watching over three wards, you have two watching over one. The rest can treat patients.',
    note: 'A model example: 12 doctors × 60 hours × 46 weeks minus duty shifts, 30 minutes per appointment. Exactly 13,680 and 31,200 appointments.',
  },
  {
    text: 'There is also a second thing, and you know it from the post office. Three counters and three queues. You are standing in one, someone in front of you is sending 12 parcels to Australia, and at the next counter the clerk is bored. So someone clever invented one queue for all the counters. Not one clerk was added, not one parcel disappeared. And everyone waits less. We calculated this for three doctors who are busy 90 per cent of the time. One shared queue is more than three times shorter than three separate ones. Provided that there are still as many doctors as before. We will come back to that.',
    note: 'Queueing model M/M/3 against three M/M/1 at 90% load: the average wait is 2.7 instead of 9 appointment lengths.',
  },
  {
    text: 'Let’s go back to our four doctors. What happens when one leaves? Three are left, and suddenly there is no one to cover the duty shifts. The hospital has to find someone, and needed them yesterday. And 20 kilometres away another hospital is looking for exactly the same person. And so the bidding starts. Five gynaecologists moved from Ostrzeszów to neighbouring Kępno. The ward in Ostrzeszów was suspended. Ostrzeszów talks of higher rates, Kępno denies poaching anyone. Either way, there are no more doctors than before. They changed address.',
    note: 'The hospital in Kępno denies poaching the doctors: it says they answered its advertisements themselves.',
    sources: ['TVN24, December 2025'],
    more: { label: 'The film “Licytacja” (“The bidding war”)', href: '/en/news/film-the-bidding-war/' },
  },
  {
    text: 'And if no one can be hired permanently, a doctor with a suitcase arrives. We did not make that up, that is what the NFZ called it. On Monday they operate in one town, on Tuesday in another. They do their job, issue an invoice and drive on. And in our opinion this is pathological. Because the patient is left with stitches and with the question of whom to call when a fever starts on Wednesday. The surgeon is already two counties away. A large hospital network cannot be kept going without staff. In our opinion, money should go into training specialists, and it goes into patching rosters. And let’s say it plainly: this arrangement pays off for doctors. The more hospitals look for the same person, the higher their rate. That is not an accusation, that is how the market works.',
    note: 'The expression “suitcase doctors” comes from an NFZ statement. The week on screen is an example; the judgement (“pathological”) and the sentence about training are our opinion.',
    sources: ['NFZ, statement of 24 September 2026'],
  },
  {
    text: 'And here another objection comes up. So where will specialists train? Except that these hospitals have been standing for years, there was plenty of time, and specialists are still missing. Young doctors choose other places. The same admission round, the same internal medicine: in Mazowsze 51 of 60 residency places were filled, in the Świętokrzyskie region 10. In our opinion the reason is simple: conditions. A future surgeon has to perform at least 500 operations. Where there are few patients, there is nothing to learn on. So, paradoxically, a larger hospital is a place where it is finally worth training.',
    note: 'Internal medicine, autumn 2026 admission round, our own calculations. The data are for regions, because CMKP does not give results for hospitals. The explanation (“conditions”) is our opinion.',
    sources: ['CMKP (postgraduate medical education centre), number of places, autumn 2026', 'CMKP, list of admitted doctors, autumn 2026', 'CMKP, general surgery specialisation programme, 2023'],
  },
  {
    text: 'Speaking of money. One doctor on duty, all year round, at PLN 200 an hour, is more than PLN 1,750,000. Whether a patient comes or not. In three hospitals we pay for this three times, that is more than PLN 5 million. In one, once. And that is just one ward. The Association of Polish Counties collected data from 207 hospitals. In 2025 they lost more than PLN 1 billion 260 million in total. 19 made money on treatment alone. Not everything is because there are too many of them. There are statutory pay rises, there are badly priced services. But when a hospital pays for an empty room, no price will save it.',
    note: 'The rate of PLN 200 an hour is an example: 8,760 × 200 = PLN 1,752,000. With two doctors on duty, the merged hospital would pay twice that, PLN 3,504,000. “Made money” means a profit on sales.',
    sources: ['Association of Polish Counties (ZPP), report No. 26'],
    more: { label: 'Hospital debt', href: '/en/data/hospital-debt/' },
  },
  {
    text: 'So if everyone can see it, why does nobody touch it? And here we come to politics. The closest kind, county politics. Back to Lesko. September 2025. The deputy head of the county says that the ward with the maternity unit costs half a million złoty a month. The county council votes on whether to close it. Five votes for, six against, three abstentions. The maternity ward has been defended. True, it had taken no births since July, but it was defended. At the end of the year it closed for good. In our opinion, defending a hospital is the cheapest way to score points with voters in a county. It costs nothing to the person defending it. A photo in front of the entrance, “we will not give up our hospital”, applause. And the bill comes later and is paid by everyone, from one shared contribution. And what does a resident lose when the hospital is 20 minutes away instead of 5? Provided that an ambulance is there, mainly prestige. That the town has its own hospital. We understand that. Except that prestige will not examine anyone.',
    note: 'The film does not mention the second vote: on 25 November 2025 the council adopted the change it had rejected in September. The sentences starting “in our opinion” are the editors’ view.',
    sources: ['RMF24, 18 September 2025', 'TVN24, 18 September 2025 — content of and reasons for the draft resolution', 'Rzeczpospolita, 21 March 2026'],
  },
  {
    text: 'There is also the matter of jobs. NIK did not find a single hospital, out of 22, in which the entire management had been chosen in competitions. Hospitals explain that there are no candidates. Sometimes that is probably true. In our opinion, three hospitals mean three managements, three HR departments, three accounting departments and three sets of posts that are easy to give to someone you know. We are not saying it is like that everywhere. We are saying it is hard to find anyone who would benefit from changing it.',
    note: 'This concerns posts that require a competition, including heads of wards and ward nurses. The sentence about posts is the editors’ opinion, not an accusation against any particular hospital.',
    sources: ['NIK (Supreme Audit Office), “Functioning of county hospitals” (P/22/048)'],
  },
  {
    text: 'So let’s try it on a map. 429 hospitals from the three basic levels of the network. We take away, one by one, those of the lowest level, starting with the ones that have the fewest people around them. The condition: nobody may have further than 30 kilometres, and anyone who already has further today may not be worse off. The computer removes one, checks the whole of Poland and moves on. It stops at 329. 100 hospitals fewer. And the average journey to hospital? Longer by about a kilometre. This is not a list for closure, and we will not show you which hospitals they are. The computer does not know where there is a new operating theatre and where the roof leaks. It only shows that there is something to talk about. And one more thing. Taking an emergency duty off the map does not mean demolishing the building. There can be clinics there, rehabilitation, beds for those old people from the beginning of the film, with the care they really need. And an ambulance in front of the entrance.',
    note: 'A model based on NFZ lists. The average journey rises from 7.8 to 9.0 km; 97.6% of residents are within 30 km before and after, and within 15 km 73.4% before and 68.2% after. The journey is a straight line × 1.3, so the result is an estimate.',
    sources: ['NFZ regional branches, lists of network hospitals, December 2026'],
  },
  {
    text: 'We promised to come back to that condition. England. Between 1997 and 2006 a great many hospitals were merged there. And the queues did not shrink at all. There are signs that they grew, and the debts were larger. Why? Because along the way both beds and people were lost. And our calculation works only if the same doctors stay. Merging the signs and dismissing half of the team is not a reform. It is a sell-off. So if this is to be done, then step by step. First ambulances in every town. Then one shared team of doctors. And the plate on the door can be changed at the end.',
    note: 'The researchers found almost no benefits from the mergers other than a smaller scale of activity. The order of changes at the end is our opinion.',
    sources: ['Gaynor, Laudicella, Propper, CMPO, Bristol 2012'],
  },
  {
    text: '59 hours of waiting for one birth. 72 hours a year for the clinic. It is the same problem. We have the people, only we have placed them so that they mostly wait. You can have a hospital on your doorstep. You can have a doctor in it who has time for you. In our opinion, for both, every 20 kilometres, there are simply not enough people. And if you think otherwise, write in the comments. Especially if you live somewhere far from a hospital. zarobkilekarzy.pl',
    note: 'The figure 59 refers to Lesko in the first half of 2025, and 72 is the example with four doctors.',
    more: { label: 'The article with maps', href: '/en/analysis/county-hospitals/' },
  },
];

if (BEATS_SZPITAL.length !== filmSzpital.transcript.length) {
  throw new Error(`[film] „Szpital, duma powiatu” EN ma ${BEATS_SZPITAL.length} ujęć, polski ${filmSzpital.transcript.length} — popraw src/data/en/film.ts`);
}

export const filmSzpitalEn: FilmData = {
  ...filmSzpital,
  lead: '14 min 47 s, with Polish narration. More than half of the smallest hospitals in the NFZ network have another hospital no more than 20 km away, and each has to staff its own round-the-clock duty shifts. The film shows what this means for patients, doctors and the shared health contribution. The editors’ opinions are marked as such.',
  size: '25.3 MB',
  transcript: filmSzpital.transcript.map((beat, i) => {
    const en = BEATS_SZPITAL[i]!;
    if ((en.sources?.length ?? 0) !== beat.sources.length) throw new Error(`[film] „Szpital, duma powiatu” EN, ujęcie ${i + 1}: inna liczba źródeł niż w polskim`);
    return { text: en.text, note: en.note, sources: beat.sources.map((s, j) => ({ label: en.sources![j]!, href: s.href })), more: en.more };
  }),
};
