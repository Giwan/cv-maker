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

Twee valkuilen in Deno 2.9:

- **`deno desktop main.ts` compileert alleen** en opent géén venster. Het
  venster start je daarna met `open "dist/CV-maker.app"` (macOS) of door de
  binary in `dist/` te starten (Windows).
- De app heeft `--allow-read --allow-write --allow-env` nodig. Die staan in de
  taken in `deno.json`; bij een eigen build moet je ze meegeven.

Voor ontwikkeling in de browser (zonder desktop-venster, transport via
`POST /api` in plaats van bindings):

```sh
deno task dev:web    # → http://127.0.0.1:8000
```

## Projectstructuur

```
simplecv/
├── main.ts                  # entrypoint: Deno.serve, venster, menu, router
├── deno.json                # taken, app-metadata, permissies, imports
├── schema.json              # JSON Resume-schema (het cv-datamodel)
├── src/
│   ├── bindings.ts          # één contract voor beide transports (bindings + REST)
│   ├── desktop.ts           # accessor voor Deno.BrowserWindow
│   ├── exporter.ts          # PDF renderen en exporteren
│   ├── env.ts               # omgevingsvariabelen lezen
│   ├── guards.ts            # gedeelde type- en leegtechecks
│   ├── media.ts             # MIME-type en extensie van een foto
│   ├── naming.ts            # veilige bestandsnamen en tijdstempels
│   ├── paths.ts             # app-datamap en exportmap per OS
│   ├── platform.ts          # OS-detectie op één plek
│   ├── pdf.ts               # PDF-sjabloon: alleen de ingang (pdf-lib)
│   ├── pdf/                 # opbouw van het PDF-sjabloon
│   │   ├── layout.ts        # maten: band, zijbalk, kolommen, foto
│   │   ├── theme.ts         # kleuren en papierformaat
│   │   ├── text.ts          # tekst, datums, afbreken, rechts uitlijnen
│   │   ├── section.ts       # sectiekoppen, bullets, regelkoppen
│   │   ├── header.ts        # zijbalk, band, foto, naam en titel
│   │   ├── fonts.ts         # Helvetica en de klantfoto insluiten
│   │   ├── photo.ts         # ronde foto met witte ring
│   │   ├── leftColumn.ts    # contact, vaardigheden, talen, certificaten
│   │   ├── rightColumn.ts   # profiel, werkervaring, opleiding
│   │   └── pagination.ts    # nieuwe pagina als de cursor onderaan komt
│   ├── question-type.ts     # predicaten: isGroup, isPicklist, …
│   ├── questions.ts         # de standaardset (7 stappen)
│   ├── questions-io.ts      # vragen importeren en exporteren
│   ├── resume.ts            # antwoorden → JSON Resume
│   ├── selftest.ts          # smoke-test door de webview (CI)
│   ├── session.ts           # facade: loadState + re-exports
│   ├── storage.ts           # atomaire schrijf/lees van JSON
│   ├── ui.ts                # UI-bestanden inlezen
│   ├── ui-constants.ts      # /constants.js genereren uit src/constants/
│   ├── validate.ts          # validatie van vragenbestand en concept
│   ├── version.ts           # app-versie en -naam
│   ├── constants/           # strings die je vergelijkt (één bron van waarheid)
│   │   ├── answers.ts       # Ja, Nee, heden
│   │   ├── bindings.ts      # namen van de bindings
│   │   ├── environment.ts   # omgevingsvariabelen, /api, POST
│   │   ├── media.ts         # image/jpeg, image/png, 5 MB
│   │   ├── menu.ts          # paginapaden en menu-id's
│   │   ├── pdf.ts           # full en slim
│   │   ├── qids.ts          # qid's die de code zelf gebruikt
│   │   ├── questions.ts     # vraagtypes en transforms
│   │   ├── schema.ts        # SCHEMA_VERSION
│   │   ├── screens.ts       # loading, wizard, resume, done, shutdown
│   │   ├── transport.ts     # BYTES_KEY (__bytes)
│   │   └── ui.ts            # PREVIEW_TITLE, TOAST_KIND
│   ├── types/               # alle losse type-definities
│   │   ├── api.ts
│   │   ├── bindings.ts
│   │   ├── desktop.ts
│   │   ├── pdf.ts
│   │   ├── questions.ts
│   │   ├── resume.ts
│   │   ├── selftest.ts
│   │   ├── session.ts
│   │   ├── transport.ts
│   │   └── validation.ts
│   ├── store/               # opslag per domein
│   │   ├── concept.ts
│   │   ├── photos.ts
│   │   └── questions.ts
│   ├── transport/           # encodering over de lijn
│   │   ├── bridge.ts        # bridge-adapter (decode in, encode uit)
│   │   └── encoding.ts      # __bytes-vorm voor Uint8Array
│   └── ui/
│       ├── index.html       # wizard
│       ├── beheer.html      # vragenbeheer
│       ├── question-type.js # dezelfde predicaten, voor de webview
│       ├── predicates.js    # DOM-predicaten via cvPredicates
│       ├── app/             # wizard, één bestand per scherm
│       │   ├── core.js      # status, opslaan, foto's en render-dispatch
│       │   ├── boot.js      # opstarten en het venster afvangen
│       │   ├── resume.js    # concept hervatten
│       │   ├── wizard.js    # staprail, kaarten en navigatie
│       │   ├── preview.js   # PDF maken, tonen en opslaan
│       │   ├── done.js      # eindscherm
│       │   └── shutdown.js  # afsluitscherm
│       ├── fields/          # invoervelden, één bestand per veldsoort
│       │   ├── core.js      # context, kaartschil en dispatch
│       │   ├── text.js      # tekst en textarea
│       │   ├── year.js      # jaartal met cijfermasker
│       │   ├── date.js      # datum
│       │   ├── radio.js     # radiogroep
│       │   ├── select.js    # keuzelijst
│       │   ├── picklist.js  # meerkeuze
│       │   ├── period.js    # periode (van/tot/heden)
│       │   ├── photo.js     # foto
│       │   ├── rating.js    # niveau
│       │   └── group.js     # herhaalbaar blok
│       ├── helpers.js       # pure hulpjes (leegte, slug)
│       ├── beheer.js        # editor-scherm
│       ├── editor.js        # vraageditor-onderdelen
│       ├── dom.js           # gedeelde DOM-helpers
│       ├── transport.js     # bindings of REST, afhankelijk van omgeving
│       └── styles.css       # Material 3-achtige styling
├── scripts/
│   ├── render-sample.ts     # voorbeeld-PDF met dummytekst
│   ├── render-photo-sample.ts # voorbeeld-PDF met een foto
│   ├── tabcheck.ts          # structurele tabvolgorde-check (webview-a11y)
│   └── sample-resume.ts     # de dummytekst
├── tests/                   # deno test: mapper, validator, opslag, transport
│   ├── conventions_test.ts  # bewaakt de codeconventies
│   ├── tabindex_test.ts     # bewaakt tabindex op webkit-overgeslagen elementen
│   └── source-scan.ts       # scanner achter de conventiecheck
└── docs/                    # planning, architectuur, datamodel, design, conventies
```

