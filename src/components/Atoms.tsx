import React from 'react';
import { Icon, weatherProps, FerryGlyph, WaveField, ChartTexture } from './Icons';
import { stopsMap, stopShort, stopKind, stopTravel, fmtCountdown, getOsloDate, ymd } from '../ferryData';
import { fristTekst, fristStatus, kaier, sesong, type Reise } from '../ruter';
import { rutedata, naa } from '../ruter/kilde';
import type { StopId, Weather, } from '../types';

// ── Label ────────────────────────────────────────────────────
export function Label({ children, color = 'var(--onDeepDim)', style = {} }: { children: React.ReactNode; color?: string; style?: React.CSSProperties }) {
  return (
    <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 600, fontSize: 12.5, letterSpacing: '0.08em', textTransform: 'uppercase', color, ...style }}>
      {children}
    </span>
  );
}

// ── NumTime ──────────────────────────────────────────────────
export function NumTime({ children, size = 40, color = 'var(--ink)', style = {} }: { children: React.ReactNode; size?: number; color?: string; style?: React.CSSProperties }) {
  return (
    <span style={{ fontFamily: 'var(--num)', fontWeight: 700, fontSize: size * 0.86, lineHeight: 1, color, letterSpacing: '-0.035em', fontFeatureSettings: '"tnum"', ...style }}>
      {children}
    </span>
  );
}

// ── StopDot ──────────────────────────────────────────────────
export function StopDot({ role, size = 11 }: { role: 'from' | 'to' | 'via'; size?: number }) {
  const fill = role === 'to' ? 'var(--accentOnDeep)' : role === 'from' ? 'var(--accent2)' : 'transparent';
  return (
    <span style={{
      width: size, height: size, borderRadius: 99, background: fill,
      border: role === 'via' ? '2px solid var(--onDeepDim)' : 'none',
      display: 'inline-block', flexShrink: 0,
      boxShadow: role !== 'via' ? '0 0 0 4px rgba(0,0,0,0.04)' : 'none',
    }} />
  );
}

// ── WeatherChip ──────────────────────────────────────────────
export function WeatherChip({ weather, onDeep = true, onClick }: { weather: Weather | null; onDeep?: boolean; onClick?: () => void }) {
  const col = onDeep ? 'var(--onDeep)' : 'var(--ink)';
  const Tag = onClick ? 'button' : 'div';
  const chipStyle: React.CSSProperties = { display: 'flex', alignItems: 'center', gap: 9, padding: '7px 13px', borderRadius: 99, background: onDeep ? 'rgba(var(--glassRgb),0.08)' : 'var(--surfaceAlt)', border: onDeep ? '1px solid rgba(var(--glassRgb),0.10)' : '1px solid var(--line)', cursor: onClick ? 'pointer' : 'default' };
  if (!weather) {
    // No data (yet) — keep the chip visible and tappable; the weather sheet fetches on its own
    if (!onClick) return <div style={{ height: 36 }} />;
    return (
      <Tag onClick={onClick} style={chipStyle}>
        <Icon name="cloud" size={17} color={col} stroke={1.8} style={{ opacity: 0.85 }} />
        <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 600, fontSize: 13, color: col, opacity: 0.85 }}>Vær</span>
      </Tag>
    );
  }
  const wp = weatherProps(weather.code);
  return (
    <Tag onClick={onClick} style={chipStyle}>
      <Icon name={wp.name} size={17} color={col} stroke={1.8} />
      <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 600, fontSize: 13, color: col }}>{Math.round(weather.temp)}°</span>
      <span style={{ width: 1, height: 12, background: onDeep ? 'rgba(var(--glassRgb),0.18)' : 'var(--line)' }} />
      <Icon name="wind" size={15} color={col} stroke={1.8} style={{ opacity: 0.8 }} />
      <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 600, fontSize: 13, color: col }}>
        {weather.wind.toFixed(0)}<span style={{ fontSize: 12, opacity: 0.85 }}> m/s</span>
      </span>
    </Tag>
  );
}

