# Rutetider i Veierland Ferge

## Innhold
1. Datamodellen (`FerryLoop`)
2. Fra trykt rutetabell til rader
3. Røde avganger og bestilling
4. Hvor rutetidene kommer fra (og hva som vinner)
5. Sesonger og Humla-perioden
6. Sjekkliste

## 1. Datamodellen

Alle rutetider ligger i `src/data.ts` som lister av `FerryLoop`. Det er én liste per sesong og dagtype:

| Liste | Gjelder | id-prefiks |
|---|---|---|
| `monFriLoops`, `satLoops`, `sunLoops` | ordinære ruter | `mf-`, `sa-`, `su-` |
| `summerMonFriLoops`, `summerSatLoops`, `summerSunLoops` | sommerruter (`SUMMER`, hvert år) | `smf-`, `ssa-`, `ssu-` |
| `humlaMonFriLoops`, `humlaSatLoops`, `humlaSunLoops` | Humla til Tangen/Engø (`HUMLA_TANGEN`, 17.10–22.11.2026) | `hmf-`, `hsa-`, `hsu-` |
| `albyMonFriLoops`, `albySatLoops`, `albySunLoops` | Humla bare til Albykilen (`HUMLA_ALBYKILEN`, fom. 23.11.2026) | `amf-`, `asa-`, `asu-` |
| `HELLIGDAGER` (`julaftenLoops` o.l.) | Egne rutedager, én dato hver, gjelder foran alt annet | `jul24-`, `jul25-`, `nyt31-`, `ny01-` |

En `FerryLoop` er **én rundtur med båten**: ut fra Tenvik til øya, og tilbake fra Tangen. Feltene står i den rekkefølgen båten kommer til kaiene. Appen leser dem i nettopp denne rekkefølgen (`FELT` i `src/ruter/index.ts`, som gjør hver rad om til en liste med anløp):

| Felt | Betyr |
|---|---|
| `bussTbg` | Bussen fra Tønsberg som passer med avgangen fra Tenvik |
| `tenvikUt` | Avgang fra Tenvik |
| `vestgardenUt` | Vestgården på vei ut (ordinære ruter og sommerruter) |
| `albykilenUt`, `albykilenInn` | Albykilen (midlertidig kai, bare i Albykilen-perioden; se docs/adr/0002). Overfart Tenvik–Albykilen 10 min |
| `tangenVia` | Tangen *før* Engø. Brukes bare med Humla, som går Tenvik–Tangen–Engø–Tangen |
| `engoUt` | Engø på vei ut |
| `tangenUt` | Ankomst Tangen, endestasjon på vei ut |
| `tangenInn` | Avgang fra Tangen tilbake til fastlandet |
| `engoInn` | Engø på vei tilbake (sjelden) |
| `vestgardenInn` | Vestgården på vei tilbake |
| `tenvikInn` | Ankomst Tenvik |
| `bussTenvik` | Bussen fra Tenvik til Tønsberg som passer med ankomsten |
| `rowType` | `'engo'`: Engø-tidene er røde og må bestilles. `'booking'`: hele avgangen må bestilles. Utelates for vanlige turer. |
| `deadline` | Bestillingsfrist for `rowType: 'booking'`: `'18:00'` (standard, samme dag), `'20:00'` eller `'kvelden før, 20:00'` |
| `note` | Valgfri egen tekst for advarselen |

Kaier som turen ikke går innom, er `null`. Klokkeslett skrives `"TT:MM"` med ledende null, for eksempel `"07:05"`. Alle tider i en rad må være i stigende rekkefølge.

**Hvorfor rundturer?** Appen finner en reise ved å lete etter fra-kai og til-kai *innenfor samme rad*. Reiser som går forbi Tangen, for eksempel Engø → Tenvik med Humla (`engoUt` → `tangenUt` → `tangenInn` → `tenvikInn`), blir bare funnet når utturen og returen båten tar rett etterpå ligger i samme rad.

## 2. Fra trykt rutetabell til rader

Rutetabellene (fra veierland.org eller som bilder fra brukeren) har én tabell «Til Veierland» og én «Fra Veierland». Hver kolonne eller rad er én avgang.

