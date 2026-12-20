import { stopKind } from './ferryData';
import type { StopId } from './types';

// En kai som ikke anløpes i dag byttes med en som gjør det: øy for øy, ellers Tenvik.
// Blir fra og til like (f.eks. Engø → Tenvik), velges første åpne øy på den siden som ble byttet.
export function apneKaier(from: StopId, to: StopId, aktive: StopId[]): [StopId, StopId] {
  const ok = (s: StopId) => stopKind[s] === 'buss' || aktive.includes(s);
  const bytt = (s: StopId) => ok(s) ? s : stopKind[s] === 'øy' ? aktive.find(k => stopKind[k] === 'øy') ?? 'tenvik' : 'tenvik';
  let f = bytt(from), t = bytt(to);
  if (f === t) {
    const oy = aktive.find(k => stopKind[k] === 'øy' && k !== f) ?? null;
    if (oy && !ok(to)) t = oy; else if (oy) f = oy;
  }
  return [f, t];
}
