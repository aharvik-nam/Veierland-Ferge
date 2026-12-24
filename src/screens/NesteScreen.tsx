import React, { useEffect, useState } from 'react';
import { CompassMark, Icon } from '../components/Icons';
import { WeatherChip, NumTime, viaLabel } from '../components/Atoms';
import { CalendarSheet } from '../components/Kalender';
import { FergaLinje } from '../components/FergaLinje';
import { Hilsen } from '../components/Hilsen';
import { HumlaNotice } from '../components/HumlaNotice';
import { minsUntil, fmtCountdown, ymd, parseYmd, stopsMap, stopShort, stopKind } from '../ferryData';
import { dagEtikett, forrigeAvgang, fristStatus, fristTekst, kaier, nesteAvganger, reiser, sesong, tidTilMin, type Reise } from '../ruter';
import { rutedata, naa } from '../ruter/kilde';
import { usePunctuality, tripPunctuality, delayText } from '../punctuality';
import { forsinkelse } from '../ferga';
import { useFergaNaa } from '../ferga/kilde';
import { forsinkelseTekst } from '../components/fergaTekst';
import type { StopId, Weather } from '../types';

export type Retning = 'til' | 'fra';

// «Til Veierland» når reisen ender på øya, «Fra Veierland» når den starter der
export function retning(from: StopId, to: StopId): Retning | null {
  if (stopKind[to] === 'øy') return 'til';
  if (stopKind[from] === 'øy') return 'fra';
  return null;
}

const SG = "'Space Grotesk', sans-serif";

interface AdminNotice { id: string; text: string; type: string; active: boolean }
function useAdminNotices(): AdminNotice[] {
  const [list, setList] = useState<AdminNotice[]>([]);
  useEffect(() => {
    try {
      const raw = localStorage.getItem('vf_notices');
      const parsed = raw ? JSON.parse(raw) : null;
      if (Array.isArray(parsed)) setList(parsed.filter((n: AdminNotice) => n.active));
    } catch { /* ugyldig eller blokkert lagring */ }
  }, []);
  return list;
}

// Kort tekst om bestilling til listen: «Bestill innen 18:00», «Bestill kvelden før» eller «Frist passert»
function bestillTekst(trip: Reise): string | null {
  const bs = fristStatus(trip, naa());
  if (!bs.pakrevd || !bs.frist) return null;
  if (bs.passert) return 'Frist passert';
  return bs.frist.dag === 'samme' || bs.dagerTil === 0 ? `Bestill innen ${bs.frist.kl}` : 'Bestill kvelden før';
}

function Segment({ value, onChange }: { value: Retning | null; onChange: (r: Retning) => void }) {
  const opt = (r: Retning, label: string) => {
    const on = value === r;
    return (
      <button onClick={() => onChange(r)} aria-pressed={on} style={{ flex: 1, padding: '12px 6px', borderRadius: 12, border: 'none', cursor: 'pointer', background: on ? 'var(--onDeep)' : 'transparent', color: on ? 'var(--deep)' : 'var(--onDeepDim)', fontFamily: SG, fontWeight: 700, fontSize: 16, transition: 'background 0.2s' }}>
        {label}
      </button>
    );
  };
  return (
    <div data-tour="retning" style={{ display: 'flex', padding: 4, borderRadius: 16, background: 'rgba(var(--glassRgb),0.08)', border: '1.5px solid rgba(var(--glassRgb),0.14)' }}>
      {opt('til', 'Til Veierland')}
      {opt('fra', 'Fra Veierland')}
    </div>
  );
}

function KaiKnapp({ stop, label, onClick }: { stop: StopId; label: string; onClick: () => void }) {
  return (
    <button onClick={onClick} aria-label={`${label}: ${stopsMap[stop]}. Trykk for å endre`} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '6px 6px', background: 'transparent', border: 'none', cursor: 'pointer', fontFamily: SG, fontWeight: 600, fontSize: 15, color: 'var(--onDeep)', minWidth: 0 }}>
      <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{stopsMap[stop]}</span>
      <Icon name="chevronDown" size={15} color="var(--onDeepDim)" stroke={2.2} style={{ flexShrink: 0 }} />
    </button>
  );
}

