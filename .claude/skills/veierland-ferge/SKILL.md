---
name: veierland-ferge
description: Vedlikehold av Veierland Ferge-appen (repo aharvik-nam/Veierland-Ferge, nettside jutoya.veierland.org og app i App Store/Google Play). Dekker nye rutetider (ofte sendt som bilder av en rutetabell), sesonger og M/F Humla-perioden, fergeposisjon fra BarentsWatch AIS (MMSI), publisering av nettsiden via Vercel, og bygging og opplasting av appen til TestFlight/App Store og Google Play med GitHub Actions, inkludert feilsøking av byggene. Bruk skillet når brukeren nevner rutetider, ferge eller ferja, Humla, Jutøya, Tenvik, Tangen, Engø, Vestgården, ny versjon, TestFlight, App Store, Google Play, «sjekk bygget» eller workflowen «Bygg og last opp app». Bruk det også når brukeren bare sender et bilde av en rutetabell, eller ber om endringer i appen uten å nevne filer.
---

# Veierland Ferge

Uoffisiell app for passasjerferga mellom Tenvik (fastlandet), Veierland (Vestgården og Tangen) og Engø.
Den ene koden blir til tre ting:

- **Nettsiden** (jutoya.veierland.org og veierland-ferge.vercel.app). Vercel publiserer automatisk når `main` endres.
- **iOS-appen** («Veierland Ferge», bundle `no.veierland.ferge`). Bygges i skyen, fordi brukeren ikke har Mac.
- **Android-appen** med samme pakkenavn.

Den installerte appen henter rutetidene fra nettsiden (`/timetable.json`). Nye rutetider trenger derfor bare en push til `main`, ikke ny app-versjon.

## Om brukeren

Andreas (aharvik@gmail.com) eier appen, skriver norsk og er ikke utvikler.

- Svar på norsk, kort og konkret. Si nøyaktig hvilken knapp vedkommende skal trykke på.
- Spør heller enn å gjette når en rutetid i et bilde er uleselig. Én feil avgang i appen betyr at noen står igjen på kaia.
- Be aldri om hemmeligheter, som API-nøkler eller passord, i chatten. Brukeren legger dem inn selv i Vercel eller i GitHub secrets.
- Repoet er **offentlig**. Ikke commit nøkler, keystore-filer eller `.p8`-filer, og ikke legg dem i GitHub-artefakter.

## Kart over koden

| Hva | Hvor |
|---|---|
| Alle rutetider (ordinær, sommer, Humla, Albykilen, juleruter) | `src/data.ts` |
| Sesongdatoer (`SUMMER`, `MAINTENANCE` = Humla, `HUMLA_TANGEN`/`HUMLA_ALBYKILEN`, `HELLIGDAGER`, `ENGO_SEASON`) | `src/data.ts` |
| Rutetabell-modulen: sesong, rundturer, reiser, neste/forrige avgang, Frist (rene funksjoner, tester i `ruter.test.ts`) | `src/ruter/` (`index.ts` er interfacet, `kilde.ts` gir rutedata og «nå» fra appen) |
| Begreper (Rundtur, Anløp, Reise, Frist …) og arkitekturbeslutninger | `GLOSSARY.md`, `docs/adr/` |
| Kaier, koordinater, reisetid med bil/til fots, klokke (`getOsloDate`) | `src/ferryData.ts` |
| Rutetider fra serveren til appen | `src/timetableJson.ts` (lager `/timetable.json` ved bygg), `src/remoteTimetable.ts` (henter og lagrer) |
| Admin-panel for meldinger (Firebase-innlogging), Firestore-regler | `public/admin.html`, `firestore.rules`, `src/firestoreData.ts` |
| Klassisk rutetabell (leser `/timetable.json`) | `public/rutetabell.html` |
| Skjermer | `src/App.tsx` (fanelinje: Neste / Rutetabell, innstillinger), `src/screens/NesteScreen.tsx`, `src/screens/*`, `src/components/*`. Farger i `src/theme.ts` (mørk og lys, se ADR 0004) |
| Fergeposisjon (Vercel-funksjon) | `api/ferry.ts` |
| Ferga nå: status, beregnet ankomst, forsinkelse, tider i kartet, neste anløp | `src/ferga/` (rene funksjoner, tester i `ferga.test.ts`), adapter `src/ferga/kilde.ts` (`useFergaNaa`), tekster i `src/components/fergaTekst.ts` |
| Fergekartet (trykk på «Ferga nå») | `src/components/FerryMap.tsx`, kartgrunnlag i `src/map/kart.ts` |
| Punktlighet og «forsinket nå» | `api/ferry-history.ts` (`stats=1` og `live=1`), `src/punctuality.ts`, `forsinkelse()` i `src/ferga/` |
| Dashbord for iPad og PC (Passasjer og Ferge, sveip mellom dem) | `src/dashboard/*`, valgt i `src/App.tsx` med `useWideScreen` |
| Vær og sjø, andre båter (Vercel-funksjoner) | `api/conditions.ts`, `api/vessels.ts` |
| Native-apper | `capacitor.config.ts`, `ios/`, `android/`, `src/platform.ts` (`API_BASE`) |
| Bygg og opplasting | `.github/workflows/app-release.yml`, `scripts/ios-signing.py`, `scripts/asc.py`, `scripts/check-appstore-key.py` |
| Butikktekster, bilder og oppskrift | `store/README.md`, `store/app-store/`, `store/google-play/` |

