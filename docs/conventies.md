# Codeconventies

Deze regels gelden voor alle code in dit project. Ze zijn niet optioneel: drie
eraan worden automatisch gecontroleerd door `tests/conventions_test.ts`, de rest
staat in de review-checklist onderaan.

## 1. Kleine functies met duidelijke namen

Een functie doet één ding en heet naar wat ze doet. De bovenliggende functie
leest daardoor als een verhaal: `renderPdf` haalt de foto op, zet de pagina op
en tekent de kolommen.

```ts
// Goed: elke stap heeft een naam.
function drawPageChrome(ctx: Ctx, style: HeaderStyle): void {
  drawSidebarBackground(ctx.page, bandHeight);
  drawBand(ctx.page, bandHeight);
  drawHeaderPhoto(ctx);
}

// Fout: alles in één functie gepropt.
function drawPage(ctx: Ctx): void {
  /* dertig regels mix van vormen, tekst en fotoplaatsing */
}
```

Vuistregels: maximaal ~20 regels, maximaal 3 parameters, liever een guard
(`if (!x) return`) dan een diepe `if`-trap. Booleans heten als een vraag
(`isFilled`, `hasContent`).

## 2. Eén verantwoordelijkheid per bestand

Bestandsnamen zeggen wat erin zit. `src/pdf/header.ts` tekent de band, en niets
anders. `src/store/photos.ts` bewaart foto's, en niets anders. Past een functie
niet bij de bestandsnaam, dan hoort ze in een ander bestand.

## 3. Alle losse typen in `src/types/`

`type`- en `interface`-definities staan nooit inline in een `.ts`-bestand. Ze
staan per domein in `src/types/`, en de rest importeert ze.

```ts
// Fout, in src/pdf/header.ts:
interface BandOptions {
  height: number;
  color: RGB;
}

// Goed, in src/types/pdf.ts:
export interface BandOptions {
  height: number;
  color: RGB;
}
```

Eén bron van waarheid: een union die uit constanten volgt, wordt in `src/types/`
**afgeleid** in plaats van overgetypt.

```ts
// src/types/questions.ts
import type { QUESTION_TYPE } from "../constants/questions.ts";
export type QuestionType = (typeof QUESTION_TYPE)[keyof typeof QUESTION_TYPE];
```

Deze regel wordt gecontroleerd: `findMisplacedTypes()` in `tests/source-scan.ts`
scant alle `.ts`-bestanden buiten `src/types/`.

## 4. Strings waar je mee vergelijkt staan in `src/constants/`

Elke string die op meer dan één plek wordt vergeleken, is een constante. Dat
geldt voor vraagtypes, schermnamen, antwoordwaarden, MIME-types en
omgevingsvariabelen. Losse literals in een vergelijking zijn verboden.

```ts
// Fout:
if (question.type === "group") { ... }

// Goed:
import { isGroup } from "./question-type.ts";
if (isGroup(question.type)) { ... }
```

De indeling:

| Bestand                        | Wat erin staat                                    |
| ------------------------------ | ------------------------------------------------- |
| `src/constants/questions.ts`   | vraagtypes, transforms, envelopnaam van de export |
| `src/constants/answers.ts`     | `Ja`, `Nee`, `heden`                              |
| `src/constants/media.ts`       | `image/jpeg`, `image/png`, 5 MB, extensies        |
| `src/constants/screens.ts`     | `loading`, `wizard`, `resume`, `done`, `shutdown` |
| `src/constants/bindings.ts`    | namen van de bindings (bijv. `closeApp`)          |
| `src/constants/environment.ts` | omgevingsvariabelen, `/api`, `POST`               |
| `src/constants/menu.ts`        | paginapaden en menu-id's                          |
| `src/constants/pdf.ts`         | `full` en `slim` (de bandvarianten)               |
| `src/constants/qids.ts`        | qid's die de code zelf gebruikt                   |
| `src/constants/schema.ts`      | `SCHEMA_VERSION` van vragenbestand en concept     |
| `src/constants/transport.ts`   | `BYTES_KEY` (`__bytes`)                           |
| `src/constants/ui.ts`          | `PREVIEW_TITLE`, `TOAST_KIND`                     |

