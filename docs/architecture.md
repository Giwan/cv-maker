# Architectuur — CV-maker

_As-built overzicht: dit document beschrijft de code zoals die nu staat en wordt
bij elke wijziging mee bijgewerkt. Voor de redenering achter de app zie het
[Technisch Architectuurdocument](Technisch%20Architectuurdocument%20CV-maker%20PoC.md)
(ontwerpdocument), voor de gegevenscontracten het
[Datamodel](Datamodel%20CV-maker.md) en voor de code-regels
[conventies.md](conventies.md)._

## 1. Het grote plaatje

CV-maker is één Deno-programma (`main.ts`) met een OS-webview als venster. De
webview bevat alle schermen; alle logica die de schijf of de PDF aanraakt zit in
de Deno-runtime. Geen database, geen netwerk (behalve `localhost` in
ontwikkeling), geen framework.

```mermaid
flowchart TD
    W["webview — WKWebView op macOS, WebView2 op Windows<br>index.html / beheer.html"] --> C["globalThis.cv.call(name, ...args)"]
    C -- "desktop: win.bind()" --> H
    C -- "browser-dev: POST /api" --> H
    H["src/bindings.ts<br>één handler-set"] --> B["src/transport/bridge.ts<br>decode / encode"]
    B --> F["src/session.ts<br>façade"]
    F --> S["src/store/<br>app-datamap"]
    F --> E["src/exporter.ts<br>PDF naar exportmap"]
    F --> Q["src/questions-io.ts<br>vragenbestand"]
    F --> R["src/resume.ts + src/pdf/<br>JSON Resume → PDF"]
```

De scheiding is bewust: de webview kent geen bestandspaden en de Deno-kant kent
geen DOM. Ze praten alleen via het handler-contract in `src/bindings.ts`.

## 2. De lagen

| Laag             | Bestanden                                                                                                    | Verantwoordelijkheid                                    |
| ---------------- | ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------- |
| Entrypoint       | `main.ts`                                                                                                    | Venster, menu, router, server, afsluitbeleid            |
| Contract         | `src/bindings.ts`, `src/types/bindings.ts`                                                                   | De lijst met handlers, één keer gedefinieerd            |
| Transport        | `src/transport/`, `src/ui/transport.js`                                                                      | Aanroepen en binaire data over de lijn                  |
| Façade en domein | `src/session.ts`, `src/store/`, `src/exporter.ts`, `src/resume.ts`, `src/questions-io.ts`, `src/validate.ts` | Opslag, mapping, export, vragenbeheer                   |
| PDF              | `src/pdf.ts`, `src/pdf/`                                                                                     | Het sjabloon renderen met `pdf-lib`                     |
| Webview-UI       | `src/ui/`                                                                                                    | Schermen, velden, vragenbeheer, styling                 |
| Dwarsliggend     | `src/constants/`, `src/types/`, `src/guards.ts`, `src/question-type.ts`, `src/ui-constants.ts`               | Eén bron van waarheid voor waarden, typen en predicaten |

### 2.1 Entrypoint — `main.ts`

`main.ts` bepaalt eerst of er een `BrowserWindow`-constructor beschikbaar is
(`src/desktop.ts`). Zo ja, dan is het een desktop-build: het venster wordt
opgebouwd, de handlers worden geregistreerd, het menu en de afsluitbevestiging
worden geïnstalleerd en `CV_SELFTEST=1` probeert de smoke-test te starten (zie
§7). Zo nee, dan draait de app in browser-dev-modus.

`Deno.serve(handle)` dient in beide gevallen de UI-bestanden. De router probeert
achtereenvolgens: `/api` (alleen in dev-modus), de gegenereerde scripts, de twee
pagina's, de losse assets, en ten slotte 404. De server kent dus geen
bedrijfslogica: elke actie gaat via een handler. `Deno.serve` leest
`DENO_SERVE_ADDRESS` in het formaat `tcp:host:poort` (`tcp:127.0.0.1:8765`);
`host:poort`, `http://` en `tcp://` worden geweigerd. `scripts/tabcheck.ts`
gebruikt dit om een eigen poort te kiezen.

Twee speciale gevallen zitten in `main.ts` in plaats van in de handler-set:

- `closeApp` sluit het venster en wisselt de `allowClose`-vlag, zodat de
  `close`-listener niet opnieuw om bevestiging vraagt.