## Architectuur

Eén codebase, twee transports. De webview roept backend-functies aan via
`win.bind()` (in-process, geen HTTP); in de browser-dev-modus gaan dezelfde
aanroepen via `POST /api`. `src/bindings.ts` definieert het contract één keer,
`main.ts` registreert het op beide manieren.

```
webview ──win.bind()──▶ handlers (src/bindings.ts) ──▶ store/ ──▶ schijf
   ▲                                                        │
   └──────────────────── resultaat ─────────────────────────┘

browser-dev: webview ──POST /api──▶ zelfde handlers
```

`Deno.serve()` dient alleen de UI-bestanden en (in dev-modus) het API-endpoint.

### Binaire gegevens over de lijn

De webview-bridge vervoert JSON en kan dus geen `Uint8Array` doorgeven. Beide
transports verpakken binaire data daarom als `{ __bytes: base64 }`:

- de webview encodeert argumenten vóór de aanroep en decodeert het resultaat
  (`src/ui/transport.js`);
- de Deno-kant decodeert argumenten en encodeert het resultaat
  (`src/transport/bridge.ts`).

Zo werkt een foto opslaan en laden identiek in de desktop-app en in de browser.

### Codeconventies

De volledige regels staan in `docs/conventies.md`. In het kort:

- **Kleine functies met duidelijke namen.** Elke functie doet één ding; de
  bovenliggende functie leest als een verhaal.
