// Bygger innholdet i /timetable.json fra rutetidene i data.ts (brukes av Vite ved bygg),
// så den installerte appen henter de samme rutetidene som nettsiden. Formatet er låst til version 1
// så lenge gamle app-versjoner er i bruk (docs/adr/0001).
import {
  monFriLoops, satLoops, sunLoops,
  summerMonFriLoops, summerSatLoops, summerSunLoops,
  humlaMonFriLoops, humlaSatLoops, humlaSunLoops, TIMES_FROM,
  SUMMER, MAINTENANCE, ENGO_SEASON,
} from './data';
import type { Rutedata } from './ruter/typer';

export function buildRemoteTimetable(): Rutedata {
  return {
    version: 1,
    generated: new Date().toISOString(),
    maintenance: MAINTENANCE,
    engoSeason: ENGO_SEASON,
    timesFrom: TIMES_FROM,
    periods: [
      { name: 'MF "Humla"', from: MAINTENANCE.from, to: MAINTENANCE.to, loops: { monFri: humlaMonFriLoops, sat: humlaSatLoops, sun: humlaSunLoops } },
    ],
    summer: { ...SUMMER, loops: { monFri: summerMonFriLoops, sat: summerSatLoops, sun: summerSunLoops } },
    normal: { loops: { monFri: monFriLoops, sat: satLoops, sun: sunLoops } },
  };
}
