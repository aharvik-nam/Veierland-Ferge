import React, { useState, useEffect, useCallback, useRef } from 'react';
import { App as CapApp } from '@capacitor/app';
import { isNative, API_BASE } from './platform';
import { THEMES, themeVars, velgTema } from './theme';
import { ymd, getOsloDate, stopKind } from './ferryData';
import { kaier, type Reise } from './ruter';
import { apneKaier } from './apneKaier';
import { rutedata } from './ruter/kilde';
import { NesteScreen, retning, type Retning } from './screens/NesteScreen';
import { DetailScreen } from './screens/DetailScreen';
import { TimetableScreen } from './screens/TimetableScreen';
import { refreshTimetable } from './remoteTimetable';
import { StopPicker, CallButton } from './components/Atoms';
import { Icon } from './components/Icons';
import { Tour } from './components/Tour';
import { WeatherSheet } from './components/WeatherSheet';
import { Dashboards, useWideScreen } from './dashboard/Dashboards';
import { yrSymbolToCode } from './dashboard/conditions';
import type { StopId, Utseende, Weather, Screen } from './types';

// Byggnummeret fra TestFlight/App Store (finnes bare i den installerte appen)
function useBuildNumber(): string | null {
  const [build, setBuild] = useState<string | null>(null);
  useEffect(() => {
    if (!isNative) return;
    CapApp.getInfo().then(info => setBuild(info.build)).catch(() => {});
  }, []);
  return build;
}

const SG = "'Space Grotesk', sans-serif";