## Arbeidsflyt i repoet

- Andre økter og brukeren selv pusher også til `main`. Kjør derfor `git fetch origin main` før du begynner og igjen før du pusher. Den lokale grenen kan hete noe annet (f.eks. `humla-rutetider`). Push med `git push origin HEAD:main` når historikken er en fast-forward.
- Lag ikke pull request med mindre brukeren ber om det. Brukeren forventer at endringer havner rett på `main`.
- `npm ci` først hvis `node_modules` kan være utdatert. Kontroller deretter med `npm run lint` (`tsc --noEmit`) og `npm run build`. Begge skal gå gjennom uten feil.

## Oppgave: nye rutetider

Les `references/rutetider.md` først. Der står hva hvert felt betyr, hvordan en trykt rutetabell oversettes til `FerryLoop`-rader, og hva røde avganger betyr.

1. Les bildene kolonne for kolonne og skriv tidene inn i riktig tabell i `src/data.ts`. Les så tabellen tilbake mot bildet én gang til. Skriv ned uleselige eller rare tider og spør brukeren om dem.
   Sett `TIMES_FROM` i `src/data.ts` til datoen de nye tidene gjelder fra. Punktligheten i appen regnes bare fra den datoen, så eldre dager med andre tider ikke gir feil tall.
2. Den klassiske rutetabellen (`public/rutetabell.html`) henter de samme tidene fra `/timetable.json`. Den trenger ingen endring.
3. Kjør kontrollskriptet:
   ```bash
   npx tsx .claude/skills/veierland-ferge/scripts/sjekk-rutetider.ts
   ```
   Skriptet finner feil klokkeslett, tider i feil rekkefølge, Vestgården i Humla-ruter og ulik Humla-periode i filene. Det skal ende med «✓ Ingen feil».
4. Se resultatet: `npm run build`, deretter
   ```bash
   node .claude/skills/veierland-ferge/scripts/skjermbilder.mjs <scratchpad-mappe> 2026-11-07T09:40
   ```
   Velg et tidspunkt i perioden du endret. Se på bildene og send dem gjerne til brukeren.
5. Commit og push til `main`. Etter et par minutter er tidene på nettsiden. Den installerte appen henter dem neste gang den åpnes, eller innen 30 minutter.
6. Admin-panelet kan ikke endre rutetider (fra 25.10.2026), så det er bare `src/data.ts` som gjelder.
   - Ser brukeren gamle tider, er det trolig en gammel versjon av appen eller nettsiden. Be om å laste nettsiden på nytt, eller vent på neste app-bygg.
   - Kjennetegn fra 25.10.2026: Engø-tidene var de ordinære (søndag Engø 10:50, 12:20, 13:20) i stedet for Humla (11:00, 13:30, 16:30). Det kom av en gammel kopi av admin-rutetidene i nettleseren.

## Admin-panelet (meldinger)

`public/admin.html` (jutoya.veierland.org/admin.html) brukes bare til meldinger i appen, Firestore `vf/notices`.
- **Innlogging:** Firebase Authentication med e-post og passord. Brukeren lages i Firebase-konsollen. «Glemt passord?» sender en lenke på e-post.
- **Ingen passord i Vercel:** passordet ligger hos Firebase, ikke i Vercel eller i koden.
- **Tilgang:** `firestore.rules` gir lesetilgang til alle og skrivetilgang bare til admin-e-posten. `vf/timetable` finnes ikke og kan ikke skrives, men kan leses: eldre app-versjoner (build 12 og eldre) sletter sin gamle lagrede kopi bare når de ser at dokumentet mangler. Alt annet er stengt.
- **Endre reglene:** reglene ligger ikke automatisk i Firebase. Brukeren limer dem inn selv under Firestore Database → Regler, med sin e-post i stedet for `ADMIN-EPOST`. E-posten skal ikke inn i repoet.
- **Teste tilgangen:** les `curl "https://firestore.googleapis.com/v1/projects/ferge-veierland/databases/(default)/documents/vf/notices"` (skal virke). Skriving uten innlogging skal gi 403. Test bare skriving når brukeren har sagt ja.