- De afsluitvraag probeert eerst `window.cvShutdown()` in de webview (het in-app
  scherm). Alleen als dat faalt, valt de app terug op `confirm()`.

`deno task dev` start `scripts/dev-desktop.ts`. Op macOS maakt
`scripts/laufey-dev-backend.ts` daarbij in `.laufey-dev/` een projecteigen kopie
van Deno's webview-host. De echte bundelmap heet `CV-Maker.app`, de executable
`CV-Maker` en de bundle-id `com.simplecv.cv-maker`. Het door Deno vereiste pad
`laufey_webview.app` is een relatieve symbolische link naar `CV-Maker.app`. De
dunne launcher `laufey_webview` gebruikt `pwd -P`, zodat de executable via het
fysieke bundelpad start. Zonder die stap registreert macOS de app alsnog onder
het aliaspad en blijft de bestandsweergavenaam `laufey_webview`, ook als
`NSRunningApplication.localizedName` al `CV-Maker` meldt. Controleer daarom
naast de procesnaam ook `bundleURL` en de bestandsweergavenaam; Cmd+Tab zelf
wordt handmatig beoordeeld. Regressietests staan in
`tests/desktop-branding_test.ts`.

`LAUFEY_DEV_DIR` is een intern Deno-mechanisme, geen stabiele publieke API.
Controleer deze integratie opnieuw bij Deno-upgrades. Buiten macOS start het
script `deno desktop --hmr` ongewijzigd. `scripts/desktop-launch.ts` deelt de
HMR-argumenten met de geïsoleerde desktopcontrole. `APP_BUNDLE_FILE` is afgeleid
van `APP_NAME`; tests vergelijken naam, identifier en outputpaden met
`deno.json`. De bestaande app-datamap `CV-maker` blijft ongewijzigd.

### 2.2 Eén contract, twee transports

`createHandlers()` in `src/bindings.ts` verzamelt de handlers en geeft ze
dezelfde namen als de bindings:

| Handler                                                 | Doet                                                         |
| ------------------------------------------------------- | ------------------------------------------------------------ |
| `loadState`                                             | Vragen, concept, exportmap en app-versie laden bij opstarten |
| `saveConcept` / `clearConcept`                          | Concept atomair opslaan of wissen (met foto)                 |
| `renderPdf`                                             | PDF-bytes voor de preview (`renderSession`)                  |
| `exportSession` / `finishSession`                       | PDF schrijven, eventueel gevolgd door wissen                 |
| `savePhoto` / `loadPhoto` / `deletePhoto`               | Foto in de app-datamap beheren                               |
| `saveQuestions` / `exportQuestions` / `importQuestions` | Vragenbeheer met `qid`-hergebruik                            |

`registerBindings()` plakt op elk van die handlers `bridgeHandler` uit
`src/transport/bridge.ts`. Die functie decodeert de argumenten en encodeert het
resultaat. In de browser-dev-modus doet `handleApi()` in `main.ts` precies
hetzelfde voor de JSON-body van `POST /api`, en roept daarna dezelfde handler
aan. Daardoor is de keuze tussen bindings en HTTP alleen een transportkeuze.

De webview gebruikt `globalThis.cv.call()` uit `src/ui/transport.js`. Die
functie kiest op basis van `globalThis.bindings`: aanwezig → bindings, afwezig →
`fetch("/api")`. Beide kanten gebruiken dezelfde codering.

#### Binaire data

De bridge vervoert JSON en kan geen `Uint8Array` doorgeven. Beide transports
verpakken bytes als `{ __bytes: "<base64>" }`:

- webview: `encode()` vóór de aanroep, `decode()` op het resultaat
  (`src/ui/transport.js`);
- Deno: `decodeValue()` op de argumenten, `encodeValue()` op het resultaat
  (`src/transport/encoding.ts`).

De sleutel `__bytes` staat in `src/constants/transport.ts` en wordt via
`/constants.js` ook aan de webview geleverd. Foto-bytes voor de preview en
PDF-bytes voor de export gaan daardoor identiek over beide transports.

### 2.3 Façade en domein

`src/session.ts` is een dunne façade: ze re-exporteert de functies uit
`src/store/`, `src/exporter.ts` en `src/questions-io.ts`, en voegt daar
`loadState()` aan toe. De handlers importeren alleen uit deze façade en weten
niet in welk bestand de opslag echt zit.

- **`src/store/concept.ts`** leest en schrijft het conceptbestand; wissen
  verwijdert ook de gekoppelde foto.
