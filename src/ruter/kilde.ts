// Appens adapter til Rutetabell-modulen: hvilke rutedata som gjelder, og hva klokka er i Oslo.
import { remoteTimetable } from '../remoteTimetable';
import { buildRemoteTimetable } from '../timetableJson';
import type { Naa, Rutedata } from './typer';

let innebygd: Rutedata | null = null;

// Serverens rutetider (timetable.json) når appen har hentet dem, ellers de innebygde
export function rutedata(): Rutedata {
  return remoteTimetable() ?? (innebygd ??= buildRemoteTimetable());
}

const OSLO = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Oslo', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

// Et tidspunkt som dato og minutter i Oslo-tid
export function naa(tid: Date = new Date()): Naa {
  const p = Object.fromEntries(OSLO.formatToParts(tid).map(x => [x.type, x.value]));
  return { dato: `${p.year}-${p.month}-${p.day}`, min: Number(p.hour) * 60 + Number(p.minute) };
}
