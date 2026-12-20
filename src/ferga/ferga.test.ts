import { describe, expect, test } from 'vitest';
import { haversineKm, stopCoords } from '../ferryData';
import type { Reise, Rundtur } from '../ruter/typer';
import type { StopId } from '../types';
import { alder, beregnetAnkomst, forsinkelse, kartTider, nesteAnlop, nyestePosisjon, status, trengerSpor, type FergaNaa, type Posisjon, type Spor } from './index';

// Små, faste data: Tenvik–Albykilen hver time, 10 min hver vei, og én bestillingstur om kvelden.
const DATO = '2026-12-21';
const kl = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
const rundtur = (id: string, ut: string, alby: string, inn: string, bestilling = false): Rundtur => ({
  id, bestilling: bestilling ? { dag: 'samme', kl: '18:00' } : null, rodEngo: false, merknad: null,
  anlop: [
    { kai: 'tenvik', tid: ut, retning: 'ut' }, { kai: 'albykilen', tid: alby, retning: 'ut' },
    { kai: 'albykilen', tid: alby, retning: 'inn' }, { kai: 'tenvik', tid: inn, retning: 'inn' },
  ],
});
const RUNDTURER = [rundtur('r1', '10:00', '10:10', '10:20'), rundtur('r2', '11:00', '11:10', '11:20'), rundtur('r3', '21:45', '21:55', '22:05', true)];

const ved = (kai: StopId) => ({ lat: stopCoords[kai].lat, lng: stopCoords[kai].lng });
// Midt mellom Tenvik og Albykilen; Albykilen ligger i retning ca. 205°, Vestgården ca. 240°
const MIDT = { lat: (stopCoords.tenvik.lat + stopCoords.albykilen.lat) / 2, lng: (stopCoords.tenvik.lng + stopCoords.albykilen.lng) / 2 };

const pos = (sted: { lat: number; lng: number }, tid: string, fart = 0, kurs: number | null = null): Posisjon =>
  ({ ...sted, fart, kurs, tid: { dato: DATO, min: kl(tid) } });
const spor = (...anlop: [StopId, string, string | null][]): Spor =>
  ({ dato: DATO, linje: [], anlop: anlop.map(([kai, a, g]) => ({ kai, ankom: kl(a), gikk: g ? kl(g) : null })) });
const ferga = (naa: string, posisjon: Posisjon | null, s: Spor | null = null): FergaNaa =>
  ({ posisjon, spor: s, rundturer: RUNDTURER, naa: { dato: DATO, min: kl(naa) } });

const reise = (fra: StopId, til: StopId, avgang: string, ankomst: string): Reise => ({
  rundturId: 'r1', fra, til, avgang, ankomst, minutter: 10, dato: DATO, varsler: [],
  anlop: [{ kai: fra, tid: avgang, retning: 'ut' }, { kai: til, tid: ankomst, retning: 'ut' }],
});

describe('status', () => {
  test('ligger ved en kai som anløpes, eller har pause ved en som ikke gjør det', () => {
    expect(status(ferga('10:05', pos(ved('tenvik'), '10:05')))).toMatchObject({ tilstand: 'ved-kai', kai: 'tenvik' });
    expect(status(ferga('10:05', pos(ved('vestgarden'), '10:05', 0.3)))).toMatchObject({ tilstand: 'pause', kai: 'vestgarden' });
    expect(status(ferga('10:05', pos(MIDT, '10:05', 0.5)))).toMatchObject({ tilstand: 'stille', kai: null });
    expect(status(ferga('10:05', pos({ lat: 59.3, lng: 10.4 }, '10:05')))?.tilstand).toBe('utenfor');
    expect(status(ferga('10:05', null))).toBeNull();
  });

  test('på vei mot kaia foran baugen, innenfor ±60° av kursen', () => {
    expect(status(ferga('10:05', pos(MIDT, '10:05', 8, 205)))).toMatchObject({ tilstand: 'underveis', mot: 'albykilen' });
    expect(status(ferga('10:05', pos(MIDT, '10:05', 8, 260)))?.mot).toBe('albykilen');
    expect(status(ferga('10:05', pos(MIDT, '10:05', 8, 270)))?.mot).toBeNull(); // Vestgården er ikke i bruk
    expect(status(ferga('10:05', pos(MIDT, '10:05', 8, 25)))?.mot).toBe('tenvik');
  });

  test('alder og fersk: fem minutter er grensen', () => {
    expect(status(ferga('10:05', pos(ved('tenvik'), '10:00')))).toMatchObject({ alder: 5, fersk: true });
    expect(status(ferga('10:06', pos(ved('tenvik'), '10:00')))).toMatchObject({ alder: 6, fersk: false });
    expect(alder({ ...pos(ved('tenvik'), '23:58'), tid: { dato: '2026-12-20', min: kl('23:58') } }, { dato: DATO, min: kl('00:01') })).toBe(3);
  });
});