function SettingsSheet({ open, utseende, storTekst, onUtseende, onStorTekst, onTour, onClose }: {
  open: boolean;
  utseende: Utseende;
  storTekst: boolean;
  onUtseende: (u: Utseende) => void;
  onStorTekst: (v: boolean) => void;
  onTour: () => void;
  onClose: () => void;
}) {
  const build = useBuildNumber();
  const valg: { key: Utseende; label: string }[] = [{ key: 'auto', label: 'Som telefonen' }, { key: 'lys', label: 'Lys' }, { key: 'mork', label: 'Mørk' }];
  const gruppe: React.CSSProperties = { fontFamily: SG, fontWeight: 700, fontSize: 14, color: 'var(--inkDim)', margin: '20px 0 8px' };
  const rad: React.CSSProperties = { width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '15px 16px', borderRadius: 14, border: 'none', background: 'var(--surfaceAlt)', cursor: 'pointer', textAlign: 'left' };

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 90, pointerEvents: open ? 'auto' : 'none' }}>
      <div onClick={onClose} style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(2px)', opacity: open ? 1 : 0, transition: 'opacity 0.28s ease' }} />
      <div role="dialog" aria-label="Innstillinger" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, maxWidth: 560, margin: '0 auto', maxHeight: 'calc(90dvh / var(--tz, 1))', overflowY: 'auto', background: 'var(--surface)', color: 'var(--ink)', borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: '14px 20px calc(var(--safe-area-inset-bottom, env(safe-area-inset-bottom, 0px)) + 24px)', transform: open ? 'translateY(0)' : 'translateY(110%)', transition: 'transform 0.34s cubic-bezier(0.22,1,0.36,1)' }}>
        <div style={{ width: 42, height: 5, borderRadius: 99, background: 'var(--line)', margin: '0 auto 14px' }} />
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ fontFamily: SG, fontWeight: 700, fontSize: 22 }}>Innstillinger</div>
          <button onClick={onClose} aria-label="Lukk" style={{ width: 40, height: 40, borderRadius: 99, border: 'none', background: 'var(--surfaceAlt)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
            <Icon name="x" size={18} color="var(--ink)" stroke={2.2} />
          </button>
        </div>

        <div style={gruppe}>Utseende</div>
        <div style={{ display: 'flex', padding: 4, borderRadius: 14, background: 'var(--surfaceAlt)' }}>
          {valg.map(v => {
            const on = v.key === utseende;
            return (
              <button key={v.key} onClick={() => onUtseende(v.key)} aria-pressed={on} style={{ flex: 1, padding: '11px 4px', borderRadius: 11, border: 'none', cursor: 'pointer', background: on ? 'var(--surface)' : 'transparent', boxShadow: on ? '0 1px 3px rgba(0,0,0,0.14)' : 'none', fontFamily: SG, fontWeight: on ? 700 : 600, fontSize: 15, color: on ? 'var(--ink)' : 'var(--inkDim)' }}>{v.label}</button>
            );
          })}
        </div>

        <div style={gruppe}>Lesbarhet</div>
        <button onClick={() => onStorTekst(!storTekst)} role="switch" aria-checked={storTekst} style={rad}>
          <span>
            <span style={{ display: 'block', fontFamily: SG, fontWeight: 600, fontSize: 16, color: 'var(--ink)' }}>Stor tekst</span>
            <span style={{ display: 'block', fontFamily: SG, fontWeight: 500, fontSize: 14, color: 'var(--inkDim)', marginTop: 2 }}>Gjør all tekst og alle knapper større</span>
          </span>
          <span style={{ width: 50, height: 30, borderRadius: 99, background: storTekst ? 'var(--ink)' : 'var(--line)', position: 'relative', flexShrink: 0, transition: 'background 0.2s' }}>
            <span style={{ position: 'absolute', top: 3, left: storTekst ? 23 : 3, width: 24, height: 24, borderRadius: 99, background: '#fff', transition: 'left 0.2s', boxShadow: '0 1px 3px rgba(0,0,0,0.25)' }} />
          </span>
        </button>

        <div style={gruppe}>Hjelp</div>
        <button onClick={onTour} style={rad}>
          <span style={{ display: 'flex', alignItems: 'center', gap: 10, fontFamily: SG, fontWeight: 600, fontSize: 16, color: 'var(--ink)' }}>
            <Icon name="info" size={19} color="var(--inkDim)" stroke={2} />Slik fungerer appen
          </span>
          <Icon name="chevronRight" size={18} color="var(--inkDim)" stroke={2} />
        </button>
        <div style={{ marginTop: 8 }}><CallButton compact /></div>

        <div style={{ fontFamily: SG, fontWeight: 500, fontSize: 14, color: 'var(--inkDim)', lineHeight: 1.5, marginTop: 20 }}>
          Uoffisiell app, ikke tilknyttet Jutøya AS eller Veierland Velforening. Rutetider fra veierland.org – sjekk med fergen ved tvil (918 88 219). Fergeposisjon fra BarentsWatch/Kystverket, vær fra Meteorologisk institutt.
        </div>
        <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 14, marginTop: 12, fontFamily: SG, fontWeight: 600, fontSize: 14 }}>
          <a href={`${API_BASE}/personvern.html`} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--ink)' }}>Personvern</a>
          <a href={`${API_BASE}/support.html`} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--ink)' }}>Kontakt og hjelp</a>
          <span style={{ marginLeft: 'auto', color: 'var(--inkDim)', fontWeight: 500 }}>Versjon {__APP_VERSION__} {build ? `(${build})` : isNative ? '' : '(nettside)'}</span>
        </div>
      </div>
    </div>
  );
}

// Telefonens valg av mørk modus og redusert bevegelse
function useMedia(query: string): boolean {
  const [on, setOn] = useState(() => window.matchMedia?.(query).matches ?? false);
  useEffect(() => {
    const mq = window.matchMedia?.(query);
    if (!mq) return;
    const fn = () => setOn(mq.matches);
    mq.addEventListener('change', fn);
    return () => mq.removeEventListener('change', fn);
  }, [query]);
  return on;
}

function lagret<T extends string>(key: string, tillatt: readonly T[], fallback: T): T {
  try { const v = localStorage.getItem(key); if (v && (tillatt as readonly string[]).includes(v)) return v as T; } catch { /* privat modus */ }
  return fallback;
}
function lagre(key: string, v: string) {
  try { localStorage.setItem(key, v); } catch { /* privat modus */ }
}

