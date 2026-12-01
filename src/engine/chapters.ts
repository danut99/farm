import { MISSIONS } from "./missions";

export const CHAPTER_ONE = {
  number: 1,
  title: "Sat și dealuri",
  start: 0,
  intro: "Furtuna a întrerupt drumurile dintre moară, grădină și poștă. Din micul tău atelier pornește prima mașină care le poate lega din nou.",
  ending: "Moara are provizii, grădina este din nou accesibilă, iar ultima scrisoare a ajuns la timp. Cartierul e din nou pe roți, datorită atelierului tău.",
  episodes: [
    { title: "Un atelier, o promisiune", story: "Dimineața de după furtună. Mara de la moară bate la ușa atelierului: înainte să trimită provizii, trebuie să știe dacă drumul mai poate fi parcurs.", outcome: "Ai redeschis drumul spre moară. Mara te trimite la Luca: poșta are o veste pentru vecinii de peste pârâu." },
    { title: "Vestea prin munte", story: "Mara te-a îndrumat spre poștă. Luca știe o scurtătură prin tunelele vechi, dar ridicăturile și bolțile joase cer o mașină atent pregătită.", outcome: "Ai găsit drumul spre poștă. Luca îți încredințează mesajul pentru Ilinca, rămasă dincolo de podul rupt." },
    { title: "Vecina de peste apă", story: "Mesajul lui Luca trebuie să ajungă la Ilinca. Podul grădinii a fost rupt de furtună; trebuie să găsești avântul potrivit ca să treci pe malul celălalt.", outcome: "Ilinca a primit vestea: vecinii pregătesc proviziile. Acum Mara te așteaptă să ajuți la transport." },
    { title: "Provizii pentru vecini", story: "Drumurile sunt verificate. Mara pregătește trei lăzi cu provizii, dar trebuie urcate mai întâi la moară. Prima ta cursă cu încărcătură începe aici.", outcome: "Proviziile au ajuns la moară. Ilinca poate pregăti grădina pentru vecini, dar drumul ei încă este plin de pietre și crengi." },
    { title: "Drumul grădinii", story: "Ilinca pregătește grădina pentru întâlnirea cartierului. Ajungi la ea pe drumul acoperit de resturile furtunii și confirmi că traseul poate fi folosit din nou.", outcome: "Grădina este din nou accesibilă. Mai lipsește un singur lucru: invitația trebuie să ajungă la poștă înainte de ultima cursă." },
    { title: "Ultima scrisoare", story: "Vecinii sunt gata să se întâlnească la grădină. Du invitația la Luca înainte să plece ultima cursă poștală. Tot ce ai învățat trebuie să te aducă la timp.", outcome: "Invitația a ajuns la timp. Pentru prima dată după furtună, moara, grădina și poșta sunt din nou legate." },
  ],
};

export const CHAPTER_TWO = {
  number: 2, start: 6, title: "Șantier",
  intro: "Drumurile satului sunt din nou deschise. Doru pregateste noua cladire a comunitatii, iar atelierul tau primeste primele comenzi de pe santier.",
  ending: "Depozitul functioneaza, podul excavatiei este deschis si materialele au ajuns la fundatie. Echipa poate ridica noua cladire.",
  episodes: [{title: "Prima zi pe santier", story: "Doru te asteapta cu patru caramizi. Deseneaza o remorca cu bena deschisa si pereti care tin materialele. Banda transportoare merge in sens opus, iar poarta utilajelor se deschide periodic. Livreaza materialele cu rabdare.", outcome: "Ai livrat primele materiale. Echipa poate incepe fundatia noii cladiri."},
    {title:"Manevre la depozit",story:"Irina are nevoie de precizie: intra cu spatele la incarcare, apoi opreste cu toate materialele la cantar. Banda transportoare iti pune franarea la incercare.",outcome:"Depozitul poate trimite materiale in siguranta. Urmatoarea livrare merge dincolo de excavatie."},
    {title:"Podul spre fundatie",story:"Doru pregateste fundatia, dar drumul este intrerupt. Incarca la depozit, activeaza podul, traverseaza cu grija si revino cu spatele la descarcare.",outcome:"Podul este deschis, iar caramizile sunt descarcate. Noua cladire a comunitatii poate prinde forma."},
  ],
};
export const CHAPTERS = [CHAPTER_ONE, CHAPTER_TWO];
export function chapterForMission(index: number) { return index >= CHAPTER_TWO.start ? CHAPTER_TWO : CHAPTER_ONE; }

// Keep the full mission board available while working locally.  `MODE` is
// deliberately checked instead of `DEV`, since Vite also marks test runs as
// development-like and those must still exercise the normal progression.
export const developmentMissionAccess = import.meta.env.MODE === "development";

export function missionUnlocked(index: number, completed: string[]) {
  if (index < 0 || index >= MISSIONS.length) return false;
  if (developmentMissionAccess) return true;
  if (index >= CHAPTER_TWO.start && !MISSIONS.slice(0, CHAPTER_TWO.start).every(m => completed.includes(m.course.id))) return false;
  return index === 0 || completed.includes(MISSIONS[index].course.id) || completed.includes(MISSIONS[index - 1].course.id);
}

export function chapterProgress(completed: string[], chapter = CHAPTER_ONE) {
  return MISSIONS.slice(chapter.start, chapter.start + chapter.episodes.length).filter(m => completed.includes(m.course.id)).length;
}
