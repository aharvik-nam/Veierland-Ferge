// Ferga nå-modulen: hvor ferga er og hva det betyr for rutetidene, ut fra AIS og dagens rundturer.
// Rene funksjoner: ingen klokke, nettverk eller tekst her. Appens adapter er ./kilde.ts (useFergaNaa),
// og tekstene lages i komponentene (src/components/fergaTekst.ts). Begrepene står i GLOSSARY.md.
import { AT_QUAY_KM, haversineKm, stopCoords } from '../ferryData';
import { dagerMellom, tidTilMin } from '../ruter/dato';
import type { Naa, Reise, Rundtur } from '../ruter/typer';
import type { StopId } from '../types';
import type { FaktiskAnlop, FergaNaa, Forsinkelse, NesteAnlop, Posisjon, Spor, Status, Tidsfelt } from './typer';

export type { FaktiskAnlop, FergaNaa, Forsinkelse, NesteAnlop, Posisjon, Spor, Status, Tidsfelt, Tilstand } from './typer';

// Én grense for alt som regnes ut av posisjonen (ankomst, forsinkelse, tider i kartet, neste anløp).
// Teksten «gammel posisjon» i appen bruker sin egen, lengre grense og er bare visning.
export const FERSK_MIN = 5;
export const I_FART_KNOP = 1.5;      // under dette ligger ferga stille
const KJEGLE_GRADER = 60;            // en kai er «foran» ferga når den ligger innenfor ±60° av kursen
const UTENFOR_KM = 6;
const BUSS: StopId[] = ['buss_tbg', 'buss_tenv'];
const FERGEKAIER: StopId[] = ['tenvik', 'vestgarden', 'albykilen', 'tangen', 'engo'];

// ── Geometri ────────────────────────────────────────────────────────────────

const km = (p: { lat: number; lng: number }, kai: StopId) => haversineKm(p.lat, p.lng, stopCoords[kai].lat, stopCoords[kai].lng);
const vedKai = (p: { lat: number; lng: number }, kai: StopId) => km(p, kai) <= (AT_QUAY_KM[kai] ?? 0.03);

function retning(p: { lat: number; lng: number }, kai: StopId): number {
  const r = Math.PI / 180, q = stopCoords[kai];
  const y = Math.sin((q.lng - p.lng) * r) * Math.cos(q.lat * r);
  const x = Math.cos(p.lat * r) * Math.sin(q.lat * r) - Math.sin(p.lat * r) * Math.cos(q.lat * r) * Math.cos((q.lng - p.lng) * r);
  return (Math.atan2(y, x) / r + 360) % 360;
}

function vinkel(a: number, b: number): number {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
}

const iFart = (p: Posisjon) => p.fart != null && p.fart >= I_FART_KNOP;

// Er kaia foran ferga (innenfor kjeglen rundt kursen)?
function foran(p: Posisjon, kai: StopId): boolean {
  return iFart(p) && p.kurs != null && vinkel(p.kurs, retning(p, kai)) < KJEGLE_GRADER;
}

// ── Tid ─────────────────────────────────────────────────────────────────────

// Minutter siden posisjonen ble målt
export function alder(p: Posisjon, naa: Naa): number {
  return dagerMellom(p.tid.dato, naa.dato) * 1440 + naa.min - p.tid.min;
}

const fersk = (p: Posisjon | null, naa: Naa): p is Posisjon => p != null && alder(p, naa) <= FERSK_MIN;

// Den nyeste av to posisjoner (fra /api/ferry og fra sporet)
export function nyestePosisjon(a: Posisjon | null, b: Posisjon | null): Posisjon | null {
  if (!a || !b) return a ?? b;
  return dagerMellom(a.tid.dato, b.tid.dato) * 1440 + b.tid.min - a.tid.min > 0 ? b : a;
}