describe('beregnet ankomst', () => {
  const km = haversineKm(MIDT.lat, MIDT.lng, stopCoords.albykilen.lat, stopCoords.albykilen.lng);
  test('15 % lenger enn luftlinja, regnet fra når posisjonen ble målt', () => {
    const p = pos(MIDT, '10:02', 8, 205);
    expect(beregnetAnkomst(p, 'albykilen', { dato: DATO, min: kl('10:04') })).toBeCloseTo(kl('10:02') + km * 1.15 / (8 * 1.852) * 60, 6);
  });
  test('minst 5 knop', () => {
    const p = pos(MIDT, '10:02', 2, 205);
    expect(beregnetAnkomst(p, 'albykilen', { dato: DATO, min: kl('10:02') })).toBeCloseTo(kl('10:02') + km * 1.15 / (5 * 1.852) * 60, 6);
  });
  test('den nyeste posisjonen vinner', () => {
    const a = pos(MIDT, '10:02'), b = pos(ved('tenvik'), '10:03');
    expect(nyestePosisjon(a, b)).toBe(b);
    expect(nyestePosisjon(b, a)).toBe(b);
    expect(nyestePosisjon(null, a)).toBe(a);
  });
});

describe('forsinkelse', () => {
  const fraTenvik = reise('tenvik', 'albykilen', '10:00', '10:10');
  const fraAlby = reise('albykilen', 'tenvik', '10:10', '10:20');

  test('ligger fortsatt ved kaia etter avgangstid', () => {
    const f = ferga('10:05', pos(ved('tenvik'), '10:05'), spor(['tenvik', '09:50', null]));
    expect(forsinkelse(f, fraTenvik)).toEqual({ kai: 'tenvik', min: 5, grunn: 'ved-kai', omtrent: 'ca.' });
    expect(forsinkelse(ferga('10:01', pos(ved('tenvik'), '10:01'), spor(['tenvik', '09:50', null])), fraTenvik)).toBeNull(); // under 2 min
  });

  test('har gått: ingen forsinkelse', () => {
    expect(forsinkelse(ferga('10:05', pos(MIDT, '10:05', 8, 205), spor(['tenvik', '09:50', '10:01'])), fraTenvik)).toBeNull();
  });

  test('på vei til kaia: beregnet ankomst + ett minutt mot rutetiden', () => {
    const f = ferga('10:12', pos(MIDT, '10:12', 8, 205), spor(['tenvik', '09:50', '10:08']));
    const d = forsinkelse(f, fraAlby)!;
    expect(d).toMatchObject({ kai: 'albykilen', grunn: 'paa-vei', omtrent: 'ca.' });
    expect(d.min).toBe(Math.round(beregnetAnkomst(f.posisjon!, 'albykilen', f.naa) + 1 - kl('10:10')));
  });

  test('ikke kommet og ikke på vei dit: minst så mye', () => {
    const f = ferga('10:14', pos(MIDT, '10:14', 8, 25), spor(['tenvik', '09:50', '10:08']));
    expect(forsinkelse(f, fraAlby)).toEqual({ kai: 'albykilen', min: 4, grunn: 'ikke-kommet', omtrent: 'minst' });
  });

  test('gammel posisjon, uten spor eller utenfor tidsvinduet: ingenting', () => {
    expect(forsinkelse(ferga('10:11', pos(ved('tenvik'), '10:05'), spor(['tenvik', '09:50', null])), fraTenvik)).toBeNull();
    expect(forsinkelse(ferga('10:05', pos(ved('tenvik'), '10:05')), fraTenvik)).toBeNull();
    expect(forsinkelse(ferga('10:16', pos(ved('tenvik'), '10:16'), spor(['tenvik', '09:50', null])), fraTenvik)).toBeNull();
  });

  test('sporet trengs fra 20 min før til 15 min etter avgangen', () => {
    expect(trengerSpor(fraTenvik, { dato: DATO, min: kl('09:40') })).toBe(true);
    expect(trengerSpor(fraTenvik, { dato: DATO, min: kl('09:39') })).toBe(false);
    expect(trengerSpor(fraTenvik, { dato: DATO, min: kl('10:15') })).toBe(true);
    expect(trengerSpor(fraTenvik, { dato: '2026-12-22', min: kl('10:00') })).toBe(false);
  });
});

