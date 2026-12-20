# Veierland Ferge

Rutetider og sanntidsposisjon for passasjerferga mellom Tenvik (Nøtterøy) og Veierland, med anløp på Vestgården, Tangen og Engø.

## Rutetabell

**Rundtur**:
Én sammenhengende tur ferga kjører fra den legger fra kai til den er ferdig, med en fast rekke **Anløp**.
_Avoid_: loop, runde, tur

**Anløp**:
Et klokkeslett der ferga er ved én bestemt kai på en **Rundtur**.
_Avoid_: stopp, event

**Reise**:
Passasjerens strekning fra én kai til en annen på samme **Rundtur**, fra første til siste **Anløp** på strekningen.
_Avoid_: trip, avgang (når hele strekningen menes)

**Avgang**:
Det første **Anløpet** på en **Reise**, altså når passasjeren går om bord.

**Sesong**:
Den rutetabellen som gjelder på en dato: ordinær rute, sommerrute eller en datert periode som **Humla-perioden**.

**Dagtype**:
Hvilken av ukens rutetabeller innenfor en **Sesong** som gjelder: mandag–fredag, lørdag eller søndag.

**Humla-perioden**:
Perioden da M/F Jutøya er på verksted og erstatningsferga M/F Humla kjører egne **Sesonger** uten Vestgården: først Tenvik–Tangen–(Engø), så bare Tenvik–**Albykilen**.

**Albykilen**:
Midlertidig anløpssted på Veierland i **Humla-perioden** 2026/27 (fom. 23. nov. 2026 til M/F Jutøya er tilbake). Brukes i stedet for Tangen, Engø og Vestgården.
_Avoid_: Alby, X, midlertidig kai

**Kaier i bruk**:
Fergekaiene som har **Anløp** i **Sesongen** en dato hører til. Kaivalg, kart og fergestatus viser bare disse.

**Egen rutedag**:
En enkelt dato med egne ruter (julaften, 1. juledag o.l.), lagt inn som en **Sesong** på én dag. Rutetabellen viser neste vanlige dag i stedet.
_Avoid_: helligdag (ikke alle helligdager har egne ruter)

**Bestillingsavgang**:
En **Avgang** som bare kjøres hvis noen har bestilt den innen **Fristen**. Vises i rødt.
_Avoid_: rød avgang (uten å si hva som er rødt)

**Frist**:
Seneste tidspunkt for å bestille en **Bestillingsavgang**, enten samme dag eller kvelden før.

**Engø-sesong**:
1. april–28. september, da Engø anløpes fast. Utenfor Engø-sesongen må **Anløp** på Engø bestilles.

## Ferga nå

**Posisjon**:
Fergas siste AIS-melding: hvor den er, fart og kurs, og når meldingen ble sendt.

**Spor**:
Dagens **Posisjoner** og **Faktiske anløp** for ferga.

**Faktisk anløp**:
Når ferga faktisk kom til og gikk fra en kai, målt med AIS. Et **Anløp** alene er alltid rutetid.
_Avoid_: call, stopp

**Fersk posisjon**:
En **Posisjon** som er høyst 5 minutter gammel. Bare den brukes til **Beregnet ankomst**, **Forsinkelse**, tider i kartet og neste anløp. Merket «gammel» i appen (etter 15 min) er bare visning.

**Status**:
Hva ferga gjør ut fra **Posisjonen**: ligger ved en kai, har pause (ved en kai som ikke anløpes nå), ligger stille, er underveis (eventuelt mot kaia foran baugen, innenfor ±60° av kursen), eller er utenfor ruteområdet.

**Beregnet ankomst**:
Når ferga er ved kaia den er på vei mot, regnet ut fra **Posisjonen**: luftlinja × 1,15 med farten fra AIS, minst 5 knop.
_Avoid_: ETA

**Forsinkelse**:
Minutter mellom rutetiden for en **Avgang** og når ferga faktisk går, eller tidligst kan gå.
