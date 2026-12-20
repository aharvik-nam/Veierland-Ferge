import React, { useState } from 'react';
import { Label } from './Atoms';
import { Icon } from './Icons';
import { stopCoords, stopsMap, stopKind, minsUntil, fmtCountdown } from '../ferryData';
import { kaier, sesong, type Reise } from '../ruter';
import { rutedata } from '../ruter/kilde';
import type { StopId, } from '../types';
import { beregnetAnkomst, status, trengerSpor, type FergaNaa, type Posisjon, type Status } from '../ferga';
import { naaPresis, useFergaNaa } from '../ferga/kilde';
import { alderTekst, statusTekst } from './fergaTekst';
import { FerryMap } from './FerryMap';

// Hva ferga betyr for avgangen brukeren ser på: er den på vei til kaia, og rekker den det?
// Sen etter samme regel som Forsinkelse i modulen: beregnet ankomst + ett minutt ved kaia, 3 min etter rutetid.
function departureNote(f: FergaNaa, s: Status, dep: Reise | null | undefined, line: StopId[]): { stop: StopId; text: string; late: boolean } | null {
  if (!dep) return null;
  const board = dep.anlop.find(e => stopKind[e.kai] !== 'buss');
  if (!board || !line.includes(board.kai)) return null;
  const minsToDep = minsUntil(dep.dato, board.tid);
  if (minsToDep < -2 || minsToDep > 120) return null; // bare relevant når avgangen er nær

  const stop = board.kai;
  const name = stopsMap[stop];
  if (s.tilstand === 'ved-kai' && s.kai === stop) return { stop, text: `Ligger klar ved ${name} til avgangen ${board.tid}`, late: false };
  if (s.tilstand === 'underveis' && s.mot === stop && s.fersk && f.posisjon) {
    const eta = Math.max(1, Math.round(beregnetAnkomst(f.posisjon, stop, f.naa) - f.naa.min));
    const late = eta + 1 - minsToDep >= 3;
    return { stop, text: `Er ved ${name} om ca. ${fmtCountdown(eta)}${late ? ' – avgangen kan bli litt forsinket' : ` · din avgang ${board.tid}`}`, late };
  }
  return { stop, text: `Din avgang fra ${name} kl. ${board.tid}`, late: false };
}

// Hvor langt langs ruten ferga er (0 = første kai, 1 = siste), ut fra nærmeste strekning
function routeFraction(pos: Posisjon, line: StopId[]): number {
  const km = (lat: number, lng: number) => ({ x: lng * Math.cos(59.16 * Math.PI / 180) * 111.32, y: lat * 110.57 });
  const p = km(pos.lat, pos.lng);
  let best = { d: Infinity, u: 0 };
  for (let i = 0; i < line.length - 1; i++) {
    const a = km(stopCoords[line[i]].lat, stopCoords[line[i]].lng);
    const b = km(stopCoords[line[i + 1]].lat, stopCoords[line[i + 1]].lng);
    const dx = b.x - a.x, dy = b.y - a.y;
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy)));
    const d = Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
    if (d < best.d) best = { d, u: (i + t) / (line.length - 1) };
  }
  return best.u;
}

// Ruten som en rett linje: Tenvik til venstre, Engø til høyre, ferga plassert langs linja
function RouteLine({ pos, line, target, showFerry, highlight }: { pos: Posisjon; line: StopId[]; target: StopId | null; showFerry: boolean; highlight: StopId | null }) {
  const X0 = 24, X1 = 296;
  const xs = line.map((_, i) => X0 + (X1 - X0) * i / (line.length - 1));
  const u = routeFraction(pos, line);
  const fx = X0 + (X1 - X0) * u;
  const ti = target ? line.indexOf(target) : -1;
  const dir = ti < 0 ? 0 : xs[ti] > fx ? 1 : -1; // 1 = mot høyre, -1 = mot venstre, 0 = ligger stille

  return (
    <svg viewBox="0 0 320 64" width="100%" height="64" style={{ display: 'block', overflow: 'visible' }}>
      <line x1={X0} y1={24} x2={X1} y2={24} stroke="var(--onDeepDim)" strokeWidth={2} strokeDasharray="4 5" strokeLinecap="round" opacity={0.7} />
      {line.map((s, i) => (
        <g key={s}>
          {s === highlight && <circle cx={xs[i]} cy={24} r={10} fill="none" stroke="var(--accent2)" strokeWidth={2} />}
          <circle cx={xs[i]} cy={24} r={5.5} fill="var(--deep)" stroke="var(--onDeep)" strokeWidth={2} />
          <text x={xs[i]} y={52} textAnchor="middle" fontSize={12} fontWeight={s === highlight ? 700 : 600} fill={s === highlight ? 'var(--onDeep)' : 'var(--onDeepDim)'} fontFamily="'Space Grotesk', sans-serif">{stopsMap[s]}</text>
        </g>
      ))}
      {showFerry && (
        <g transform={`translate(${fx} 24)`}>
          <circle r={10} fill="var(--accentOnDeep)" opacity={0.3}>
            <animate attributeName="r" values="7;15;7" dur="2.4s" repeatCount="indefinite" />
            <animate attributeName="opacity" values="0.4;0;0.4" dur="2.4s" repeatCount="indefinite" />
          </circle>
          {dir === 0
            ? <circle r={6.5} fill="var(--accentOnDeep)" stroke="var(--deep)" strokeWidth={1.5} />
            : <path d="M0,-9 L6.3,6.8 L0,3.6 L-6.3,6.8 Z" fill="var(--accentOnDeep)" stroke="var(--deep)" strokeWidth={1.2} transform={`rotate(${dir * 90})`} />}
        </g>
      )}
    </svg>
  );
}

