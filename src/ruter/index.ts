// Rutetabell-modulen: svarer på alt om rutetidene for en dato, gitt rutedata og «nå».
// Rene funksjoner: ingen klokke, lagring eller nettverk her (appens adapter er ./kilde.ts).
// Begrepene (Rundtur, Anløp, Reise, Frist …) er definert i GLOSSARY.md.
import type { FerryLoop } from '../data';
import type { StopId } from '../types';
import { dagerMellom, leggTilDager, tidTilMin, ukedag } from './dato';
import type { Anlop, DagLoops, Dagtype, Frist, FristStatus, Naa, Reise, Rundtur, Rutedata, Sesong, Varsel } from './typer';

export type { Anlop, Dagtype, Frist, FristStatus, Naa, Reise, Rundtur, Rutedata, Sesong, Varsel } from './typer';
export { tidTilMin } from './dato';
export { dagEtikett, fmtCountdown, fristTekst } from './tekst';

// Feltene i en rundtur i kjørerekkefølge: hvilken kai og hvilken retning
const FELT: [keyof FerryLoop, StopId, 'ut' | 'inn'][] = [
  ['bussTbg', 'buss_tbg', 'ut'], ['tenvikUt', 'tenvik', 'ut'], ['vestgardenUt', 'vestgarden', 'ut'], ['albykilenUt', 'albykilen', 'ut'],
  ['tangenVia', 'tangen', 'ut'], ['engoUt', 'engo', 'ut'], ['tangenUt', 'tangen', 'ut'],
  ['tangenInn', 'tangen', 'inn'], ['engoInn', 'engo', 'inn'], ['vestgardenInn', 'vestgarden', 'inn'], ['albykilenInn', 'albykilen', 'inn'],
  ['tenvikInn', 'tenvik', 'inn'], ['bussTenvik', 'buss_tenv', 'inn'],
];
const BUSS: StopId[] = ['buss_tbg', 'buss_tenv'];
const ENGO_SESONG = { from: '04-01', to: '09-28' };
const MND = ['jan.', 'feb.', 'mars', 'april', 'mai', 'juni', 'juli', 'aug.', 'sep.', 'okt.', 'nov.', 'des.'];

export function dagtype(dato: string): Dagtype {
  const d = ukedag(dato);
  return d === 0 ? 'sun' : d === 6 ? 'sat' : 'monfri';
}

const iPeriode = (s: string, p: { from: string; to: string }) => s >= p.from && s <= p.to;
const erHumla = (data: Rutedata, dato: string) => !!data.maintenance && iPeriode(dato, data.maintenance);
const erSommer = (data: Rutedata, dato: string) => iPeriode(dato.slice(5), data.summer);
const erEngoSesong = (data: Rutedata, dato: string) => iPeriode(dato.slice(5), data.engoSeason ?? ENGO_SESONG);

// «17. okt.» fra 'yyyy-mm-dd' eller 'mm-dd'
function kortDato(s: string): string {
  const [m, d] = s.slice(-5).split('-').map(Number);
  return `${d}. ${MND[m - 1]}`;
}
const datoer = (p: { from: string; to: string }) => p.from === p.to ? kortDato(p.from) : `${kortDato(p.from)} – ${kortDato(p.to)}`;

export function sesong(data: Rutedata, dato: string): Sesong {
  const humla = erHumla(data, dato), sommer = erSommer(data, dato);
  const periode = data.periods.find(p => iPeriode(dato, p));
  const [navn, etikett] = periode ? [periode.name, `${periode.name} · ${datoer(periode)}`]
    : sommer ? ['Sommerruter', `Sommerruter · ${kortDato(data.summer.from)} – ${kortDato(data.summer.to)}`]
    : ['Ordinære ruter', 'Ordinære ruter'];
  return { navn, etikett, ferge: humla ? 'MF "Humla"' : 'M/F Jutøya', humla, sommer };
}

function loopsFor(data: Rutedata, dato: string): DagLoops {
  const periode = data.periods.find(p => iPeriode(dato, p));
  if (periode) return periode.loops;
  return erSommer(data, dato) ? data.summer.loops : data.normal.loops;
}