- **`src/store/photos.ts`** en **`src/media.ts`** beheren de foto's in de
  app-datamap (MIME-type, extensie, bestandsnaam).
- **`src/store/questions.ts`** bewaart het vragenbestand; de standaardset (zeven
  stappen) zit in `src/questions.ts`.
- **`src/storage.ts`** is de laag voor atomaire schrijfacties (tijdelijk
  bestand + rename), lezen en unieke paden.
- **`src/exporter.ts`** is de ingang voor renderen en exporteren:
  `renderSession()` bouwt JSON Resume via `src/resume.ts`, haalt de foto op en
  roept `src/pdf.ts` aan. `exportSession()` kiest een unieke bestandsnaam in de
  exportmap; `finishSession()` wist daarna het concept.
- **`src/cv-import.ts`** leest een eerder geëxporteerde PDF weer in:
  `importCvPdf()` haalt de ingebedde conceptgegevens en foto uit de bijlagen,
  slaat de foto opnieuw op in de fotostore en zet het foto-antwoord terug. Pdf's
  groter dan `MAX_PDF_BYTES` (20 MB) en foto's groter dan `MAX_PHOTO_BYTES`
  worden geweigerd met een Nederlandse fout; een afwijkende `kind` of
  `schemaVersion` in de bijlage krijgt een eigen melding.
- **`src/questions-io.ts`** doet import/export van het vragenbestand en
  hergebruikt antwoorden op `qid`. `src/validate.ts` valideert zowel het
  vragenbestand als het concept.

Paden en omgeving zijn gecentraliseerd: `src/paths.ts` (app-datamap en exportmap
per OS), `src/platform.ts` (`isWindows`, `isMacOs`), `src/env.ts`
(omgevingsvariabelen), `src/naming.ts` (veilige bestandsnamen) en
`src/version.ts`.

### 2.4 PDF-rendering

`src/pdf.ts` is alleen de ingang. Het eigenlijke sjabloon zit in `src/pdf/`, één
bestand per verantwoordelijkheid:

| Bestand                             | Tekent                                               |
| ----------------------------------- | ---------------------------------------------------- |
| `theme.ts`, `layout.ts`             | Kleuren, papierformaat, band, zijbalk, kolommen      |
| `header.ts`, `photo.ts`, `fonts.ts` | Kopband, naam, functietitel, ronde foto, lettertypen |
| `text.ts`, `section.ts`             | Tekst, datums, afbreken, sectiekoppen en bullets     |
| `leftColumn.ts`                     | Contact, vaardigheden, talen, certificaten           |
| `rightColumn.ts`                    | Profiel, werkervaring, opleiding                     |
| `pagination.ts`                     | Nieuwe pagina wanneer de cursor onderaan komt        |
| `data.ts`                           | Ingebedde bijlagen: concept-JSON en foto             |

Preview en export gebruiken dezelfde `renderSession()` en dus dezelfde
`pdf-lib`-code; er bestaat geen tweede, vereenvoudigde preview-renderder.

**Bewerkbare PDF.** `renderPdf` krijgt naast het `Resume` en de foto ook het
`ConceptFile` mee. `src/pdf/data.ts` embedt die gegevens met `doc.attach()` als
twee bijlagen: `cv-data.json` (het concept in een `CvExport`-envelop met `kind`
`cv-maker/cv`, naar het patroon van `QuestionExport`) en `cv-foto.<ext>` met de
ruwe fotobytes — efficiënter dan base64 in de JSON. Het uitlezen gebruikt de
`Names`/`EmbeddedFiles`-boom van de PDF-catalogus; pdf-lib heeft daarvoor geen
publieke API, dus `findAttachment()` loopt de naam-array zelf met `PDFDict`,
`PDFArray` en `decodePDFRawStream`. Alleen de platte array die pdf-lib zelf
schrijft wordt ondersteund; afwijkende of ontbrekende structuren geven een
Nederlandse fout.

### 2.5 De webview-UI in vier lagen

De UI is plain JavaScript: elke laag is een IIFE die zijn API op `globalThis`
zet, zodat de volgende laag hem kan gebruiken.

1. **`helpers.js`** — pure hulpjes (leegte, slug, datum). Geen DOM.
2. **`fields/`** — één bestand per veldsoort (`text`, `year`, `date`, `radio`,
   `select`, `picklist`, `period`, `photo`, `rating`, `group`) plus `core.js`
   voor de kaartschil en de dispatch.
