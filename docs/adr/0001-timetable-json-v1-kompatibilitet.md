# timetable.json beholder version 1, og Frist lagres som tekst

Installerte app-versjoner (build 12 og eldre) henter `timetable.json`, godtar den bare med `version: 1`, og tolker `deadline` som én av de tre tekstene `'18:00'`, `'20:00'` og `'kvelden før, 20:00'` (alt annet blir «kvelden før»). Derfor utvider vi version 1 med nye felt (`rowType`/`deadline` på bestillingsavgangene, `engoSeason`) i stedet for å lage et nytt format, og lar Frist stå som tekst i dataene. Rutetabell-modulen (`src/ruter/`) gjør teksten om til en strukturert Frist én gang.

## Considered Options

- **Ny `version: 2` i en egen fil**: renere format, men to filer å holde i takt så lenge gamle apper er i bruk.
- **Strukturert Frist i dataene** (`{ dag, kl }`): gamle apper ville lest den som «kvelden før» og vist feil frist.

## Consequences

Gamle apper har fortsatt sine faste bestillingsregler i koden og legger dem oppå flaggene i dataene. Det er ufarlig fordi appen bare leser det første bestillingsvarselet, og det fra dataene kommer først. Formatet kan ryddes når ingen bruker build 12 eller eldre.
