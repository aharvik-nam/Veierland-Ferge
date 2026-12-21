import React from 'react';
import { Icon, weatherProps, type IconName } from '../components/Icons';
import { NumTime, Label } from '../components/Atoms';
import { nesteAnlop, status } from '../ferga';
import { useFergaNaa } from '../ferga/kilde';
import { stopsMap, fmtCountdown, ymd } from '../ferryData';
import { bestillingsturer, sesong, tidTilMin, type Bestillingstur } from '../ruter';
import { rutedata } from '../ruter/kilde';
import { hhmm } from '../components/fergaTekst';
import { compass, osloHm, sunTimes, yrSymbolToCode, type Conditions } from './conditions';
import { Card, MapCard, AlertPill, activeAlerts, useAdminNotices, useNow, useWakeLock, useWindowSize, dateLine, font } from './parts';
import { THEMES, themeVars } from '../theme';
import { LEVEL_NIGHT, LEVEL_TEXT, levelColor, windLevel, waveLevel, rainLevel, fogLevel, waterLevel, seaTempLevel, seaTempNormal, alertLevel, type Level } from './severity';

// Fergedisplay for mannskapet. Det viktigste først: neste avgang med nedtelling og om ferga er i rute,
// så dagens bestillingsturer, de neste anløpene, kart, vind (med 15–20 m/s markert) og sjø. Laget for å stå fremme i styrhuset, med nattmodus (rødt og dempet, så nattsynet bevares)
// og skjermen holdt på.

export type NightMode = 'auto' | 'dag' | 'skumring' | 'natt';
export type Palett = 'dag' | 'skumring' | 'natt';

// Nattfarger: rødt på svart, samme variabler som resten av appen. Teksten er klar rød (7,3:1 mot bakgrunnen,
// dempet tekst 5:1) så den leses i mørket uten å blende; flater og kanter er røde i stedet for grå.
export const NIGHT_VARS: Record<string, string> = {
  '--deep': '#070303', '--deep2': '#140707', '--onDeep': '#ff6b52', '--onDeepDim': 'rgba(255,107,82,0.82)',
  '--accentOnDeep': '#ff8a70', '--accent2': '#e0563f', '--warn': '#ff5a40', '--bad': '#ff5a40',
  '--alertBg': 'rgba(255,107,82,0.16)', '--alertFg': '#ff8a70', '--glassRgb': '255,107,82',
  '--goodOnDeep': '#ff6b52', '--warnOnDeep': '#ff8a70', '--badOnDeep': '#ff8a70', '--infoOnDeep': '#ff6b52',
  // fargeskalaen for vær og sjø blir røde nyanser, fra dempet (normalt) til klart (ekstremt)
  ...Object.fromEntries(LEVEL_NIGHT.map((c, i) => [`--sev${i}`, c])),
};

const BEAUFORT: [number, string][] = [[0.3, 'stille'], [1.6, 'flau vind'], [3.4, 'svak vind'], [5.5, 'lett bris'], [8, 'laber bris'], [10.8, 'frisk bris'], [13.9, 'liten kuling'], [17.2, 'stiv kuling'], [20.8, 'sterk kuling'], [24.5, 'liten storm'], [28.5, 'full storm'], [32.7, 'sterk storm']];
const beaufort = (ms: number) => BEAUFORT.find(([limit]) => ms < limit)?.[1] ?? 'orkan';

// level: fargen fra grønn (normalt) til rød (ekstremt), som en stripe øverst og en svak tone i flisa
function Tile({ label, value, sub, icon, level }: { label: string; value: React.ReactNode; sub?: string; icon?: IconName; level?: Level | null }) {
  const c = level != null ? levelColor(level) : null;
  return (
    <div title={level != null ? `${label}: ${LEVEL_TEXT[level]}` : undefined} style={{ minWidth: 0, padding: '8px 10px', borderRadius: 12, textAlign: 'center',
      background: c ? `color-mix(in srgb, ${c} ${level! >= 2 ? 20 : 9}%, transparent)` : 'rgba(var(--glassRgb),0.05)',
      boxShadow: c ? `inset 0 4px 0 ${c}` : undefined }}>
      {icon && <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 3 }}><Icon name={icon} size={15} color="var(--onDeep)" stroke={1.8} /></div>}
      <Label style={{ fontSize: 13 }}>{label}</Label>
      <div style={{ marginTop: 3, fontFamily: font, fontWeight: 700, fontSize: 19, color: 'var(--onDeep)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{value}</div>
      {sub && <div style={{ fontFamily: font, fontSize: 12.5, color: 'var(--onDeepDim)', marginTop: 1, lineHeight: 1.3 }}>{sub}</div>}
    </div>
  );
}

