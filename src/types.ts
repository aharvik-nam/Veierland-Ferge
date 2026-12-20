export type StopId = 'buss_tbg' | 'tenvik' | 'vestgarden' | 'engo' | 'tangen' | 'albykilen' | 'buss_tenv';

export type ThemeKey = 'mork' | 'lys';
export type Utseende = 'auto' | 'lys' | 'mork';

export interface Theme {
  label: string;
  deep: string;
  deep2: string;
  onDeep: string;
  onDeepDim: string;
  surface: string;
  surfaceAlt: string;
  ink: string;
  inkDim: string;
  line: string;
  accent: string;
  accentInk: string;
  accentOnDeep: string; // lysere aksent for tekst og markører på mørk bakgrunn
  accent2: string;
  good: string;
  warn: string;
  bad: string;
  onStatus?: string; // tekst/ikon på good/warn/bad-flater (standard hvit)
  waves?: [string, string, string]; // bølgefarger i mørke felt (standard hvit med lav opasitet)
  glassRgb: string; // rgb for halvgjennomsiktige felt og kanter på bakgrunnen: hvit i mørk modus, mørk i lys
  badOnDeep: string; warnOnDeep: string; goodOnDeep: string; infoOnDeep: string; // statusfarger som tekst på bakgrunnen
  swatch: string[];
}

export interface Weather {
  temp: number;
  wind: number;
  code: number;
}

export type Screen = 'neste' | 'detail' | 'timetable';
export type TransportMode = 'drive' | 'bus' | 'walk';
