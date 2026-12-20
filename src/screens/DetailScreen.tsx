import React from 'react';
import { Icon } from '../components/Icons';
import { DeepBand, Label, NumTime, CallButton } from '../components/Atoms';
import { minsUntil, fmtCountdown, stopShort, stopsMap, ymd, getOsloDate, parseYmd } from '../ferryData';
import { dagEtikett, type Reise } from '../ruter';
import { naa } from '../ruter/kilde';
import { usePunctuality, tripPunctuality, delayText, departureLabel } from '../punctuality';
import { forsinkelse, trengerSpor } from '../ferga';
import { useFergaNaa } from '../ferga/kilde';
import { forsinkelseTekst } from '../components/fergaTekst';
import type { StopId } from '../types';

function RouteTimeline({ trip, animate }: { trip: Reise; animate: boolean }) {
  const n = trip.anlop.length;
  return (
    <div style={{ position: 'relative', padding: '4px 0' }}>
      <div style={{ position: 'absolute', left: 8.5, top: 16, bottom: 16, width: 2.5, background: 'var(--line)', borderRadius: 2 }} />
      <div style={{ position: 'absolute', left: 8.5, top: 16, bottom: 16, width: 2.5, borderRadius: 2, overflow: 'hidden' }}>
        <div style={{ position: 'absolute', left: 0, width: '100%', height: 40, background: 'linear-gradient(var(--accent2), var(--accent))', animation: animate ? 'ferryTrack 4s ease-in-out infinite' : 'none', opacity: 0.9 }} />
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16, position: 'relative' }}>
        {trip.anlop.map((ev, i) => {
          const first = i === 0, last = i === n - 1;
          const role = first ? 'from' : last ? 'to' : 'via';
          return (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <div style={{ width: 19, display: 'flex', justifyContent: 'center', flexShrink: 0 }}>
                <span style={{
                  width: first || last ? 19 : 13, height: first || last ? 19 : 13, borderRadius: 99,
                  background: role === 'via' ? 'var(--surface)' : (last ? 'var(--accent)' : 'var(--accent2)'),
                  border: role === 'via' ? '2.5px solid var(--line)' : '3px solid var(--surface)',
                  display: 'block',
                  boxShadow: first || last ? `0 0 0 2px ${last ? 'var(--accent)' : 'var(--accent2)'}` : 'none',
                }} />
              </div>
              <div style={{ flex: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: first || last ? 700 : 600, fontSize: first || last ? 16 : 14.5, color: first || last ? 'var(--ink)' : 'var(--inkDim)' }}>{stopsMap[ev.kai]}</span>
                <NumTime size={first || last ? 26 : 21} color={first || last ? 'var(--ink)' : 'var(--inkDim)'}>{ev.tid}</NumTime>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

interface DetailScreenProps {
  trip: Reise;
  from: StopId;
  animate: boolean;
  texture: boolean;
  onBack: () => void;
  tick: number;
}

export function DetailScreen({ trip, from: _from, animate, texture, onBack, tick: _tick }: DetailScreenProps) {
  const isToday = trip.dato === ymd(getOsloDate());
  const countdown = isToday ? minsUntil(trip.dato, trip.avgang) : null;
  const booking = trip.varsler.find(w => w.type === 'bestilling');
  const engo = trip.varsler.find(w => w.type === 'engo');
  const endStop = trip.anlop[trip.anlop.length - 1].kai;
  const punct = tripPunctuality(usePunctuality(), trip);
  const f = useFergaNaa(trengerSpor(trip, naa()));
  const d = forsinkelse(f, trip);
  const delay = d ? forsinkelseTekst(d) : null;

  return (
    <div style={{ minHeight: '100dvh', background: 'linear-gradient(180deg, var(--deep) 0%, var(--deep2) 55%, var(--deep) 100%)' }}>
      <DeepBand animate={animate} texture={texture} ferry waves style={{ padding: 'calc(var(--safe-area-inset-top, env(safe-area-inset-top, 0px)) + 20px) 20px 34px', borderBottomLeftRadius: 26, borderBottomRightRadius: 26 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 18, position: 'relative', zIndex: 2 }}>
          <button onClick={onBack} style={{ width: 40, height: 40, borderRadius: 99, background: 'rgba(255,255,255,0.10)', border: '1px solid rgba(255,255,255,0.14)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
            <Icon name="chevronLeft" size={20} color="var(--onDeep)" stroke={2.2} />
          </button>
          <Label color="var(--onDeepDim)">{dagEtikett(trip.dato, naa())} · {trip.minutter} min overfart</Label>
        </div>
        <div style={{ position: 'relative', zIndex: 2, display: 'flex', alignItems: 'flex-end', gap: 8 }}>
          <div style={{ flexShrink: 0 }}>
            <Label color="var(--onDeepDim)" style={{ fontSize: 13 }}>{stopShort[trip.fra]}</Label>
            <NumTime size={40} color="var(--onDeep)" style={{ display: 'block', marginTop: 2 }}>{trip.avgang}</NumTime>
          </div>
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', paddingBottom: 8 }}>
            <Icon name="arrowRight" size={20} color="var(--onDeepDim)" stroke={1.8} />
          </div>
          <div style={{ textAlign: 'right', flexShrink: 0 }}>
            <Label color="var(--onDeepDim)" style={{ fontSize: 13 }}>{stopShort[endStop]}</Label>
            <NumTime size={40} color="var(--onDeepDim)" style={{ display: 'block', marginTop: 2 }}>{trip.ankomst}</NumTime>
          </div>
        </div>
        {countdown != null && countdown >= 0 && !delay && (
          <div style={{ position: 'relative', zIndex: 2, marginTop: 12, display: 'inline-flex', alignItems: 'center', gap: 7, padding: '6px 13px', borderRadius: 99, background: 'rgba(255,255,255,0.10)', whiteSpace: 'nowrap' }}>
            <Icon name="clock" size={14} color="var(--onDeep)" stroke={2} />
            <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 600, fontSize: 12.5, color: 'var(--onDeep)' }}>Går om {fmtCountdown(countdown)}</span>
          </div>
        )}
        {delay && (
          <div style={{ position: 'relative', zIndex: 2, marginTop: 12, display: 'flex', alignItems: 'center', gap: 8, padding: '8px 13px', borderRadius: 'var(--radSm)', background: 'color-mix(in srgb, var(--warn) 22%, transparent)' }}>
            <Icon name="alert" size={14} color="color-mix(in srgb, var(--warn) 55%, white)" stroke={2.2} style={{ flexShrink: 0 }} />
            <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 600, fontSize: 12.5, color: 'color-mix(in srgb, var(--warn) 55%, white)', lineHeight: 1.35 }}>{delay.text}</span>
          </div>
        )}
        {countdown != null && countdown < 0 && !delay && (
          <div style={{ position: 'relative', zIndex: 2, marginTop: 12, display: 'inline-flex', alignItems: 'center', gap: 7, padding: '6px 13px', borderRadius: 99, background: 'rgba(255,255,255,0.10)', whiteSpace: 'nowrap' }}>
            <Icon name="info" size={14} color="var(--onDeepDim)" stroke={2} />
            <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 600, fontSize: 12.5, color: 'var(--onDeepDim)' }}>Avgått — gikk kl. {trip.avgang}</span>
          </div>
        )}
      </DeepBand>

      <div style={{ padding: '18px 18px calc(var(--safe-area-inset-bottom, env(safe-area-inset-bottom, 0px)) + 96px)', display: 'flex', flexDirection: 'column', gap: 16 }}>
        {(booking || engo) && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {booking && (
              <div style={{ display: 'flex', gap: 11, padding: '14px', borderRadius: 'var(--radSm)', background: 'color-mix(in srgb, var(--bad) 9%, var(--surface))', border: '1px solid color-mix(in srgb, var(--bad) 25%, transparent)' }}>
                <Icon name="alert" size={19} color="var(--bad)" stroke={2} style={{ flexShrink: 0, marginTop: 1 }} />
                <div>
                  <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700, fontSize: 13.5, color: 'var(--bad)' }}>Forhåndsbestilling påkrevd</div>
                  <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 500, fontSize: 12.5, color: 'var(--inkDim)', marginTop: 3, lineHeight: 1.4 }}>{booking.tekst} Ring fergen for å bestille.</div>
                </div>
              </div>
            )}
            {engo && (
              <div style={{ display: 'flex', gap: 11, padding: '14px', borderRadius: 'var(--radSm)', background: 'color-mix(in srgb, var(--bad) 9%, var(--surface))', border: '1px solid color-mix(in srgb, var(--bad) 25%, transparent)' }}>
                <Icon name="phone" size={19} color="var(--bad)" stroke={2} style={{ flexShrink: 0, marginTop: 1 }} />
                <div>
                  <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700, fontSize: 13.5, color: 'var(--bad)' }}>Engø-anløp må forhåndsbestilles</div>
                  <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 500, fontSize: 12.5, color: 'var(--inkDim)', marginTop: 3, lineHeight: 1.4 }}>{engo.tekst}</div>
                </div>
              </div>
            )}
          </div>
        )}

        <div style={{ background: 'var(--surface)', borderRadius: 'var(--rad)', border: '1px solid var(--line)', padding: '18px 18px 20px' }}>
          <Label color="var(--inkDim)" style={{ paddingLeft: 2 }}>Reiserute</Label>
          <div style={{ marginTop: 14 }}><RouteTimeline trip={trip} animate={animate} /></div>
        </div>

        {punct && (
          <div style={{ background: 'var(--surface)', borderRadius: 'var(--rad)', border: '1px solid var(--line)', padding: '16px 18px' }}>
            <Label color="var(--inkDim)" style={{ paddingLeft: 2 }}>Punktlighet</Label>
            <div style={{ marginTop: 10, display: 'flex', alignItems: 'flex-start', gap: 10 }}>
              <Icon name="clock" size={18} color="var(--accent)" stroke={2} style={{ flexShrink: 0, marginTop: 1 }} />
              <div>
                <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700, fontSize: 14.5, color: 'var(--ink)', lineHeight: 1.35 }}>
                  {departureLabel(punct)}: {delayText(punct)} siste {punct.days} dager
                </div>
                <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 500, fontSize: 12.5, color: 'var(--inkDim)', marginTop: 4, lineHeight: 1.4 }}>
                  {punct.onTime} av {punct.n} avganger gikk innen 3 min etter rutetid. Målt med fergens AIS-posisjon.
                </div>
              </div>
            </div>
          </div>
        )}

        <CallButton />
      </div>
    </div>
  );
}
