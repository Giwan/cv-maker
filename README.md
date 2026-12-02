# CV-maker

Desktop-applicatie waarin een klant in een korte wizard een cv samenstelt en dat
als PDF exporteert. Gebouwd met
[`deno desktop`](https://docs.deno.com/runtime/desktop/) (Deno ≥ 2.9), plain
HTML/CSS/TypeScript, zonder frameworks en zonder npm-packages — op `pdf-lib` na,
dat het PDF-sjabloon rendert. De app draait op Windows en macOS.

Het cv volgt het [JSON Resume](https://jsonresume.org/schema)-schema
(`schema.json`), zodat de export ook buiten deze app bruikbaar is.

## Status

| Mijlpaal | Onderwerp                                      | Status |
| -------- | ---------------------------------------------- | ------ |
| 1        | Basisformulier + API                           | ✅     |
| 2        | Wizard met stappen, autosave, hervatten        | ✅     |
| 3        | PDF-sjabloon + preview + export                | ✅     |
| 4        | Vragenbeheer (import/export, `qid`-hergebruik) | ✅     |
| 5        | Cross-compile Windows/macOS + acceptatie       | ⏳     |

De functionele scope van de pilot is gebouwd. Wat nog openstaat: de builds voor
Windows en macOS verifiëren op echte machines, en de acceptatietests per OS.

## Snel starten

```sh
deno task dev        # compileert met HMR, opent het venster, hot-swapt bij opslaan
```

Op macOS maakt de dev-task een projecteigen kopie van de laufey-host in
`.laufey-dev/webview/build/CV-Maker.app`. Ook de echte bundelmap moet zo heten:
alleen de procesnaam en `Info.plist` aanpassen liet de macOS-weergavenaam op
`laufey_webview` staan. Deno's verplichte `laufey_webview.app`-pad is daarom een
symbolische link; de launcher start via het fysieke `CV-Maker.app`-pad. De map
is genegeerd en wordt bij elke dev-start opnieuw voorbereid. Sluit een reeds
draaiende app voordat je opnieuw start. De bundelweergavenaam is programmatisch
gecontroleerd; de zichtbare Cmd+Tab-naam vereist handmatige controle.

Twee valkuilen in Deno 2.9:

- **`deno desktop main.ts` compileert alleen** en opent géén venster. Het
  venster start je daarna met `open "dist/CV-Maker.app"` (macOS) of door de
  binary in `dist/` te starten (Windows).
- De app heeft `--allow-read --allow-write --allow-env` nodig. Die staan in de
  taken in `deno.json`; bij een eigen build moet je ze meegeven.

Voor ontwikkeling in de browser (zonder desktop-venster, transport via
`POST /api` in plaats van bindings):

```sh
deno task dev:web    # → http://127.0.0.1:8000
```

## Vragen en antwoorden

De standaardset heeft zeven stappen: **Contactgegevens**, **Profiel**,
**Werkervaring**, **Opleiding**, **Vaardigheden en talen**, **Certificaten** en
**Afronden**. Elke vraag heeft een stabiele `qid`; groepen (werkervaring,
opleiding, talen, certificaten) zijn herhaalbaar.

Bij een gewijzigd vragenbestand blijven antwoorden op bestaande `qid`'s bewaard;
antwoorden op verwijderde vragen worden niet gewist, nieuwe vragen beginnen
leeg.

Vraagtypen: `text`, `textarea`, `radio`, `select`, `year`, `date`, `picklist`,
`period`, `photo`, `rating` en `group`. Vaardigheden zijn een vrij tekstveld
(één vaardigheid per regel, geen keuzelijst); alleen talen krijgen een rating
met niveau-bolletjes. De opleiding vraagt alleen instelling, opleiding, diploma
(ja/nee) en afstudeerjaar; het afstudeerjaar en het certificaatjaar zijn
tekstvelden met een cijfermasker (vier cijfers). Werkperiodes gebruiken echte
datumpickers. De contactstap vraagt ook naar een rijbewijs: eerst ja/nee, dan
vrije tekst voor de categorie en het land van afgifte.

## PDF

Het sjabloon volgt `docs/voorbeeld-sjabloon-cv.jpg`: donkere kopband met naam en
functietitel, ronde foto linksboven, twee kolommen (links contact, vaardigheden,
talen en certificaten; rechts profiel, werkervaring en opleiding). Sectiekoppen
hebben geen bullet; alleen de inhoud (taken, vaardigheden) houdt bullets.

De preview in de wizard is een **echte PDF**, gegenereerd door dezelfde code als
de export. De klant past alleen inhoud aan (tekst inkorten, items verwijderen,
een sectie uitzetten) en kiest of het één of meerdere pagina's wordt. Ideaal is
één pagina; meerdere pagina's zijn toegestaan. Bestandsnaam:
`CV - <naam> - <yyyy-mm-dd HHmm>.pdf`; er wordt nooit stilzwijgend overschreven.

Elke PDF draagt de ingevulde gegevens mee als ingebedde bijlagen: het concept
als `cv-data.json` en — indien aanwezig — de foto als `cv-foto`. Op het
startscherm kan de klant zo'n PDF opnieuw openen (**Bestaande cv openen**) om
verder te bewerken; antwoorden en foto worden dan hersteld. Het startscherm
toont ook een eventueel lokaal concept en de keuze om opnieuw te beginnen.

Een voorbeeld-PDF met dummytekst maken:

```sh
deno task sample     # → sample.pdf in de projectmap
```

## Taken

| Taak                       | Doet                                                    |
| -------------------------- | ------------------------------------------------------- |
| `deno task dev`            | Desktop-app met HMR                                     |
| `deno task dev:web`        | Browser-dev-modus                                       |
| `deno task desktop:doctor` | Alleen-lezen diagnose van desktopidentiteit op macOS    |
| `deno task desktop:check`  | Geïsoleerde macOS-opstartcontrole met tijdelijk venster |
| `deno task build`          | Desktop-build voor de huidige platform                  |
| `deno task build:all`      | Cross-compile naar alle targets                         |
| `deno task test`           | `deno test` (mapper, validator, opslag, qid)            |
| `deno task check`          | `deno check` op `main.ts`, UI, scripts, tests           |
| `deno task lint`           | `deno lint`                                             |
| `deno task fmt`            | `deno fmt`                                              |
| `deno task verify`         | fmt-check + lint + check + test in één keer             |
| `deno task sample`         | Voorbeeld-PDF met dummytekst                            |
| `deno task tabcheck`       | Tabvolgorde-check: start eigen server,                  |
|                            | controleert tabindex op elke stap + beheer              |

## Verificatie

```sh
deno task verify
```

De conventiecheck zit in de testtaak; de regels en de handhaving staan in
[docs/conventies.md](docs/conventies.md) en
[docs/architecture.md](docs/architecture.md).

### Desktopidentiteit op macOS

```sh
deno task desktop:doctor   # onderzoeken; verandert of start niets
deno task desktop:check    # expliciet tijdelijk desktopvenster openen
```

`desktop:doctor` vergelijkt de configuratie, aanwezige dev-/productiebundels en
alle gevonden projectinstanties. Per waarde toont hij de verwachte en werkelijke
naam: geregistreerd bundelpad, fysiek pad, executable, plist, procesweergavenaam
en macOS-bestandsweergavenaam. Hij zoekt op projectpaden, niet alleen op de
verwachte appnaam; generieke laufey-hosts worden ook via hun werkmap herkend.
Ontbrekende bundels worden als **niet gecontroleerd** gemeld en niet gebouwd.
Exitcode 0 betekent dat configuratie en gevonden bundels kloppen én minstens één
actieve projectinstantie klopt. Exitcode 1 betekent een afwijking, inspectiefout
of geen actieve instantie: start dan `deno task dev` en herhaal de diagnose. Een
afwijkende Deno-versie geeft alleen een waarschuwing; de geteste referentie
staat in `src/constants/app.ts` (momenteel 2.9.8). Het backendbronpad toont ook
de backendversie voor een volgende voorbereiding, niet noodzakelijk die van een
al draaiend proces.

Beide opdrachten vereisen voor native inspectie macOS en Swift via Xcode Command
Line Tools. Er is geen Accessibility-toegang nodig. Op andere platformen wordt
de native controle expliciet als niet ondersteund gemeld met exitcode 1; doctor
controleert daar wel eerst de gedeelde configuratie.

`desktop:check` start de echte `main.ts` via dezelfde HMR-argumenten en launcher
als `dev`, met een unieke tijdelijke backend, Deno-cache, output- en
data-/exportmap. De bestaande npm-/remote-/runtimecache wordt gekopieerd (waar
mogelijk als APFS- kloon), zodat bestaande builds en appgegevens ongemoeid
blijven. Ontbreekt de backend of een dependency in de cache, voer dan eerst
`deno task dev` uit. Er is geen verborgen productiebuild als voorbereiding. De
controle wacht begrensd op een geregistreerde testinstantie met een echt venster
en controleert de namen en paden. Bij succes is de exitcode 0; bij afwijking,
timeout of onderbreking 1. Alleen eigen testprocessen en tijdelijke bestanden
worden opgeruimd; als veilig opruimen niet lukt, volgt een fout en blijft de
tijdelijke map behouden.

Om de oorspronkelijke aliasfout bewust in een tijdelijke testbackend terug te
brengen:

```sh
deno task desktop:check --negative-alias  # hoort met afwijkingen/exitcode 1 te eindigen
```

Bij desktop-, launcher-, branding- of Deno-updates: draai `verify` én
`desktop:check`, en gebruik `desktop:doctor` bij onverwachte namen. `verify`
blijft snel, platformonafhankelijk en zonder GUI of extra subprocessrechten.
Controleer **Cmd+Tab, Dock-naam/icoon, applicatiemenu en afsluiten handmatig**,
voor dev én `dist/CV-Maker.app` afzonderlijk. Metadata en een aangemaakt venster
zijn geen bewijs van de zichtbare naam. Het acceptatiescript staat in
[docs/Planning CV-maker.md](docs/Planning%20CV-maker.md).

De smoke-test door de echte webview (CI); in de gecompileerde
`deno desktop`-runtime werkt deze nog niet, zie
[docs/architecture.md](docs/architecture.md):

```sh
CV_SELFTEST=1 deno task dev
```

De test vult een naam in, loopt naar de preview en controleert het
afsluitscherm. Hij ruimt daarna alleen zijn eigen concept op; bestaand werk
blijft staan. Voor CI is een tijdelijke datamap netter:

```sh
CV_MAKER_DATA_DIR=/tmp/cv-selftest CV_MAKER_EXPORT_DIR=/tmp/cv-selftest-export \
  CV_SELFTEST=1 deno task dev
```

## Crosscompilen

Backends worden per target automatisch gedownload en SHA-256-geverifieerd; er is
geen platform-toolchain nodig.

```sh
deno task build:all        # alle targets

# of per target, met dezelfde permissies als de taken:
deno desktop --target aarch64-apple-darwin \
  --allow-read --allow-write --allow-env --include src/ui main.ts
deno desktop --target x86_64-pc-windows-msvc \
  --allow-read --allow-write --allow-env --include src/ui main.ts
```

Het output-pad staat in `deno.json` (`desktop.output`). Daar staan ook de
app-iconen: `assets/icons/app.png` voor macOS en `assets/icons/app.ico` voor
Windows. De vectorbron is `src/ui/favicon.svg`; de gerenderde iconen zijn
ingecheckt, zodat een build geen extra beeldbewerkingstool nodig heeft. Een
`.dmg` moet op macOS gebouwd worden (`hdiutil`); een unsigned gedownloade
macOS-app wordt door Gatekeeper geblokkeerd — zip plus instructie, of
notarisatie regelen.

## Openstaande punten

- **Acceptatie op echte machines.** De Windows- en macOS-builds zijn nog niet op
  beide OS'en gedraaid; dat vraagt testmachines per platform.
- **Preview-rendering.** Geverifieerd in de macOS-webview: een blob-URL in een
  `<iframe>` toont de PDF. Op Windows nog niet getest; de terugvaloptie is
  `pdfjs-dist` (canvas).
- **Toegankelijkheid.** Of de webview de OS-tekstschaling volgt, moet per OS
  getest worden; anders is een in-app tekstgrootteregeling nodig.
- **PDF-sjabloon.** De resterende afwijkingen van het voorbeeld (bandhoogte,
  iconen, tijdlijn) staan in
  [docs/plans/cv-sjabloon-gelijk-aan-voorbeeld.md](docs/plans/cv-sjabloon-gelijk-aan-voorbeeld.md).
- **Verdere roadmap.** DOCX-export, meerdere templates en centraal vragenbeheer
  voor een organisatie staan in
  [docs/Planning CV-maker.md](docs/Planning%20CV-maker.md#nog-te-doen).

## Documentatie

| Document                                              | Inhoud                         |
| ----------------------------------------------------- | ------------------------------ |
| `docs/architecture.md`                                | lagen, transports, dataflow    |
| `docs/Planning CV-maker.md`                           | voortgang en vervolgroadmap    |
| `docs/Technisch Architectuurdocument CV-maker PoC.md` | ontwerpkeuzes, scope, risico's |
| `docs/Datamodel CV-maker.md`                          | bestanden, `qid`'s, mapping    |
| `docs/design.md`                                      | ontwerp en styling             |
| `docs/conventies.md`                                  | codeconventies en handhaving   |
| `CHANGELOG.md`                                        | historie van de wijzigingen    |
| `schema.json`                                         | JSON Resume-schema             |