Een paar waarden gelden ook voor de webview. Die staan **niet** in een tweede
bestand: `src/ui-constants.ts` bouwt uit `src/constants/` de inhoud van
`/constants.js`, en de server serveert dat op verzoek. De webview krijgt dus
dezelfde bron als de Deno-code. `tests/conventions_test.ts` voert het
geserveerde script uit en vergelijkt de uitkomst met `src/constants/`.

### Typechecks worden predicaten

Vergelijk een vraagtype nooit direct — ook niet met een constante. Gebruik een
benoemd predicaat, ook als het maar één keer voorkomt:
`isPicklist(question.type)` leest als een vraag,
`question.type === QUESTION_TYPE.picklist` als een implementatie.

```ts
// Fout
if (question.type === QUESTION_TYPE.picklist) { ... }

// Goed
if (isPicklist(question.type)) { ... }
```

Hetzelfde geldt voor elke andere classificatie: `isPresent(endDate)`,
`isYes(driversLicense)`, `isFullHeader(style)`, `isDoneScreen(state.screen)`,
`isPng(mime)`. Eén naam die de vraag stelt, ook als hij maar één keer voorkomt.

De vraagtype-predicaten staan in `src/question-type.ts`. De webview heeft
dezelfde namen in `src/ui/question-type.js`, gevoed door
`globalThis.cvConstants`. `tests/conventions_test.ts` controleert dat beide
kanten dezelfde `isX`-functies hebben en dezelfde uitkomst geven. Een vraagtype
toevoegen? Zet het predicaat in beide bestanden.

### Lege checks worden predicaten

Vraag "is dit leeg" nooit met `.length` of truthiness — gebruik `isEmpty`,
`hasContent` of `isPresent` uit `src/guards.ts`. In de webview staan dezelfde
namen op `globalThis.cvHelpers`.

```ts
// Fout
if (items.length === 0) return;
question.options = lines.filter(Boolean);

// Goed
if (isEmpty(items)) return;
question.options = lines.filter(hasContent);
```

`isEmpty` en `hasContent` kijken naar inhoud (strings worden getrimd),
`isPresent` alleen naar aanwezigheid (`undefined`/`null`) — die laatste is ook
een type guard. De scanner (`tests/source-scan.ts`) laat kale leeg-checks falen;
alleen `hasContent` zelf mag de primitieve bevatten (`ALLOWED_EMPTY_CHECKS`).
Past geen van de drie? Maak dan een nieuwe benoemde helper en zet die op de
lijst, zoals bij `ALLOWED_LITERALS`.

### Een nieuwe constante toevoegen

1. Zet de waarde in het juiste bestand onder `src/constants/`.
2. Gebruik hem in de Deno-code via een gewone import.
3. Gebruik de webview hem ook? Voeg hem toe aan `browserConstants()` in
   `src/ui-constants.ts`. Meer is niet nodig: de server genereert het script.
4. Draai `deno task test`; de controle zegt meteen of het geserveerde script nog
   klopt.

### Uitzonderingen zijn herbruikbare functies

Soms is een literal geen gegevenswaarde maar een taalfeit:
`typeof x === "string"` of `Deno.build.os === "windows"`. Zo'n literal mag
blijven, maar alleen in een **benoemde helperfunctie** die de rest van de code
hergebruikt. De functie ís de uitzondering, niet een losse regel.

```ts
// src/platform.ts — de enige plek met OS-strings.
export function isWindows(): boolean {
  return Deno.build.os === "windows";
}
```

De rest van de code vergelijkt nooit meer met `"windows"`; die roept
`isWindows()` aan. Dat is het hele punt: één naam, één plek, overal hergebruikt.

De scanner houdt daarvoor een korte lijst bij (`ALLOWED_LITERALS` in
`tests/source-scan.ts`):