// Skumring: appens mørke marinetema, mørkt men ikke rødt
export const SKUMRING_VARS: Record<string, string> = themeVars(THEMES.mork);

// Vindgrenser i grafen: 15–20 m/s er utfordrende for ferga; kapteinen avgjør
const VIND_UTFORDRENDE = 15, VIND_HOY = 20;

const tag = (farge: string): React.CSSProperties => ({ flexShrink: 0, fontFamily: font, fontWeight: 700, fontSize: 13, padding: '5px 10px', borderRadius: 99, border: `1.5px solid ${farge}`, color: farge, whiteSpace: 'nowrap' });
const chip: React.CSSProperties = { display: 'inline-flex', alignItems: 'center', gap: 8, padding: '7px 13px', borderRadius: 99, background: 'rgba(var(--glassRgb),0.08)', fontFamily: font, fontWeight: 600, fontSize: 15, color: 'var(--onDeep)', whiteSpace: 'nowrap' };
const prikk = (farge: string) => <span style={{ width: 10, height: 10, borderRadius: 10, background: farge, flexShrink: 0 }} />;
const omTekst = (min: number) => min <= 0 ? 'nå' : `om ${fmtCountdown(min)}`;

// Neste avgang: stort klokkeslett og nedtelling, hvor ferga skal, og om den er i rute
function NesteAvgang({ stor }: { stor: number }) {
  useNow();
  const f = useFergaNaa(true);
  const calls = nesteAnlop(f, 10);
  const c = calls[0];
  if (!c) return <Card style={{ justifyContent: 'center' }}><Label style={{ fontSize: 13 }}>Neste avgang</Label><div style={{ fontFamily: font, fontWeight: 700, fontSize: 28, color: 'var(--onDeep)', marginTop: 12 }}>Ingen flere avganger i dag</div></Card>;
  const naaMin = f.naa.min;
  const via: string[] = [];
  for (const x of calls.slice(1)) { if (x.kai === c.kai || via.length >= 3) break; via.push(stopsMap[x.kai]); }
  const st = status(f);
  const sen = c.beregnet != null ? Math.round(c.beregnet - c.ankomst) : null;
  const vedKai = st?.tilstand === 'ved-kai' && st.kai === c.kai;
  const statusChips: React.ReactNode[] = [];
  if (!st || !st.fersk) statusChips.push(<span key="s" style={chip}>{prikk('var(--onDeepDim)')}Ingen fersk AIS-posisjon</span>);
  else if (sen != null && sen > 2) statusChips.push(<span key="s" style={{ ...chip, color: 'var(--warnOnDeep)' }}>{prikk('var(--warnOnDeep)')}{sen} min etter rute</span>);
  else statusChips.push(<span key="s" style={chip}>{prikk('var(--goodOnDeep)')}I rute</span>);
  if (c.beregnet != null) statusChips.push(<span key="a" style={chip}>Ankommer {stopsMap[c.kai]} ca. {hhmm(c.beregnet)}{c.avgang - c.beregnet >= 1 ? ` · ${Math.round(c.avgang - c.beregnet)} min før avgang` : ''}</span>);
  else if (vedKai) statusChips.push(<span key="a" style={chip}>Ligger ved {stopsMap[c.kai]}</span>);
  if (st?.fersk && st.fart != null && st.fart >= 1.5) statusChips.push(<span key="f" style={chip}>{Math.round(st.fart)} kn{f.posisjon?.kurs != null ? ` · kurs ${String(Math.round(f.posisjon.kurs)).padStart(3, '0')}°` : ''}</span>);
  return (
    <Card style={{ justifyContent: 'space-between', gap: 10 }}>
      <Label style={{ fontSize: 13 }}>Neste avgang</Label>
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 22, flexWrap: 'wrap', minWidth: 0 }}>
        <NumTime size={stor} color="var(--onDeep)" style={{ lineHeight: 0.86 }}>{hhmm(c.avgang)}</NumTime>
        <span style={{ fontFamily: font, fontWeight: 700, fontSize: stor * 0.32, padding: '6px 20px', borderRadius: 99, background: 'var(--accentOnDeep)', color: 'var(--deep)', marginBottom: stor * 0.06, whiteSpace: 'nowrap' }}>{omTekst(Math.round(c.avgang - naaMin))}</span>
        <div style={{ marginBottom: stor * 0.1, minWidth: 0 }}>
          <div style={{ fontFamily: font, fontWeight: 600, fontSize: 22, color: 'var(--onDeep)' }}>fra <b>{stopsMap[c.kai]}</b>{c.bestilling && <span style={{ ...tag('var(--badOnDeep)'), marginLeft: 10, verticalAlign: 'middle' }}>Kun ved bestilling</span>}</div>
          {via.length > 0 && <div style={{ fontFamily: font, fontWeight: 600, fontSize: 18, color: 'var(--onDeepDim)', marginTop: 2 }}>→ {via.join(' · ')}</div>}
        </div>
      </div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>{statusChips}</div>
    </Card>
  );
}