1. Lag én rad per avgang i «Til Veierland»: buss, Tenvik, (Vestgården / Tangen via), (Engø), Tangen.
2. Finn returen fra Tangen som båten tar etterpå, altså den første `tangenInn` som er lik eller senere enn `tangenUt`, og som ikke allerede er brukt. Sett den inn i samme rad: Tangen, (Engø), (Vestgården), Tenvik, buss. Ofte er `tangenInn` lik `tangenUt` fordi båten snur med en gang.
3. Returer uten en uttur før seg, som første tur om morgenen fra øya, får en egen rad med bare returfeltene (se `mf-0`, `hmf-0`). Uttur uten retur, som siste tur om kvelden, får en rad med bare utfeltene (se `mf-13`).
4. Behold eksisterende id-er der turen bare har fått nye tider. Nye turer får neste ledige nummer med samme prefiks. Rekkefølgen i listen skal følge avgangstiden.
5. Les hele tabellen tilbake mot bildet én gang til, kolonne for kolonne. Tell avganger per dag i bildet og i koden. Står det noe uklart i bildet, for eksempel en 6 som kan være en 8, spør brukeren i stedet for å gjette.

Under Humla utgår Vestgården. Alle `vestgarden*`-felt i `humla*`-listene skal være `null`, og all retur til Engø går fra Tangen.

## 3. Røde avganger og bestilling

- **Røde Engø-tider** (Humla lørdag og søndag): sett `rowType: "engo"` på raden. Da blir Engø-tidene røde, og appen viser knappen for å ringe fergen på 918 88 219.
- **Bestillingsavganger** (hele avgangen må bestilles): `rowType: "booking"`, `deadline` og en `note` med fristen og telefonnummeret. På veierland.org står de ofte bare som tekst øverst («Avgang 2020 fra Tangen … MÅ bestilles før 1800»), ikke i tabellen. Legg dem i en egen rad, ikke i samme rad som en vanlig tur, fordi `rowType` gjelder hele raden. Ankomsttiden står sjelden. Bruk vanlig overfartstid (Tangen–Tenvik 20 min med Humla), og si fra til brukeren at den er beregnet.
- **Alle bestillingsavganger står i dataene**, også i ordinære ruter og sommerruter (siste tur om kvelden `mf-14`, `mf-15`, `su-10`, `su-11`, `smf-14`, `ssu-9`, og tidlig lørdag fra Vestgården `sa-0`). Det finnes ingen bestillingsregler på klokkeslett i koden lenger. Endrer ferjeselskapet hvilke turer som må bestilles, endres bare `rowType`/`deadline`/`note` i `src/data.ts`.
- **Engø-sesongen** (`ENGO_SEASON` i `src/data.ts`, 1. april–28. september) sendes med i `/timetable.json`. Utenfor den får Engø-anløp et bestillingsvarsel, unntatt i daterte perioder som Humla, der røde Engø-turer er merket med `rowType: "engo"`.
- **`deadline` må være en av de tre tekstene** `'18:00'`, `'20:00'` eller `'kvelden før, 20:00'`. Eldre app-versjoner (build 12 og eldre) tolker alt annet som «kvelden før» (se `docs/adr/0001-timetable-json-v1-kompatibilitet.md`).
- En reise som bare er buss (for eksempel Tenvik → buss til Tønsberg) får aldri bestillingsvarsel. Det er ferga som må bestilles.

## 4. Hvor rutetidene kommer fra

```
src/data.ts ──bygg──> /timetable.json ──appen henter ved oppstart og når den vises igjen (maks hvert 30. min)──> localStorage «vf_remote_timetable»
                                      └──> public/rutetabell.html (den klassiske visningen) henter den samme fila
```

For en gitt dato bruker appen Rutetabell-modulen (`src/ruter/`). Den får rutedataene inn fra `src/ruter/kilde.ts`:

1. **Serverens `/timetable.json`**: daterte perioder (Humla), deretter sommer, deretter ordinære ruter.
2. **Rutetidene som er bygget inn i appen**, altså `buildRemoteTimetable()` fra `src/data.ts` slik den var da appen ble bygget, hvis fila ikke kan hentes. Begge går gjennom den samme sesonglogikken.

