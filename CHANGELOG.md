# Wijzigingen

## Cutover: de Preact-wizard is de productiewizard

- De wizard op `/` is de Preact/TSX/Vite-compositie die eerst achter de
  proberoute liep: boot, startscherm met pdf-import en hervatten, alle zeven
  standaardstappen, preview, gescheiden exporteren en afronden, het
  afsluitscherm en de lifecycle-flush. De bundel heet `index.html` met gehashte,
  immutable assets onder `/assets/`.
- Het probescaffolding is afgeschaft: `CV_UI_PROBE`, de route `/probe/` met
  redirect, het menu-item **Profielprobe**, de `#probe-root` en het
  revisie/presence-diagnosepaneel bestaan niet meer; `/probe/` en `/app.js`
  geven 404.
- De legacy wizardrenderer is verwijderd: `src/ui/index.html`, `src/ui/app/` en
  `src/ui/fields/`, plus de gegenereerde routes `/app.js` en `/fields.js`.
  Pariteit was per batch bewezen in de `ui-preact`-testen; de
  implementatiegebonden karakteriseringstesten zijn vervangen en hun
  pensionering staat per bestand in `docs/ui-migration.md` §17.2.
- De vrageneditor op `/beheer` blijft ongewijzigd legacy draaien met zijn eigen
  scripts (`dom.js`, `helpers.js`, `transport.js`, `predicates.js`,
  `question-type.js`, `editor.js`, `beheer.js` en het gegenereerde
  `/constants.js`); menu- en linknavigatie tussen wizard en editor werkt als
  tevoren.
- `deno task probe:packaged` heet nu `deno task wizard:packaged` en bewijst de
  productieroute in de verpakte macOS-app: echte WKWebView, typen in de wizard
  via echte `InputEvent`s en autosave door de desktopbindings tot in het
  geïsoleerde `.concept.json`. `dev` en `dev:web` bouwen de wizardbundel eerst.
- De implementatiegebonden wizardhelft van `deno task tabcheck` is vervallen; de
  editorhelft blijft bestaan. De tabindex-garanties van de wizard liggen vast in
  de componenttesten.

## Isolated Preact/Vite probe

- Added a strictly scoped D3 toolchain probe for the Profile step:
  `basics.summary` is a controlled Preact textarea driven directly by
  `src/application/session-controller.ts`, without legacy `ctx` or globals.
- Added the isolated npm toolchain in `web-probe/`: exact Preact `10.29.8` and
  Vite `8.4.0` pins, npm-owned `package-lock.json`, and a static build into
  ignored `dist/web-probe/`.
- `deno task check` now typechecks real TSX, while the conventions scanner
  covers TSX and the Vite probe config. New probe tests cover controller state,
  exact pins, lockfile ownership and ignored outputs.
- Added the opt-in development route `/probe/` and menu item **Profielprobe**,
  both active only with `CV_UI_PROBE=1`; without that variable the probe route
  is absent and existing wizard behaviour is unchanged.
- Browser and WKWebView probe evidence, remaining manual checks and packaging
  requirements are documented in `docs/preact-probe.md`.

## Bewerkbare pdf-cv's

- Elke gegenereerde pdf — preview én export — bevat de conceptgegevens als
  ingebedde bijlage (`cv-data.json`) en de foto als aparte bijlage
  (`cv-foto.jpg/png`) met ruwe bytes.
- Het nieuwe startscherm vervangt het oude hervat-scherm: de klant kiest bij
  elke start tussen een nieuwe cv, een eerder geëxporteerde pdf openen en een
  lokaal concept hervatten of wissen.
- **Bestaande cv openen** leest de bijlagen uit de pdf via de nieuwe binding
  `importCv`: antwoorden en foto worden hersteld en de wizard opent op de laatst
  bezochte stap. Ongeldige of vreemde pdf's geven Nederlandse foutmeldingen; te
  grote bestanden worden geweigerd.

## Desktopidentiteit en diagnose

- `desktop:doctor` toont configuratie, bundel-, executable- en procesidentiteit,
  inclusief het geregistreerde en fysieke bundelpad en de macOS-weergavenaam.
  Ontbrekende actieve apps worden niet als succesvolle runtimecontrole gemeld.
