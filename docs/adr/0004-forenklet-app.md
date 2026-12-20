# Forenklet app: to faner, to temaer og stor tekst

Brukere syntes appen var vanskelig å lese og hadde for mange veier til det samme. Søk, Avganger og Rutetabell viste i praksis de samme tidene på tre måter, med tre ulike dagvelgere, og første oppstart hadde et eget steg før man så noe. Innstillingene hadde fire fargetemaer, tre stiler og en bryter for bevegelse (24 kombinasjoner som alle måtte holde god kontrast).

Nå er det to faner:

- **Neste**: velg «Til Veierland» eller «Fra Veierland» (kaiene kan endres under), se neste ferge stort med nedtelling og hvor ferga er nå, og resten av dagen rett under. Én dagvelger: I dag, I morgen, Velg dag. Søk og Avganger er slått sammen hit, og appen åpner rett her.
- **Rutetabell**: som før, med Til/Fra og Man–fre, Lørdag, Søndag.

Innstillinger har bare utseende (som telefonen, lys, mørk), stor tekst og hjelp. Fargene er marineblå med gul aksent; all tekst har minst 4,5:1 kontrast mot flaten den står på. Tallene står i Space Grotesk i stedet for den tynne Instrument Serif, som bare brukes i overskrifter.

## Consequences

Lagrede valg fra før (`themeKey`, `styleKey`, `animate`, `onboarded`) blir ignorert; alle får «som telefonen». Bevegelse følger telefonens «reduser bevegelse». Stor tekst bruker CSS `zoom` på hele appen, så alle felt vokser likt i stedet for at hver skriftstørrelse må skaleres. Halvgjennomsiktige felt bruker `rgba(var(--glassRgb), a)`, så de virker både på mørk og lys bakgrunn. iPad-visningene for passasjer og fører er beholdt, med de nye fargene.
