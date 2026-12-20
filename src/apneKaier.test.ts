import { describe, expect, it } from 'vitest';
import { apneKaier } from './apneKaier';
import type { StopId } from './types';

const albykilen: StopId[] = ['tenvik', 'albykilen'];
const ordinaer: StopId[] = ['tenvik', 'vestgarden', 'tangen'];

describe('apneKaier', () => {
  it('bytter stengt Tangen med Albykilen', () => {
    expect(apneKaier('tenvik', 'tangen', albykilen)).toEqual(['tenvik', 'albykilen']);
    expect(apneKaier('vestgarden', 'tenvik', albykilen)).toEqual(['albykilen', 'tenvik']);
  });
  it('gir aldri samme kai begge veier', () => {
    expect(apneKaier('tenvik', 'engo', albykilen)).toEqual(['tenvik', 'albykilen']);
    expect(apneKaier('engo', 'tenvik', albykilen)).toEqual(['albykilen', 'tenvik']);
  });
  it('lar åpne kaier og buss være', () => {
    expect(apneKaier('buss_tbg', 'tangen', ordinaer)).toEqual(['buss_tbg', 'tangen']);
    expect(apneKaier('albykilen', 'tenvik', ordinaer)).toEqual(['vestgarden', 'tenvik']);
  });
});