// Beregnet ankomst til kaia: 15 % lenger enn luftlinja, minst 5 knop (ferga akselererer og bremser).
// Gir minutter etter midnatt på datoen i «nå».
export function beregnetAnkomst(p: Posisjon, kai: StopId, naa: Naa): number {
  return naa.min - alder(p, naa) + km(p, kai) * 1.15 / (Math.max(p.fart ?? 0, 5) * 1.852) * 60;
}

// ── Rundturer som anløp i minutter ──────────────────────────────────────────

// Kaiene som har anløp i dagens rundturer
function kaierIBruk(rundturer: Rundtur[]): StopId[] {
  const brukt = new Set(rundturer.flatMap(r => r.anlop.map(a => a.kai)));
  const kaier = FERGEKAIER.filter(k => brukt.has(k));
  return kaier.length ? kaier : FERGEKAIER;
}

interface Kall { kai: StopId; ank: number; avg: number }
// valgfri(i): avgangen fra anløp i går bare når noen har bestilt (bestillingsavgang eller rød Engø-tur)
interface Runde { kall: Kall[]; valgfri: (i: number) => boolean; bestilling: boolean }

function runder(rundturer: Rundtur[]): Runde[] {
  return rundturer.map(r => {
    const kall: Kall[] = [];
    for (const a of r.anlop) {
      if (BUSS.includes(a.kai)) continue;
      const m = tidTilMin(a.tid);
      const forrige = kall[kall.length - 1];
      if (forrige?.kai === a.kai) forrige.avg = m; else kall.push({ kai: a.kai, ank: m, avg: m });
    }
    const bestilling = r.bestilling != null;
    const valgfri = (i: number) => bestilling || (r.rodEngo && (kall[i].kai === 'engo' || kall[i + 1]?.kai === 'engo'));
    return { kall, valgfri, bestilling };
  });
}

const dagensSpor = (f: FergaNaa): Spor | null => (f.spor && f.spor.dato === f.naa.dato ? f.spor : null);

// ── Status ──────────────────────────────────────────────────────────────────

export function status(f: FergaNaa): Status | null {
  const p = f.posisjon;
  if (!p) return null;
  const a = alder(p, f.naa);
  const s = (tilstand: Status['tilstand'], kai: StopId | null = null, mot: StopId | null = null): Status =>
    ({ tilstand, kai, mot, fart: p.fart, alder: a, fersk: a <= FERSK_MIN });

  const iBruk = kaierIBruk(f.rundturer);
  if (Math.min(...iBruk.map(k => km(p, k))) > UTENFOR_KM) return s('utenfor');
  if (!iFart(p)) {
    const her = FERGEKAIER.find(k => vedKai(p, k));
    if (!her) return s('stille');
    return s(iBruk.includes(her) ? 'ved-kai' : 'pause', her);
  }
  // Nærmeste kai foran baugen (kaiene ligger nesten på linje, så ta den første)
  const mot = iBruk.filter(k => km(p, k) > 0.2 && foran(p, k)).sort((x, y) => km(p, x) - km(p, y))[0] ?? null;
  return s('underveis', null, mot);
}

// ── Forsinkelse for en Avgang ───────────────────────────────────────────────

// Kaia og rutetiden ferga går fra på reisen (første anløp som ikke er en bussholdeplass)
function pastigning(r: Reise): { kai: StopId; tid: number } | null {
  const a = r.anlop.find(x => !BUSS.includes(x.kai));
  return a ? { kai: a.kai, tid: tidTilMin(a.tid) } : null;
}

// Sporet trengs bare fra 20 min før til 15 min etter avgangen (i dag)
export function trengerSpor(r: Reise | null, naa: Naa): boolean {
  const b = r && pastigning(r);
  return !!b && r!.dato === naa.dato && naa.min >= b.tid - 20 && naa.min <= b.tid + 15;
}

