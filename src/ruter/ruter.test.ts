import { describe, expect, test } from 'vitest';
import type { FerryLoop } from '../data';
import { bestillingsturer, dagEtikett, forrigeAvgang, fristStatus, fristTekst, kaier, nesteAvganger, reiser, rundturer, sesong, tabellDato, type Rutedata } from './index';
import { buildRemoteTimetable } from '../timetableJson';

// Små, faste rutedata: testene skal ikke endre seg når de ekte rutetidene gjør det.
const tom = { bussTbg: null, tenvikUt: null, vestgardenUt: null, engoUt: null, tangenUt: null, tangenInn: null, engoInn: null, vestgardenInn: null, tenvikInn: null, bussTenvik: null };
const tur = (t: Partial<FerryLoop> & { id: string }): FerryLoop => ({ ...tom, ...t });

const ordinar = [
  tur({ id: 'o-1', tenvikUt: '07:00', vestgardenUt: '07:10', tangenUt: '07:20', tangenInn: '07:30', vestgardenInn: '07:40', tenvikInn: '07:50' }),
  tur({ id: 'o-2', tenvikUt: '10:00', vestgardenUt: '10:10', engoUt: '10:20', tangenUt: '10:30', tangenInn: '10:30', vestgardenInn: '10:40', tenvikInn: '10:50' }),
  tur({ id: 'o-3', tenvikUt: '21:30', vestgardenUt: '21:40', rowType: 'booking', deadline: '18:00', note: 'Må bestilles innen kl. 18:00.' }),
];
const lordag = [
  tur({ id: 'l-0', vestgardenInn: '07:50', tenvikInn: '08:00', rowType: 'booking', deadline: 'kvelden før, 20:00' }),
  tur({ id: 'l-1', tenvikUt: '12:00', vestgardenUt: '12:10' }),
];
const sommer = [tur({ id: 's-1', tenvikUt: '09:00', vestgardenUt: '09:10' })];
const humla = [tur({ id: 'h-1', tenvikUt: '08:00', tangenVia: '08:20', engoUt: '08:30', tangenUt: '08:40', tangenInn: '08:40', tenvikInn: '09:00', rowType: 'engo' })];

const data: Rutedata = {
  version: 1, generated: '2026-01-01T00:00:00Z',
  maintenance: { from: '2026-10-17', to: '2027-02-28' },
  engoSeason: { from: '04-01', to: '09-28' },
  periods: [{ name: 'MF "Humla"', from: '2026-10-17', to: '2027-02-28', loops: { monFri: humla, sat: humla, sun: humla } }],
  summer: { from: '06-22', to: '08-16', loops: { monFri: sommer, sat: sommer, sun: sommer } },
  normal: { loops: { monFri: ordinar, sat: lordag, sun: ordinar } },
};
const naa = (dato: string, kl: string) => ({ dato, min: Number(kl.slice(0, 2)) * 60 + Number(kl.slice(3)) });

describe('sesong', () => {
  test('sommerruter fra 22. juni, ordinære dagen før', () => {
    expect(rundturer(data, '2027-06-21').map(r => r.id)).toEqual(['o-1', 'o-2', 'o-3']);
    expect(rundturer(data, '2027-06-22').map(r => r.id)).toEqual(['s-1']);
    expect(sesong(data, '2027-06-22').etikett).toBe('Sommerruter · 22. juni – 16. aug.');
    expect(sesong(data, '2027-06-21').etikett).toBe('Ordinære ruter');
  });

  test('Humla-perioden: første og siste dag, og dagen etter', () => {
    for (const dato of ['2026-10-17', '2027-02-28']) {
      expect(sesong(data, dato)).toMatchObject({ humla: true, ferge: 'MF "Humla"', etikett: 'MF "Humla" · 17. okt. – 28. feb.' });
      expect(rundturer(data, dato).map(r => r.id)).toEqual(['h-1']);
    }
    expect(sesong(data, '2026-10-16')).toMatchObject({ humla: false, ferge: 'M/F Jutøya' });
    expect(sesong(data, '2027-03-01').humla).toBe(false);
  });
});

