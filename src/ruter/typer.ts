import type { FerryLoop } from '../data';
import type { StopId } from '../types';

// Rutedata: formatet til /timetable.json (version 1, se docs/adr/0001). Appen sender inn serverens kopi
// eller den innebygde; modulen leser aldri noe selv.
export interface DagLoops { monFri: FerryLoop[]; sat: FerryLoop[]; sun: FerryLoop[] }

export interface Rutedata {
  version: 1;
  generated: string;
  maintenance?: { from: string; to: string };          // Humla-perioden (yyyy-mm-dd)
  engoSeason?: { from: string; to: string };           // Engø-sesongen (mm-dd, hvert år)
  timesFrom?: string;                                  // når gjeldende rutetider trådte i kraft (punktlighet)
  periods: { name: string; from: string; to: string; loops: DagLoops }[]; // daterte sesonger
  summer: { from: string; to: string; loops: DagLoops }; // mm-dd, hvert år
  normal: { loops: DagLoops };
}

// «Nå» i Oslo-tid: dato (yyyy-mm-dd) og minutter etter midnatt
export interface Naa { dato: string; min: number }

export type Dagtype = 'monfri' | 'sat' | 'sun';

export interface Frist {
  dag: 'samme' | 'kvelden-for'; // samme dag som avgangen, eller kvelden før
  kl: string;                   // 'HH:MM'
}

export type Varsel =
  | { type: 'bestilling'; frist: Frist; tekst: string }
  | { type: 'engo'; tekst: string };

export interface Anlop {
  kai: StopId;
  tid: string;              // 'HH:MM'
  retning: 'ut' | 'inn';    // ut fra fastlandet eller inn mot det
}

export interface Rundtur {
  id: string;
  anlop: Anlop[];           // i den rekkefølgen ferga (og bussen) kjører dem
  bestilling: Frist | null; // hele rundturen er en bestillingsavgang
  rodEngo: boolean;         // Engø-anløpet på denne rundturen må bestilles
  merknad: string | null;
}

export interface Reise {
  rundturId: string;
  anlop: Anlop[];           // fra første til siste anløp på strekningen; Tangen inn/ut er slått sammen
  fra: StopId;
  til: StopId;
  avgang: string;           // 'HH:MM'
  ankomst: string;          // 'HH:MM'
  minutter: number;
  dato: string;             // datoen for avgangen (yyyy-mm-dd)
  varsler: Varsel[];
}

export interface Sesong {
  navn: string;             // «Ordinære ruter», «Sommerruter» eller navnet på perioden
  etikett: string;          // navn og datoer: «Sommerruter · 22. juni – 16. aug.»
  ferge: string;
  humla: boolean;
  sommer: boolean;
}

export interface FristStatus {
  pakrevd: boolean;
  passert: boolean;
  frist: Frist | null;
  fristDato: string | null; // datoen fristen gjelder (avgangsdagen eller dagen før)
  dagerTil: number | null;  // dager fra i dag til fristDato
  minIgjen: number | null;  // minutter igjen, bare når fristen er i dag og ikke passert
}