function frist(deadline: FerryLoop['deadline']): Frist {
  if (deadline === 'kvelden før, 20:00') return { dag: 'kvelden-for', kl: '20:00' };
  return { dag: 'samme', kl: deadline === '20:00' ? '20:00' : '18:00' };
}

function tilRundtur(l: FerryLoop): Rundtur {
  const anlop: Anlop[] = [];
  for (const [felt, kai, retning] of FELT) {
    const tid = l[felt];
    if (typeof tid === 'string') anlop.push({ kai, tid, retning });
  }
  return {
    id: l.id, anlop,
    bestilling: l.rowType === 'booking' ? frist(l.deadline) : null,
    rodEngo: l.rowType === 'engo',
    merknad: l.note ?? null,
  };
}

// Fergekaiene som anløpes i sesongen datoen hører til (alle dagtyper), i kjørerekkefølge ut fra Tenvik.
// Brukes til kaivalg, kart og fergestatus, så kaier som ikke anløpes (Tangen mens Humla går til Albykilen) skjules.
const FERGEKAIER: StopId[] = ['tenvik', 'vestgarden', 'albykilen', 'tangen', 'engo'];
export function kaier(data: Rutedata, dato: string): StopId[] {
  const l = loopsFor(data, dato);
  const brukt = new Set<StopId>();
  for (const loop of [...l.monFri, ...l.sat, ...l.sun]) for (const a of tilRundtur(loop).anlop) brukt.add(a.kai);
  return FERGEKAIER.filter(k => brukt.has(k));
}

// Datoen rutetabellen skal vises for: datoen selv, eller neste dag som ikke har egne ruter (julaften o.l.,
// lagt inn som perioder på én dag)
export function tabellDato(data: Rutedata, dato: string): string {
  let d = dato;
  for (let i = 0; i < 14; i++) {
    const p = data.periods.find(x => iPeriode(d, x));
    if (!p || p.from !== p.to) return d;
    d = leggTilDager(d, 1);
  }
  return dato;
}

// Rundturene på datoen (eller en annen dagtype i samme sesong, for rutetabellen)
export function rundturer(data: Rutedata, dato: string, dt: Dagtype = dagtype(dato)): Rundtur[] {
  const loops = loopsFor(data, dato);
  return (dt === 'sat' ? loops.sat : dt === 'sun' ? loops.sun : loops.monFri).map(tilRundtur);
}

function varsler(data: Rutedata, dato: string, r: Rundtur, anlop: Anlop[]): Varsel[] {
  const v: Varsel[] = [];
  const brukerFerga = anlop.filter(a => !BUSS.includes(a.kai)).length >= 2;
  const viaEngo = anlop.some(a => a.kai === 'engo');
  if (r.bestilling && brukerFerga) {
    v.push({ type: 'bestilling', frist: r.bestilling, tekst: r.merknad || 'Må forhåndsbestilles. Ring fergen for å bestille.' });
  }
  if (r.rodEngo && viaEngo) {
    v.push({ type: 'engo', tekst: r.merknad || 'Rød avgang via Engø. Ring fergen for å forhåndsbestille.' });
  } else if (viaEngo && !erEngoSesong(data, dato) && !erHumla(data, dato)) {
    const s = data.engoSeason ?? ENGO_SESONG;
    const kort = (md: string) => kortDato(md).replace(/\.$/, '');
    v.push({ type: 'engo', tekst: `Rød avgang via Engø — kjøres normalt kun ${kort(s.from)}–${kort(s.to)}. Ring fergen for å forhåndsbestille.` });
  }
  return v;
}