// Er avgangen forsinket akkurat nå? Bare fra 20 min før til 15 min etter, med fersk posisjon og dagens spor.
export function forsinkelse(f: FergaNaa, r: Reise | null): Forsinkelse | null {
  const b = r && pastigning(r);
  const spor = dagensSpor(f), p = f.posisjon, naa = f.naa;
  if (!r || !b || !spor || r.dato !== naa.dato || !fersk(p, naa)) return null;
  if (naa.min < b.tid - 20 || naa.min > b.tid + 15) return null;

  const her = spor.anlop.filter(a => a.kai === b.kai);
  if (her.some(a => a.gikk != null && a.gikk >= b.tid - 5)) return null; // har allerede gått
  if (her.some(a => a.gikk == null)) {
    const sen = Math.round(naa.min - b.tid);
    return sen >= 2 ? { kai: b.kai, min: sen, grunn: 'ved-kai', omtrent: 'ca.' } : null;
  }
  if (foran(p, b.kai)) {
    const sen = Math.round(beregnetAnkomst(p, b.kai, naa) + 1 - b.tid); // + ett minutt ved kaia
    return sen >= 3 ? { kai: b.kai, min: sen, grunn: 'paa-vei', omtrent: 'ca.' } : null;
  }
  const sen = Math.round(naa.min - b.tid);
  return sen >= 2 ? { kai: b.kai, min: sen, grunn: 'ikke-kommet', omtrent: 'minst' } : null;
}

// ── Tider i kartet ──────────────────────────────────────────────────────────

// Venstre: der ferga gikk fra (eller ligger). Høyre: der den skal (eller neste avgang).
export function kartTider(f: FergaNaa): Tidsfelt[] {
  const spor = dagensSpor(f), p = f.posisjon, naa = f.naa;
  if (!spor || !fersk(p, naa)) return [];
  const rr = runder(f.rundturer);
  const sist: FaktiskAnlop | undefined = spor.anlop[spor.anlop.length - 1];
  const felt: Tidsfelt[] = [];

  if (iFart(p)) {
    // Gikk fra: siste kai i sporet, hvis den har gått derfra for under 40 min siden
    if (!sist || sist.gikk == null || naa.min - sist.gikk > 40) return [];
    const fra = sist.kai, t = sist.gikk;
    let mot = status(f)?.mot ?? null;
    if (mot === fra) mot = null;
    // Rutetiden ferga trolig kjører: avgang fra samme kai inntil 30 min før eller 5 min etter, helst med målet videre i turen
    let best: { r: Runde; i: number; poeng: number } | null = null;
    for (const r of rr) r.kall.forEach((c, i) => {
      if (c.kai !== fra || i === r.kall.length - 1 || c.avg < t - 30 || c.avg > t + 5) return;
      const nar = mot != null && r.kall.slice(i + 1).some(n => n.kai === mot);
      const poeng = Math.abs(t - c.avg) + (nar || mot == null ? 0 : 100);
      if (!best || poeng < best.poeng) best = { r, i, poeng };
    });
    const b = best as { r: Runde; i: number } | null;
    const ruteAvg = b ? b.r.kall[b.i].avg : null;
    felt.push({ type: 'gikk', kai: fra, tid: t, rute: ruteAvg, sen: ruteAvg != null && t - ruteAvg > 2 });
    if (mot) {
      const eta = beregnetAnkomst(p, mot, naa);
      const ruteAnk = b ? b.r.kall.slice(b.i + 1).find(n => n.kai === mot)?.ank ?? null : null;
      felt.push({ type: 'ankommer', kai: mot, tid: eta, rute: ruteAnk, sen: ruteAnk != null && eta - ruteAnk > 2 });
    }
    return felt;
  }

  // Ligger ved kaia
  const her = FERGEKAIER.find(k => vedKai(p, k));
  if (!her) return [];
  const kom = sist && sist.kai === her && sist.gikk == null ? sist.ankom : null;
  if (kom != null) felt.push({ type: 'kom', kai: her, tid: kom });

  // Neste avgang herfra. En avgang som bare går ved bestilling, regnes som droppet 3 min etter rutetiden; ellers venter vi 15 min.
  const nesteFra = (kai: StopId | null, tidligst: (valgfri: boolean) => number) => {
    let neste: { kai: StopId; avg: number; valgfri: boolean } | null = null;
    for (const r of rr) r.kall.forEach((c, i) => {
      if ((kai && c.kai !== kai) || i === r.kall.length - 1) return;
      const valgfri = r.valgfri(i);
      if (c.avg < tidligst(valgfri)) return;
      if (!neste || c.avg < neste.avg) neste = { kai: c.kai, avg: c.avg, valgfri };
    });
    return neste as { kai: StopId; avg: number; valgfri: boolean } | null;
  };
  // Ligger den på en kai uten avganger (pause ved Vestgården mens Humla seiler): neste avgang uansett kai
  const neste = nesteFra(her, v => Math.max((kom ?? naa.min) - 10, naa.min - (v ? 3 : 15))) ?? nesteFra(null, () => naa.min);
  if (neste) felt.push({ type: 'neste-avgang', kai: neste.kai, tid: neste.avg, her: neste.kai === her, bestilling: neste.valgfri, passert: neste.avg < naa.min });
  return felt;
}

