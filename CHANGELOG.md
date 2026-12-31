# Changes

## ClearCV chrome and finish screen

- The top bar, step rail and sidebar adopt the ClearCV sticker-sheet styling:
  square inset-focus rows, a single completion check per finished step and
  icon-labelled utility rows for template, storage, Shortcuts and start over.
- The finish step matches the finish mock: a "Resume ready" header with a listen
  control, a dark PDF chrome toolbar (file name, page count, download) and a
  right rail with Resume complete and Privacy & clean-up cards. The top bar
  offers Previous and Save PDF on the final step.
- Export status and failures now surface on the finish step through the
  `ExportFeedback` component shared with the preview action bar.

## Comprehension support: readability budgets, read-aloud and pictograms

- Every user-facing string - UI dictionaries, PDF strings, site copy and
  question-set prompts - is scored against per-locale readability budgets
  (sentence length, syllable estimate, share of rare words) by
  `deno task text:check`; a corpus test enforces the budgets inside
  `deno task verify`, and the flagged copy was rewritten to pass.
- Question cards and step intros offer a listen button that speaks the text
  through the browser's speech synthesis in the resolved question language,
  choosing the closest available voice; the control only renders where speech
  synthesis exists.
- The step rail and question cards carry decorative pictograms per step and
  question type so the wizard can be scanned without reading every label; the
  icons are `aria-hidden` and unknown step ids fall back to a help glyph.

## Automated accessibility checks

- `axe-core` runs inside `deno task verify` against the rendered wizard, editor,
  dialogs, start and done screens and the template page through the shared
  `tests/axe-check.ts` helper. Semantic violations fail the suite;
  layout-dependent rules report as incomplete rather than passing silently.
  Manual evidence rows remain in `docs/pwa-verification.md` §7.

## Keyboard shortcuts

- A small chord set covers the repeated actions: Ctrl+Alt with an arrow key
  moves a step, Ctrl+Alt+S saves the draft, Ctrl+Alt+E exports the PDF and `?`
  opens a dialog listing every binding. Chords never fire while focus sits in a
  text field.

## More PDF template variants

- The template roster grows from three to nine: `teal-right`, `burgundy`,
  `burgundy-right`, `forest`, `forest-right` and `minimal` join `classic`,
  `classic-right` and `teal`. Each colour family comes in a left- and
  right-sidebar variant; `minimal` is a light linen-band design. Names are
  localised in both UI dictionaries.

## Multiple PDF templates

- The PDF now ships in three variants - `classic` (the default, with output
  unchanged from before), `classic-right` (sidebar, photo and columns mirrored
  to the right) and `teal` (teal band and accents, lighter sidebar, slim band) -
  sharing one renderer through a theme registry in `src/pdf/templates/`.
- A "Template" button in the wizard sidebar footer opens a template page with a
  labelled radio group; the choice is stored as `ui.templateId` inside the
  draft, embedded in the exported PDF and restored when the PDF is reopened.
  Missing or unknown ids fall back to `classic`, so older drafts and drafts from
  newer app versions stay usable.

## Localisation: `nl-NL` and `en-GB`

- The app, PDF output and question editor now ship in Dutch and British English.
  A language switcher in the topbar re-renders the wizard and PDF in the chosen
  language without touching stored answers; the PDF follows the same language.
- Question-set text is `LocalisedText` per locale. Options resolve to
  `{ value, label }` pairs whose `value` is the canonical stored token, so
  `qid`-keyed answers, conditional visibility and PDF predicates are
  language-independent and language switches are non-destructive.
- UI copy moved from `src/constants/` into `UiStrings`/`PdfStrings` dictionaries
  (`src/locales/`), typed once in `src/types/locale.ts` and read through
  `useStrings()`. User-facing failures are coded errors resolved to dictionary
  text at the UI boundary. `deno task i18n:check` verifies per-locale key parity
  and question-set completeness.
- Locale selection is ephemeral (`?lang=` → `navigator.languages` → `nl-NL`), so
  the temporary-mode zero-disk-writes contract is unchanged; desktop native
  chrome stays Dutch.
- The public information site now ships in both languages. Dutch keeps the root
  URLs, British English lives under `/en/`, pages carry `hreflang` alternates
  and visible language navigation, and links into the app pass the chosen
  locale.

## Browser/PWA release implementation

- The browser runtime now shares the production Preact wizard and question
  editor with desktop. `POST /api` and the legacy wizard/editor scripts are
  retired; browser rendering, PDF import and export run locally.
- Browser drafts are temporary by default. Explicit remembering stores draft and
  photo records in IndexedDB; withdrawal and finishing clear them. One active
  writer per origin is coordinated with a Web Lock and BroadcastChannel takeover
  flow.
- The static PWA build includes manifest, icons and a generated precaching
  service worker with a user-controlled update notice that flushes pending saves
  before activation.
- The public information site is static Dutch HTML. `dist/pages` combines the
  site at `/` with the app at `/app/`; `pwa:check` and `pages:check` validate
  root and project-subpath serving.
- Desktop export uses native save dialogs; browser export uses the save picker
  where available and an honest blob download elsewhere. Release packaging,
  checksums, metadata and protected GitHub workflows exist. Real deployment,
  devices, Windows hardware, signing/notarisation and publication remain owner
  evidence.

## Cutover: the Preact wizard is the production wizard

- The wizard on `/` is the Preact/TSX/Vite composition that first ran behind the
  probe route: boot, start screen with PDF import and resume, all seven default
  steps, preview, separated export and finish, the closing screen and the
  lifecycle flush. The bundle is `index.html` with hashed, immutable assets
  under `/assets/`.
- The probe scaffolding is retired: `CV_UI_PROBE`, the `/probe/` route with its
  redirect, the **Profielprobe** menu item, the `#probe-root` and the
  revision/presence diagnostics panel no longer exist; `/probe/` and `/app.js`
  answer 404.
- The legacy wizard renderer is removed: `src/ui/index.html`, `src/ui/app/` and
  `src/ui/fields/`, plus the generated `/app.js` and `/fields.js` routes. Parity
  was proven per batch in the `ui-preact` tests; the implementation-bound
  characterisation tests are replaced by component and application tests.
- The question editor on `/beheer` keeps running unchanged in legacy form with
  its own scripts (`dom.js`, `helpers.js`, `transport.js`, `predicates.js`,
  `question-type.js`, `editor.js`, `beheer.js` and the generated
  `/constants.js`); menu and link navigation between wizard and editor works as
  before.
- `deno task probe:packaged` is now `deno task wizard:packaged` and proves the
  production route in the packaged macOS app: real WKWebView, typing in the
  wizard through real `InputEvent`s and autosave through the desktop bindings
  into the isolated `.concept.json`. `dev` and `dev:web` build the wizard bundle
  first.
- The implementation-bound wizard half of `deno task tabcheck` is retired; the
  editor half remains. The wizard tabindex guarantees are pinned in the
  component tests.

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
- The probe was temporary evidence only; current toolchain and packaging facts
  live in the build configuration and architecture documentation.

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
