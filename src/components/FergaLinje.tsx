import React, { useState } from 'react';
import { Icon } from './Icons';
import { stopsMap, stopKind, minsUntil, fmtCountdown } from '../ferryData';
import { kaier, type Reise } from '../ruter';
import { rutedata } from '../ruter/kilde';
import type { StopId, } from '../types';
import { beregnetAnkomst, status, trengerSpor, type FergaNaa, type Status } from '../ferga';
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

// Én linje i kortet for neste avgang: hvor ferga er nå, med vanlige ord, og en lenke til kartet.
// Fører-visningen på iPad viser fart og kurs; her holder det med hva det betyr for avgangen.
export function FergaLinje({ dep, onDelay }: { dep?: Reise | null; onDelay?: boolean }) {
  const [mapOpen, setMapOpen] = useState(false);
  // Sporet hentes bare når kartet er åpent eller avgangen er nær
  const f = useFergaNaa(mapOpen || trengerSpor(dep ?? null, naaPresis()));
  const st = status(f);
  if (!f.posisjon || !st) return null;

  const stops: StopId[] = kaier(rutedata(), f.naa.dato);
  const far = st.tilstand === 'utenfor';
  const age = alderTekst(st.alder);
  const note = far || onDelay ? null : departureNote(f, st, dep, stops);
  const text = note && !note.text.startsWith('Din avgang') ? note.text : statusTekst(st);
  const late = note?.late ?? false;
  const prikk = age.stale ? 'var(--inkDim)' : late ? 'var(--warn)' : 'var(--good)';

  return (
    <>
      <button
        data-tour="ferry-live"
        onClick={e => { e.stopPropagation(); setMapOpen(true); }}
        aria-label="Vis ferga på kartet"
        style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 10, marginTop: 14, padding: '12px 0 0', background: 'transparent', borderWidth: '1px 0 0', borderStyle: 'solid', borderColor: 'var(--line)', cursor: 'pointer', textAlign: 'left' }}
      >
        <span style={{ width: 10, height: 10, borderRadius: 99, background: prikk, boxShadow: `0 0 0 4px color-mix(in srgb, ${prikk} 20%, transparent)`, flexShrink: 0 }} />
        <span style={{ flex: 1, minWidth: 0, fontFamily: "'Space Grotesk', sans-serif", fontWeight: 500, fontSize: 14.5, color: late ? 'var(--warn)' : 'var(--ink)', lineHeight: 1.35 }}>
          {text}
          {age.stale && <span style={{ color: 'var(--inkDim)' }}> · {age.short}</span>}
        </span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 2, flexShrink: 0, fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700, fontSize: 14, color: 'var(--accent2)' }}>
          Kart<Icon name="chevronRight" size={15} color="currentColor" stroke={2.4} />
        </span>
      </button>
      {/* Kartet ligger i kortet for neste avgang; klikk i kartet skal ikke åpne avgangen */}
      <div onClick={e => e.stopPropagation()}>
        <FerryMap open={mapOpen} f={f} note={note?.text ?? null} highlight={note?.stop ?? null} kaier={stops} onClose={() => setMapOpen(false)} />
      </div>
    </>
  );
}