- **Eén verantwoordelijkheid per bestand.** Opslag, export, encodering en
  schermlogica staan in aparte bestanden met een naam die zegt wat erin zit.
- **Types in `src/types/`.** Losse `type`- en `interface`-definities staan nooit
  inline in een `.ts`-bestand; ze staan per domein in een eigen bestand.
- **Strings in `src/constants/`.** Elke string die je vergelijkt is een
  constante: vraagtypes, schermnamen, `Ja`/`Nee`, MIME-types, env-namen. De
  webview krijgt ze geserveerd uit dezelfde bron (`src/ui-constants.ts`).
- **Classificaties via predicaten.** Schrijf `isPicklist(question.type)`, niet
  `question.type === QUESTION_TYPE.picklist`; ook als het maar één keer
  voorkomt. Hetzelfde voor `isPresent`, `isYes`, `isFullHeader`, `isDoneScreen`,
  `isPng`. Vraagtypes staan in `src/question-type.ts` en
  `src/ui/question-type.js`.
- **Pure hulpjes eerst.** Bestaat er al een helper (leegte, pad, MIME), gebruik
  die dan in plaats van nieuwe inline-logica.
- **UI in vier lagen.** `helpers.js` (puur), `fields/` (invoervelden, één
  bestand per veldsoort), `app/` (wizard, één bestand per scherm) en
  `editor.js` + `beheer.js` (vragenbeheer). De server voegt `fields/` samen tot
  `/fields.js` en `app/` tot `/app.js`.

Drie regels worden automatisch gecontroleerd door `tests/conventions_test.ts`:
typen buiten `src/types/`, losse stringvergelijkingen en commentaar in de
broncode. Een overtreding laat de test falen met bestand, regelnummer en de
regel zelf. `deno task verify` draait alles in één keer.

### Handlers

| Functie           | Doet                                                |
| ----------------- | --------------------------------------------------- |
| `loadState`       | Vragen + concept + laatste stap laden bij opstarten |
| `saveConcept`     | Concept atomair opslaan (debounced autosave)        |
| `clearConcept`    | Concept en foto's wissen                            |
| `renderPdf`       | PDF genereren voor de preview (bytes)               |
| `exportSession`   | PDF naar de exportmap schrijven                     |
| `finishSession`   | PDF schrijven en het concept wissen                 |
| `savePhoto`       | Foto naar de app-datamap kopiëren                   |
| `loadPhoto`       | Foto-bytes voor de preview                          |
| `deletePhoto`     | Foto verwijderen                                    |
| `saveQuestions`   | Vragenbestand opslaan (vragenbeheer)                |
| `exportQuestions` | Vragenbestand naar de exportmap schrijven           |
| `importQuestions` | Vragenbestand importeren met `qid`-hergebruik       |

### Routes (browser-dev)

| Methode | Route     | Doel                          |
| ------- | --------- | ----------------------------- |
| GET     | `/`       | Wizard                        |
| GET     | `/beheer` | Vragenbeheer                  |
| POST    | `/api`    | Alle handlers (dev-transport) |

## Waar staat de data

