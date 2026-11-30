import { CONSTRUCTION_DELIVERY, CONSTRUCTION_DEPOT, CONSTRUCTION_BRIDGE } from "./construction";
import { course, type Course } from "./courses";
import { FIRST_JOURNEY } from "./first-journey";
import { CREEK_JOURNEY, CARGO_JOURNEY, GARDEN_JOURNEY, EXPRESS_JOURNEY } from "./chapter-routes";
import { SECOND_JOURNEY } from "./second-journey";

export interface Mission {
  course: Course;
  client: string;
  request: string;
  advice: string;
  achievement: string;
  icon: string;
  objective: string;
  success: string;
  preparation: string;
}

const meadow = { sky: "#ffd447", far: "#ffb72e", ground: "#1fb673", sun: "#ff5436" };
export const MISSIONS: Mission[] = [
  {
    course: FIRST_JOURNEY,
    client: "Mara · moara din cartier", icon: "☀",
    objective: "Condu de la atelier până la steagul de lângă moară.",
    success: "Treci de linia de sosire cu vehiculul. Nu există limită de timp și nu ai încărcătură.",
    preparation: "O mașină stabilă, cu două roți. Drumul are denivelări mici, un pod întreg și două pietre joase. Nu ai de sărit peste goluri.",
    request: "Drumul spre moară e plin de denivelări. Poți construi ceva care ajunge până la mine?",
    advice: "Două roți și o caroserie joasă sunt un început bun. Nu ai limită de timp pentru a reuși.",
    achievement: "A ajuns la moara de după deal.",
  },
  {
    course: SECOND_JOURNEY,
    client: "Luca · poșta din orașul vechi", icon: "⌒",
    objective: "Traversează cele două tunele și ajungi la steagul dincolo de scurtătură.",
    success: "Treci prin ambele tunele, peste trepte și balansoar, până la linia de sosire. Fără termen limită.",
    preparation: "Primul tunel are 2,65 m, iar al doilea e mai lung și mai jos (2,50 m), cu trepte, balansoar și un deal mai abrupt între ele.",
    request: "Am găsit o scurtătură cu două tunele spre poștă. Mașinile înalte nu încap sub bolțile vechi, iar drumul e mai greu ca spre moară. Încape invenția ta?",
    advice: "Frânează înainte de ridicătura de la primul tunel: cu prea multă viteză sari în plafon. Folosește stânga pentru a frâna, apoi accelerează ușor. La pietre, retrage-te și ia avânt dacă te blochezi. Gabarit: 2,65 m și 2,50 m.",
    achievement: "A trecut prin tunelele vechi.",
  },
  {
    course: CREEK_JOURNEY,
    client: "Ilinca · grădina de peste pârâu", icon: "≈",
    objective: "Treci întreruperea podului și ajungi la grădina de pe malul opus.",
    success: "Aterizează pe celălalt mal și treci de steag. Dacă cazi în pârâu, reîncerci gratuit.",
    preparation: "Pod rupt: gol de 6 m. Montează raportul lung gratuit sau motorul V6. Pe rampă urmărește aproximativ 29 km/h; după aterizare frânează pentru a stabiliza mașina înainte de noroi.",
    request: "O bucată din pod a căzut în apă. Am nevoie de o invenție care poate ajunge pe celălalt mal.",
    advice: "Pietrele din noroi cer accelerație dozată. Ieși pe porțiunea curată și ia avânt pentru cei 6 m. Fără viteză suficientă cazi în apă; ținutul accelerației după aterizare poate bloca mașina în următoarea zonă de noroi.",
    achievement: "A trecut podul rupt de peste pârâu.",
  },
  {
    course: CARGO_JOURNEY,
    client: "Mara · moara din cartier", icon: "▣",
    objective: "Transportă cele trei lăzi de provizii până la moară, în vârful dealului.",
    success: "Ajungi cu toate cele trei lăzi. Înclinarea excesivă le desprinde; încetinește înainte de denivelările abrupte și păstrează încărcătura stabilă.",
    preparation: "Obligatoriu: suspensie ranforsată și minimum 125% cuplu. Raportul scurt este gratuit; un motor mai puternic este o alternativă pentru cuplu.",
    request: "Drumurile sunt verificate. Acum mă ajuți să duc trei lăzi de provizii până sus?",
    advice: "Încărcătura este fragilă. La zona marcată ÎNCET, frânează înainte de denivelări. Înclinarea peste aproximativ 24° desprinde lăzile. Raportul scurt și suspensia ranforsată ajută la urcare.",
    achievement: "A urcat la moară cu trei lăzi.",
  },
  {
    course: GARDEN_JOURNEY,
    client: "Ilinca · grădina de peste pârâu", icon: "✿",
    objective: "Traversează pietrele, treptele și buștenii până la grădina Ilincăi.",
    success: "Treci de steagul de la capătul drumului. Fără încărcătură și fără termen limită.",
    preparation: "Obligatoriu: suspensie off-road. Ploaia reduce aderența, iar rafalele se simt pe culme. Roțile mai mari ajută la trepte și pietre.",
    request: "După furtună au ajuns pietre și crengi pe drum. Poți veni din nou la grădină?",
    advice: "Montează suspensia off-road la Elevator. Frânează înainte de lemne, iar pe pod evită accelerația bruscă. Vântul împinge mașina în zonele deschise.",
    achievement: "A traversat drumul deteriorat al grădinii.",
  },
  {
    course: EXPRESS_JOURNEY,
    client: "Luca · poșta din orașul vechi", icon: "◷",
    objective: "Pleacă din grădină și treci podul rupt și tunelul până la poștă în maximum 34 de secunde.",
    success: "Treci de linia de sosire în cel mult 34 s. Cronometrul pornește la prima accelerație.",
    preparation: "Minimum 135% viteză: motor V6 cu raport lung, plus suspensie off-road. Caroseria trebuie să încapă în tunelul de 2,50 m. Frânează la primul pod ud și după săritura de 6 m.",
    request: "Ultima cursă pleacă în curând. Poți ajunge înainte să închidem?",
    advice: "Termen: 34 secunde. Alternează accelerația pe drept cu frânarea la poduri și după aterizare. Recuperează timpul pe porțiunile curate; noroiul, săritura și tunelul cer o mașină rapidă, compactă și stabilă.",
    achievement: "A ajuns la poștă înainte de închidere.",
  },
  {
    course: CONSTRUCTION_DELIVERY,
    client: "Doru - seful de santier", icon: "⚒",
    objective: "Deseneaza o autoutilitara cu bena sau remorca si livreaza toate cele patru caramizi la fundatie.",
    success: "Incarci la macara si ajungi la steag cu toate cele patru caramizi in remorca. Materialele sunt libere: aluneca, sar si pot cadea. Fara limita de timp.",
    preparation: "Apasa Autoutilitara in editor. Deseneaza o bena deschisa pe aceeasi caroserie sau o remorca separata cu roti proprii. Sunt acceptate si liniile deschise in forma de U. Cupla este automata. La inceput opreste cu centrul benei sub macara, la 5 m, timp de 1,5 s pentru incarcare. Poti modifica modelul gratuit de utilitara cu remorca. Nitro este optional.",
    request: "Refacem cladirea comunitatii. Adu caramizile in remorca prin zona utilajelor, cu grija la banda si la poarta automata!",
    advice: "Accelereaza pe banda care merge inapoi. Urca spre poarta, apoi franeaza la coborare. Podul de scanduri se lasa sub greutate: traverseaza incet, fara sa pierzi caramizile.",
    achievement: "A livrat primele materiale pentru noua cladire a comunitatii.",
  },
  {
    course: CONSTRUCTION_DEPOT,client:"Irina - responsabila depozitului",icon:"⚖",
    objective:"Incarca materialele, urca rampa depozitului, controleaza incarcatura si opreste la cantar.",
    success:"Aliniaza centrul benei la INCARCARE, la 16 m, si stai 1,5 s. Opreste la controlul incarcaturii la 60 m, apoi la cantar la 73 m. Livreaza toate materialele.",
    preparation:"Bena sau remorca cu margini. Suspensia ranforsata si raportul scurt sunt recomandate. Nu este nevoie de nitro.",
    request:"Materialele sunt in depozit. Vino cu bena sub zona de incarcare, apoi treci pe la cantar inainte sa iesi.",
    advice:"Pozitioneaza bena sub macara. Urca rampa cu grija; pe platou, banda te impinge inainte. Franeaza la coborare, opreste la control, treci incet peste platforma basculanta si opreste la cantar. Pastreaza toate caramizile in bena.",
    achievement:"A incarcat prin pozitionare precisa si a cantarit prima livrare a depozitului.",
  },
  {
    course: CONSTRUCTION_BRIDGE,client:"Doru - fundatia noua",icon:"⚒",
    objective:"Incarca materialele, activeaza podul peste excavatie, traverseaza rampa si descarca prin pozitionare precisa.",
    success:"Aliniaza bena sub macara la 16 m. Opreste la 44 m pentru activarea podului si asteapta ridicarea lui. Aliniaza centrul benei la 110 m si stai 2 s pentru descarcare, din orice directie. Apoi mergi la steag.",
    preparation:"Autoutilitara stabila, cu bena sau remorca. Suspensie ranforsata recomandata. Nitro optional; evita-l cu incarcatura pe pod si la coborare.",
    request:"Excavatia taie drumul spre fundatie. Activeaza podul utilajelor si adu caramizile la zona de descarcare.",
    advice:"Sunt trei opriri obligatorii. Podul are nevoie de 3 s sa se ridice. Dozeaza acceleratia pe rampa si franeaza inainte de coborare; la destinatie trebuie sa aliniezi centrul benei sub macara. Nu pierde materialele.",
    achievement:"A deschis traversarea excavatiei si a descarcat materialele la fundatie.",
  },
];

export const TEST_TRACK = course("workshop-test-v1", "Pista atelierului", "Dreaptă, denivelare, pantă și pietre. Testezi gratuit, oricât.", meadow, [15, 25],
  b => b.flat(8).hill(6, 0.45).flat(4).slope(7, 1).flat(3).slope(7, -1).obstacles("rock", 2, 0.16).flat(5));
