// Bygger innholdet i /timetable.json fra rutetidene i data.ts (brukes av Vite ved bygg),
// så den installerte appen henter de samme rutetidene som nettsiden. Formatet er låst til version 1
// så lenge gamle app-versjoner er i bruk (docs/adr/0001).
import {
  monFriLoops, satLoops, sunLoops,
  summerMonFriLoops, summerSatLoops, summerSunLoops,
  humlaMonFriLoops, humlaSatLoops, humlaSunLoops, TIMES_FROM,
  albyMonFriLoops, albySatLoops, albySunLoops,
  SUMMER, MAINTENANCE, HUMLA_TANGEN, HUMLA_ALBYKILEN, HELLIGDAGER, ENGO_SEASON,
} from './data';
import type { Rutedata } from './ruter/typer';

export function buildRemoteTimetable(): Rutedata {
  return {
    version: 1,
    generated: new Date().toISOString(),
    maintenance: MAINTENANCE,
    engoSeason: ENGO_SEASON,
    timesFrom: TIMES_FROM,
    // Første treff gjelder: enkeltdager først, så Humla-delperiodene. Albykilen-feltene er nye (docs/adr/0002).
    periods: [
      ...HELLIGDAGER.map(h => ({ name: h.name, from: h.date, to: h.date, loops: { monFri: h.loops, sat: h.loops, sun: h.loops } })),
      { name: 'MF "Humla" · Albykilen', from: HUMLA_ALBYKILEN.from, to: HUMLA_ALBYKILEN.to, loops: { monFri: albyMonFriLoops, sat: albySatLoops, sun: albySunLoops } },
      { name: 'MF "Humla"', from: HUMLA_TANGEN.from, to: HUMLA_TANGEN.to, loops: { monFri: humlaMonFriLoops, sat: humlaSatLoops, sun: humlaSunLoops } },
    ],
    summer: { ...SUMMER, loops: { monFri: summerMonFriLoops, sat: summerSatLoops, sun: summerSunLoops } },
    normal: { loops: { monFri: monFriLoops, sat: satLoops, sun: sunLoops } },
  };
}