describe('tider i kartet', () => {
  test('underveis: når den gikk og når den er fremme, mot rutetidene', () => {
    const f = ferga('10:03', pos(MIDT, '10:03', 8, 205), spor(['tenvik', '09:50', '10:01']));
    const [gikk, ank] = kartTider(f);
    expect(gikk).toEqual({ type: 'gikk', kai: 'tenvik', tid: kl('10:01'), rute: kl('10:00'), sen: false });
    expect(ank).toMatchObject({ type: 'ankommer', kai: 'albykilen', rute: kl('10:10'), sen: false });
    expect(ank.tid).toBeCloseTo(beregnetAnkomst(f.posisjon!, 'albykilen', f.naa), 6);
  });

  test('ved kaia: når den kom og neste avgang herfra', () => {
    const f = ferga('10:10', pos(ved('albykilen'), '10:10'), spor(['tenvik', '09:50', '10:01'], ['albykilen', '10:09', null]));
    expect(kartTider(f)).toEqual([
      { type: 'kom', kai: 'albykilen', tid: kl('10:09') },
      { type: 'neste-avgang', kai: 'albykilen', tid: kl('10:10'), her: true, bestilling: false, passert: false },
    ]);
  });

  test('gammel posisjon eller spor fra en annen dag: ingen tider', () => {
    expect(kartTider(ferga('10:09', pos(MIDT, '10:03', 8, 205), spor(['tenvik', '09:50', '10:01'])))).toEqual([]);
    expect(kartTider(ferga('10:03', pos(MIDT, '10:03', 8, 205), { ...spor(['tenvik', '09:50', '10:01']), dato: '2026-12-20' }))).toEqual([]);
  });
});

describe('neste anløp', () => {
  test('ved kaia: fra anløpet der med neste avgang; Tenvik mellom to turer er ett anløp', () => {
    const n = nesteAnlop(ferga('10:25', pos(ved('tenvik'), '10:25')), 3);
    expect(n).toEqual([
      { kai: 'tenvik', ankomst: kl('10:20'), avgang: kl('11:00'), bestilling: false, beregnet: null },
      { kai: 'albykilen', ankomst: kl('11:10'), avgang: kl('11:10'), bestilling: false, beregnet: null },
      { kai: 'tenvik', ankomst: kl('11:20'), avgang: kl('21:45'), bestilling: false, beregnet: null },
    ]);
  });

  test('underveis: anløpet den er på vei til får beregnet ankomst', () => {
    const f = ferga('10:03', pos(MIDT, '10:03', 8, 205));
    const [forste] = nesteAnlop(f, 2);
    expect(forste).toMatchObject({ kai: 'albykilen', ankomst: kl('10:10') });
    expect(forste.beregnet).toBeCloseTo(beregnetAnkomst(f.posisjon!, 'albykilen', f.naa), 6);
  });

  test('bestillingsturen er merket, og uten posisjon følger lista klokka', () => {
    const n = nesteAnlop(ferga('21:50', null));
    expect(n).toEqual([{ kai: 'albykilen', ankomst: kl('21:55'), avgang: kl('21:55'), bestilling: true, beregnet: null }, { kai: 'tenvik', ankomst: kl('22:05'), avgang: kl('22:05'), bestilling: true, beregnet: null }]);
  });
});