// Alle reiser fra en kai til en annen på datoen, sortert etter avgang
export function reiser(data: Rutedata, dato: string, fra: StopId, til: StopId): Reise[] {
  const ut: Reise[] = [];
  for (const r of rundturer(data, dato)) {
    // Korteste strekning fra «fra» til «til» på rundturen
    let best: Anlop[] | null = null, kortest = Infinity;
    r.anlop.forEach((a, i) => {
      if (a.kai !== fra) return;
      for (let j = i + 1; j < r.anlop.length; j++) {
        if (r.anlop[j].kai !== til) continue;
        let min = tidTilMin(r.anlop[j].tid) - tidTilMin(a.tid);
        if (min < 0) min += 1440;
        if (min < kortest) { kortest = min; best = r.anlop.slice(i, j + 1); }
      }
    });
    if (!best) continue;
    // Ankomst og avgang på samme kai (Tangen inn/ut) er ett anløp
    const anlop = (best as Anlop[]).filter((a, i, arr) => i === arr.length - 1 || a.kai !== arr[i + 1].kai);
    ut.push({
      rundturId: r.id, anlop, fra, til,
      avgang: anlop[0].tid, ankomst: anlop[anlop.length - 1].tid, minutter: kortest,
      dato, varsler: varsler(data, dato, r, anlop),
    });
  }
  return ut.sort((a, b) => tidTilMin(a.avgang) - tidTilMin(b.avgang));
}

// De neste avgangene fra nå, over midnatt og inntil en uke fram
export function nesteAvganger(data: Rutedata, naa: Naa, fra: StopId, til: StopId, antall = 1): Reise[] {
  const ut: Reise[] = [];
  for (let d = 0; d < 8 && ut.length < antall; d++) {
    const dag = reiser(data, leggTilDager(naa.dato, d), fra, til);
    for (const r of dag) {
      if (d === 0 && tidTilMin(r.avgang) < naa.min) continue;
      ut.push(r);
      if (ut.length >= antall) break;
    }
  }
  return ut;
}

// Siste avgang i dag som allerede har gått
export function forrigeAvgang(data: Rutedata, naa: Naa, fra: StopId, til: StopId): Reise | null {
  const gatt = reiser(data, naa.dato, fra, til).filter(r => tidTilMin(r.avgang) < naa.min);
  return gatt[gatt.length - 1] ?? null;
}

export function fristStatus(reise: Reise, naa: Naa): FristStatus {
  const v = reise.varsler.find(x => x.type === 'bestilling');
  if (!v || v.type !== 'bestilling') return { pakrevd: false, passert: false, frist: null, fristDato: null, dagerTil: null, minIgjen: null };
  const f = v.frist;
  const fristDato = f.dag === 'samme' ? reise.dato : leggTilDager(reise.dato, -1);
  const dagerTil = dagerMellom(naa.dato, fristDato);
  const igjen = tidTilMin(f.kl) - naa.min;
  const passert = dagerTil < 0 || (dagerTil === 0 && igjen <= 0);
  return { pakrevd: true, passert, frist: f, fristDato, dagerTil, minIgjen: dagerTil === 0 && !passert ? igjen : null };
}

// ── Bestillingsturer ────────────────────────────────────────────────────────

// Et anløp eller en hel tur som bare kjøres når noen har bestilt (til fergedisplayet)
export interface Bestillingstur {
  tid: string;              // 'HH:MM' for første anløp med ferga (eller Engø-anløpet)
  fra: StopId;
  til: StopId;
  type: 'tur' | 'engo';     // hele turen, eller bare Engø-anløpet
  frist: Frist | null;      // fristen for hele turen; Engø har ingen fast frist
}

// Resten av dagens bestillingsturer fra og med minuttet fraMin, sortert etter tid
export function bestillingsturer(data: Rutedata, dato: string, fraMin = 0): Bestillingstur[] {
  const ut: Bestillingstur[] = [];
  const engoRod = !erEngoSesong(data, dato) && !erHumla(data, dato);
  for (const r of rundturer(data, dato)) {
    const ferge = r.anlop.filter(a => !BUSS.includes(a.kai));
    if (ferge.length < 2) continue;
    if (r.bestilling) {
      ut.push({ tid: ferge[0].tid, fra: ferge[0].kai, til: ferge[ferge.length - 1].kai, type: 'tur', frist: r.bestilling });
      continue;
    }
    if (!r.rodEngo && !engoRod) continue;
    for (const a of ferge) if (a.kai === 'engo') ut.push({ tid: a.tid, fra: 'engo', til: 'engo', type: 'engo', frist: null });
  }
  return ut.filter(b => tidTilMin(b.tid) >= fraMin).sort((a, b) => tidTilMin(a.tid) - tidTilMin(b.tid));
}
