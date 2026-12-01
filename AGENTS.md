# Werkinstructies voor dit project

Lees dit bestand voordat je code toevoegt of wijzigt. De volledige regels staan
in `docs/conventies.md`; dit is de korte versie.

## Vaste regels

1. **Kleine functies met duidelijke namen.** Elke functie doet één ding. Past
   een functie niet meer op één scherm, splits hem.
2. **Eén verantwoordelijkheid per bestand.** De bestandsnaam zegt wat erin zit.
3. **Alle losse typen in `src/types/`.** Nooit een `type` of `interface` inline
   in een ander `.ts`-bestand. Unions die uit constanten volgen, leid je daar
   af:
   `export type QuestionType = (typeof QUESTION_TYPE)[keyof typeof QUESTION_TYPE];`
4. **Strings die je vergelijkt staan in `src/constants/`.** Gebruik
   `QUESTION_TYPE.group`, niet `"group"`. Delen de webview en Deno de waarde,
   voeg hem dan toe aan `browserConstants()` in `src/ui-constants.ts`.
5. **Classificaties en leeg-checks via predicaten.** Schrijf
   `isGroup(question.type)`, nooit `question.type === QUESTION_TYPE.group`; ook
   bij één gebruik. Geldt ook voor `isPresent`, `isYes`, `isFullHeader`,
   `isDoneScreen`, `isPng`. Vraagtypes staan in `src/question-type.ts` en
   `src/ui/question-type.js`. Leeg-checks horen in `isEmpty`, `hasContent` en
   `isPresent` (`src/guards.ts`; in de webview `cvHelpers`): schrijf
   `isEmpty(items)`, nooit `items.length === 0` of `.filter(Boolean)`. De
   scanner laat kale leeg-checks falen.
6. **Hergebruik gaat voor nieuw.** Zoek eerst in `src/guards.ts`,
   `src/platform.ts`, `src/media.ts`, `src/ui/helpers.js` en `src/ui/dom.js`.
7. **Geen commentaar in de code.** Voel je de neiging om iets uit te leggen,
   maak dan een kleine functie met een duidelijke naam. Bestandscommentaar mag
   weg; de bestandsnaam zegt wat erin zit. De scanner laat de test falen bij
   commentaar in `src/`, `scripts/` of `main.ts`.
8. **Nederlands** in UI-teksten, documentatie en commit-berichten.

## Uitzonderingen zijn herbruikbare functies

Een literal die een taalfeit is (`Deno.build.os === "windows"`) mag alleen in
een benoemde helperfunctie staan die de rest hergebruikt, zoals `isWindows()` in
`src/platform.ts`. De scanner houdt een lijst bij (`ALLOWED_LITERALS` in
`tests/source-scan.ts`); een literal daarbuiten laat de test falen, ook binnen
hetzelfde bestand. Nieuwe uitzondering? Eerst een helper met een duidelijke
naam, dan op de lijst, dan overal hergebruiken. `typeof`-checks zijn
vrijgesteld.

## Verplicht groen na elke wijziging

```sh
deno task verify
```

Dat draait `deno fmt --check`, `deno lint`, `deno task check` en
`deno task test`. `tests/conventions_test.ts` controleert de regels 3 en 4
automatisch: typen buiten `src/types/` en losse stringvergelijkingen laten de
test falen met bestand en regelnummer.

## Nieuwe constante toevoegen

1. Zet de waarde in het juiste bestand onder `src/constants/`.
2. Importeer hem waar je hem gebruikt.
3. Gebruikt de webview hem ook? Voeg hem toe aan `browserConstants()` in
   `src/ui-constants.ts`.
4. `deno task test` zegt meteen of het geserveerde script klopt.

## Structuur in één oogopslag

- `main.ts` — venster, menu, router, `POST /api` voor browser-dev.
- `src/bindings.ts` — het contract tussen webview en Deno.
- `src/session.ts` — facade; `src/store/` bewaart, `src/types/` beschrijft.
- `src/pdf/` — één bestand per tekenonderdeel; `src/pdf.ts` is de ingang.
- `src/ui/` — vier lagen: `helpers.js` (puur), `fields/` (velden, één bestand
  per veldsoort), `app/` (wizard, één bestand per scherm), `editor.js` +
  `beheer.js` (vragenbeheer). De server voegt `fields/` samen tot `/fields.js`
  en `app/` tot `/app.js`.
- `tests/` — `deno test`; `scripts/` — losse hulpmiddelen.

## Platformfeit: de webview is WKWebView

De desktop-app draait in `laufey_webview`, dat op macOS WKWebView embedt. De
valkuilen staan in `docs/architecture.md` (§2.5, §7); de twee die het testen
raken:

- Verifieer tabvolgorde structureel (DOM + tabindex-attributen), niet met
  gesimuleerde `KeyboardEvent`s — die verplaatsen nooit de echte focus. Echte
  toetsaanslagen test je alleen handmatig in de draaiende app.
- `CV_SELFTEST=1` werkt momenteel niet in `deno desktop`: de gecompileerde
  runtime kan het dynamisch geïmporteerde `src/selftest.ts` niet parsen.

## Desktopidentiteit controleren

Bij wijzigingen aan desktopbranding, launcher, backendvoorbereiding of Deno:

- `deno task verify` bewaakt configuratie en pure regressies zonder GUI.
- `deno task desktop:check` opent op macOS een eigen tijdelijke test-app,
  controleert bundelregistratie en venster, en ruimt alleen eigen processen op.
- `deno task desktop:doctor` onderzoekt aanwezige bundels en draaiende
  projectinstanties zonder ze te wijzigen. Zonder actieve app is de diagnose
  niet volledig en volgt exitcode 1.
- Deno-upgrade: herhaal de native controle; `LAUFEY_DEV_DIR` is intern. De
  referentieversie staat in `src/constants/app.ts`; afwijkingen waarschuwen.
- Correcte procesmetadata is **geen bewijs voor de zichtbare Cmd+Tab-naam**.
  Controleer geregistreerd én fysiek bundelpad en bestandsweergavenaam.
  Beoordeel Cmd+Tab, Dock en applicatiemenu handmatig voor dev én productie
  volgens `docs/Planning CV-maker.md`.

Native taken vereisen macOS/Swift; verbreed de rechten van `verify` niet om ze
mee te draaien. Gebruik nooit Dock-/LaunchServices-resets als automatische
reparatie en beëindig geen gebruikersinstanties bij een test.

## Documentatie bijwerken

Wijzig je gedrag of bestanden? Werk `README.md` (status, taken, openstaande
punten), `docs/architecture.md` (as-built) en het relevante document in `docs/`
bij. De UI en de documentatie zijn Nederlands.
