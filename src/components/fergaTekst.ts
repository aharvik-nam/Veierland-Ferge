// Tekstene for Ferga nå-modulen (src/ferga). Modulen gir tall og kaier; her blir de til norsk.
import { stopsMap } from '../ferryData';
import type { Forsinkelse, Status, Tidsfelt } from '../ferga';

export function hhmm(min: number): string {
  const m = ((Math.round(min) % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

export function statusTekst(s: Status): string {
  switch (s.tilstand) {
    case 'utenfor': return 'Utenfor ruteområdet';
    case 'ved-kai': return `Ligger ved ${stopsMap[s.kai!]}`;
    case 'pause': return `Ligger ved ${stopsMap[s.kai!]} (pause)`;
    case 'stille': return 'Ligger stille';
    case 'underveis': return s.mot ? `På vei mot ${stopsMap[s.mot]}` : 'Underveis';
  }
}

// «3 min siden»; gammel (stale) etter 15 min. Bare visning: utregningene bruker FERSK_MIN i modulen.
export function alderTekst(alder: number): { short: string; stale: boolean } {
  const m = Math.round(alder);
  if (m < 1) return { short: 'Nå', stale: false };
  if (m < 60) return { short: `${m} min siden`, stale: m > 15 };
  return { short: `${Math.floor(m / 60)} t siden`, stale: true };
}

// reason: «Ferga har ikke gått fra Tangen ennå», short: «ca. 6 min forsinket», text: begge deler
export function forsinkelseTekst(d: Forsinkelse): { reason: string; short: string; text: string } {
  const navn = stopsMap[d.kai];
  const reason = d.grunn === 'ved-kai' ? `Ferga har ikke gått fra ${navn} ennå`
    : d.grunn === 'paa-vei' ? `Ferga er på vei til ${navn}`
    : `Ferga er ikke kommet til ${navn} ennå`;
  const short = `${d.omtrent} ${d.min} min forsinket`;
  return { reason, short, text: `${reason}, ${short}` };
}

// Ett felt over kartet («Gikk fra Tenvik 10:12 · rute 10:00») og den korte teksten ved kaia («gikk 10:12»)
export interface TidsfeltTekst { kai: Tidsfelt['kai']; label: string; time: string; sub: string | null; late: boolean; tag: string }

export function tidsfeltTekst(t: Tidsfelt): TidsfeltTekst {
  const navn = stopsMap[t.kai];
  switch (t.type) {
    case 'gikk':
      return { kai: t.kai, label: `Gikk fra ${navn}`, time: hhmm(t.tid), sub: t.rute != null ? `rute ${hhmm(t.rute)}` : null, late: t.sen, tag: `gikk ${hhmm(t.tid)}` };
    case 'ankommer':
      return { kai: t.kai, label: `Ankommer ${navn}`, time: `ca. ${hhmm(t.tid)}`, sub: t.rute != null ? `rute ${hhmm(t.rute)}` : null, late: t.sen, tag: `ca. ${hhmm(t.tid)}` };
    case 'kom':
      return { kai: t.kai, label: `Kom til ${navn}`, time: hhmm(t.tid), sub: null, late: false, tag: `kom ${hhmm(t.tid)}` };
    case 'neste-avgang':
      return {
        kai: t.kai,
        label: t.passert ? 'Skulle gått' : t.her ? 'Neste avgang' : `Neste avgang fra ${navn}`,
        time: hhmm(t.tid),
        sub: t.passert ? 'har ikke gått ennå' : t.bestilling ? 'må bestilles' : null,
        late: t.passert,
        tag: `går ${hhmm(t.tid)}`,
      };
  }
}
