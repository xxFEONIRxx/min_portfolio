# Min portfolio

En tom digital portfolio til telefon, tablet og computer. Dokumentér et projekt med fotos, beskrivelser og daterede opslag. Appen er på dansk og kræver ingen konto.
[Åbn Min portfolio](https://xxfeonirxx.github.io/min_portfolio/) · [Vejledning til installation](#installér-på-telefonen)


## Udgiv på GitHub Pages

1. Opret et nyt, tomt, offentligt repository på [github.com/new](https://github.com/new). Du kan kalde det `min_portfolio`.
2. Pak ZIP-filen ud på computeren. Vælg **uploading an existing file** i det nye repository, eller **Add file → Upload files**.
3. Træk alle de udpakkede filer og mappen `pdf` ind. Filen `index.html` skal ligge direkte i roden. Upload aldrig dine personlige sikkerhedskopier eller fotos til det offentlige repository.
4. Vælg **Commit changes** på grenen `main`.
5. Åbn **Settings → Pages**. Under **Build and deployment** vælges **Deploy from a branch**, derefter **main** og **/ (root)**. Tryk på **Save**.
6. Åbn adressen, når GitHub Pages viser **Visit site**. Den vil typisk være `https://BRUGERNAVN.github.io/min_portfolio/`. Del denne adresse med brugerne.

Se [GitHubs vejledning om Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site). Der er ingen byggetrin, serverfunktioner, API-nøgler eller eksterne biblioteker, som skal installeres.

## Installér på telefonen

Åbn det udgivne link med internetforbindelse. Installér gerne appen, før du begynder at lave opslag.

- **iPhone** – åbn i Safari, tryk på Del, vælg Føj til hjemmeskærm, slå Åbn som webapp til, hvis valget findes, og vælg Tilføj.
- **Android** – åbn i Chrome og brug knappen Installér app. Du kan også vælge Installer app eller Føj til startskærm i browsermenuen.

Åbn appen fra ikonet, og vent på **Klar offline**. Prøv derefter i flytilstand. Kamera og valg af billeder afhænger af telefonens browser og tilladelser.

## Mine portfolier

Åbn **Mine portfolier** for at skifte mellem portfolier eller vælge **Ny portfolio**. En eksisterende portfolio bevares ved opdatering i samme browser.

- **Arkivér** flytter en portfolio til **Arkiverede portfolier**. Brug **Gendan** for at flytte den tilbage.
- Åbn den portfolio, du vil slette. Tryk på **Mine portfolier**, vælg **Slet permanent**, og skriv **SLET**. Alle dens opslag og billeder på enheden slettes. Hentede kopier bevares.
- Gem en sikkerhedskopi af hver portfolio for sig. PDF og indlæsning af sikkerhedskopier gælder kun den åbne portfolio.

## Første projekt

- Tryk på navnet for at omdøbe portfolien. Brug menuen ved **Mit første projekt** til at omdøbe afsnittet.
- Vælg **Nyt opslag**. Hvert foto får sit eget opslag med overskrift, beskrivelse og dato. Appen laver en JPEG-kopi på højst 1800 pixels på den lange led. Gem selv originalerne.
- Træk i de seks prikker for at flytte opslag. Tryk kort på dem for at vælge afsnit og plads.
- Brug **PDF** til at eksportere et afsnit eller hele portfolien. **Del app** deler kun appens webadresse.
- Brug menuen øverst til at gemme en komplet JSON-sikkerhedskopi. Filen indeholder også billederne. Opbevar den privat.

## Lagring og privatliv

Appen gemmer dine portfolier lokalt i IndexedDB i den aktuelle browser eller installerede webapp. På samme brugerprofil kan andre med adgang til browseren også se indholdet. Der er ingen automatisk synkronisering, login, sporing eller fælles redigering. Appen sender ingen opslag eller billeder til GitHub. Webhotellet modtager almindelige forespørgsler efter appens filer.

Gem en sikkerhedskopi regelmæssigt og før skift af enhed, browser, installation eller webadresse. Data kan gå tabt, hvis browseren rydder lageret eller appen fjernes. For at flytte dine oplysninger skal du åbne **Indlæs sikkerhedskopi** på den nye enhed. Indlæsning erstatter den aktuelle portfolio efter bekræftelse. Undgå at redigere den samme portfolio i to faner ad gangen.

## Vedligeholdelse

Kør lokalt med `python -m http.server 8000` i projektmappen, og åbn [localhost](http://localhost:8000/). Brug HTTPS ved udgivelse. Siden skal åbnes via en webserver, også ved test.

- `index.html`, `styles.css` og `app.js` indeholder brugerflade og lokal lagring.
- `app.webmanifest`, ikonerne og `sw.js` håndterer installation og offlinebrug. Skift versionsnummer i `sw.js` ved ændringer, og opdatér fillisten, når du tilføjer eller fjerner filer. Luk alle åbne faner og appvinduer, og genåbn appen for at aktivere opdateringen.
- `pdf.js` og `pdf/` laver PDF lokalt. De medfølgende tilpassede DejaVu Sans-skrifter er dækket af [skrifttypelicensen](pdf/LICENSE.txt).
- Behold samme domæne og sti ved opdateringer. Andre projekter på samme webdomæne deler browserens sikkerhedsgrænse. Brug et særskilt domæne, hvis andre udgiver kode på dit domæne.

## Kontrol efter udgivelse

1. Åbn appen i en ny browserprofil. Kontrollér, at den har nul opslag.
2. Opret to billeder og et tekstopslag. Flyt et opslag, genindlæs og kontrollér rækkefølgen.
3. Gem en sikkerhedskopi, og indlæs den i en anden tom browserprofil.
4. Kontrollér PDF-eksport og offlineåbning efter installation.