// Dagens bestillingsturer: hvilke turer og Engø-anløp som bare kjøres ved bestilling, og fristen
function Bestillinger({ style }: { style?: React.CSSProperties }) {
  useNow();
  const f = useFergaNaa(false);
  const naaMin = f.naa.min;
  const turer = bestillingsturer(rutedata(), f.naa.dato, naaMin - 5);
  const linje = (b: Bestillingstur) => {
    if (b.type === 'engo') return { h: 'Engø', s: 'går bare ved bestilling', t: <span style={tag('var(--badOnDeep)')}>Ring fergen</span> };
    const h = `${stopsMap[b.fra]} → ${stopsMap[b.til]}`;
    if (!b.frist) return { h, s: 'går bare ved bestilling', t: <span style={tag('var(--badOnDeep)')}>Ring fergen</span> };
    if (b.frist.dag === 'kvelden-for') return { h, s: `frist var i går kveld kl. ${b.frist.kl}`, t: <span style={tag('var(--onDeepDim)')}>Frist passert</span> };
    const passert = naaMin > tidTilMin(b.frist.kl);
    return { h, s: passert ? `fristen gikk ut kl. ${b.frist.kl}` : `frist i dag kl. ${b.frist.kl}`, t: <span style={tag(passert ? 'var(--onDeepDim)' : 'var(--badOnDeep)')}>{passert ? 'Frist passert' : `Frist ${b.frist.kl}`}</span> };
  };
  return (
    <Card style={{ padding: '14px 16px 8px', ...style }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 4 }}>
        <Label style={{ fontSize: 13 }}>Bestillingsturer i dag</Label>
        <span style={{ fontFamily: font, fontWeight: 600, fontSize: 13, color: 'var(--onDeepDim)' }}>918 88 219</span>
      </div>
      <div style={{ flex: 1, minHeight: 0, overflowY: 'auto' }}>
        {turer.slice(0, 4).map((b, i) => {
          const l = linje(b);
          return (
            <div key={`${b.tid}${b.fra}`} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '9px 0', borderTop: i ? '1px solid rgba(var(--glassRgb),0.12)' : 'none' }}>
              <NumTime size={26} color="var(--onDeep)" style={{ minWidth: 80 }}>{b.tid}</NumTime>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontFamily: font, fontWeight: 700, fontSize: 16, color: 'var(--onDeep)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{l.h}</div>
                <div style={{ fontFamily: font, fontWeight: 500, fontSize: 13.5, color: 'var(--onDeepDim)' }}>{l.s}</div>
              </div>
              {l.t}
            </div>
          );
        })}
        {!turer.length && <div style={{ padding: '10px 0', fontFamily: font, fontSize: 15, color: 'var(--onDeepDim)' }}>Ingen bestillingsturer resten av dagen</div>}
      </div>
    </Card>
  );
}