- `desktop:check` start op macOS tijdelijk de echte HMR-app met eigen backend,
  cache en data-/exportmappen; de taak controleert registratie en venster en
  ruimt alleen eigen testprocessen op. `--negative-alias` reproduceert de oude
  padfout en hoort te falen.
- Centrale bundelnaam en tests bewaken overeenstemming met `deno.json`. De
  geteste Deno-versie is zichtbaar; afwijkingen waarschuwen alleen.
- `verify` blijft platformonafhankelijk en zonder GUI. Handmatige acceptatie van
  Cmd+Tab, Dock en applicatiemenu staat apart in het acceptatiescript.

## Logo en app-iconen

- Het logo is een paars document met een profielsilhouet en twee tekstregels.
  `src/ui/favicon.svg` is de vectorbron en doet ook dienst als favicon.
- `assets/icons/app.png` en `assets/icons/app.ico` zijn daaruit gerenderd en in
  `deno.json` gekoppeld, zodat de macOS- en Windows-builds geen
  placeholder-icoon meer tonen.

## Documentatie

- `docs/architecture.md` toegevoegd: as-built overzicht van de lagen, de twee
  transports, de belangrijkste stromen en de bestandskaart. De README verwijst
  ernaartoe in plaats van die onderwerpen te herhalen.

## Bevestiging bij afronden

- De knop "Afronden en gegevens wissen" opent eerst een dialoog met de
  waarschuwing dat de gegevens worden gewist en alleen de PDF overblijft. Bij
  "Annuleren" of Escape gebeurt niets;"Ja, afronden" roept `finishSession` aan.
- De dialoog is een herbruikbare `confirmDialog` in `src/ui/dom.js`.

## Toegankelijkheid (WCAG 2.x)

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

## Commentaar weg, herhaling minder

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

## App opgesplitst per scherm

- `src/ui/app.js` (768 regels) is opgesplitst in `src/ui/app/`: `core.js`
  (gedeelde status, opslaan, foto's, render-dispatch), `wizard.js`,
  `preview.js`, `resume.js`, `done.js`, `shutdown.js` en `boot.js`. De server
  voegt ze samen tot één `/app.js`, net als bij `fields/`.
- De volgorde ligt vast: `core.js` vooraan, `boot.js` achteraan, de rest
  alfabetisch. Zo bestaan de gedeelde context en alle schermen voordat de app
  start.
- Nieuwe test: de geserveerde `/app.js` moet alle schermen registreren.
- Schermen gebruiken `screens.goToStep` in plaats van een lokale verwijzing.

## Verfijning na feedback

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

## Huishouding — codeconventies vastgelegd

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
- De regels staan in `docs/conventions.md` en kort in `AGENTS.md`.
  `tests/conventions_test.ts` controleert automatisch dat typen in `src/types/`
  staan en dat er geen losse stringvergelijkingen in de broncode zitten; de
  webview-constanten moeten gelijk blijven aan `src/constants/`.
- Nieuwe taak `deno task verify`: fmt-controle, lint, typecheck en tests in één
  keer.

## Mijlpaal 4 — vragenbeheer

- `/beheer` met CRUD op stappen en vragen, import/export van het vragenbestand.
- `qid`-hergebruik bij import: antwoorden blijven gekoppeld.

## Mijlpaal 3 — PDF

- `src/pdf.ts`: sjabloon volgens de JPG, met foto, twee kolommen en
  talen-bolletjes.
- Echte PDF-preview in de wizard, export naar de exportmap, nooit overschrijven.

## Mijlpaal 2 — wizard

- Zeven stappen met kaarten in een raster, debounced autosave, hervatten bij
  opstarten.
- Afsluitscherm met wissen/bewaren; native `confirm()` als fallback.
- Atomaire opslag, foto's in de app-datamap.

## Mijlpaal 1 — basis

- `main.ts` met formulier en `POST /api/check`.
- Toolchain geverifieerd op macOS (arm64) met Deno 2.9.8.
