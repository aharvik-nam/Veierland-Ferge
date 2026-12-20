# Ferga nå: én modul, én posisjon, én formel

Alt appen sier om hvor ferga er og hva det betyr for rutetidene (status, beregnet ankomst, forsinkelse for en avgang, tider i kartet og neste anløp) ligger i `src/ferga/` som rene funksjoner. De får posisjon, spor, dagens rundturer og «nå» inn. Før lå dette i tre filer med hver sin variant: tre ulike formler for ankomst, to kjegler for kursen (50° og 60°) og tre grenser for gammel posisjon (4, 10 og 15 min).

Nå gjelder én av hver:

- **Posisjon**: den nyeste av `/api/ferry` og sporets siste punkt. Sporet brukes ellers bare til faktiske anløp og linja i kartet.
- **Beregnet ankomst**: luftlinje × 1,15 / (max(fart, 5 knop)). Målt mot AIS 12.–19.12.2026 var den best (snitt 0,77 min feil, mot 0,83 og 1,77 for de andre). Ett minutt ved kaia legges til bare i forsinkelsen.
- **Kursen**: en kai er foran ferga innenfor ±60°. 50° og 60° traff omtrent like ofte (99 % og 98 %).
- **Fersk**: høyst 5 min. «Gammel posisjon» i appen (15 min) er bare visning.

## Consequences

Tekstene lages i komponentene (`src/components/fergaTekst.ts`), så modulen kan testes uten UI. Serverens egen anløpsdeteksjon (`api/ferry-history.ts`) er ikke med; kaikoordinatene der må holdes lik `stopCoords` i `src/ferryData.ts` for hånd. Posisjon og spor hentes av én felles henter per adresse, så flere kort på samme skjerm ikke spør serveren hver for seg.
