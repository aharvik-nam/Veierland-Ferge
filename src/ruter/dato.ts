// Datoregning på 'yyyy-mm-dd'-tekster, uten tidssoner
const tilUtc = (dato: string) => { const [y, m, d] = dato.split('-').map(Number); return Date.UTC(y, m - 1, d); };
const fraUtc = (t: number) => new Date(t).toISOString().slice(0, 10);

export const leggTilDager = (dato: string, n: number): string => fraUtc(tilUtc(dato) + n * 86_400_000);
export const dagerMellom = (fra: string, til: string): number => Math.round((tilUtc(til) - tilUtc(fra)) / 86_400_000);
export const ukedag = (dato: string): number => new Date(tilUtc(dato)).getUTCDay(); // 0 = søndag

// 'HH:MM' → minutter etter midnatt
export function tidTilMin(tid: string): number {
  const [h, m] = tid.split(':').map(Number);
  return h * 60 + m;
}