function DagValg({ selected, today, onSelect }: { selected: string; today: string; onSelect: (ds: string) => void }) {
  const [calOpen, setCalOpen] = useState(false);
  const imorgen = ymd(new Date(parseYmd(today).getTime() + 36 * 3600000));
  const egen = selected !== today && selected !== imorgen;
  const chip = (on: boolean): React.CSSProperties => ({
    display: 'inline-flex', alignItems: 'center', gap: 6, padding: '10px 16px', borderRadius: 99, cursor: 'pointer', whiteSpace: 'nowrap',
    border: on ? '1.5px solid transparent' : '1.5px solid rgba(var(--glassRgb),0.16)', background: on ? 'var(--onDeep)' : 'rgba(var(--glassRgb),0.08)',
    fontFamily: SG, fontWeight: 700, fontSize: 15, color: on ? 'var(--deep)' : 'var(--onDeep)',
  });
  return (
    <div data-tour="dager" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
      <button style={chip(selected === today)} onClick={() => onSelect(today)}>I dag</button>
      <button style={chip(selected === imorgen)} onClick={() => onSelect(imorgen)}>I morgen</button>
      <button style={chip(egen)} onClick={() => setCalOpen(true)}>
        <Icon name="calendar" size={16} color="currentColor" stroke={2.2} />
        {egen ? dagEtikett(selected, naa()) : 'Velg dag'}
      </button>
      <CalendarSheet open={calOpen} selected={selected} onSelect={onSelect} onClose={() => setCalOpen(false)} />
    </div>
  );
}

function Rad({ trip, naaMin, iDag, onClick }: { trip: Reise; naaMin: number; iDag: boolean; onClick: () => void }) {
  const cd = iDag ? tidTilMin(trip.avgang) - naaMin : null;
  const best = bestillTekst(trip);
  const via = viaLabel(trip);
  const engo = trip.varsler.some(w => w.type === 'engo');
  return (
    <button onClick={onClick} style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 12, padding: '13px 14px 13px 16px', background: 'transparent', border: 'none', borderTop: '1px solid rgba(var(--glassRgb),0.12)', cursor: 'pointer', textAlign: 'left' }}>
      <NumTime size={27} color="var(--onDeep)" style={{ width: 68, flexShrink: 0 }}>{trip.avgang}</NumTime>
      <span style={{ flex: 1, minWidth: 0, fontFamily: SG, fontWeight: 500, fontSize: 14.5, color: 'var(--onDeepDim)', lineHeight: 1.3 }}>
        fremme {trip.ankomst}{via !== 'Direkte' && <> · {via}</>}
      </span>
      {best ? (
        <span style={{ flexShrink: 0, fontFamily: SG, fontWeight: 700, fontSize: 13.5, color: 'var(--badOnDeep)', textAlign: 'right' }}>{best}</span>
      ) : engo ? (
        <span style={{ flexShrink: 0, fontFamily: SG, fontWeight: 700, fontSize: 13.5, color: 'var(--badOnDeep)' }}>Engø: ring</span>
      ) : cd != null && cd >= 0 && cd < 180 ? (
        <span style={{ flexShrink: 0, fontFamily: SG, fontWeight: 700, fontSize: 14.5, color: 'var(--accentOnDeep)', whiteSpace: 'nowrap' }}>om {fmtCountdown(cd)}</span>
      ) : null}
      <Icon name="chevronRight" size={17} color="var(--onDeepDim)" stroke={2} style={{ flexShrink: 0 }} />
    </button>
  );
}

interface NesteScreenProps {
  from: StopId;
  to: StopId;
  weather: Weather | null;
  dato: string;
  onDato: (ds: string) => void;
  onRetning: (r: Retning) => void;
  onEditFrom: () => void;
  onEditTo: () => void;
  onOpenTrip: (trip: Reise) => void;
  onOpenWeather: () => void;
  onOpenSettings: () => void;
}