| Wat           | Waar                                                                                            |
| ------------- | ----------------------------------------------------------------------------------------------- |
| Concept       | app-datamap: `~/Library/Application Support/CV-maker/` (macOS), `%APPDATA%\CV-maker\` (Windows) |
| Foto's        | app-datamap (bij kiezen gekopieerd; verwijderd bij afronden/wissen)                             |
| Vragenbestand | app-datamap (`cv-vragen.json`); de standaardset is ingebakken                                   |
| PDF-export    | `~/Documents/CV-exports/` (macOS), `Documents\CV-exports\` (Windows)                            |
| Vragen-export | `CV-exports/vragen-<datum>.json`                                                                |

Schrijven is atomair (tijdelijk bestand + rename), zodat een crash geen half
concept achterlaat. `CV_MAKER_DATA_DIR` en `CV_MAKER_EXPORT_DIR` overschrijven
de paden; dat is voor tests en `dev:web`, niet voor de app.

## Vragen en antwoorden

De standaardset heeft zeven stappen: **Contactgegevens**, **Profiel**,
**Werkervaring**, **Opleiding**, **Vaardigheden en talen**, **Certificaten** en
**Afronden**. Elke vraag heeft een stabiele `qid`; groepen (werkervaring,
opleiding, talen, certificaten) zijn herhaalbaar.

Bij een gewijzigd vragenbestand blijven antwoorden op bestaande `qid`'s bewaard;
antwoorden op verwijderde vragen worden niet gewist, nieuwe vragen beginnen
leeg.

Vraagtypen: `text`, `textarea`, `radio`, `select`, `year`, `picklist`, `period`,
`photo`, `rating` en `group`. Vaardigheden zijn een vrij tekstveld (één
vaardigheid per regel, geen keuzelijst); alleen talen krijgen een rating met
niveau-bolletjes. De opleiding vraagt alleen instelling, opleiding, diploma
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

Een voorbeeld-PDF met dummytekst maken:

```sh
deno task sample     # → sample.pdf in de projectmap
```

## Taken

| Taak                  | Doet                                          |
| --------------------- | --------------------------------------------- |
| `deno task dev`       | Desktop-app met HMR                           |
| `deno task dev:web`   | Browser-dev-modus                             |
| `deno task build`     | Desktop-build voor de huidige platform        |
| `deno task build:all` | Cross-compile naar alle targets               |
| `deno task test`      | `deno test` (mapper, validator, opslag, qid)  |
| `deno task check`     | `deno check` op `main.ts`, UI, scripts, tests |
| `deno task lint`      | `deno lint`                                   |
| `deno task fmt`       | `deno fmt`                                    |
| `deno task verify`    | fmt-check + lint + check + test in één keer   |
| `deno task sample`    | Voorbeeld-PDF met dummytekst                  |
| `deno task tabcheck`  | Tabvolgorde-check: start eigen server,        |
|                       | controleert tabindex op elke stap + beheer    |

## Verificatie

```sh
deno task verify
```

Dat is `deno fmt --check`, `deno lint`, `deno task check` en `deno task test`
achter elkaar. De conventiecheck (typen op de juiste plek, strings in
constanten) zit in de testtaak.

De smoke-test door de echte webview (CI):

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

Het output-pad staat in `deno.json` (`desktop.output`). Een `.dmg` moet op macOS
gebouwd worden (`hdiutil`); een unsigned gedownloade macOS-app wordt door
Gatekeeper geblokkeerd — zip plus instructie, of notarisatie regelen.

## Openstaande punten

- **Acceptatie op echte machines.** De Windows- en macOS-builds zijn nog niet op
  beide OS'en gedraaid; dat vraagt testmachines per platform.
- **Preview-rendering.** Geverifieerd in de macOS-webview: een blob-URL in een
  `<iframe>` toont de PDF. Op Windows nog niet getest; de terugvaloptie is
  `pdfjs-dist` (canvas).
- **Toegankelijkheid.** Of de webview de OS-tekstschaling volgt, moet per OS
  getest worden; anders is een in-app tekstgrootteregeling nodig.
- **V2.** Netwerk-update van vragen, 24-uurs privacy-timer, DOCX-export,
  versleuteling van het concept.

## Documentatie

| Document                                              | Inhoud                       |
| ----------------------------------------------------- | ---------------------------- |
| `docs/Planning CV-maker PoC met Prompts.md`           | planning en prompts per stap |
| `docs/Technisch Architectuurdocument CV-maker PoC.md` | architectuur en keuzes       |
| `docs/Datamodel CV-maker.md`                          | bestanden, `qid`'s, mapping  |
| `docs/design.md`                                      | ontwerp en styling           |
| `docs/conventies.md`                                  | codeconventies en handhaving |
| `schema.json`                                         | JSON Resume-schema           |

## Wijzigingen

### Bevestiging bij afronden

- De knop "Afronden en gegevens wissen" opent eerst een dialoog met de
  waarschuwing dat de gegevens worden gewist en alleen de PDF overblijft. Bij
  "Annuleren" of Escape gebeurt niets;"Ja, afronden" roept `finishSession` aan.
- De dialoog is een herbruikbare `confirmDialog` in `src/ui/dom.js`.

### Toegankelijkheid (WCAG 2.x)

- Elk invoerveld heeft nu een programmeerbare naam: kaarttitels krijgen een `id`
  (`titel-<qid>`) en tekst-, datum-, select- en jaartalvelden verwijzen daarnaar
  met `aria-labelledby`. Voorheen stonden de velden in een leeg `<label>` en las
  een schermlezer alleen "invoerveld" voor.
- Focusbeheer per scherm: na elke render landt de focus op de schermtitel (`h1`
  met `tabindex="-1"`), niet langer op de knop "Volgende". Bij groepen komt de
  focus na "Toevoegen" in het eerste veld van het nieuwe item en na
  "Verwijderen" terug op de toevoegknop; bij foto en keuzelijst gelijksoortige
  focusreturnen.
- De verborgen bestandsinvoer (foto, import in `/beheer`) staat niet meer in de
  tabvolgorde én is verborgen voor hulptechnologie; een echte `<button>` opent
  de kiezer met `input.click()`.
- De staprail is nu `nav > ol > li > button` met `aria-current="step"` en het
  stapnummer als `aria-hidden`. De voortgangsbalk heeft `aria-valuetext` ("Stap
  x van y").
- `#app` is een `<main>`; groepen (periode, keuzelijst, rating, foto en geneste
  groepen) zijn `role="group"`/`radiogroup` met een benoemde titel.