3. **`app/`** — één bestand per scherm: `core.js` (gedeelde status, opslaan,
   foto's, render-dispatch), `boot.js` (opstarten), `start.js`, `wizard.js`,
   `preview.js`, `done.js`, `shutdown.js`.
4. **`editor.js` + `beheer.js`** — de vrageditor op `/beheer`.

Daarnaast: `dom.js` (gedeelde DOM-helpers waaronder `h()`), `predicates.js`
(DOM-predicaten), `question-type.js` (dezelfde vraagtype-predicaten als de
Deno-kant) en `styles.css` (Material 3-achtig).

De HTML laadt de scripts in deze volgorde:

```
/constants.js → /question-type.js → /predicates.js → /dom.js
→ /transport.js → /helpers.js → /fields.js → /app.js
```

Op `/beheer` vervangt `beheer.html` de laatste twee door `/editor.js` en
`/beheer.js`; de rest van de volgorde is gelijk.

`/fields.js` en `/app.js` bestaan niet op schijf. `src/ui.ts` voegt de bestanden
uit de mappen samen: in `fields/` alfabetisch; in `app/` staat `core.js`
vooraan, `boot.js` achteraan en de schermen staan ertussenin alfabetisch. Zo
blijft elk scherm een eigen bestand zonder extra `<script>`-tags.
`/constants.js` wordt daarnaast door `src/ui-constants.ts` gegenereerd uit
`src/constants/`.

**WKWebView-bijzonderheid.** Zonder de systeeminstelling "Toetsenbordnavigatie"
slaat WebKit knoppen, keuzerondjes, aankruisvakjes en `summary` over bij Tab.
Daarom zet `h()` in `src/ui/dom.js` standaard `tabindex="0"` op die elementen;
een expliciet meegegeven `tabindex` wint. Tabvolgorde wordt structureel getest
(`tests/tabindex_test.ts`, `deno task tabcheck`), niet met gesimuleerde
toetsaanslagen — die verplaatsen de echte focus niet.

## 3. De belangrijkste stromen

**Opstarten.** De webview vraagt `loadState`. De façade leest het vragenbestand
en het concept en geeft de exportmap en app-versie mee. `boot.js` toont altijd
het startscherm (`start.js`): een nieuwe cv beginnen, een eerder geëxporteerde
PDF openen, of — als er een concept met antwoorden is — dat concept hervatten of
wissen.

**Bestaande cv openen.** Het startscherm biedt een bestandskeuze voor een PDF.
De bytes gaan naar de binding `importCv` (`src/cv-import.ts`): de bijlagen
worden uitgelezen, de foto gaat terug de fotostore in en het antwoord
`basics.photo` verwijst weer naar dat bestand. De webview zet het concept in de
state, herstelt de fotovoorvertoning, slaat op en opent de wizard op de laatst
bezochte stap.

**Invullen en autosave.** Elke veldwijziging schrijft het antwoord op `qid` in
`state.concept.answers` (`src/ui/app/core.js`). `scheduleSave()` wacht 400 ms
(debounce) en roept `saveConcept` aan; bij een stapwissel, de preview en het
afsluiten gaat `saveNow()` direct. `beforeunload` wist de timer en schrijft
rechtstreeks `saveConcept`. Een `saving`/`pendingSave`-vlag voorkomt dat
gelijktijdige schrijfopdrachten een wijziging verliezen.

**Preview en export.** `preview.js` vraagt `renderPdf` met het huidige concept
en toont de bytes als blob-URL in een iframe. `exportSession` schrijft via
`uniquePath()` naar de exportmap; `finishSession` wist daarna concept en foto.
De bestandsnaam en de keuzes voor de klant staan in de README.

**Vragenbeheer.** `/beheer` leest en schrijft het vragenbestand via
`saveQuestions`, en exporteert/importeert het via `exportQuestions` /
`importQuestions`. De regels voor `qid`-hergebruik bij import staan in het
[Datamodel](Datamodel%20CV-maker.md).

**Afsluiten.** De vensterluisteraar in `main.ts` blokkeert de `close` en roept
`window.cvShutdown()` aan. Het shutdown-scherm biedt "Gegevens wissen en
sluiten", "Bewaren en sluiten" en "Terug naar de wizard"; de eerste twee slaan
eerst op en roepen daarna `closeApp` aan met `clear` respectievelijk true en
false. Zonder webview of bij een fout valt de app terug op `confirm()`.

## 4. Waar de data staat

| Wat           | Waar                                                                                            | Levensduur                |
| ------------- | ----------------------------------------------------------------------------------------------- | ------------------------- |
| Concept       | app-datamap: `~/Library/Application Support/CV-maker/` (macOS), `%APPDATA%\CV-maker\` (Windows) | Tot afronden of wissen    |
| Foto's        | app-datamap (bij kiezen gekopieerd)                                                             | Tot afronden of wissen    |
| Vragenbestand | app-datamap (`cv-vragen.json`); standaardset ingebakken                                         | Tot de editor het wijzigt |
| PDF-export    | `~/Documents/CV-exports/` (macOS), `Documents\CV-exports\` (Windows)                            | Blijft staan              |

`CV_MAKER_DATA_DIR` en `CV_MAKER_EXPORT_DIR` overschrijven de paden (tests en
`dev:web`). Schrijven is atomair, zodat een crash geen half concept oplevert.

## 5. Bestandskaart

```
main.ts                  entrypoint: venster, menu, router, POST /api
deno.json                taken, app-metadata, permissies, imports
schema.json              JSON Resume-schema
assets/icons/            gegenereerde app-iconen voor macOS en Windows
src/
├── bindings.ts          handler-contract voor beide transports
├── cv-import.ts         geëxporteerde PDF weer inlezen
├── desktop.ts           accessor voor Deno.BrowserWindow
├── exporter.ts          renderen en exporteren
├── env.ts, platform.ts, paths.ts, media.ts, naming.ts, version.ts
├── guards.ts            type- en leeg-checks
├── question-type.ts     predicaten voor vraagtypes
├── questions.ts         standaardset (7 stappen)
├── questions-io.ts      import/export van vragen
├── resume.ts            antwoorden → JSON Resume
├── session.ts           façade: loadState + re-exports
├── storage.ts           atomaire lees/schrijf en unieke paden
├── ui.ts                UI-bestanden inlezen en samenvoegen
├── ui-constants.ts      /constants.js genereren uit src/constants/
├── validate.ts          validatie van vragen en concept
├── selftest.ts          smoke-test door de webview
├── constants/           waarden die je vergelijkt (één bron)
├── types/               alle losse type-definities per domein
├── store/               opslag per domein: concept, photos, questions
├── transport/           bridge en encoding voor beide transports
├── pdf.ts               PDF-ingang
├── pdf/                 één bestand per tekenelement
└── ui/
    ├── index.html, beheer.html, styles.css
    ├── favicon.svg      vectorbron van het logo en favicon
    ├── helpers.js       pure hulpjes
    ├── dom.js           DOM-helpers, waaronder h()
    ├── predicates.js    DOM-predicaten
    ├── question-type.js predicaten voor de webview
    ├── transport.js     bindings of REST, afhankelijk van omgeving
    ├── fields/          één bestand per veldsoort
    ├── app/             één bestand per scherm
    ├── editor.js        vrageditor-onderdelen
    └── beheer.js        beheerscherm
scripts/                 dev-desktop, desktop-launch, desktop-doctor/check,
                         desktop-diagnostics.ts + desktop-inspect.swift,
                         voorbeeld-PDF's en tabvolgorde-check
tests/                   deno test, scanner en webview-hulpmiddelen
docs/                    planning, architectuur, datamodel, design, conventies
```

## 6. Conventies en bewaking

Drie regels worden automatisch gecontroleerd door `tests/conventions_test.ts`
met de scanner in `tests/source-scan.ts`:

- losse `type`/`interface`-definities horen in `src/types/`;
- strings die je vergelijkt horen in `src/constants/`, en classificaties gebruik
  je via predicaten (`isGroup`, `isPresent`, `isYes`, `isDoneScreen`, `isPng`,
  …);
- geen commentaar in `src/`, `scripts/` en `main.ts`.

Daarnaast controleert de scanner kale leeg-checks (`.length === 0`,
`.filter(Boolean)`), houdt hij een korte lijst met toegestane taalfeit-literalen
bij (`isWindows`, `isMacOs` in `src/platform.ts`), en vergelijkt hij de
geserveerde `/constants.js` en de vraagtype-predicaten aan beide kanten.
Overtredingen falen met bestand, regelnummer en regel. De volledige regels staan
in [conventies.md](conventies.md) en kort in `AGENTS.md`.

## 7. Verificatie

De taken en de werkwijze staan in `README.md`. De grens van de automatisering:
de tests dekken de pure logica (mapping, validatie, opslag, transport,
PDF-layout) en de conventies; de visuele kwaliteit van de PDF en echte
toetsaanslagen worden handmatig beoordeeld. De smoke-test via `CV_SELFTEST=1`
werkt nog niet in de gecompileerde `deno desktop`-runtime, omdat die de
dynamische import van `src/selftest.ts` niet kan parsen.

### Desktopidentiteit

`desktop:doctor` leest configuratie en aanwezige bundels, en laat
`desktop-inspect.swift` de geregistreerde projectinstanties onderzoeken via
Foundation/AppKit. Een generieke laufey-host kan ook via zijn werkmap aan het
project worden gekoppeld (`lsof`); WebKit-hulpprocessen zijn geen app-bundels en
worden uitgesloten. De native uitvoer is JSON; `desktop-diagnostics.ts`
valideert de structuur en vergelijkt de waarden met de centrale identiteit.
Zowel het **geregistreerde** bundelpad als het fysieke pad blijven bewaard.
Alleen de symlink oplossen zou de oorspronkelijke regressie verbergen. Fysieke
paden worden met POSIX `realpath` bepaald: Foundation kan `/private/var` anders
normaliseren dan de executable die via `pwd -P` start.

`desktop:check` gebruikt `prepareLaufeyDevDir(root, cachedSource)` en dezelfde
opstartargumenten als dev. De taak kopieert gecachete
npm-/remote-/runtimebestanden naar een tijdelijke Deno-cache, gebruikt een eigen
backend/output/data-/exportmap en start de echte `main.ts` met HMR. Dit voorkomt
ook dat Deno's HMR-output de bestaande projectcache overschrijft; alleen
`--output` is daarvoor onvoldoende. Swift controleert de namen en paden; de
windowserver levert het aantal echte vensters per PID. De taak wacht begrensd op
een testinstantie met een venster. `CV_SELFTEST` staat uit. In `finally` worden
alleen het eigen Deno-proces en apps onder de unieke tijdelijke
executablelocatie beëindigd. De opruiming leest PID/executablepaden via `ps`,
zodat ook een testproces dat nog niet bij AppKit is geregistreerd wordt herkend;
naamgelijkheid alleen is geen reden om te stoppen. Na bevestigde afsluiting
wordt de tijdelijke map verwijderd; bij een opruimfout blijft die behouden en
faalt de taak. SIGINT/SIGTERM leiden ook door deze opruiming.

De referentieversie staat in `TESTED_DENO_VERSION`; een andere versie waarschuwt
maar wordt niet automatisch geblokkeerd. Het gekozen backendbronpad wordt
getoond, inclusief backendversie; dit is geen aanname dat die backend altijd bij
een bepaalde Deno-versie hoort. Ontbrekende cache of Swift-toolchain geeft een
actiegerichte fout, geen verborgen productiebuild. De native taken vereisen
macOS; buiten macOS wordt geen native succes gesuggereerd. `verify` houdt zijn
bestaande rechten en start geen GUI.

`tests/desktop-diagnostics_test.ts` dekt onvolledige rapporten,
configuratiedrift, geen/meerdere instanties en foutpositieve procesmetadata. De
aparte `desktop:check --negative-alias` start een tijdelijke variant zonder
fysieke padresolutie en hoort te falen. Geen enkele automatische stap beoordeelt
de zichtbare Cmd+Tab-naam, Dock-iconen of het applicatiemenu; de handmatige
acceptatie staat in `Planning CV-maker.md`.

## 8. Verder lezen

| Document                                                                               | Inhoud                                                         |
| -------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| [Technisch Architectuurdocument](Technisch%20Architectuurdocument%20CV-maker%20PoC.md) | Ontwerpkeuzes en scope van de pilot                            |
| [Datamodel](Datamodel%20CV-maker.md)                                                   | Vragenbestand, concept, `qid`-regels, mapping naar JSON Resume |
| [design.md](design.md)                                                                 | Ontwerp en styling                                             |
| [conventies.md](conventies.md)                                                         | Codeconventies en handhaving                                   |
| `README.md`                                                                            | Snel starten, taken, status                                    |
| `schema.json`                                                                          | JSON Resume-schema                                             |
