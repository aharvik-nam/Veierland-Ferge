import React, { useState } from 'react';
import { Icon } from './Icons';
import { hilsen } from '../hilsen';
import { naa } from '../ruter/kilde';

const SG = "'Space Grotesk', sans-serif";
const lukketKey = (id: string) => `hilsenLukket:${id}`;

// Liten stjerne til jul, gnister til nyttår
function Pynt({ slag }: { slag: 'jul' | 'nyttar' }) {
  const c = 'var(--accent)';
  return slag === 'jul' ? (
    <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true">
      <path d="M17 3l3.6 8.4 9 .8-6.8 6 2 8.8L17 22.4 9.2 27l2-8.8-6.8-6 9-.8z" fill={c} />
    </svg>
  ) : (
    <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true" fill="none" stroke={c} strokeWidth="2.2" strokeLinecap="round">
      <path d="M17 4v7M17 23v7M4 17h7M23 17h7M8 8l4.5 4.5M21.5 21.5L26 26M26 8l-4.5 4.5M12.5 21.5L8 26" />
    </svg>
  );
}

// Høytidshilsen på Neste-siden og passasjervisningen. Kan lukkes, og forblir lukket for den høytiden.
export function Hilsen({ style = {} }: { style?: React.CSSProperties }) {
  const h = hilsen(naa().dato);
  const [lukket, setLukket] = useState(() => { try { return !!h && localStorage.getItem(lukketKey(h.id)) === '1'; } catch { return false; } });
  if (!h || lukket) return null;
  const lukk = () => {
    setLukket(true);
    try { localStorage.setItem(lukketKey(h.id), '1'); } catch { /* privat modus */ }
  };
  return (
    <div role="note" style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 8px 12px 14px', borderRadius: 'var(--rad)', background: 'rgba(var(--glassRgb),0.08)', border: '1px solid rgba(var(--glassRgb),0.16)', ...style }}>
      <Pynt slag={h.slag} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontFamily: 'var(--brand)', fontSize: 22, color: 'var(--onDeep)', lineHeight: 1.05 }}>{h.tittel}</div>
        <div style={{ fontFamily: SG, fontWeight: 500, fontSize: 13.5, color: 'var(--onDeepDim)', lineHeight: 1.4, marginTop: 3 }}>{h.tekst}</div>
      </div>
      <button onClick={lukk} aria-label="Lukk hilsenen" style={{ width: 36, height: 36, flexShrink: 0, alignSelf: 'flex-start', marginTop: -4, borderRadius: 99, border: 'none', background: 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
        <Icon name="x" size={16} color="var(--onDeepDim)" stroke={2.2} />
      </button>
    </div>
  );
}