- De mobiele wizard-navigatie gebruikt `column` in plaats van `column-reverse`,
  zodat de visuele volgorde gelijk is aan de tabvolgorde.
- Randen van invoervelden, rating-pills en rail-stappen gebruiken `--outline` in
  plaats van `--outline-variant` (ca. 4,5:1 i.p.v. 1,6:1), zodat
  bedieningselementen aan WCAG 1.4.11 voldoen.
- Focusstijlen voor alle bedieningselementen, inclusief `summary`, links,
  selecties en optierijen (`:has(input:focus-visible)`).
- Foutmeldingen: fouttoastjes zijn `role="alert"` (assertief), foutkaarten idem,
  laadschermen `role="status"`. Elk scherm zet `document.title`.
- De "Verwijderen"-knoppen van groepitems hebben een beschrijvend `aria-label`
  ("Werkervaring 2 verwijderen"). De verwijderknop in een `<summary>` togglet de
  `<details>` niet meer mee.
- Het eigen-antwoordveld van de keuzelijst accepteert Enter via een `<form>` en
  zet daarna de focus op de nieuwe optie.
- De macOS-webview (WKWebView) slaat zonder de systeeminstelling
  "Toetsenbordnavigatie" alles over behalve tekstvelden en lijsten: Tab bereikte
  knoppen, keuzerondjes, aankruisvakjes en `summary` niet. `h()` in
  `src/ui/dom.js` geeft die elementen nu standaard `tabindex="0"` — expliciete
  tabindex neemt WebKit áltijd in de tabvolgorde op, ongeacht de OS-instelling —
  tenzij de aanroeper zelf een `tabindex` meegeeft.