## Oppgave: endre sesong eller Humla-perioden

Humla-perioden står med dato i to filer: `MAINTENANCE` i `src/data.ts` og `HUMLA_FROM`/`HUMLA_TO` i `api/ferry.ts`. `public/rutetabell.html` og sesongnavnet i appen leser den fra rutedataene. Teksten med sluttdatoen står for hånd i `src/components/HumlaNotice.tsx`. Delperiodene `HUMLA_TANGEN` og `HUMLA_ALBYKILEN` må henge sammen og slutte med `MAINTENANCE`. Kontrollskriptet sjekker at de to datoene er like, og skriver ut tekstene så du kan se over dem.

Når Humla-perioden er slutt, går appen og den klassiske rutetabellen automatisk tilbake til ordinære ruter og sommerruter, og AIS-funksjonen viser M/F Jutøya igjen.

## Oppgave: fergeposisjon

`api/ferry.ts` henter siste AIS-posisjon fra BarentsWatch og bytter fartøy etter Humla-perioden:

- M/F Humla (GO VAKKER RANDI): MMSI 257281900
- M/F Jutøya: MMSI 257207800

Vercel-miljøvariablene `BARENTSWATCH_CLIENT_ID` og `BARENTSWATCH_CLIENT_SECRET` må være satt. `FERRY_MMSI` overstyrer valget av fartøy. Test med `curl -s https://veierland-ferge.vercel.app/api/ferry`. Svaret skal ha `lat`, `lng` og `time`, eller en forklarende feil.

**AIS-historikk og punktlighet:** `api/ferry-history.ts` henter sporet de siste 14 dagene (BarentsWatch sletter eldre data) og gjør det om til anløp per kai. Kaiposisjonene er målt fra sporet. Fortøyd ligger ferga innenfor 5–10 m, så innenfor 30 m (Engø 60 m) og nesten stille regnes som ved kaia, og utenfor 30 m har den gått. Et anløp krever et faktisk stopp, så forbikjøring telles ikke. Samme punkter står i `stopCoords` i `src/ferryData.ts`. BarentsWatch er ofte stengt fra Claude-økter, så hent fra Vercel med `web_fetch_vercel_url`, for eksempel `https://veierland-ferge.vercel.app/api/ferry-history?from=2026-10-17&to=2026-10-24&compact=1`. Lagre svaret og kjør `npx tsx .claude/skills/veierland-ferge/scripts/punktlighet.ts <fil.json>`. Faste avvik på mange minutter for samme avgang flere dager på rad betyr at rutetiden i appen trolig er feil. Røde Engø-turer og bestillingsavganger går bare når noen har bestilt, så at de mangler i AIS er normalt. `raw=1&day=…` gir alle punktene for én dag.

**I appen:** `stats=1` gir punktlighet per avgang og samlet for dagene siden `TIMES_FROM` (maks 14, cache 1 time). Appen viser tall først når en avgang har minst 3 målinger, og samlet etter 20 avganger. Dette vises på kortet for neste avgang, på detaljsiden og nederst i rutetabellen. `live=1` gir dagens anløp og siste posisjon (cache 10 s). `forsinkelse()` i `src/ferga/` bruker det til «Ferga har ikke gått fra Tangen ennå, ca. 6 min forsinket». Posisjonen er den nyeste av `/api/ferry` og sporet, og den må være fersk (høyst 5 min). En avgang som skulle gått for under 15 min siden, men ikke har gått, blir stående øverst.

