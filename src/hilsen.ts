// Høytidshilsen øverst i appen. Styres av datoen i Oslo-tid, så den kommer og går av seg selv.
// Jul: julaften og 1. juledag (borte 2. juledag). Nyttår: nyttårsaften og 1. nyttårsdag.

export interface Hilsen { id: string; slag: 'jul' | 'nyttar'; tittel: string; tekst: string }

export function hilsen(dato: string): Hilsen | null {
  const [y, md] = [Number(dato.slice(0, 4)), dato.slice(5)];
  if (md === '12-24' || md === '12-25') return { id: `jul-${y}`, slag: 'jul', tittel: 'God jul fra Veierland Ferge!', tekst: 'Takk for følget over fjorden i år.' };
  if (md === '12-31') return nyttar(y + 1);
  if (md === '01-01') return nyttar(y);
  return null;
}

function nyttar(nytt: number): Hilsen {
  return { id: `nyttar-${nytt}`, slag: 'nyttar', tittel: 'Godt nyttår!', tekst: `Takk for alle turene i ${nytt - 1}. Vi ses om bord i ${nytt}.` };
}