// showNote=false når kortet for neste avgang allerede viser at ferga er forsinket
export function FerryLive({ dep, showNote = true }: { dep?: Reise | null; showNote?: boolean }) {
  const [mapOpen, setMapOpen] = useState(false);
  // Sporet hentes bare når kartet er åpent eller avgangen er nær
  const f = useFergaNaa(mapOpen || trengerSpor(dep ?? null, naaPresis()));
  const pos = f.posisjon;
  const st = status(f);
  if (!pos || !st) return null;

  const stops: StopId[] = kaier(rutedata(), f.naa.dato);
  const line = stops;
  const statusText = statusTekst(st);
  const far = st.tilstand === 'utenfor';
  const age = alderTekst(st.alder);
  const moving = st.tilstand === 'underveis';
  const note = far || !showNote ? null : departureNote(f, st, dep, line);

  return (
    <>
    <button
      data-tour="ferry-live"
      onClick={() => setMapOpen(true)}
      aria-label="Vis ferga på kartet"
      style={{ marginTop: 12, display: 'block', width: '100%', textAlign: 'left', cursor: 'pointer', padding: '12px 14px 10px', borderRadius: 'var(--rad)', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.10)' }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 10, padding: '2px 2px 12px' }}>
        <div style={{ minWidth: 0 }}>
          <Label color="var(--onDeepDim)" style={{ fontSize: 13 }}>Ferga nå · {sesong(rutedata(), f.naa.dato).ferge}</Label>
          <div style={{ marginTop: 5, fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700, fontSize: 17, color: 'var(--onDeep)', lineHeight: 1.2 }}>
            {statusText}
            {moving && !far && <span style={{ fontWeight: 600, fontSize: 13, color: 'var(--onDeepDim)' }}> · {pos.fart!.toFixed(0)} knop</span>}
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexShrink: 0, fontFamily: "'Space Grotesk', sans-serif", fontWeight: 500, fontSize: 12.5, color: age.stale ? 'color-mix(in srgb, var(--warn) 55%, white)' : 'var(--onDeepDim)' }}>
          <Icon name="clock" size={12} color="currentColor" stroke={2} />
          <span style={{ whiteSpace: 'nowrap' }}>{age.short}</span>
        </div>
      </div>
      <RouteLine pos={pos} line={line} target={st.mot} showFerry={!far} highlight={note?.stop ?? null} />
      {note && (
        <div style={{ marginTop: 8, padding: '9px 12px', borderRadius: 'var(--radSm)', background: note.late ? 'color-mix(in srgb, var(--warn) 20%, transparent)' : 'color-mix(in srgb, var(--accentOnDeep) 16%, transparent)', display: 'flex', alignItems: 'center', gap: 8, fontFamily: "'Space Grotesk', sans-serif", fontWeight: 600, fontSize: 13, color: note.late ? 'color-mix(in srgb, var(--warn) 55%, white)' : 'var(--accentOnDeep)', lineHeight: 1.35 }}>
          <Icon name={note.late ? 'alert' : 'clock'} size={14} color="currentColor" stroke={2.2} style={{ flexShrink: 0 }} />
          <span>{note.text}</span>
        </div>
      )}
    </button>
    <FerryMap open={mapOpen} f={f} note={note?.text ?? null} highlight={note?.stop ?? null} kaier={stops} onClose={() => setMapOpen(false)} />
    </>
  );
}
