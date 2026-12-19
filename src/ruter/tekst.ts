import { dagerMellom, ukedag } from './dato';
import type { FristStatus, Naa } from './typer';

const DAGER = ['søndag', 'mandag', 'tirsdag', 'onsdag', 'torsdag', 'fredag', 'lørdag'];
const MND_KORT = ['jan', 'feb', 'mar', 'apr', 'mai', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'des'];

export function fmtCountdown(mins: number): string {
  if (mins <= 0) return 'Nå';
  const h = Math.floor(mins / 60), m = mins % 60;
  if (h > 0) return `${h} t ${String(m).padStart(2, '0')} min`;
  return `${m} min`;
}

// «I dag», «I morgen» eller «Tirsdag 25. mai»
export function dagEtikett(dato: string, naa: Naa): string {
  const diff = dagerMellom(naa.dato, dato);
  if (diff === 0) return 'I dag';
  if (diff === 1) return 'I morgen';
  const d = DAGER[ukedag(dato)];
  return `${d.charAt(0).toUpperCase()}${d.slice(1)} ${Number(dato.slice(8))}. ${MND_KORT[Number(dato.slice(5, 7)) - 1]}`;
}

// Hvor lenge det er igjen til Fristen, i ord
export function fristTekst(s: FristStatus): string {
  if (!s.pakrevd || !s.frist) return '';
  if (s.passert) return 'Bestillingsfristen er passert';
  const kl = s.frist.kl;
  if (s.frist.dag === 'samme') {
    if (s.dagerTil === 0) return `${fmtCountdown(s.minIgjen ?? 0)} igjen til fristen (kl. ${kl})`;
    if (s.dagerTil === 1) return `Må bestilles innen kl. ${kl} på avreisedagen (frist i morgen kl. ${kl})`;
    return `Må bestilles innen kl. ${kl} på avreisedagen`;
  }
  if (s.dagerTil === 0) return `Ring i kveld — frist kl. ${kl} (${fmtCountdown(s.minIgjen ?? 0)} igjen)`;
  return `Må bestilles kvelden før innen kl. ${kl}`;
}