describe('reiser', () => {
  test('Tangen inn/ut på samme klokkeslett blir ett anløp', () => {
    const [r] = reiser(data, '2027-05-25', 'engo', 'vestgarden');
    expect(r.anlop.map(a => `${a.kai} ${a.tid}`)).toEqual(['engo 10:20', 'tangen 10:30', 'vestgarden 10:40']);
    expect(r).toMatchObject({ avgang: '10:20', ankomst: '10:40', minutter: 20 });
  });

  test('Engø-anløp utenfor Engø-sesongen må bestilles, innenfor ikke', () => {
    const engo = (dato: string) => reiser(data, dato, 'tenvik', 'engo')[0].varsler;
    expect(engo('2027-03-31')).toEqual([expect.objectContaining({ type: 'engo', tekst: expect.stringContaining('1. april–28. sep') })]);
    expect(engo('2027-04-01')).toEqual([]);
    expect(engo('2027-09-28')).toEqual([]);
    expect(engo('2027-09-29')).toHaveLength(1);
  });

  test('rød Engø-tur under Humla bruker merknaden fra dataene, ikke sesongregelen', () => {
    const [r] = reiser(data, '2026-11-03', 'tenvik', 'engo');
    expect(r.varsler).toEqual([{ type: 'engo', tekst: 'Rød avgang via Engø. Ring fergen for å forhåndsbestille.' }]);
  });
});

describe('Frist', () => {
  const kveld = reiser(data, '2027-05-25', 'tenvik', 'vestgarden').find(r => r.rundturId === 'o-3')!;

  test('frist samme dag: før, på og etter fristen', () => {
    const for_ = fristStatus(kveld, naa('2027-05-25', '17:00'));
    expect(for_).toMatchObject({ pakrevd: true, passert: false, minIgjen: 60 });
    expect(fristTekst(for_)).toBe('1 t 00 min igjen til fristen (kl. 18:00)');
    expect(fristStatus(kveld, naa('2027-05-25', '18:00')).passert).toBe(true);
    expect(fristTekst(fristStatus(kveld, naa('2027-05-25', '18:01')))).toBe('Bestillingsfristen er passert');
    expect(fristTekst(fristStatus(kveld, naa('2027-05-24', '20:00')))).toBe('Må bestilles innen kl. 18:00 på avreisedagen (frist i morgen kl. 18:00)');
  });

  test('lørdag: frist kvelden før kl. 20:00', () => {
    const [r] = reiser(data, '2027-05-29', 'vestgarden', 'tenvik');
    expect(fristTekst(fristStatus(r, naa('2027-05-28', '19:30')))).toBe('Ring i kveld — frist kl. 20:00 (30 min igjen)');
    expect(fristStatus(r, naa('2027-05-28', '20:00')).passert).toBe(true);
    expect(fristStatus(r, naa('2027-05-29', '07:00')).passert).toBe(true);
    expect(fristTekst(fristStatus(r, naa('2027-05-26', '12:00')))).toBe('Må bestilles kvelden før innen kl. 20:00');
  });

  test('vanlig avgang krever ingen bestilling', () => {
    const [r] = reiser(data, '2027-05-25', 'tenvik', 'vestgarden');
    expect(fristStatus(r, naa('2027-05-25', '06:00')).pakrevd).toBe(false);
  });
});

describe('neste og forrige avgang', () => {
  test('klokka 23:50 er neste avgang morgendagens første', () => {
    const [neste] = nesteAvganger(data, naa('2027-05-25', '23:50'), 'tenvik', 'vestgarden');
    expect(neste).toMatchObject({ dato: '2027-05-26', avgang: '07:00', rundturId: 'o-1' });
    expect(dagEtikett(neste.dato, naa('2027-05-25', '23:50'))).toBe('I morgen');
  });

  test('flere avganger går over i neste dag', () => {
    const n = nesteAvganger(data, naa('2027-05-25', '10:05'), 'tenvik', 'vestgarden', 3);
    expect(n.map(r => `${r.dato} ${r.avgang}`)).toEqual(['2027-05-25 21:30', '2027-05-26 07:00', '2027-05-26 10:00']);
  });

  test('forrige avgang er den siste som har gått i dag', () => {
    expect(forrigeAvgang(data, naa('2027-05-25', '10:05'), 'tenvik', 'vestgarden')?.avgang).toBe('10:00');
    expect(forrigeAvgang(data, naa('2027-05-25', '06:00'), 'tenvik', 'vestgarden')).toBeNull();
  });
});