**Fergekartet:** Trykker man på kortet «Ferga nå», åpnes et kart i appens farger. Det viser land, Humla-ruta (fergens faktiske AIS-spor), kaiene, ferga med retning og sporet de siste 20 minuttene (`trail` fra `live=1`). Kystlinjen er bygget inn i `src/map/kart.ts` som én SVG-sti i meter, nord opp, med kilde © OpenStreetMap-bidragsytere (ODbL, må stå på kartet). OpenStreetMap er stengt fra Claude-økter, så for å bygge kartet på nytt: lag grenen `kartdata` fra `main`, gjør en endring i `.github/workflows/kartdata.yml` og push. Jobben legger `kartdata/osm.json` på grenen. Kopier så `scripts/bygg-kart.mjs` fra skillet til en tom mappe, kjør `npm i polygon-clipping@0.15 simplify-js@1` og `node bygg-kart.mjs osm.json kart.json`, og bytt `COAST` (og `MAP_VIEW` hvis utsnittet er endret) i `src/map/kart.ts`. Skriptet bruker OSM-linjene direkte, med full detalj. Kyststykker som går ut av kartet, lukkes langs kanten (land ligger til venstre for kystlinjens retning). Appen runder av hjørnene når kartet tegnes (`smooth` i `kart.ts`). Land tegnes som flate uten kantlinje, glød eller grunnvannsbelte; brukeren syntes det så dårlig ut. Slett grenen etterpå.

Øverst i kartet står klokkeslettene (`kartTider()` i `src/ferga/`, tekst i `src/components/fergaTekst.ts`). Er ferga underveis, vises «Gikk fra Tenvik 10:07 (rute 10:00)» og «Ankommer Tangen ca. 10:25 (rute 10:20)». Ligger den ved kaia, vises «Kom til Tangen 10:24» og «Neste avgang 10:40». Avgangstiden er den faktiske fra AIS. Ankomsten regnes fra luftlinja til kaia × 1,15 med farten fra AIS, minst 5 knop (samme formel overalt; den traff AIS-sporet best, i snitt 0,8 min feil). Rutetiden finnes ved å matche avgangen mot dagens rutetabell. En bestillingsavgang eller rød Engø-tur regnes som droppet 3 min etter rutetiden.

Selve kortet «Ferga nå» viser posisjonen på en rett linje: Tenvik til venstre, Tangen i midten og Engø til høyre. Kartet åpnes først når man trykker på kortet. Selve kartet ligger i `src/components/MapView.tsx` (`MapSvg`, `TimeCells` og knappen «Andre båter») og brukes både i kartarket og på dashbordene. `api/vessels` gir båter i et litt større område enn kartet. `vesselsInView` filtrerer dem til det som synes i kartet, også når kartet er beskåret, så tallet på knappen stemmer. Bare båter med AIS-sender synes, og det har de fleste småbåter ikke.

**Ser brukeren gammel versjon på nettsiden?** Nettsiden er en PWA med service worker. En ny versjon lastes inn og tas i bruk med en automatisk omlasting, og det sjekkes hver gang siden kommer fram igjen (`src/main.tsx`). iPhone-appen fra TestFlight får derimot nye funksjoner først i neste bygg. Spør hvor brukeren testet før du leter etter feil i koden.

## Dashbordene på store skjermer (iPad og PC)

Er skjermen minst 900×600 (eller 700×900 stående), viser appen to dashbord i stedet for telefonvisningen. Det gjelder iPad-appen og nettsiden på PC. Man sveiper mellom dem eller trykker på «Passasjer / Ferge» nederst. Siden man sist var på, huskes.

Brukeren har bestemt hva som er viktigst på hver side.

- **Passasjer** (`PassengerDashboard.tsx`): det viktigste er å finne avganger.
  - «Finn avgang» er størst: knapper for Fra og Til (alle kaier og bussene), bytt retning, og dag (i dag, i morgen, tre dager til, eller kalender).
  - Avgangene den dagen står rett under, med neste avgang markert og «om X min». Bestilling, Engø og «forsinket nå» vises som merker.
  - Trykker man på en avgang, åpnes detaljsiden som et panel.
  - Kartet («Andre båter») og «Verdt å vite» (farevarsler, admin-meldinger, Humla-varselet og punktlighet) står til siden.
  - Været ligger i værknappen når skjermen ligger, og som eget kort når den står.
