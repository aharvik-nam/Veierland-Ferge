# Albykilen får egne felt i timetable.json, ikke Tangen-feltene

Fra 23. nov. 2026 anløper M/F Humla bare Albykilen på Veierland. Albykilen er lagt inn som en ny kai (`albykilen`) med nye felt i rundturene (`albykilenUt`, `albykilenInn`), fortsatt i `version: 1` (se ADR 0001). Installerte app-versjoner (build 12 og eldre) kjenner ikke feltene. De viser derfor ingen avganger til eller fra Veierland i perioden, bare Tenvik. Brukerne av de versjonene får beskjed gjennom en melding i Firestore, som også gamle apper viser: oppdater appen.

Juleruter er lagt inn som perioder på én dag foran Albykilen-perioden, så de trenger ingen formatendring.

## Considered Options

- **Albykilen-tidene i Tangen-feltene**: gamle apper ville vist riktige klokkeslett, men under feil kainavn (Tangen), og punktlighet og fergestatus ville målt mot feil kai. Å vise feil sted ble vurdert som verre enn å ikke vise tider.
- **Ny `version: 2`**: unødvendig, fordi nye felt er bakoverkompatible for nye apper og ufarlige for gamle.

## Consequences

Når Humla-perioden er over (ca. 15. april 2027), forsvinner Albykilen av seg selv fra kaivalg og kart. Feltene kan da fjernes sammen med Albykilen-tabellene.