// Albykilen-perioden og juleruter, mot de ekte rutedataene (datoene står fast i data.ts)
describe('Albykilen (Humla 2026/27)', () => {
  const ekte = buildRemoteTimetable();

  test('kaiene som anløpes skifter 23. nov. og når Humla er ferdig', () => {
    expect(kaier(ekte, '2026-11-22')).toEqual(['tenvik', 'tangen', 'engo']);
    expect(kaier(ekte, '2026-11-23')).toEqual(['tenvik', 'albykilen']);
    expect(kaier(ekte, '2026-12-24')).toEqual(['tenvik', 'albykilen']);
    expect(kaier(ekte, '2027-04-15')).toEqual(['tenvik', 'albykilen']);
    expect(kaier(ekte, '2027-04-16')).toEqual(['tenvik', 'vestgarden', 'tangen', 'engo']);
    expect(sesong(ekte, '2027-04-15').humla).toBe(true);
    expect(sesong(ekte, '2027-04-16').humla).toBe(false);
  });

  test('hverdag: Tenvik–Albykilen tar 10 min, kveldsturene må bestilles', () => {
    const ut = reiser(ekte, '2026-12-21', 'tenvik', 'albykilen');
    expect(ut[0]).toMatchObject({ avgang: '06:40', ankomst: '06:50', minutter: 10 });
    expect(ut.at(-1)).toMatchObject({ avgang: '21:45', ankomst: '21:55' });
    expect(ut.at(-1)!.varsler[0]).toMatchObject({ type: 'bestilling', frist: { dag: 'samme', kl: '18:00' } });
    const inn = reiser(ekte, '2026-12-21', 'albykilen', 'tenvik');
    expect(inn.map(r => r.avgang)).toEqual(['06:10', '06:50', '07:55', '08:25', '09:25', '10:25', '11:25', '13:55', '14:55', '15:55', '16:25', '17:20', '19:10', '20:10']);
    expect(reiser(ekte, '2026-12-21', 'tenvik', 'tangen')).toEqual([]);
  });

  test('juleruter: julaften med ekstratur, 1. juledag tre turer, 2. juledag vanlig lørdag', () => {
    const jul = reiser(ekte, '2026-12-24', 'tenvik', 'albykilen').map(r => r.avgang);
    expect(jul[0]).toBe('08:15');
    expect(jul.at(-1)).toBe('16:15');
    expect(jul).toContain('12:45');
    expect(reiser(ekte, '2026-12-24', 'albykilen', 'tenvik').map(r => r.avgang)).toContain('14:40');
    expect(reiser(ekte, '2026-12-25', 'tenvik', 'albykilen').map(r => r.avgang)).toEqual(['10:30', '13:00', '18:00']);
    expect(reiser(ekte, '2026-12-26', 'tenvik', 'albykilen').map(r => r.avgang)).toEqual(reiser(ekte, '2026-12-19', 'tenvik', 'albykilen').map(r => r.avgang));
    expect(reiser(ekte, '2026-12-31', 'albykilen', 'tenvik').at(-1)?.avgang).toBe('17:20');
    expect(reiser(ekte, '2027-01-01', 'albykilen', 'tenvik').at(-1)?.avgang).toBe('17:10');
    expect(sesong(ekte, '2026-12-24').etikett).toBe('Julaften · 24. des.');
  });

  test('rutetabellen hopper over dager med egne ruter', () => {
    expect(tabellDato(ekte, '2026-12-24')).toBe('2026-12-26');
    expect(tabellDato(ekte, '2026-12-21')).toBe('2026-12-21');
  });
});

describe('bestillingsturer', () => {
  test('hele bestillingsturer med frist, bare resten av dagen', () => {
    expect(bestillingsturer(data, '2027-05-25')).toEqual([{ tid: '21:30', fra: 'tenvik', til: 'vestgarden', type: 'tur', frist: { dag: 'samme', kl: '18:00' } }]);
    expect(bestillingsturer(data, '2027-05-25', 22 * 60)).toEqual([]);
  });
  test('Engø er bestillingsanløp på røde turer og utenfor Engø-sesongen', () => {
    expect(bestillingsturer(data, '2026-11-03')).toEqual([{ tid: '08:30', fra: 'engo', til: 'engo', type: 'engo', frist: null }]);
    expect(bestillingsturer(data, '2027-03-31').map(b => `${b.type} ${b.tid}`)).toEqual(['engo 10:20', 'tur 21:30']);
  });
  test('Lørdag tidlig: retur fra øya med frist kvelden før', () => {
    expect(bestillingsturer(data, '2027-05-29')[0]).toMatchObject({ tid: '07:50', fra: 'vestgarden', til: 'tenvik', frist: { dag: 'kvelden-for', kl: '20:00' } });
  });
});
