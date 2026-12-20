import type { Theme, ThemeKey, Utseende } from './types';

// To temaer: mørk (marineblå) og lys. «Som telefonen» velger mellom dem etter telefonens innstilling.
// All tekst har minst 4,5:1 kontrast mot flaten den står på.
export const THEMES: Record<ThemeKey, Theme> = {
  mork: {
    label: 'Mørk', deep: '#0B1F33', deep2: '#15324F',
    onDeep: '#FFFFFF', onDeepDim: 'rgba(255,255,255,0.80)',
    surface: '#FFFFFF', surfaceAlt: '#EEF2F6', ink: '#0B1F33', inkDim: '#4A5868',
    line: 'rgba(11,31,51,0.12)', accent: '#F2B705', accentInk: '#0B1F33', accentOnDeep: '#FFCC33',
    accent2: '#3FA7D6', good: '#1E8E5A', warn: '#B26B00', bad: '#C0392B',
    glassRgb: '255,255,255', badOnDeep: '#FF9A8C', warnOnDeep: '#FFC266', goodOnDeep: '#6FDCA8', infoOnDeep: '#8FD0F0',
    swatch: ['#0B1F33', '#F2B705', '#FFFFFF'],
  },
  lys: {
    label: 'Lys', deep: '#EEF2F6', deep2: '#E2E9F0',
    onDeep: '#0B1F33', onDeepDim: 'rgba(11,31,51,0.74)',
    surface: '#FFFFFF', surfaceAlt: '#EEF2F6', ink: '#0B1F33', inkDim: '#4A5868',
    line: 'rgba(11,31,51,0.12)', accent: '#F2B705', accentInk: '#0B1F33', accentOnDeep: '#0B1F33',
    accent2: '#1F78B4', good: '#1E8E5A', warn: '#9C5D00', bad: '#C0392B', onStatus: '#FFFFFF',
    glassRgb: '11,31,51', badOnDeep: '#B3261E', warnOnDeep: '#8A5200', goodOnDeep: '#17704A', infoOnDeep: '#1A5F8F',
    waves: ['rgba(11,31,51,0.04)', 'rgba(11,31,51,0.07)', 'rgba(11,31,51,0.10)'],
    swatch: ['#EEF2F6', '#F2B705', '#0B1F33'],
  },
};

export function velgTema(utseende: Utseende, morkTelefon: boolean): ThemeKey {
  if (utseende === 'auto') return morkTelefon ? 'mork' : 'lys';
  return utseende;
}

const SANS = "'Space Grotesk', system-ui, sans-serif";
const SERIF = "'Instrument Serif', 'Times New Roman', serif";

export function themeVars(theme: Theme): Record<string, string> {
  return {
    '--deep': theme.deep, '--deep2': theme.deep2,
    '--onDeep': theme.onDeep, '--onDeepDim': theme.onDeepDim,
    '--surface': theme.surface, '--surfaceAlt': theme.surfaceAlt,
    '--ink': theme.ink, '--inkDim': theme.inkDim,
    '--line': theme.line, '--accent': theme.accent, '--accentInk': theme.accentInk, '--accentOnDeep': theme.accentOnDeep,
    '--accent2': theme.accent2, '--good': theme.good, '--warn': theme.warn, '--bad': theme.bad,
    '--onStatus': theme.onStatus ?? '#fff',
    '--glassRgb': theme.glassRgb,
    '--badOnDeep': theme.badOnDeep, '--warnOnDeep': theme.warnOnDeep, '--goodOnDeep': theme.goodOnDeep, '--infoOnDeep': theme.infoOnDeep,
    '--wave1': theme.waves?.[0] ?? 'rgba(255,255,255,0.10)',
    '--wave2': theme.waves?.[1] ?? 'rgba(255,255,255,0.16)',
    '--wave3': theme.waves?.[2] ?? 'rgba(255,255,255,0.26)',
    '--num': SANS,
    '--brand': SERIF,
    '--rad': '24px',
    '--radSm': '14px',
  };
}