```ts
const ALLOWED_LITERALS: Record<string, string[]> = {
  "src/platform.ts": ["isWindows", "isMacOs"],
};
```

Nieuwe uitzondering nodig? Voeg eerst een helper met een duidelijke naam toe aan
`src/platform.ts` (of een ander bestand met één verantwoordelijkheid), zet hem
op de lijst, en gebruik hem overal. Een literal buiten zo'n functie laat de test
falen, ook in hetzelfde bestand.

`typeof`-checks zijn geen uitzondering: die vergelijken met een taalfeit dat de
taal zelf al kent, en worden door de scanner overgeslagen.

## 5. Hergebruik gaat voor nieuw

Zoek eerst of er al een helper bestaat voordat je iets inline schrijft. De vaste
plekken:

| Helper              | Waarvoor                                         |
| ------------------- | ------------------------------------------------ |
| `src/guards.ts`     | `isRecord`, `hasContent`, `isEmpty`, `isPresent` |
| `src/platform.ts`   | `isWindows`, `isMacOs`, `pathSeparator`          |
| `src/media.ts`      | `extensionForMime`, `mimeForFile`                |
| `src/ui/helpers.js` | `isEmpty`, `slug`, `toDateInputValue`            |
| `src/ui/dom.js`     | `h`, `svg`, `toast`                              |

Staat dezelfde logica twee keer in het bestand, dan wordt het een functie met
een naam. Staat ze in twee bestanden, dan verhuist ze naar een gedeelde plek.

## 6. De UI blijft in vier lagen

`helpers.js` (puur, geen DOM), `fields/` (invoervelden, één bestand per
veldsoort), `app/` (wizard, één bestand per scherm) en `editor.js` + `beheer.js`
(vragenbeheer). De wizard praat met Deno via `bindings` en gebruikt `POST /api`
alleen in browser-dev. De server voegt `fields/` samen tot `/fields.js` en
`app/` tot `/app.js`; zo houdt elk scherm een eigen bestand zonder extra
`<script>`-tags.

## 7. Geen commentaar in de code

Commentaar is een signaal dat de code niet duidelijk genoeg is. Voel je de
neiging om iets uit te leggen, maak dan een kleine functie met een duidelijke
naam. De functienaam vertelt wat er gebeurt; de code eronder hoeft dat niet te
herhalen.

```ts
// Fout: een commentaarregel die een functie zou moeten zijn.
// Alleen cijfers toestaan; plakken wordt opgeschoond.
const value = input.value.replace(/\D/g, "").slice(0, 4);

// Goed: de naam zegt het.
const value = onlyDigits(input.value, YEAR_LENGTH);
```

Commentaar dat alleen een bestand of map beschrijft, mag weg: de bestandsnaam en
de mapstructuur doen dat werk. `tests/conventions_test.ts` scant `src/`,
`scripts/` en `main.ts` op commentaarregels; een overtreding laat de test falen
met bestand en regelnummer.

## Zo blijven we dit doen

| Moment           | Wat je doet                                               |
| ---------------- | --------------------------------------------------------- |
| Nieuwe code      | Loop de regels 1–6 langs vóór je commit.                  |
| Nieuwe constante | Volg het stappenplan in §4.                               |
| Review           | `deno task verify` moet groen zijn.                       |
| Twijfel          | `deno task verify` zegt wélke regel en welke regelnummer. |

`deno task verify` draait `deno fmt --check`, `deno lint`, `deno task check` en
`deno task test`. De conventiecheck zit in de testtaak, dus een overtreding
levert een falende test op met bestand, regelnummer en de regel zelf. De scanner
heeft eigen tests: een synthetische overtreding moet altijd gevonden worden,
anders merkt niemand dat de bewaking stuk is.

De scanner dekt `src/`, `scripts/` en `main.ts`. `tests/` is bewust
uitgezonderd: in tests mag een literal staan om gedrag vast te leggen. De
UI-bestanden in `src/ui/` worden wél gescand.