// ── Neste anløp ─────────────────────────────────────────────────────────────

// Fergens neste anløp etter rutetabellen. Rundturene legges etter hverandre, og ligger ferga ved samme
// kai mellom to turer, blir det ett anløp. Er ferga underveis, får anløpet den er på vei til Beregnet ankomst.
export function nesteAnlop(f: FergaNaa, antall = 8): NesteAnlop[] {
  const naa = f.naa;
  const rr = runder(f.rundturer).filter(r => r.kall.length > 1).sort((a, b) => a.kall[0].avg - b.kall[0].avg);
  const flat: NesteAnlop[] = [];
  for (const r of rr) {
    const siste = r.kall.length - 1;
    r.kall.forEach((c, i) => {
      // Hele bestillingsturer, og Engø på røde turer, kjøres bare ved bestilling. Tangen etterpå er fast.
      const bestilling = r.bestilling || (c.kai === 'engo' && ((i > 0 && r.valgfri(i - 1)) || r.valgfri(i)));
      const forrige = flat[flat.length - 1];
      if (i === 0 && forrige && forrige.kai === c.kai && c.avg >= forrige.ankomst) {
        forrige.avgang = c.avg; forrige.bestilling = forrige.bestilling && bestilling; return;
      }
      flat.push({ kai: c.kai, ankomst: c.ank, avgang: i === siste ? c.ank : c.avg, bestilling, beregnet: null });
    });
  }
  if (!flat.length) return [];

  let start = -1;
  const p = f.posisjon;
  if (fersk(p, naa)) {
    const s = status(f);
    if (iFart(p) && s?.mot) {
      // På vei til en kai: anløpet der som passer best med beregnet ankomst
      const eta = beregnetAnkomst(p, s.mot, naa);
      let best = Infinity;
      flat.forEach((c, i) => {
        const d = Math.abs(c.ankomst - eta);
        if (c.kai === s.mot && c.ankomst >= eta - 45 && c.ankomst <= eta + 30 && d < best) { best = d; start = i; }
      });
      if (start >= 0) flat[start] = { ...flat[start], beregnet: eta };
    } else if (!iFart(p)) {
      // Ligger ved en kai: anløpet der med neste avgang (bestillingsavganger regnes som droppet 3 min etter rutetiden)
      const her = FERGEKAIER.find(k => vedKai(p, k));
      if (her) start = flat.findIndex(c => c.kai === her && c.avgang >= naa.min - (c.bestilling ? 3 : 15));
    }
  }
  if (start < 0) start = flat.findIndex(c => c.avgang >= naa.min);
  return start < 0 ? [] : flat.slice(start, start + antall);
}
