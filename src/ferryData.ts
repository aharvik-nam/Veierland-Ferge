import type { StopId } from './types';
import { fmtCountdown } from './ruter';

// Kaier, avstander og klokke. Rutetidene (sesong, reiser, frister) ligger i Rutetabell-modulen (./ruter).

export const stopsMap: Record<StopId, string> = {
  buss_tbg: "Buss fra Tønsberg",
  tenvik: "Tenvik",
  vestgarden: "Vestgården",
  engo: "Engø",
  tangen: "Tangen",
  albykilen: "Albykilen",
  buss_tenv: "Buss til Tønsberg",
};

export const stopShort: Record<StopId, string> = {
  buss_tbg: "Tønsberg",
  tenvik: "Tenvik",
  vestgarden: "Vestgården",
  engo: "Engø",
  tangen: "Tangen",
  albykilen: "Albykilen",
  buss_tenv: "Tønsberg",
};

export const stopKind: Record<StopId, 'buss' | 'fastland' | 'øy'> = {
  buss_tbg: "buss",
  tenvik: "fastland",
  vestgarden: "øy",
  engo: "fastland",
  tangen: "øy",
  albykilen: "øy",
  buss_tenv: "buss",
};

// Kaiene er der ferga faktisk ligger fortøyd (målt fra AIS, samme punkter som api/ferry-history.ts)
export const stopCoords: Record<StopId, { lat: number; lng: number }> = {
  buss_tbg:   { lat: 59.2676, lng: 10.4078 },
  tenvik:     { lat: 59.17436, lng: 10.36493 },
  vestgarden: { lat: 59.16491, lng: 10.34331 },
  engo:       { lat: 59.14765, lng: 10.31865 },
  tangen:     { lat: 59.15352, lng: 10.33655 },
  albykilen:  { lat: 59.1660, lng: 10.3571 },  // midlertidig kai i Humla-perioden 2026/27 (fra AIS)
  buss_tenv:  { lat: 59.2676, lng: 10.4078 },
};

// Innenfor denne avstanden (km) og nesten stille regnes ferga som ved kaia; utenfor har den gått
export const AT_QUAY_KM: Partial<Record<StopId, number>> = { tenvik: 0.03, vestgarden: 0.03, tangen: 0.03, albykilen: 0.04, engo: 0.06 };

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371, dLat = (lat2 - lat1) * Math.PI / 180, dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function travelVisibility(stop: StopId, userLoc: { lat: number; lng: number } | null): { showCar: boolean; showWalk: boolean } {
  // Bus stops: user is already on transit, no travel time relevant
  if (stop === 'buss_tbg' || stop === 'buss_tenv') return { showCar: false, showWalk: false };

  if (!userLoc) return { showCar: false, showWalk: false };

  const coord = stopCoords[stop];
  const dist = haversineKm(userLoc.lat, userLoc.lng, coord.lat, coord.lng);

  if (stopKind[stop] === 'øy') {
    // Car-free island: only walk, only if within 10 km
    return { showCar: false, showWalk: dist < 10 };
  }
  if (stop === 'tenvik' || stop === 'engo') {
    // Mainland: car always, walk only if within 2 km
    return { showCar: true, showWalk: dist < 2 };
  }
  return { showCar: false, showWalk: false };
}

export const stopTravel: Record<StopId, { drive: number; walk: number; showCar: boolean }> = {
  buss_tbg:   { drive: 4,  walk: 18, showCar: true  },
  tenvik:     { drive: 14, walk: 54, showCar: true  }, // 11 min + 3 min parkering/gang til kaia
  vestgarden: { drive: 15, walk: 71, showCar: false }, // bilfri øy
  engo:       { drive: 19, walk: 88, showCar: true  }, // fastland
  tangen:     { drive: 13, walk: 62, showCar: false }, // bilfri øy
  albykilen:  { drive: 14, walk: 56, showCar: false }, // bilfri øy
  buss_tenv:  { drive: 11, walk: 54, showCar: true  },
};

export function getOsloDate(): Date {
  const dateStr = new Date().toLocaleString("en-US", { timeZone: "Europe/Oslo" });
  return new Date(dateStr);
}