export function NesteScreen({ from, to, weather, dato, onDato, onRetning, onEditFrom, onEditTo, onOpenTrip, onOpenWeather, onOpenSettings }: NesteScreenProps) {
  const [visTidligere, setVisTidligere] = useState(false);
  useEffect(() => setVisTidligere(false), [dato, from, to]);
  const adminNotices = useAdminNotices();
  const punctData = usePunctuality();

  const ruter = rutedata(), nu = naa();
  const iDag = dato === nu.dato;
  const trips = reiser(ruter, dato, from, to);

  // I dag: neste avgang (eller en som skulle ha gått for under et kvarter siden, men ikke har gått).
  // Andre dager: første avgang den dagen.
  const neste = iDag ? nesteAvganger(ruter, nu, from, to, 1)[0] ?? null : trips[0] ?? null;
  const prev = iDag ? forrigeAvgang(ruter, nu, from, to) : null;
  const prevRecent = prev && stopKind[prev.fra] !== 'buss' && minsUntil(prev.dato, prev.avgang) >= -15 ? prev : null;
  const nextSoon = !!neste && neste.dato === nu.dato && minsUntil(neste.dato, neste.avgang) <= 20;
  const f = useFergaNaa(iDag && !!(prevRecent || nextSoon));
  const prevDelay = iDag ? forsinkelse(f, prevRecent) : null;
  const dep = prevDelay ? prevRecent : neste;
  const delayRaw = prevDelay ?? (iDag ? forsinkelse(f, dep) : null);
  const delay = delayRaw ? forsinkelseTekst(delayRaw) : null;
  const countdown = dep && dep.dato === nu.dato ? minsUntil(dep.dato, dep.avgang) : null;
  const punct = dep ? tripPunctuality(punctData, dep) : null;
  const bs = dep ? fristStatus(dep, nu) : null;

  // Listen under: resten av dagen etter den store, og de som har gått (skjult til man ber om dem)
  const depIdx = dep && dep.dato === dato ? trips.findIndex(t => t.rundturId === dep.rundturId && t.avgang === dep.avgang) : -1;
  const senere = depIdx >= 0 ? trips.slice(depIdx + 1) : iDag ? [] : trips.slice(1);
  const tidligere = iDag ? (depIdx >= 0 ? trips.slice(0, depIdx) : trips) : [];

  // En kai som ikke anløpes valgt dag (Vestgården og Tangen mens Humla går til Albykilen, Albykilen ellers)
  const aktive = kaier(ruter, dato);
  const stengt = [from, to].find(s => stopKind[s] !== 'buss' && !aktive.includes(s)) ?? null;
  const erstatning = stengt ? aktive.find(k => stopKind[k] === stopKind[stengt] && k !== from && k !== to) ?? null : null;

  const dir = retning(from, to);
  const heroLabel = !dep ? '' : dep.dato !== nu.dato && iDag ? `Neste ferge · ${dagEtikett(dep.dato, nu).toLowerCase()}` : iDag ? 'Neste ferge' : `Første ferge · ${dagEtikett(dato, nu).toLowerCase()}`;

  return (
    <div style={{ minHeight: '100dvh', background: 'linear-gradient(180deg, var(--deep) 0%, var(--deep2) 100%)' }}>
      <div style={{ padding: 'calc(var(--safe-area-inset-top, env(safe-area-inset-top, 0px)) + 18px) 18px calc(var(--safe-area-inset-bottom, env(safe-area-inset-bottom, 0px)) + 104px)' }}>
        {/* topp */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 18 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
            <CompassMark size={32} color="var(--onDeep)" opacity={0.85} />
            <div style={{ minWidth: 0 }}>
              <div style={{ fontFamily: 'var(--brand)', fontSize: 28, color: 'var(--onDeep)', lineHeight: 0.95 }}>Veierland</div>
              <div style={{ fontFamily: SG, fontWeight: 600, fontSize: 13, color: 'var(--onDeepDim)', marginTop: 3, whiteSpace: 'nowrap' }}>Ferga · {sesong(ruter, nu.dato).ferge}</div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
            <WeatherChip weather={weather} onDeep onClick={onOpenWeather} />
            <button onClick={onOpenSettings} aria-label="Innstillinger" style={{ width: 44, height: 44, borderRadius: 99, background: 'rgba(var(--glassRgb),0.08)', border: '1.5px solid rgba(var(--glassRgb),0.14)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
              <Icon name="settings" size={19} color="var(--onDeep)" stroke={1.9} />
            </button>
          </div>
        </div>

        <Segment value={dir} onChange={onRetning} />
        <div data-tour="kaier" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 2, marginTop: 6 }}>
          <KaiKnapp stop={from} label="Fra" onClick={onEditFrom} />
          <Icon name="arrowRight" size={16} color="var(--onDeepDim)" stroke={2.2} style={{ flexShrink: 0 }} />
          <KaiKnapp stop={to} label="Til" onClick={onEditTo} />
        </div>

        {adminNotices.map(n => {
          const col = n.type === 'warning' ? 'var(--badOnDeep)' : n.type === 'price' ? 'var(--goodOnDeep)' : 'var(--infoOnDeep)';
          return (
            <div key={n.id} style={{ marginTop: 10, display: 'flex', alignItems: 'flex-start', gap: 10, padding: '12px 14px', borderRadius: 'var(--radSm)', background: `color-mix(in srgb, ${col} 14%, transparent)`, border: `1px solid color-mix(in srgb, ${col} 35%, transparent)` }}>
              <Icon name="alert" size={16} color={col} stroke={2.2} style={{ flexShrink: 0, marginTop: 1 }} />
              <div style={{ fontFamily: SG, fontWeight: 600, fontSize: 14, color: 'var(--onDeep)', lineHeight: 1.45 }}>{n.text}</div>
            </div>
          );
        })}
        <Hilsen style={{ marginTop: 10 }} />
        <HumlaNotice date={parseYmd(dato)} variant="deep" style={{ marginTop: 10 }} />

        {stengt ? (
          <div style={{ marginTop: 14, padding: '28px 22px', borderRadius: 'var(--rad)', background: 'var(--surface)', textAlign: 'center' }}>
            <Icon name="alert" size={30} color="var(--bad)" />
            <div style={{ fontFamily: SG, fontWeight: 700, fontSize: 17, color: 'var(--bad)', marginTop: 10 }}>{stopsMap[stengt]} er stengt</div>
            <div style={{ fontFamily: SG, fontWeight: 500, fontSize: 15, color: 'var(--inkDim)', marginTop: 6, lineHeight: 1.45 }}>
              Ferga går ikke til {stopsMap[stengt]} denne dagen.{erstatning ? ` Bruk ${stopsMap[erstatning]}.` : ''}
            </div>
          </div>
        ) : dep ? (
          <div data-tour="hero-card" onClick={() => onOpenTrip(dep)} style={{ marginTop: 14, padding: '18px 18px 16px', borderRadius: 'var(--rad)', background: 'var(--surface)', color: 'var(--ink)', cursor: 'pointer', boxShadow: '0 24px 50px -28px rgba(0,0,0,0.55)' }}>
            <button onClick={e => { e.stopPropagation(); onOpenTrip(dep); }} aria-label={`${heroLabel} ${dep.avgang}. Vis detaljer`} style={{ display: 'block', width: '100%', padding: 0, background: 'transparent', border: 'none', textAlign: 'left', cursor: 'pointer', color: 'inherit' }}>
            <div style={{ fontFamily: SG, fontWeight: 700, fontSize: 14, color: 'var(--inkDim)' }}>{heroLabel}</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginTop: 2 }}>
              <NumTime size={74} color="var(--ink)">{dep.avgang}</NumTime>
              {delay ? (
                <span style={{ padding: '7px 14px', borderRadius: 99, background: 'var(--warn)', color: '#fff', fontFamily: SG, fontWeight: 700, fontSize: 17, whiteSpace: 'nowrap' }}>{delay.short}</span>
              ) : countdown != null && countdown > 0 ? (
                <span style={{ padding: '7px 14px', borderRadius: 99, background: 'var(--accent)', color: 'var(--accentInk)', fontFamily: SG, fontWeight: 700, fontSize: 20, whiteSpace: 'nowrap' }}>om {fmtCountdown(countdown)}</span>
              ) : null}
            </div>
            <div style={{ marginTop: 6, fontFamily: SG, fontWeight: 500, fontSize: 16, lineHeight: 1.4 }}>
              fra <b>{stopShort[dep.fra]}</b> · fremme {stopShort[dep.til]} <b>{dep.ankomst}</b>
              {viaLabel(dep) !== 'Direkte' && <span style={{ color: 'var(--inkDim)' }}> · {viaLabel(dep)}</span>}
            </div>
            </button>

            {delay && (
              <div style={{ marginTop: 10, display: 'flex', alignItems: 'center', gap: 8, fontFamily: SG, fontWeight: 600, fontSize: 14.5, color: 'var(--warn)', lineHeight: 1.35 }}>
                <Icon name="alert" size={15} color="currentColor" stroke={2.2} style={{ flexShrink: 0 }} />
                <span>{delay.reason}</span>
              </div>
            )}

            {bs?.pakrevd && (
              <div style={{ marginTop: 12, padding: '12px 14px', borderRadius: 'var(--radSm)', background: 'color-mix(in srgb, var(--bad) 9%, var(--surface))', border: '1px solid color-mix(in srgb, var(--bad) 25%, transparent)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontFamily: SG, fontWeight: 700, fontSize: 15, color: 'var(--bad)' }}>
                  <Icon name="alert" size={16} color="currentColor" stroke={2.2} style={{ flexShrink: 0 }} />
                  {bs.passert ? 'Bestillingsfristen er passert' : 'Må bestilles på forhånd'}
                </div>
                <div style={{ fontFamily: SG, fontWeight: 500, fontSize: 14, color: 'var(--inkDim)', marginTop: 4, paddingLeft: 24, lineHeight: 1.4 }}>
                  {bs.passert ? 'Denne avgangen kan ikke lenger bestilles.' : fristTekst(bs)}
                </div>
                {!bs.passert && (
                  <a href="tel:91888219" onClick={e => e.stopPropagation()} style={{ marginTop: 10, marginLeft: 24, display: 'inline-flex', alignItems: 'center', gap: 8, padding: '10px 16px', borderRadius: 12, background: 'var(--bad)', textDecoration: 'none', fontFamily: SG, fontWeight: 700, fontSize: 15, color: '#fff' }}>
                    <Icon name="phone" size={15} color="currentColor" stroke={2} />Ring fergen · 918 88 219
                  </a>
                )}
              </div>
            )}

            {punct && !delay && (
              <div style={{ marginTop: 10, display: 'flex', alignItems: 'center', gap: 6, fontFamily: SG, fontWeight: 500, fontSize: 13.5, color: 'var(--inkDim)' }}>
                <Icon name="clock" size={14} color="currentColor" stroke={2} style={{ flexShrink: 0 }} />
                <span>Siste {punct.days} dager: {delayText(punct)}</span>
              </div>
            )}

            {iDag && dep.dato === nu.dato && <FergaLinje dep={dep} onDelay={!!delay} />}
          </div>
        ) : (
          <div style={{ marginTop: 14, padding: '28px 22px', borderRadius: 'var(--rad)', background: 'rgba(var(--glassRgb),0.08)', textAlign: 'center' }}>
            <Icon name="anchor" size={30} color="var(--onDeepDim)" />
            <div style={{ fontFamily: SG, fontWeight: 600, fontSize: 16, color: 'var(--onDeep)', marginTop: 10 }}>Ingen avganger {iDag ? 'flere i dag' : 'denne dagen'}</div>
            <div style={{ fontFamily: SG, fontWeight: 500, fontSize: 14.5, color: 'var(--onDeepDim)', marginTop: 4 }}>Velg en annen dag eller retning.</div>
          </div>
        )}

        <div style={{ marginTop: 18 }}>
          <DagValg selected={dato} today={nu.dato} onSelect={onDato} />
        </div>

        {!stengt && (senere.length > 0 || tidligere.length > 0) && (
          <div data-tour="liste" style={{ marginTop: 10, borderRadius: 20, background: 'rgba(var(--glassRgb),0.07)', border: '1.5px solid rgba(var(--glassRgb),0.13)', overflow: 'hidden' }}>
            {tidligere.length > 0 && (
              <>
                <button onClick={() => setVisTidligere(v => !v)} style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '12px 16px', background: 'transparent', border: 'none', cursor: 'pointer', fontFamily: SG, fontWeight: 600, fontSize: 14.5, color: 'var(--onDeepDim)' }}>
                  {visTidligere ? 'Skjul' : 'Vis'} {tidligere.length} {tidligere.length === 1 ? 'avgang' : 'avganger'} som har gått
                  <Icon name="chevronDown" size={15} color="currentColor" stroke={2.2} style={{ transform: visTidligere ? 'rotate(180deg)' : 'none' }} />
                </button>
                {visTidligere && tidligere.map(t => (
                  <div key={t.rundturId + t.avgang} style={{ opacity: 0.6 }}>
                    <Rad trip={t} naaMin={nu.min} iDag={false} onClick={() => onOpenTrip(t)} />
                  </div>
                ))}
              </>
            )}
            {senere.map((t, i) => (
              <div key={t.rundturId + t.avgang} style={i === 0 && tidligere.length === 0 ? { marginTop: -1 } : undefined}>
                <Rad trip={t} naaMin={nu.min} iDag={iDag} onClick={() => onOpenTrip(t)} />
              </div>
            ))}
            {senere.length === 0 && iDag && (
              <div style={{ padding: '13px 16px', borderTop: '1px solid rgba(var(--glassRgb),0.12)', fontFamily: SG, fontWeight: 500, fontSize: 14.5, color: 'var(--onDeepDim)', textAlign: 'center' }}>Ingen flere avganger i dag</div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