En lagret kopi (`vf_remote_timetable`) som er eldre enn selve appen (`generated` < `__BUILD_TIME__`), brukes ikke. Da gjelder de innebygde tidene til nye er hentet. Lagrede kaivalg (`routeFrom`/`routeTo`) som ikke anløpes i dag, byttes ved oppstart og hver gang nye rutetider er hentet (`src/apneKaier.ts`). Ellers ble en installert app stående på «Tenvik → Tangen» med «Tangen er stengt» etter at Humla begynte å gå til Albykilen.

**Admin-panelet endrer ikke rutetider lenger** (fra 25.10.2026). Før kunne `public/admin.html` lagre rutetider i Firestore `vf/timetable`, og de vant over koden. En gammel kopi i nettleseren ga feil Engø-tider. Nå sletter appen den gamle kopien (`localStorage.vf_timetable`) ved oppstart, og Firestore-reglene stenger `vf/timetable` for skriving. Dokumentet er slettet, men kan fortsatt leses, så eldre app-versjoner ser at det mangler og sletter kopien sin. Rutetider endres bare i `src/data.ts`.

Meldinger fra admin-panelet ligger i Firestore `vf/notices`. De vises på forsiden, på dashbordene og i `rutetabell.html`. Admin-panelet bruker innlogging med Firebase, og bare admin-e-posten i `firestore.rules` kan skrive.

`/timetable.json` lages av Vite-pluginen i `vite.config.ts` fra `src/timetableJson.ts`. Den har CORS og 5 minutters cache på Vercel (`vercel.json`). Legger du til en ny sesong eller et nytt felt, må `src/timetableJson.ts` og typen `Rutedata` i `src/ruter/typer.ts` følge med, og det samme gjelder `loadSeason` i `public/rutetabell.html`. Installerte apper med gammel kode forstår bare formatet de ble bygget med. Endres formatet, trengs det ny app-versjon, og gamle apper må fortsatt tåle den nye fila (`isValid` forkaster ugyldige filer, og da brukes de innebygde tidene).

## 5. Sesonger og Humla-perioden

- `SUMMER = { from: 'mm-dd', to: 'mm-dd' }` i `src/data.ts` gjentas hvert år.
- `MAINTENANCE = { from: 'yyyy-mm-dd', to: 'yyyy-mm-dd' }` (også i `src/data.ts`) er perioden M/F Jutøya er på verksted og M/F Humla seiler. Den gjelder foran sommer og ordinær.
- Den samme Humla-perioden står også i `api/ferry.ts` (bytter MMSI). Sesongnavnet øverst i Rutetabell («MF "Humla" · Albykilen · 23. nov. – 15. april») lages fra periodene i rutedataene. Teksten «til ca. 15. april» står bare for hånd i `src/components/HumlaNotice.tsx`.
- Hvilke kaier som vises i kaivalg, kart og fergestatus kommer fra `kaier()` i `src/ruter` (kaiene som har anløp i sesongen). En ny kai trenger `StopId` i `src/types.ts`, oppføringer i `src/ferryData.ts`, felt i `FerryLoop` og `FELT` (`src/ruter/index.ts`), `QUAYS` i `api/ferry-history.ts`, og eventuelt en kartlinje i `src/map/kart.ts`.
- Egne rutedager (julaften o.l.) legges i `HELLIGDAGER` i `src/data.ts`. De blir perioder på én dag foran de andre. Rutetabellen viser da neste vanlige dag.
- Navnet skrives `MF "Humla"` i appen, fordi det ikke er båtens offisielle navn (AIS-navnet er GO VAKKER RANDI).
- Varselet om Humla (`HumlaNotice`) kan lukkes. Det huskes i `localStorage` (`humlaAlbyNoticeDismissed`; byttes når innholdet endres, så alle ser det igjen).

## 6. Sjekkliste før push

- [ ] `npx tsx .claude/skills/veierland-ferge/scripts/sjekk-rutetider.ts` gir «✓ Ingen feil», og tekstene den skriver ut stemmer med perioden
- [ ] `npm test` er grønn (Rutetabell-modulen, med egne små testdata)
- [ ] `npm run build` går gjennom, og `dist/timetable.json` har de nye tidene
- [ ] Skjermbilder med `skjermbilder.mjs` på et tidspunkt i perioden ser riktige ut (Neste til og fra Veierland, og Rutetabell for alle tre dagtyper)
- [ ] Brukeren har fått beskjed om tider du var usikker på