export function ymd(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function parseYmd(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

const NO_DAYS = ['søndag', 'mandag', 'tirsdag', 'onsdag', 'torsdag', 'fredag', 'lørdag'];
const NO_MONTHS = ['jan', 'feb', 'mar', 'apr', 'mai', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'des'];

export const NO_DAYS_EXPORT = NO_DAYS;
export const NO_MONTHS_EXPORT = NO_MONTHS;

export function minsUntil(dateStr: string, hhmm: string): number {
  const now = getOsloDate();
  const target = parseYmd(dateStr);
  const [h, m] = hhmm.split(':').map(Number);
  target.setHours(h, m, 0, 0);
  return Math.round((target.getTime() - now.getTime()) / 60000);
}

export { fmtCountdown };

function pick<T>(arr: T[], seed: number): T {
  return arr[Math.abs(seed) % arr.length];
}

export function rekkerStatus(
  travelMins: number,
  countdownMins: number | null,
  mode: 'drive' | 'walk',
  nextTrip?: { startTime: string; dateStr: string } | null
): { level: 'good' | 'warn' | 'bad'; label: string; sub: string } | null {
  if (countdownMins == null) return null;
  const margin = countdownMins - travelMins;
  const seed = travelMins + Math.abs(margin) * 3;

  function nextHint(): string {
    if (!nextTrip) return '';
    const m = minsUntil(nextTrip.dateStr, nextTrip.startTime);
    return m > 0
      ? ` Neste avgang går om ${fmtCountdown(m)} (kl. ${nextTrip.startTime}).`
      : ` Neste avgang går kl. ${nextTrip.startTime}.`;
  }

  if (mode === 'walk') {
    // Walk mode — thresholds are tighter, friction = terrain + boarding queue
    if (margin >= 20) {
      return { level: 'good', label: pick([
        'Rolig gange holder',
        'God tid til fots',
        'Ingen stress',
        'Behagelig tur til kaia',
        'Du har god tid',
      ], seed), sub: pick([
        'Du kan gå i normalt tempo og er i rute. Kø ved fergen er allerede med i beregningen.',
        'Komfortabel margin. Hold direkte rute til kaia og ta det med ro.',
        'God tid. Normal ganghastighet, ingen omveier — og du er der i god tid.',
        'Du trenger ikke skynde deg. Gå direkte og nyt turen.',
        'Dette er trygg margin til fots. Ingenting å stresse med.',
      ], seed + 1) };
    }

    if (margin >= 10) {
      return { level: 'good', label: pick([
        'Normal gange holder',
        'Du rekker det til fots',
        'Greit med normalt tempo',
        'Du er i rute',
        'Grei tid',
      ], seed), sub: pick([
        'Hold normalt gangtempo og gå direkte til kaia. Ikke ta omveier.',
        'Gangavstanden er overkommelig med normal fart — men ikke stans underveis.',
        'Gåtid undervurderes lett. Hold direkte rute og du er i god tid.',
        'Greit slingringsmonn til fots. Gå nå og hold tempo.',
        'Normal gange holder — men ikke stopp for å se på kart eller sjekke mobilen.',
      ], seed + 1) };
    }

    if (margin >= 5) {
      return { level: 'warn', label: pick([
        'Rask gange nødvendig',
        'Det krever tempo',
        'Knapt, men mulig',
        'Rask tur til kaia',
        'Litt press til fots',
      ], seed), sub: pick([
        'Du trenger rask gange hele veien. Direkte rute til kaia — ingen omveier eller stans.',
        'Dette er ikke rolig spasertur. Hold tempo og gå direkte — gåtid undervurderes lett.',
        'Brisk gange nødvendig. Hold direkte rute og ikke ta sjanser med omveier.',
        'Rask, målrettet gange er det som trengs. Ikke ta sjanser med ruten.',
        'Du rekker det med god fart, men marginen er skjør. Direkte rute, ingen pauser.',
      ], seed + 1) };
    }

    if (margin >= 1) {
      return { level: 'warn', label: pick([
        'Ekstremt knapt til fots',
        'Powerwalk hele veien',
        'Svært lite å gå på',
        'Alt på gange nå',
      ], seed), sub: pick([
        'Dette krever rask, målrettet gange uten et sekund å miste. Neste avgang er tryggere.' + nextHint(),
        'Teknisk mulig, men bare med maksimalt tempo og perfekt rute. Ingen rom for feil.' + nextHint(),
        'Du er på grensen. Raskeste vei, ingen pauser.' + nextHint(),
        'Marginen er reell bare hvis alt klaffer. En omvei eller en stopp og du ser fergen gå.' + nextHint(),
      ], seed + 1) };
    }

    if (margin >= 0) {
      return { level: 'warn', label: pick([
        'Teoretisk mulig — knapt',
        'Neste er tryggere',
        'Umulig uten løping',
      ], seed), sub: pick([
        'Gangtiden er akkurat på grensen. Ta neste — det er det trygge valget.' + nextHint(),
        'Du ville måttet løpe hele veien. Det er ikke verdt det.' + nextHint(),
        'Dette holder bare i teorien. Kø, orientering og boarding spiser resten. Neste er bedre.' + nextHint(),
      ], seed + 1) };
    }

    // Missed — walk
    const shortage = Math.abs(margin);
    if (shortage >= 20) {
      return { level: 'bad', label: pick([
        'Denne rekker du ikke til fots',
        'For langt unna',
        'Sikt på neste',
        'Fergen er allerede på vei',
      ], seed), sub: pick([
        'Gangavstanden er for stor til å rekke denne. Vent på neste avgang.' + nextHint(),
        'For langt til å gå i tide. Ta neste avgang og gå uten stress.' + nextHint(),
        'Det er ingen vits å haste. Neste avgang er det realistiske alternativet.' + nextHint(),
      ], seed + 1) };
    }

    return { level: 'bad', label: pick([
      'Denne rekker du ikke',
      'For sent ute til fots',
      'Ikke denne gangen',
      'Ta neste',
    ], seed), sub: pick([
      'Gangtiden overstiger tiden til avgang. Ta neste — det er det rolige valget.' + nextHint(),
      'Du mangler noen minutter. Verken tempo eller optimisme endrer det nå.' + nextHint(),
      'Neste avgang er det realistiske valget. Gå uten stress.' + nextHint(),
      'Fergen stikker uansett. Sikt på neste og spar beina.' + nextHint(),
    ], seed + 1) };
  }

  // === DRIVE MODE ===

  if (margin >= 45) {
    return { level: 'good', label: pick([
      'Du har god tid',
      'Ingen grunn til å stresse',
      'Behagelig margin',
      'Mer enn nok tid',
      'Avslappet situasjon',
      'Du kan senke skuldrene',
    ], seed), sub: pick([
      'Du kan kjøre normalt og har fortsatt tid til parkering og gange til kaia.',
      'Parkering og gange er allerede med i beregningen. Du er godt ute.',
      'God tid — du kan til og med stoppe for å fylle bensin og fortsatt rekke fergen.',
      'Dette er trygg margin. Ingenting å endre på.',
      'Du er tidlig ute. Kjør normalt, parkér uten stress.',
      'Fergen rekker du uansett. Bare kjør normalt.',
    ], seed + 1) };
  }

  if (margin >= 25) {
    return { level: 'good', label: pick([
      'Du rekker fergen',
      'Greit slingringsmonn',
      'Trygg buffer',
      'God sjanse',
      'Dette går bra',
      'Komfortabel margin',
    ], seed), sub: pick([
      'Normalt kjøretempo holder. Husk litt ekstra tid til parkering og gange til kaia.',
      'Komfortabel buffer — ikke naiv, men heller ikke masete.',
      'Kjør normalt, parkér uten å lete for lenge, og du er i rute.',
      'Parkering og gange til kai er dekket med god margin.',
      'God tid. Parkering og gange til kai er allerede dekket — kjør nå.',
      'Du har nok tid til å parkere rolig og gå direkte til kaia.',
    ], seed + 1) };
  }

  if (margin >= 12) {
    return { level: 'good', label: pick([
      'Du rekker det',
      'Litt snug, men greit',
      'Hold tempo',
      'Greit hvis du kjører nå',
      'Realistisk, men stramt',
    ], seed), sub: pick([
      'Dette krever at du kjører nå og parkerer uten lang leting. Marginen er skjør.',
      'Normalt tempo holder — men ikke gjør stans underveis.',
      'Parkering er jokeren her. Finn plass raskt og gå direkte til kaia.',
      'Du rekker det, men dette forutsetter at alt går riktig. Kjør nå.',
      'Snug, men realistisk. Direkte kjøring og rask parkering.',
      'Skjør buffer — kjør direkte og ikke bruk tid på å lete etter parkering.',
    ], seed + 1) };
  }

  if (margin >= 5) {
    return { level: 'warn', label: pick([
      'Det haster',
      'Tidspress',
      'Kjør nå',
      'Lite å gå på',
      'Knapt, men mulig',
      'Skjær gjennom',
    ], seed), sub: pick([
      'Dette er teoretisk mulig, men forutsetter null forsinkelser. Parkering kan avgjøre det.',
      'Kjør nå, parkér på første ledige plass og gå fort. Ikke tid for å lete.',
      'Marginen holder bare hvis alt klaffer. Et rødt lys for mye og du ser fergen fra land.',
      'Du trenger flyt hele veien — direkte kjøring, rask parkering, direkte til kai.',
      'Dette er 50/50. En dårlig parkering og du ser fergen stikke.',
      'Ikke stopp underveis — ikke for mat, drikke eller mobilsjekk. Direkte til kai.',
      'Parkering + gange spiser marginen. Bruk nærmeste plass og gå fort.',
    ], seed + 1) };
  }

  if (margin >= 0) {
    return { level: 'warn', label: pick([
      'Ekstremt knapt',
      'Alt må klaffe nå',
      'Kritisk margin',
      'Sprint-territorium',
      'Nesten for sent',
      'Optimistisk plan',
    ], seed), sub: pick([
      'Dette er på papiret mulig. Null feilmargin — perfekt parkering, direkte til kai.',
      'Du er på grensen. En trafikklys eller saktegående lastebil — og det er over.' + (nextHint() || ' Neste avgang er tryggere.'),
      'Teorien sier du rekker det. Praksis sier det er svært knapt. Parkeringen teller ikke med her.' + nextHint(),
      'Dette holder bare hvis alt går riktig. Ambisiøst.' + (nextHint() || ''),
      'Kjøretiden er akkurat nok — men det er ikke dør-til-dør. Parkering og gange teller.' + nextHint(),
      'Marginen er reell bare i teorien. Én forsinkelse og du ser fergen gå.' + nextHint(),
    ], seed + 1) };
  }

  // Missed — drive
  const shortage = Math.abs(margin);

  if (shortage >= 45) {
    return { level: 'bad', label: pick([
      'Denne rekker du ikke',
      'For lite tid til denne',
      'Sikt på neste avgang',
      'Ikke denne gangen',
    ], seed), sub: pick([
      'Kjøretiden er for lang til å rekke denne. Ta neste og kjør uten stress.' + nextHint(),
      'Det er ingen vits å haste. Neste avgang er det realistiske alternativet.' + nextHint(),
      'Du ville trengt for mye tid. Ta neste — det er det fornuftige valget.' + nextHint(),
    ], seed + 1) };
  }

  return { level: 'bad', label: pick([
    'Denne rekker du ikke',
    'For lite tid',
    'Ikke denne avgangen',
    'Sikt på neste',
  ], seed), sub: pick([
    'Kjøretiden overstiger tiden til avgang. Ta neste — det er det rolige valget.' + nextHint(),
    'Du mangler noen minutter. Hverken tempo eller optimisme endrer det nå.' + nextHint(),
    'Ta neste avgang og kjør uten hast.' + nextHint(),
    'Litt for knapt. Ingen grunn til å stresse — neste avgang er ikke langt unna.' + nextHint(),
    'Du er noen minutter bak. Kjør normalt og ta neste.' + nextHint(),
  ], seed + 1) };
}
