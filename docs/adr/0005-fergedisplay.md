# 0005 Fergedisplay: neste avgang først

## Status
Vedtatt 2026-12-20.

## Kontekst
Fergedisplayet på iPad viste en stor klokke og et stort kart. Kapteinen vet hvor ferga er og har klokke på broa. Det kapteinen trenger raskt er når neste avgang er, om ferga er i rute, hvilke turer som bare kjøres ved bestilling, og om vinden blir et problem senere i dag.

## Beslutning
- Neste avgang (klokkeslett, nedtelling, i rute eller etter, beregnet ankomst) er det største elementet. Klokka er liten.
- Egen boks for dagens bestillingsturer med frist. Appen registrerer ikke bestillinger; det avklares med ferga om det er behov.
- Vindgrafen har linjer ved 15 og 20 m/s. 15–20 m/s er utfordrende for ferga, men kapteinen avgjør, så appen varsler ikke og stopper ingenting.
- Lysmodus: Auto, Dag, Skumring og Natt. Skumring er det mørke marinetemaet; natt er rødt på svart.
- Displayet sier at det ikke er navigasjonsutstyr.

## Konsekvenser
- `bestillingsturer()` i `src/ruter/` og `lysFase()` i `src/dashboard/conditions.ts` er nye.
- Lagret lysmodus `vf_nattmodus` kan nå også være `skumring`; ukjente verdier blir `auto`.