const STOP_IDS: StopId[] = ['buss_tbg', 'tenvik', 'vestgarden', 'albykilen', 'engo', 'tangen', 'buss_tenv'];
function savedStop(key: string, fallback: StopId): StopId {
  let v: string | null = null;
  try { v = localStorage.getItem(key); } catch { /* privat modus */ }
  return v && STOP_IDS.includes(v as StopId) ? v as StopId : fallback;
}

type Tab = 'neste' | 'timetable';
const TABS: { key: Tab; label: string; icon: 'clock' | 'table' }[] = [
  { key: 'neste', label: 'Neste', icon: 'clock' },
  { key: 'timetable', label: 'Rutetabell', icon: 'table' },
];

// Fast navigasjonslinje nederst, alltid over innholdet
function TabBar({ active, onSelect }: { active: Tab; onSelect: (t: Tab) => void }) {
  return (
    <nav data-tour="tabbar" style={{ position: 'fixed', left: 0, right: 0, bottom: 0, maxWidth: 430, margin: '0 auto', zIndex: 60, display: 'flex', padding: '6px 8px calc(var(--safe-area-inset-bottom, env(safe-area-inset-bottom, 0px)) + 6px)', background: 'color-mix(in srgb, var(--deep) 88%, transparent)', backdropFilter: 'blur(14px)', WebkitBackdropFilter: 'blur(14px)', borderTop: '1px solid rgba(var(--glassRgb),0.10)' }}>
      {TABS.map(t => {
        const on = t.key === active;
        return (
          <button key={t.key} onClick={() => onSelect(t.key)} aria-current={on ? 'page' : undefined} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3, padding: '6px 0 4px', background: 'transparent', border: 'none', cursor: 'pointer' }}>
            <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 52, height: 28, borderRadius: 99, background: on ? 'rgba(var(--glassRgb),0.12)' : 'transparent', transition: 'background 0.2s' }}>
              <Icon name={t.icon} size={21} color={on ? 'var(--onDeep)' : 'var(--onDeepDim)'} stroke={on ? 2.3 : 2} />
            </span>
            <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: on ? 700 : 600, fontSize: 13.5, color: on ? 'var(--onDeep)' : 'var(--onDeepDim)' }}>{t.label}</span>
          </button>
        );
      })}
    </nav>
  );
}