// ── StatusSignal ─────────────────────────────────────────────
export function StatusSignal({ status }: { status: { level: 'good' | 'warn' | 'bad'; label: string; sub: string } }) {
  const colorMap = { good: 'var(--good)', warn: 'var(--warn)', bad: 'var(--bad)' };
  const c = colorMap[status.level];
  const ic = status.level === 'good' ? 'check' : status.level === 'warn' ? 'alert' : 'x';
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px', borderRadius: 'var(--radSm)', background: 'var(--surface)', border: `1.5px solid ${c}`, position: 'relative', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 4, background: c }} />
      <div style={{ width: 32, height: 32, borderRadius: 99, background: c, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginLeft: 4 }}>
        <Icon name={ic as 'check' | 'alert' | 'x'} size={18} color="var(--onStatus)" stroke={2.6} />
      </div>
      <div style={{ minWidth: 0 }}>
        <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700, fontSize: 14.5, color: c, lineHeight: 1.1 }}>{status.label}</div>
        <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 500, fontSize: 12.5, color: 'var(--inkDim)', marginTop: 3, lineHeight: 1.25 }}>{status.sub}</div>
      </div>
    </div>
  );
}

// ── TravelChips ──────────────────────────────────────────────
export function TravelChips({ stop, onDeep = false, showCar: showCarProp, showWalk: showWalkProp, driveOverride, driveOverrideFast, walkOverride }: { stop: StopId; onDeep?: boolean; showCar?: boolean; showWalk?: boolean; driveOverride?: number | null; driveOverrideFast?: number | null; walkOverride?: number | null }) {
  const tv = stopTravel[stop];
  if (!tv) return null;
  const showCar = showCarProp !== undefined ? showCarProp : tv.showCar;
  const showWalk = showWalkProp !== undefined ? showWalkProp : true;
  if (!showCar && !showWalk) return null;
  const driveSlow = driveOverride != null ? driveOverride : tv.drive;
  const driveFast = driveOverrideFast != null ? driveOverrideFast : null;
  // Show a range when traffic adds more than 5 min
  const driveDisplay = driveFast != null && driveSlow - driveFast > 5
    ? `${fmtCountdown(driveFast)}–${fmtCountdown(driveSlow)}`
    : fmtCountdown(driveSlow);
  const walkDisplay = fmtCountdown(walkOverride != null ? walkOverride : tv.walk);
  const col = onDeep ? 'var(--onDeep)' : 'var(--ink)';
  const dim = onDeep ? 'var(--onDeepDim)' : 'var(--inkDim)';

  const chip = (icon: 'car' | 'walk', big: string, small: string) => (
    <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 10, padding: '11px 13px', borderRadius: 'var(--radSm)', background: onDeep ? 'rgba(var(--glassRgb),0.07)' : 'var(--surfaceAlt)', border: onDeep ? '1px solid rgba(var(--glassRgb),0.09)' : '1px solid var(--line)' }}>
      <Icon name={icon} size={19} color={dim} stroke={1.9} />
      <div>
        <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700, fontSize: 15, color: col, lineHeight: 1, whiteSpace: 'nowrap' }}>{big}</div>
        <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 600, fontSize: 11.5, letterSpacing: '0.04em', textTransform: 'uppercase' as const, color: dim, marginTop: 3 }}>{small}</div>
      </div>
    </div>
  );

  return (
    <div style={{ display: 'flex', gap: 10 }}>
      {showCar && chip('car', driveDisplay, 'med bil')}
      {showWalk && chip('walk', walkDisplay, 'til fots')}
    </div>
  );
}

// ── DeepBand ─────────────────────────────────────────────────
export function DeepBand({ children, animate, texture, style = {}, waves = true, ferry = false, waveHeight = 70, ferrySize = 56 }: {
  children: React.ReactNode;
  animate: boolean;
  texture: boolean;
  style?: React.CSSProperties;
  waves?: boolean;
  ferry?: boolean;
  waveHeight?: number;
  ferrySize?: number;
}) {
  return (
    <div style={{ position: 'relative', overflow: 'hidden', background: 'linear-gradient(160deg, var(--deep) 0%, var(--deep2) 130%)', ...style }}>
      <ChartTexture on={texture} />
      {children}
      {waves && <WaveField height={waveHeight} animate={animate} colors={['var(--wave1)', 'var(--wave2)', 'var(--wave3)']} />}
      {ferry && (
        <div style={{ position: 'absolute', bottom: Math.round(waveHeight / 5), left: 0, width: ferrySize + 8, animation: animate ? 'ferryGlide 14s ease-in-out infinite' : 'none' }}>
          <div style={{ animation: animate ? 'ferryBob 3.2s ease-in-out infinite' : 'none' }}>
            <FerryGlyph size={ferrySize} hull="var(--accentOnDeep)" cabin="var(--onDeep)" />
          </div>
        </div>
      )}
    </div>
  );
}