- **Ferge** (`CrewDashboard.tsx`): det viktigste først. Øverst neste avgang, så bestillingsturer, anløp, kart, vind og sjø (se docs/adr/0005).
  - «Neste avgang» er størst: klokkeslett, nedtelling, hvor ferga skal videre, om den er i rute (eller hvor mange min etter), beregnet ankomst og fart/kurs. Klokka øverst til venstre er liten.
  - «Bestillingsturer i dag» (`bestillingsturer()` i `src/ruter/`) viser turer og Engø-anløp som bare kjøres ved bestilling, med fristen. Appen registrerer ikke bestillinger (avklares med ferga først).
  - «Neste anløp» (`nesteAnlop()` i `src/ferga/`) viser rundturene lagt etter hverandre med rutetid og nedtelling. Det første anløpet har beregnet ankomst og hvor mye ferga er etter ruta. Bestillingsanløp er merket.
  - Vind har retning, vindkast og søyler for de neste 8 timene. Grafen fyller resten av kortet (høyder i prosent), så den aldri går utenfor. Med kast fra 10 m/s vises stiplede linjer ved 15 og 20 m/s (15–20 m/s er utfordrende, men kapteinen avgjør; `VIND_UTFORDRENDE`, `VIND_HOY`); ellers er skalaen minst 10 m/s og teksten sier «godt under 15 m/s».
  - Fliser for bølger, sikt, vannstand, nedbør, sjøtemperatur og sol.
  - Fargeskala fra grønn (normalt) til rød (ekstremt) på flisene, vindtallet og vindstolpene, med nivå 0–6 fra `src/dashboard/severity.ts`. Grensene står kommentert der: vind etter Beaufort (rød ved storm, mørk rød ved orkan), bølger, nedbør, tåke, vannstand over middelvann og sjøtemperaturens avvik fra månedsnormalen. Et aktivt farevarsel fra MET (vind/kuling, stormflo, regn) gir minst gult, oransje eller rødt nivå. I nattmodus blir skalaen røde nyanser (`--sev0`–`--sev6` i `NIGHT_VARS`).
  - Farevarsler fra MET og meldinger fra admin-panelet står midt i toppen.
  - Lysmodus velges øverst til høyre: Auto, Dag, Skumring eller Natt. Auto følger sola (`lysFase()`): skumring fra 15 min før solnedgang til 60 min etter (og motsatt om morgenen), natt ellers når sola er nede. Skumring er appens mørke marinetema; natt er rødt på svart (tekst 7,3:1) så nattsynet bevares.
  - Nederst: «Ikke navigasjonsutstyr».
  - Skjermen holdes på der nettleseren støtter det (Wake Lock). På en iPad som skal stå fremme, bør Autolås likevel settes til «Aldri».
- **Kartet på dashbordene** (`MapCard` i `parts.tsx`) måler boksen sin og velger et utsnitt som er sentrert på ruta Tenvik–Engø (`viewBoxFor` i `MapView.tsx`).
- **Data:**
  - `api/conditions.ts` henter MET locationforecast (complete), oceanforecast, metalerts og Kartverkets vannstand, med cache på 10 minutter. Ingen nøkler trengs.
  - `api/vessels.ts` henter andre fartøy i kartutsnittet fra BarentsWatch (`POST /v1/latest/combined` med `geometry`), med cache på 30 sekunder. Den bruker samme nøkler som `api/ferry.ts`.
  - Begge har `?debug=1`, som viser status for hver kilde. Test med `web_fetch_vercel_url`.
  - BarentsWatch-nøklene finnes bare i Production hos Vercel, ikke i Preview.
- **Testing:** begge dashbordene kan testes med Playwright, med visningen satt til 1180×820 og 820×1180, og med oppdiktede svar fra `/api/*`. Sett `localStorage.vf_dashside` til `'1'` for Ferge-siden og `vf_nattmodus` til `'natt'` for nattmodus.
- **iPad i App Store:** iOS-prosjektet har `TARGETED_DEVICE_FAMILY = "1,2"` og alle retninger på iPad (`UISupportedInterfaceOrientations~ipad`). App Store krever da egne iPad-skjermbilder (13 tommer). Apple tillater ikke å fjerne iPad-støtten etter at appen er publisert.

## Oppgave: ny app-versjon, bygg og publisering

Les `references/publisering.md`. Det viktigste:

- Workflowen «Bygg og last opp app» startes manuelt (`workflow_dispatch`). Claude kan starte den med `gh api -X POST repos/aharvik-nam/Veierland-Ferge/actions/workflows/app-release.yml/dispatches -f ref=main -f 'inputs[platform]=begge'` (eller `ios`/`android`). Gir det 403, be brukeren gå til GitHub → Actions → «Bygg og last opp app» → **Run workflow**.
- «Re-run jobs» på en gammel kjøring bruker den gamle koden. Sjekk at `head_sha` i kjøringen er nyeste `main` før du leser feilen.
- Versjonen kommer fra `version` i `package.json`. Byggnummeret er kjøringens nummer, så det øker av seg selv.
- Er det bare rutetidene som er endret, trengs det ikke noe nytt bygg.

Når brukeren sier «sjekk bygget», hent siste kjøring og loggene med GitHub-verktøyene. Fiks feilen, push, og be brukeren starte en ny kjøring. Feil vi har sett før, og løsningene på dem, står i `references/publisering.md`.
