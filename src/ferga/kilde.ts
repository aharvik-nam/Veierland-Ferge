// Appens adapter til Ferga nå-modulen: henter posisjon (/api/ferry) og spor (/api/ferry-history?live=1),
// gjør dem om til modulens typer og setter sammen FergaNaa med dagens rundturer og klokka.
// Hver adresse hentes av én felles henter uansett hvor mange komponenter som bruker den.
import { useEffect, useState } from 'react';
import { API_BASE } from '../platform';
import { rundturer } from '../ruter';
import { naa as osloNaa, rutedata } from '../ruter/kilde';
import type { Naa } from '../ruter/typer';
import type { StopId } from '../types';
import { nyestePosisjon } from './index';
import type { FergaNaa, Posisjon, Spor } from './typer';

const HENT_MS = 15_000;

// ── Felles henter per adresse ───────────────────────────────────────────────

interface Henter { verdi: unknown; lyttere: Set<() => void>; stopp: (() => void) | null }
const hentere = new Map<string, Henter>();

function start(url: string, h: Henter) {
  let levende = true;
  const hent = async () => {
    if (document.visibilityState !== 'visible') return;
    try {
      const res = await fetch(url);
      if (!res.ok) return;
      const data = await res.json();
      if (!levende) return;
      h.verdi = data;
      h.lyttere.forEach(l => l());
    } catch { /* uten nett: behold siste svar */ }
  };
  hent();
  const id = setInterval(hent, HENT_MS);
  document.addEventListener('visibilitychange', hent);
  h.stopp = () => { levende = false; clearInterval(id); document.removeEventListener('visibilitychange', hent); };
}

function useHent<T>(url: string, aktiv: boolean): T | null {
  const [, oppdater] = useState(0);
  useEffect(() => {
    if (!aktiv) return;
    let h = hentere.get(url);
    if (!h) { h = { verdi: null, lyttere: new Set(), stopp: null }; hentere.set(url, h); }
    const lytter = () => oppdater(x => x + 1);
    h.lyttere.add(lytter);
    if (!h.stopp) start(url, h);
    return () => {
      h!.lyttere.delete(lytter);
      if (!h!.lyttere.size) { h!.stopp?.(); h!.stopp = null; }
    };
  }, [url, aktiv]);
  return aktiv ? (hentere.get(url)?.verdi as T | undefined) ?? null : null;
}

// ── Svarene fra serveren ────────────────────────────────────────────────────

interface FerryApi { lat: number; lng: number; sog: number | null; cog: number | null; heading: number | null; time: string | null }
interface LiveApi {
  day: string;
  latest: { min: number; lat: number; lng: number; sog: number | null; cog: number | null } | null;
  calls: { stop: string; arr: number; dep: number | null }[];
  trail?: [number, number][];
}

// «Nå» i Oslo med sekunder som desimaler
export function naaPresis(tid: Date = new Date()): Naa {
  const n = osloNaa(tid);
  return { dato: n.dato, min: n.min + tid.getUTCSeconds() / 60 };
}

function fraFerryApi(d: FerryApi | null): Posisjon | null {
  if (!d || typeof d.lat !== 'number' || !d.time) return null;
  return { lat: d.lat, lng: d.lng, fart: d.sog, kurs: d.cog ?? d.heading, tid: naaPresis(new Date(d.time)) };
}

function fraLiveApi(d: LiveApi | null): { spor: Spor | null; posisjon: Posisjon | null } {
  if (!d || !Array.isArray(d.calls)) return { spor: null, posisjon: null };
  const spor: Spor = {
    dato: d.day,
    anlop: d.calls.map(c => ({ kai: c.stop as StopId, ankom: c.arr, gikk: c.dep })),
    linje: d.trail ?? [],
  };
  const l = d.latest;
  return { spor, posisjon: l ? { lat: l.lat, lng: l.lng, fart: l.sog, kurs: l.cog, tid: { dato: d.day, min: l.min } } : null };
}

// medSpor: hent sporet også (kart åpent, avgang nær, eller dashbord). Posisjonen hentes alltid.
export function useFergaNaa(medSpor: boolean): FergaNaa {
  const ferry = useHent<FerryApi>(`${API_BASE}/api/ferry`, true);
  const live = useHent<LiveApi>(`${API_BASE}/api/ferry-history?live=1`, medSpor);
  const n = naaPresis();
  const fraSpor = fraLiveApi(live);
  return {
    posisjon: nyestePosisjon(fraFerryApi(ferry), fraSpor.posisjon),
    spor: fraSpor.spor,
    rundturer: rundturer(rutedata(), n.dato),
    naa: n,
  };
}