// De neste anløpene i rekkefølge, med rutetid og nedtelling; det første med beregnet ankomst når ferga er underveis
function NextCalls({ count, style }: { count: number; style?: React.CSSProperties }) {
  useNow(); // tegn på nytt hvert sekund
  const f = useFergaNaa(true);
  const nowMin = f.naa.min;
  const calls = nesteAnlop(f, count);

  return (
    <Card style={{ padding: '14px 12px 8px', ...style }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', padding: '0 6px 6px' }}>
        <Label style={{ fontSize: 13 }}>Neste anløp</Label>
        <span style={{ fontFamily: font, fontSize: 12.5, color: 'var(--onDeepDim)' }}>rute · om</span>
      </div>
      <div style={{ flex: 1, minHeight: 0, overflowY: 'auto' }}>
        {calls.map((c, i) => {
          const first = i === 0;
          const late = c.beregnet != null ? Math.round(c.beregnet - c.ankomst) : null;
          const pause = c.avgang - c.ankomst >= 2;
          const mins = Math.round(c.ankomst - nowMin);
          const naar = first && c.beregnet != null ? `ca. ${hhmm(c.beregnet)}` : pause && mins <= 0 ? `til ${hhmm(c.avgang)}` : omTekst(mins);
          return (
            <div key={`${c.kai}${c.ankomst}`} style={{ display: 'grid', gridTemplateColumns: '14px 1fr auto 92px', alignItems: 'center', gap: 10, padding: first ? '10px 10px' : '7px 10px', marginBottom: 2, borderRadius: 12, background: first ? 'color-mix(in srgb, var(--accentOnDeep) 15%, transparent)' : 'transparent' }}>
              <span style={{ width: 10, height: 10, borderRadius: 10, background: first ? 'var(--accentOnDeep)' : 'transparent', border: `2px solid ${first ? 'var(--accentOnDeep)' : 'var(--onDeepDim)'}` }} />
              <span style={{ fontFamily: font, fontWeight: 700, fontSize: first ? 20 : 17, color: 'var(--onDeep)', minWidth: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {stopsMap[c.kai]}{pause ? <span style={{ fontWeight: 600, color: 'var(--onDeepDim)' }}> · pause</span> : null}
                {c.bestilling && <span style={{ ...tag('var(--badOnDeep)'), fontSize: 11.5, padding: '1px 7px', marginLeft: 8 }}>bestilling</span>}
              </span>
              <span style={{ fontFamily: font, fontWeight: 700, fontSize: first ? 20 : 17, color: 'var(--onDeep)', fontVariantNumeric: 'tabular-nums', textAlign: 'right' }}>{hhmm(c.ankomst)}</span>
              <span style={{ fontFamily: font, fontWeight: 600, fontSize: 13.5, textAlign: 'right', color: late != null && late > 2 ? 'var(--warnOnDeep)' : 'var(--onDeepDim)', whiteSpace: 'nowrap' }}>
                {naar}{late != null && late > 2 ? ` (+${late})` : ''}
              </span>
            </div>
          );
        })}
        {!calls.length && <div style={{ padding: 10, fontFamily: font, fontSize: 14, color: 'var(--onDeepDim)' }}>Ingen flere anløp i dag</div>}
      </div>
    </Card>
  );
}

const MODI: [NightMode, string][] = [['auto', 'Auto'], ['dag', 'Dag'], ['skumring', 'Skumring'], ['natt', 'Natt']];

export function CrewDashboard({ conditions, active, palett, mode, onMode }: {
  conditions: Conditions | null; active: boolean; palett: Palett; mode: NightMode; onMode: (m: NightMode) => void;
}) {
  const now = useNow();
  const { w, h } = useWindowSize();
  const portrait = h > w;
  useWakeLock(active);
  const alerts = activeAlerts(conditions?.alerts);
  const notices = useAdminNotices();
  const wx = conditions?.weather;
  const ocean = conditions?.ocean;
  const water = conditions?.water;
  const sun = sunTimes(now);
  const nowMs = Date.now();
  const sunNext = sun.rise && sun.rise.getTime() > nowMs ? { label: 'Soloppgang', t: sun.rise } : sun.set && sun.set.getTime() > nowMs ? { label: 'Solnedgang', t: sun.set } : { label: 'Soloppgang', t: sunTimes(new Date(now.getTime() + 86400000)).rise };
  const hours = (wx?.hours ?? []).slice(0, 8);
  // Skalaen følger vinden: med kast fra 10 m/s vises grensene 15 og 20; ellers skjules de så søylene synes
  const maksKast = Math.max(0, ...hours.map(x => x.gust ?? x.wind ?? 0));
  const visGrenser = maksKast >= 10;
  const maxWind = visGrenser ? Math.max(VIND_HOY + 2, maksKast * 1.1) : Math.max(10, maksKast * 1.4);
  const wp = weatherProps(yrSymbolToCode(wx?.now.symbol));
  const fog = wx?.now.fog;
  const windAlert = alertLevel(alerts, 'wind');
  const max = (a: Level | null, b: Level): Level | null => a == null ? null : Math.max(a, b) as Level;
  const seaNormal = Math.round(seaTempNormal(now));
  const maksTime = hours.reduce<typeof hours[number] | null>((m, x) => (x.gust ?? x.wind ?? 0) > (m?.gust ?? m?.wind ?? -1) ? x : m, null);

  const wind = (
    <Card style={{ minHeight: 0, overflow: 'hidden' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
        <Label style={{ fontSize: 13 }}>Vind og vær</Label>
        {wx && <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontFamily: font, fontWeight: 600, fontSize: 13, color: 'var(--onDeep)' }}><Icon name={wp.name} size={16} color="var(--onDeep)" stroke={1.9} />{wx.now.temp != null ? `${Math.round(wx.now.temp)} °C` : ''} · {wp.text}</span>}
      </div>
      {wx ? (
        <>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 8 }}>
            <svg width="52" height="52" viewBox="-32 -32 64 64" style={{ flexShrink: 0 }} aria-label={`Vind fra ${compass(wx.now.dir)}`}>
              <circle r="29" fill="none" stroke="var(--onDeepDim)" strokeWidth="1.5" />
              {/* pila peker dit vinden blåser */}
              <path d="M0,-21 L9,11 L0,5 L-9,11 Z" fill="var(--onDeep)" transform={`rotate(${(wx.now.dir ?? 0) + 180})`} />
            </svg>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontFamily: font, fontWeight: 700, fontSize: 44, lineHeight: 1, color: windLevel(wx.now.wind ?? 0) >= 2 || windAlert >= 2 ? levelColor(Math.max(windLevel(wx.now.wind ?? 0), windAlert) as Level) : 'var(--onDeep)' }}>
                {Math.round(wx.now.wind ?? 0)}<span style={{ fontSize: 17, fontWeight: 600, color: 'var(--onDeepDim)' }}> m/s fra {compass(wx.now.dir)}</span>
              </div>
              <div style={{ fontFamily: font, fontWeight: 600, fontSize: 14, color: 'var(--onDeepDim)', marginTop: 5 }}>
                {beaufort(wx.now.wind ?? 0)}{wx.now.gust != null ? ` · kast ${Math.round(wx.now.gust)}` : ''}
                {maksTime ? ` · inntil ${Math.round(maksTime.gust ?? maksTime.wind ?? 0)} kl. ${osloHm(maksTime.time).slice(0, 2)}` : ''}
              </div>
            </div>
          </div>
          {/* Grafen fyller resten av kortet; søyler og grenselinjer er i prosent av høyden, så ingenting havner utenfor */}
          <div style={{ position: 'relative', flex: 1, minHeight: portrait ? 150 : 90, marginTop: 10 }}>
            <div style={{ position: 'absolute', left: 0, right: visGrenser ? 46 : 0, top: 16, bottom: 20 }}>
              {visGrenser && [[VIND_UTFORDRENDE, 'var(--warnOnDeep)', `${VIND_UTFORDRENDE} m/s`], [VIND_HOY, 'var(--badOnDeep)', `${VIND_HOY} m/s`]].map(([v, c, t]) => (
                <div key={String(v)} style={{ position: 'absolute', left: 0, right: 0, bottom: `${(Number(v) / maxWind) * 100}%`, borderTop: `2px dashed ${c}`, pointerEvents: 'none', zIndex: 1 }}>
                  <span style={{ position: 'absolute', left: 'calc(100% + 6px)', top: -9, fontFamily: font, fontWeight: 700, fontSize: 12.5, lineHeight: '16px', color: String(c), whiteSpace: 'nowrap' }}>{t}</span>
                </div>
              ))}
              <div style={{ display: 'flex', gap: 6, height: '100%', alignItems: 'flex-end' }}>
                {hours.map(x => {
                  const vind = x.wind ?? 0, kast = Math.max(0, (x.gust ?? 0) - vind);
                  return (
                    <div key={x.time} style={{ flex: 1, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', alignItems: 'center', fontFamily: font, position: 'relative' }}>
                      <span style={{ position: 'absolute', bottom: `calc(${((vind + kast) / maxWind) * 100}% + 2px)`, fontSize: 12, fontWeight: 700, color: 'var(--onDeep)' }}>{Math.round(vind)}</span>
                      <div style={{ width: '100%', height: `${(kast / maxWind) * 100}%`, background: 'color-mix(in srgb, var(--onDeepDim) 45%, transparent)', borderRadius: '4px 4px 0 0' }} />
                      <div style={{ width: '100%', height: `${(vind / maxWind) * 100}%`, minHeight: 2, background: levelColor(windLevel(vind)), borderRadius: kast ? 0 : '4px 4px 0 0' }} />
                    </div>
                  );
                })}
              </div>
            </div>
            <div style={{ position: 'absolute', left: 0, right: visGrenser ? 46 : 0, bottom: 0, height: 18, display: 'flex', gap: 6 }}>
              {hours.map(x => <span key={x.time} style={{ flex: 1, textAlign: 'center', fontFamily: font, fontSize: 12, color: 'var(--onDeepDim)' }}>{osloHm(x.time).slice(0, 2)}</span>)}
            </div>
          </div>
          <div style={{ fontFamily: font, fontSize: 12.5, color: 'var(--onDeepDim)', marginTop: 4 }}>
            Søyle: vind · lys topp: kast · {visGrenser ? `stiplet: ${VIND_UTFORDRENDE}–${VIND_HOY} m/s er utfordrende, kapteinen avgjør` : `godt under ${VIND_UTFORDRENDE} m/s de neste 8 timene`}
          </div>
        </>
      ) : <div style={{ marginTop: 12, fontFamily: font, color: 'var(--onDeepDim)' }}>Henter vær …</div>}
    </Card>
  );

  const sea = (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 8 }}>
      <Tile icon="wave" label="Bølger" level={ocean?.waveHeight != null ? waveLevel(ocean.waveHeight) : null} value={ocean?.waveHeight != null ? `${ocean.waveHeight.toFixed(1).replace('.', ',')} m` : '–'} sub={ocean?.waveFrom != null ? `fra ${compass(ocean.waveFrom)}` : undefined} />
      <Tile icon="fog" label="Sikt" level={fog != null ? fogLevel(fog) : null} value={fog == null ? '–' : fog >= 95 ? 'Tett tåke' : fog >= 60 ? 'Tåke' : fog >= 25 ? 'Mulig tåke' : 'God'} />
      <Tile icon="tide" label="Vannstand" level={max(water ? waterLevel(water.cm) : null, alertLevel(alerts, 'water'))} value={water ? `${water.cm > 0 ? '+' : ''}${water.cm} cm` : '–'} sub={water?.trend} />
      <Tile icon="rain" label="Nedbør" level={max(wx?.now.precip != null ? rainLevel(wx.now.precip) : null, alertLevel(alerts, 'rain'))} value={wx?.now.precip != null ? `${wx.now.precip.toString().replace('.', ',')} mm` : '–'} sub="neste time" />
      <Tile icon="thermometer" label="Sjøtemp." level={ocean?.seaTemp != null ? seaTempLevel(ocean.seaTemp, now) : null} value={ocean?.seaTemp != null ? `${Math.round(ocean.seaTemp)} °C` : '–'} sub={`normalt ${seaNormal} °C`} />
      <Tile icon="sun" label={sunNext.label} value={osloHm(sunNext.t)} />
    </div>
  );

  const vars = palett === 'natt' ? NIGHT_VARS : palett === 'skumring' ? SKUMRING_VARS : {};
  const kart = <MapCard vesselsKey="vf_batar_ferge" vesselsDefault showTimes={false} follow style={{ flex: 1, minHeight: 0 }} />;

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', gap: 12, padding: 'calc(env(safe-area-inset-top, 0px) + 14px) 20px calc(env(safe-area-inset-bottom, 0px) + 58px)', background: palett === 'natt' ? '#070303' : palett === 'skumring' ? 'var(--deep)' : undefined, ...vars as React.CSSProperties }}>
      <header style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
        <div style={{ flexShrink: 0 }}>
          <div style={{ display: 'flex', alignItems: 'baseline' }}>
            <NumTime size={34} color="var(--onDeep)">{now.toTimeString().slice(0, 5)}</NumTime>
          </div>
          <Label style={{ fontSize: 13, display: 'block', marginTop: 4 }}>{dateLine(now)} · {sesong(rutedata(), ymd(now)).ferge}</Label>
        </div>
        {/* farevarsler fra MET og dagens meldinger midt i toppen, så de ikke kan overses */}
        <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'center' }}>
          {alerts.slice(0, 2).map(a => <React.Fragment key={a.title}><AlertPill a={a} big /></React.Fragment>)}
          {notices.slice(0, 2).map(n => <span key={n.id} style={{ ...chip, whiteSpace: 'normal', maxWidth: '100%', color: n.type === 'warning' ? 'var(--badOnDeep)' : 'var(--onDeep)' }}><Icon name="alert" size={15} color="currentColor" stroke={2.2} />{n.text}</span>)}
          {!alerts.length && !notices.length && <span style={{ ...chip, fontSize: 14 }}><Icon name="check" size={14} color="var(--goodOnDeep)" stroke={2.4} />Ingen farevarsler fra MET · ingen meldinger i dag</span>}
        </div>
        <div role="radiogroup" aria-label="Lysmodus" style={{ flexShrink: 0, display: 'flex', gap: 2, padding: 4, borderRadius: 99, background: 'rgba(var(--glassRgb),0.08)' }}>
          {MODI.map(([m, t]) => (
            <button key={m} role="radio" aria-checked={mode === m} onClick={() => onMode(m)} title={m === 'auto' ? 'Følger solen: dag, skumring og natt' : undefined}
              style={{ padding: '8px 13px', borderRadius: 99, border: 'none', cursor: 'pointer', fontFamily: font, fontWeight: 700, fontSize: 13.5, background: mode === m ? 'var(--onDeep)' : 'transparent', color: mode === m ? 'var(--deep)' : 'var(--onDeepDim)' }}>{t}</button>
          ))}
        </div>
      </header>

      {portrait ? (
        <>
          <div style={{ height: 230, display: 'grid' }}><NesteAvgang stor={104} /></div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <Bestillinger />
            {wind}
          </div>
          <div style={{ flex: 1, minHeight: 0, display: 'grid', gridTemplateColumns: '1fr 1.2fr', gap: 12 }}>
            <NextCalls count={8} />
            <div style={{ display: 'flex', minHeight: 0 }}>{kart}</div>
          </div>
          {sea}
        </>
      ) : (
        <>
          <div style={{ height: 236, display: 'grid', gridTemplateColumns: '1fr 410px', gap: 12 }}>
            <NesteAvgang stor={118} />
            <Bestillinger />
          </div>
          <div style={{ flex: 1, minHeight: 0, display: 'grid', gridTemplateColumns: '390px 1fr 390px', gap: 12 }}>
            <NextCalls count={8} />
            <div style={{ display: 'flex', minHeight: 0 }}>{kart}</div>
            {wind}
          </div>
          {sea}
        </>
      )}
      <div style={{ fontFamily: font, fontSize: 12, color: 'var(--onDeepDim)', marginTop: -4 }}>Ikke navigasjonsutstyr. AIS fra BarentsWatch kan være forsinket – bruk radar og AIS ombord.</div>
    </div>
  );
}
