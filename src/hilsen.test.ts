import { describe, expect, it } from 'vitest';
import { hilsen } from './hilsen';

describe('hilsen', () => {
  it('viser julehilsen julaften og 1. juledag, men ikke 2. juledag', () => {
    expect(hilsen('2026-12-23')).toBeNull();
    expect(hilsen('2026-12-24')?.slag).toBe('jul');
    expect(hilsen('2026-12-25')?.slag).toBe('jul');
    expect(hilsen('2026-12-26')).toBeNull();
  });
  it('viser nyttårshilsen nyttårsaften og 1. nyttårsdag med riktige årstall', () => {
    expect(hilsen('2026-12-30')).toBeNull();
    expect(hilsen('2026-12-31')?.tekst).toBe('Takk for alle turene i 2026. Vi ses om bord i 2027.');
    expect(hilsen('2027-01-01')?.id).toBe('nyttar-2027');
    expect(hilsen('2027-01-02')).toBeNull();
  });
});