export default function App() {
  const [utseende, setUtseende] = useState<Utseende>(() => lagret('utseende', ['auto', 'lys', 'mork'] as const, 'auto'));
  const [storTekst, setStorTekst] = useState(() => lagret('storTekst', ['1', '0'] as const, '0') === '1');
  const morkTelefon = useMedia('(prefers-color-scheme: dark)');
  const animate = !useMedia('(prefers-reduced-motion: reduce)');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);
  const [weatherOpen, setWeatherOpen] = useState(false);

  const [screen, setScreen] = useState<Screen>('neste');
  const [prevScreen, setPrevScreen] = useState<Screen>('neste');
  // Husk siste valgte strekning; Vestgården byttes ut mens den ikke anløpes
  const [start] = useState(() => {
    const aktive = kaier(rutedata(), ymd(getOsloDate()));
    return apneKaier(savedStop('routeFrom', 'tenvik'), savedStop('routeTo', aktive.find(k => stopKind[k] === 'øy') ?? 'tangen'), aktive);
  });
  const [from, setFrom] = useState<StopId>(start[0]);
  const [to, setTo] = useState<StopId>(start[1]);
  const ruteRef = useRef<[StopId, StopId]>(start);
  ruteRef.current = [from, to];
  useEffect(() => {
    try { localStorage.setItem('routeFrom', from); localStorage.setItem('routeTo', to); } catch { /* privat modus */ }
  }, [from, to]);
  const [selectedDate, setSelectedDate] = useState(ymd(getOsloDate()));
  const [trip, setTrip] = useState<Reise | null>(null);
  const [picker, setPicker] = useState<{ open: boolean; which: 'from' | 'to' | null }>({ open: false, which: null });
  const [weather, setWeather] = useState<Weather | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [forecast, setForecast] = useState<any[] | null>(null);
  const [tick, setTick] = useState(0);
  const wide = useWideScreen();


  useEffect(() => {
    const id = setInterval(() => setTick(x => x + 1), 1000);
    return () => clearInterval(id);
  }, []);

  const backRef = useRef<() => void>(() => {});
  backRef.current = () => {
    if (picker.open) return setPicker({ open: false, which: null });
    if (settingsOpen) return setSettingsOpen(false);
    if (weatherOpen) return setWeatherOpen(false);
    if (tourOpen) return setTourOpen(false);
    if (screen === 'detail') return setScreen(prevScreen);
    if (screen !== 'neste') return setScreen('neste');
    CapApp.exitApp();
  };
  useEffect(() => {
    if (!isNative) return;
    const handle = CapApp.addListener('backButton', () => backRef.current());
    return () => { handle.then(h => h.remove()); };
  }, []);

  // Hent nyeste rutetider fra serveren ved oppstart og når appen åpnes igjen
  // Når nye rutetider kommer inn, kan en valgt kai ha blitt stengt (f.eks. Tangen mens Humla går til Albykilen)
  useEffect(() => {
    const oppdater = () => {
      const [f, t] = apneKaier(ruteRef.current[0], ruteRef.current[1], kaier(rutedata(), ymd(getOsloDate())));
      setFrom(f); setTo(t);
    };
    refreshTimetable(true).then(oppdater);
    const onVisible = () => { if (document.visibilityState === 'visible') refreshTimetable().then(oppdater); };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, []);

  useEffect(() => {
    // Tenvik pier: 59.1617, 10.3455 — api.met.no (powers Yr.no).
    // No custom User-Agent header: browsers strip or preflight it, which can fail the request.
    let cancelled = false;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;
    let attempt = 0;

    const load = () => {
      fetch('https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=59.1617&lon=10.3455')
        .then(r => { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
        .then(j => {
          if (cancelled) return;
          const ts = j.properties?.timeseries ?? [];
          if (ts.length) setForecast(ts);
          const inst = ts[0]?.data?.instant?.details;
          const sym = ts[0]?.data?.next_1_hours?.summary?.symbol_code ?? ts[0]?.data?.next_6_hours?.summary?.symbol_code ?? '';
          if (inst?.air_temperature != null) {
            setWeather({ temp: inst.air_temperature, wind: inst.wind_speed, code: yrSymbolToCode(sym) });
            attempt = 0;
          }
        })
        .catch(() => {
          // Retry with backoff — mobile PWAs often launch before the network is ready
          if (cancelled || attempt >= 5) return;
          attempt += 1;
          retryTimer = setTimeout(load, attempt * 10000);
        });
    };

    load();
    const refresh = setInterval(load, 30 * 60000); // refresh every 30 min
    const onOnline = () => load();
    window.addEventListener('online', onOnline);
    return () => {
      cancelled = true;
      if (retryTimer) clearTimeout(retryTimer);
      clearInterval(refresh);
      window.removeEventListener('online', onOnline);
    };
  }, []);

  const themeKey = velgTema(utseende, morkTelefon);
  const vars = themeVars(THEMES[themeKey]);
  // Fargen på statuslinjen i nettleseren følger bakgrunnen
  useEffect(() => {
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEMES[themeKey].deep);
    document.documentElement.style.colorScheme = themeKey === 'lys' ? 'light' : 'dark';
  }, [themeKey]);
  // Stor tekst forstørrer hele appen, så alt vokser sammen og ingenting faller ut av sine felt.
  // Høyder i dvh forstørres også, så arkene deler makshøyden på --tz for ikke å bli høyere enn skjermen.
  const zoom = (storTekst ? { zoom: 1.15, '--tz': 1.15 } : {}) as React.CSSProperties;

  const swap = useCallback(() => {
    setFrom(prev => { setTo(prev); return to; });
  }, [to]);

  // Velg retning: snu reisen, eller start på Tenvik og den kaia på øya som er i bruk
  const velgRetning = useCallback((r: Retning) => {
    const naa = retning(from, to);
    if (naa === r) return;
    if (naa) { swap(); return; }
    const oy = kaier(rutedata(), ymd(getOsloDate())).find(k => stopKind[k] === 'øy') ?? 'tangen';
    if (r === 'til') { setFrom('tenvik'); setTo(oy); } else { setFrom(oy); setTo('tenvik'); }
  }, [from, to, swap]);

  const openPicker = (which: 'from' | 'to') => setPicker({ open: true, which });

  // Velg kai; velger man den samme som i det andre feltet, bytter de plass
  const chooseStop = useCallback((which: 'from' | 'to', s: StopId) => {
    if (which === 'from') setFrom(prev => { if (s === to) setTo(prev); return s; });
    else setTo(prev => { if (s === from) setFrom(prev); return s; });
  }, [from, to]);

  const pick = useCallback((s: StopId) => {
    setPicker(p => {
      if (p.which) chooseStop(p.which, s);
      return { open: false, which: null };
    });
  }, [chooseStop]);

  const openTrip = (t: Reise) => { setTrip(t); setPrevScreen(screen); setScreen('detail'); };

  // Arkene for valg av kai, vær og innstillinger brukes både på telefon og på store skjermer
  const sheets = (
    <>
      <StopPicker
        open={picker.open}
        title={picker.which === 'from' ? 'Reise fra' : 'Reise til'}
        selected={picker.which === 'from' ? from : to}
        exclude={picker.which === 'from' ? to : from}
        which={picker.which}
        onPick={pick}
        onClose={() => setPicker({ open: false, which: null })}
      />
      <WeatherSheet open={weatherOpen} animate={animate} preloaded={forecast} onClose={() => setWeatherOpen(false)} />
      <SettingsSheet
        open={settingsOpen}
        utseende={utseende} storTekst={storTekst}
        onUtseende={u => { setUtseende(u); lagre('utseende', u); }}
        onStorTekst={v => { setStorTekst(v); lagre('storTekst', v ? '1' : '0'); }}
        onTour={() => { setSettingsOpen(false); setScreen('neste'); setTourOpen(true); }}
        onClose={() => setSettingsOpen(false)}
      />
    </>
  );

  // Stor skjerm (iPad/PC): dashbordene for passasjerer og mannskap
  if (wide) {
    return (
      <div style={{ ...(vars as React.CSSProperties), ...zoom }}>
        <Dashboards from={from} to={to} weather={weather} animate={animate} texture={false}
          onChooseStop={chooseStop} onSwap={swap}
          onOpenWeather={() => setWeatherOpen(true)} onOpenSettings={() => setSettingsOpen(true)} />
        {sheets}
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100dvh', background: 'var(--deep)', display: 'flex', justifyContent: 'center', ...(vars as React.CSSProperties), ...zoom }}>
    <div style={{ width: '100%', maxWidth: 430, minHeight: '100dvh', position: 'relative', boxShadow: '0 0 80px rgba(0,0,0,0.35)' }}>
      {screen === 'neste' && (
        <NesteScreen
          from={from} to={to} weather={weather}
          dato={selectedDate} onDato={setSelectedDate}
          onRetning={velgRetning}
          onEditFrom={() => openPicker('from')} onEditTo={() => openPicker('to')}
          onOpenTrip={openTrip}
          onOpenWeather={() => setWeatherOpen(true)}
          onOpenSettings={() => setSettingsOpen(true)}
        />
      )}
      {screen === 'detail' && trip && (
        <DetailScreen
          trip={trip} from={from}
          animate={animate} texture={false}
          onBack={() => setScreen(prevScreen)} tick={tick}
        />
      )}
      {screen === 'timetable' && (
        <TimetableScreen from={from} animate={animate} texture={false} onOpenSettings={() => setSettingsOpen(true)} />
      )}

      <TabBar
        active={screen === 'detail' ? (prevScreen === 'detail' ? 'neste' : prevScreen as Tab) : screen as Tab}
        onSelect={t => {
          // «Neste» viser alltid dagens avganger når man kommer tilbake til den
          if (t === 'neste') setSelectedDate(ymd(getOsloDate()));
          setScreen(t);
          window.scrollTo({ top: 0 });
        }}
      />

      {tourOpen && <Tour onClose={() => setTourOpen(false)} />}

      {sheets}
    </div>
    </div>
  );
}
