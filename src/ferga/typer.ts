import type { StopId } from '../types';
import type { Naa, Rundtur } from '../ruter/typer';

// Begrepene er definert i GLOSSARY.md (seksjonen «Ferga nå»). Alle klokkeslett er minutter etter midnatt
// (norsk tid) på datoen i «nå», med desimaler.

// Siste kjente Posisjon fra AIS
export interface Posisjon {
  lat: number;
  lng: number;
  fart: number | null;  // knop over grunn
  kurs: number | null;  // grader (kurs over grunn, ellers baugretning)
  tid: Naa;             // når posisjonen ble målt
}

// Faktisk anløp fra AIS-sporet: når ferga kom til kaia, og når den gikk (null mens den ligger der)
export interface FaktiskAnlop { kai: StopId; ankom: number; gikk: number | null }

// Spor: dagens faktiske anløp og linja ferga har kjørt (lat, lng, eldst først)
export interface Spor { dato: string; anlop: FaktiskAnlop[]; linje: [number, number][] }

// Alt modulen trenger for å svare: posisjon, spor, dagens rundturer og klokka
export interface FergaNaa {
  posisjon: Posisjon | null;
  spor: Spor | null;
  rundturer: Rundtur[];
  naa: Naa;
}

export type Tilstand =
  | 'utenfor'    // mer enn 6 km fra nærmeste kai i bruk
  | 'ved-kai'    // ligger ved en kai som anløpes
  | 'pause'      // ligger ved en kai som ikke anløpes nå (Vestgården mens Humla seiler)
  | 'stille'     // ligger stille et annet sted
  | 'underveis'; // i fart

export interface Status {
  tilstand: Tilstand;
  kai: StopId | null;  // kaia den ligger ved (ved-kai og pause)
  mot: StopId | null;  // kaia den er på vei mot (underveis, når kursen peker mot en kai)
  fart: number | null;
  alder: number;       // minutter siden posisjonen ble målt
  fersk: boolean;      // ny nok til å regne ankomst og forsinkelse ut fra (se FERSK_MIN)
}

// Forsinkelse for en Avgang akkurat nå
export interface Forsinkelse {
  kai: StopId;
  min: number;
  grunn: 'ved-kai' | 'paa-vei' | 'ikke-kommet'; // ligger ved kaia, er på vei dit, eller er ikke kommet (ukjent hvor)
  omtrent: 'ca.' | 'minst';
}

// Klokkeslett i fergekartet: hvor ferga kom fra og skal, eller når den kom og går igjen
export type Tidsfelt =
  | { type: 'gikk'; kai: StopId; tid: number; rute: number | null; sen: boolean }
  | { type: 'ankommer'; kai: StopId; tid: number; rute: number | null; sen: boolean }
  | { type: 'kom'; kai: StopId; tid: number }
  | { type: 'neste-avgang'; kai: StopId; tid: number; her: boolean; bestilling: boolean; passert: boolean };

// Et av fergens neste anløp etter rutetabellen, med Beregnet ankomst for det den er på vei til
export interface NesteAnlop {
  kai: StopId;
  ankomst: number;          // rutetid
  avgang: number;           // lik ankomst, unntatt når ferga ligger en stund
  bestilling: boolean;      // ferga kommer hit bare når noen har bestilt
  beregnet: number | null;  // Beregnet ankomst, bare for anløpet ferga er på vei til
}