- Bug hersteld: `YEAR_PATTERN` stond niet in `cvHelpers`, waardoor
  `isYearFilled` crashte op jaartalvelden; helpers exporteert hem nu.

### Commentaar weg, herhaling minder

- Alle commentaar uit `src/`, `scripts/`, `tests/` en `main.ts` verwijderd;
  `tests/conventions_test.ts` scant er nu op. Een functie met een duidelijke
  naam vervangt de uitleg.
- Gedeelde knopbouwers in `src/ui/dom.js`: `button` en `iconButton`. De wizard,
  de schermen, de velden en de vragenbeheerder gebruiken ze.
- Gedeelde schermhelpers in `src/ui/app/core.js`: `cardHead`, `narrowPage`,
  `stackedActions`, `startFresh`.
- `src/ui/helpers.js` heeft `emptyQuestion`; beheer en editor gebruiken
  hetzelfde lege vraagobject.
- `src/validate.ts` bundelt de vraagvelden in een `QuestionContext` en deelt
  `validateSchemaVersion` tussen de twee validators.
- `src/resume.ts` gebruikt `Mapper`-typen in plaats van herhaalde
  functiehandtekeningen.

### App opgesplitst per scherm

- `src/ui/app.js` (768 regels) is opgesplitst in `src/ui/app/`: `core.js`
  (gedeelde status, opslaan, foto's, render-dispatch), `wizard.js`,
  `preview.js`, `resume.js`, `done.js`, `shutdown.js` en `boot.js`. De server
  voegt ze samen tot één `/app.js`, net als bij `fields/`.
- De volgorde ligt vast: `core.js` vooraan, `boot.js` achteraan, de rest
  alfabetisch. Zo bestaan de gedeelde context en alle schermen voordat de app
  start.
- Nieuwe test: de geserveerde `/app.js` moet alle schermen registreren.
- Schermen gebruiken `screens.goToStep` in plaats van een lokale verwijzing.

### Verfijning na feedback

- Landcode uit de standaardset; opleiding teruggebracht tot instelling,
  opleiding, diploma (ja/nee) en afstudeerjaar.
- Afstudeerjaar is een tekstveld met cijfermasker (vier cijfers) in plaats van
  een nummerveld met spinners.
- Vaardigheden zijn vrije tekst (één per regel), geen keuzelijst.
- Strakker raster: kaarten in twee kolommen, geen kaarten in kaarten, ruimere
  spatie; PDF-sectiekoppen zonder bullets.
- Stapnavigatie: op desktop een **staprail links** (sticky, alle stappen
  zichtbaar), op een smal venster een horizontale rij. Elke stap is direct
  aanklikbaar, ook vanaf de preview, zodat de klant niet via "Vorige" terug
  hoeft te klikken.
- Uitlijning: foto- en ratingkaarten zijn half (geen lege rastercellen meer);
  certificaten staan in drie kolommen; het label "Stappen" boven de rail is
  verwijderd.
- Datumvelden: werkperiodes gebruiken native datumpickers; het certificaatjaar
  gebruikt hetzelfde cijfermasker als het afstudeerjaar (een native datumpicker
  laat een jaar niet los intypen).
- Het design-document heet nu `docs/design.md`.
- Werkperiodes gebruiken echte datumpickers.
- Rijbewijs: de contactstap vraagt of de klant er een heeft en, zo ja, welke
  categorie en uit welk land (vrije tekst, geen keuzelijst, zodat een
  buitenlands rijbewijs ook past). Het PDF-contactblok toont de regel
  "Rijbewijs: …".
- De foto in de PDF-kopband is nu rond uitgesneden met een witte ring, zoals in
  het voorbeeld. `src/pdf/photo.ts` zet daarvoor een cirkelvormig clip-pad;
  `tests/photo_test.ts` controleert dat.
- De linkerkolom heeft de grijze achtergrond uit het voorbeeld en loopt van de
  linkerpaginarand tot de band. Ze is 184 pt breed (31% van de pagina) in plaats
  van 190 pt tekst met een marge van 40 pt; de rechterkolom schuift daardoor
  naar links. De naam en de functietitel staan links uitgelijnd op de rand van
  de rechterkolom, niet meer gecentreerd in de band.
- Het PDF-sjabloon is gesplitst in `src/pdf/`: één bestand per
  verantwoordelijkheid (`layout`, `theme`, `text`, `section`, `header`, `photo`,
  `leftColumn`, `rightColumn`, `pagination`). `src/pdf.ts` is alleen nog de
  ingang. `tests/layout_test.ts` bewaakt de kolombreedtes, de grijze zijbalk en
  de uitlijning van de naam.
- Beide schermen hebben een favicon (`src/ui/favicon.svg`), zodat de browser
  geen 404 meer meldt bij het laden.

### Huishouding — codeconventies vastgelegd

- Alle strings die de app vergelijkt staan nu in `src/constants/` (vraagtypes,
  schermnamen, `Ja`/`Nee`, `heden`, MIME-types, omgevingsvariabelen, `full`/
  `slim`, de bindingnaam `closeApp` en de qid's `basics.name`/`basics.photo`).
  De webview krijgt ze geserveerd uit dezelfde bron (`src/ui-constants.ts`).
- Nieuwe helpers met één verantwoordelijkheid: `src/platform.ts` (OS-detectie),
  `src/media.ts` (MIME-type en extensie van een foto) en `src/env.ts`
  (omgevingsvariabelen lezen). `src/paths.ts`, `src/resume.ts`,
  `src/store/photos.ts` en `main.ts` gebruiken ze in plaats van eigen
  inline-logica.
- Een uitzondering op de stringregel is geen commentaartje maar een benoemde
  helperfunctie die de rest hergebruikt: `isWindows()` en `isMacOs()` staan als
  enige op de lijst in `tests/source-scan.ts`.
- Elke typevergelijking is een benoemd predicaat (`isGroup(question.type)`), ook
  als hij maar één keer voorkomt. `src/question-type.ts` en
  `src/ui/question-type.js` hebben dezelfde set; een test bewaakt dat.
- De regels staan in `docs/conventies.md` en kort in `AGENTS.md`.
  `tests/conventions_test.ts` controleert automatisch dat typen in `src/types/`
  staan en dat er geen losse stringvergelijkingen in de broncode zitten; de
  webview-constanten moeten gelijk blijven aan `src/constants/`.
- Nieuwe taak `deno task verify`: fmt-controle, lint, typecheck en tests in één
  keer.

### Mijlpaal 4 — vragenbeheer

- `/beheer` met CRUD op stappen en vragen, import/export van het vragenbestand.
- `qid`-hergebruik bij import: antwoorden blijven gekoppeld.

### Mijlpaal 3 — PDF

- `src/pdf.ts`: sjabloon volgens de JPG, met foto, twee kolommen en
  talen-bolletjes.
- Echte PDF-preview in de wizard, export naar de exportmap, nooit overschrijven.

### Mijlpaal 2 — wizard

- Zeven stappen met kaarten in een raster, debounced autosave, hervatten bij
  opstarten.
- Afsluitscherm met wissen/bewaren; native `confirm()` als fallback.
- Atomaire opslag, foto's in de app-datamap.

### Mijlpaal 1 — basis

- `main.ts` met formulier en `POST /api/check`.
- Toolchain geverifieerd op macOS (arm64) met Deno 2.9.8.
