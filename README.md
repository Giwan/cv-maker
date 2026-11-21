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
│   ├── guards.ts            # gedeelde type- en leegtechecks
│   ├── naming.ts            # veilige bestandsnamen en tijdstempels
│   ├── paths.ts             # app-datamap en exportmap per OS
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
│   ├── questions.ts         # de standaardset (7 stappen)
│   ├── questions-io.ts      # vragen importeren en exporteren
│   ├── resume.ts            # antwoorden → JSON Resume
│   ├── selftest.ts          # smoke-test door de webview (CI)
│   ├── session.ts           # facade: loadState + re-exports
│   ├── storage.ts           # atomaire schrijf/lees van JSON
│   ├── ui.ts                # UI-bestanden inlezen
│   ├── validate.ts          # validatie van vragenbestand en concept
│   ├── version.ts           # app-versie en -naam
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
│       ├── app.js           # wizard-schermen en status
│       ├── fields.js        # invoervelden van de wizard
│       ├── helpers.js       # pure hulpjes (leegte, slug)
│       ├── beheer.js        # editor-scherm
│       ├── editor.js        # vraageditor-onderdelen
│       ├── dom.js           # gedeelde DOM-helpers
│       ├── transport.js     # bindings of REST, afhankelijk van omgeving
│       └── styles.css       # Material 3-achtige styling
├── scripts/
│   ├── render-sample.ts     # voorbeeld-PDF met dummytekst
│   ├── render-photo-sample.ts # voorbeeld-PDF met een foto
│   └── sample-resume.ts     # de dummytekst
├── tests/                   # deno test: mapper, validator, opslag, transport
└── docs/                    # planning, architectuur, datamodel, design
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

- **Kleine functies met duidelijke namen.** Elke functie doet één ding; de
  bovenliggende functie leest als een verhaal.
- **Types in `src/types/`.** Losse `type`- en `interface`-definities staan nooit
  inline in een `.ts`-bestand; ze staan per domein in een eigen bestand.
- **Eén verantwoordelijkheid per bestand.** Opslag, export, encodering en
  schermlogica staan in aparte bestanden met een naam die zegt wat erin zit.
- **Pure hulpjes eerst.** Bestaat er al een helper (leegte, slug, pad), gebruik
  die dan in plaats van nieuwe inline-logica.
- **UI in vier lagen.** `helpers.js` (puur), `fields.js` (invoervelden),
  `app.js` (wizard) en `editor.js` + `beheer.js` (vragenbeheer).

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
| `deno task sample`    | Voorbeeld-PDF met dummytekst                  |

## Verificatie

```sh
deno task check && deno task lint && deno fmt --check && deno task test
```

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
| `schema.json`                                         | JSON Resume-schema           |

## Wijzigingen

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