// ── StopPicker ───────────────────────────────────────────────
export function StopPicker({ open, title, selected, exclude, which, onPick, onClose }: {
  open: boolean;
  title: string;
  selected: StopId;
  exclude: StopId;
  which: 'from' | 'to' | null;
  onPick: (s: StopId) => void;
  onClose: () => void;
}) {
  const allStops: StopId[] = ['buss_tbg', 'tenvik', 'vestgarden', 'albykilen', 'engo', 'tangen', 'buss_tenv'];
  const aktive = kaier(rutedata(), ymd(getOsloDate()));
  // Only show the relevant bus stop based on direction
  const stops = allStops.filter(s => {
    // Bare kaier som anløpes i dag (Vestgården utgår mens Humla seiler, Tangen og Engø mens den går til Albykilen)
    if (stopKind[s] !== 'buss' && !aktive.includes(s)) return false;
    if (which === 'from' && s === 'buss_tenv') return false;
    if (which === 'to' && s === 'buss_tbg') return false;
    return true;
  });
  const kindLabel = { buss: 'Bussforbindelse', fastland: 'Fastland', øy: 'På Veierland' };

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 80, pointerEvents: open ? 'auto' : 'none' }}>
      <div onClick={onClose} style={{ position: 'absolute', inset: 0, background: 'rgba(7,20,24,0.45)', backdropFilter: 'blur(2px)', opacity: open ? 1 : 0, transition: 'opacity 0.28s ease' }} />
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, maxWidth: 560, margin: '0 auto', maxHeight: 'calc(90dvh / var(--tz, 1))', overflowY: 'auto', background: 'var(--surface)', borderTopLeftRadius: 30, borderTopRightRadius: 30, padding: '14px 18px calc(var(--safe-area-inset-bottom, env(safe-area-inset-bottom, 0px)) + 20px)', transform: open ? 'translateY(0)' : 'translateY(110%)', transition: 'transform 0.34s cubic-bezier(0.22,1,0.36,1)', boxShadow: '0 -20px 50px rgba(0,0,0,0.25)' }}>
        <div style={{ width: 42, height: 5, borderRadius: 99, background: 'var(--line)', margin: '0 auto 16px' }} />
        <Label color="var(--inkDim)" style={{ paddingLeft: 4 }}>{title}</Label>
        <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 6 }}>
          {stops.map(s => {
            const isSel = s === selected;
            const isDisabled = s === exclude;
            return (
              <button key={s} disabled={isDisabled} onClick={() => onPick(s)} style={{ display: 'flex', alignItems: 'center', gap: 13, padding: '13px 14px', borderRadius: 'var(--radSm)', border: isSel ? '1.5px solid var(--accent)' : '1.5px solid var(--line)', background: isSel ? 'color-mix(in srgb, var(--accent) 8%, var(--surface))' : 'var(--surface)', cursor: isDisabled ? 'not-allowed' : 'pointer', opacity: isDisabled ? 0.32 : 1, textAlign: 'left', width: '100%', transition: 'all 0.15s' }}>
                <div style={{ width: 36, height: 36, borderRadius: 10, background: 'var(--surfaceAlt)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <Icon name={stopKind[s] === 'buss' ? 'car' : 'anchor'} size={18} color="var(--inkDim)" stroke={1.9} />
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700, fontSize: 16, color: 'var(--ink)' }}>{stopsMap[s]}</div>
                  <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 500, fontSize: 12.5, color: 'var(--inkDim)', marginTop: 1 }}>{kindLabel[stopKind[s]]}</div>
                </div>
                {isSel && <Icon name="check" size={20} color="var(--accent)" stroke={2.6} />}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ── TripCard ─────────────────────────────────────────────────
export function viaLabel(trip: Reise): string {
  const via = trip.anlop.slice(1, -1);
  if (via.length === 0) return 'Direkte';
  if (via.length === 1) return `via ${stopShort[via[0].kai]}`;
  return `${via.length} stopp underveis`;
}

// ── CallButton ───────────────────────────────────────────────
export function CallButton({ compact = false }: { compact?: boolean }) {
  return (
    <a href="tel:91888219" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 11, padding: compact ? '13px' : '17px', borderRadius: 'var(--rad)', background: 'var(--accent)', color: 'var(--accentInk)', textDecoration: 'none', boxShadow: '0 8px 22px -10px rgba(0,0,0,0.5)' }}>
      <Icon name="phone" size={19} color="var(--accentInk)" stroke={1.9} />
      <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700, fontSize: 16, letterSpacing: '0.01em', whiteSpace: 'nowrap' }}>Ring fergen · 918 88 219</span>
    </a>
  );
}
