# Plan — CV-sjabloon gelijk aan het voorbeeld

Doel: de PDF uit `src/pdf.ts` laten lijken op `docs/voorbeeld-sjabloon-cv.jpg`,
zonder de bestaande kwaliteit (tests, selftest, één-pagina-hint) te verliezen.

Status: **deels gebouwd.** Klaar: grijze zijbalk, kolombreedte, uitgelijnde naam
en titel, ronde foto met ring, en de splitsing in `src/pdf/`. Open: band van 140
pt, iconen, tijdlijn, referenties (zie §9).

---

## 1. Wat het voorbeeld heeft en wij niet

Gemeten uit de JPG (719 × 952 px, omgerekend naar A4-punten met ≈ 0,91 pt/px).

| #  | Element in het voorbeeld                                         | Nu in `src/pdf.ts`                                      | Impact     |
| -- | ---------------------------------------------------------------- | ------------------------------------------------------- | ---------- |
| 1  | Ronde foto met witte ring, over de band heen                     | Vierkante foto, geen ring, geen foto in het sample      | Groot      |
| 2  | Grijze zijbalk (`#e4e4e4`) van band tot paginarand               | Geen achtergrond; pagina is wit                         | Groot      |
| 3  | Tijdlijn in de rechterkolom met icoonbadges en holle knooppunten | Geen tijdlijn                                           | Groot      |
| 4  | Kleine iconen bij contactregels (telefoon, envelop, globe, pin)  | Geen iconen                                             | Middel     |
| 5  | Sectiekoppen in kapitalen met letterspacing (~1,2 pt)            | `toUpperCase()` zonder letterspacing                    | Middel     |
| 6  | Naam groot en vet, titel klein en licht, beide in de band        | Naam 22 pt, titel 9 pt, geen tracking                   | Middel     |
| 7  | Website in het contactblok                                       | `basics.url` wordt gelezen, maar er is geen vraag voor  | Middel     |
| 8  | Straat + plaats in het contactblok                               | Alleen `basics.location.city`                           | Middel     |
| 9  | REFERENCE-sectie (naam, rol/organisatie, telefoon, e-mail)       | Bestaat niet; ontwerpdoc zegt bewust "geen referenties" | Groot      |
| 10 | Talen als `English (Fluent)`                                     | Bolletjes 1–5 (eerder op verzoek links-gevuld)          | Beslispunt |
| 11 | Certificaten staan niet in het voorbeeld                         | Wij hebben ze in de zijbalk                             | Behouden   |
| 12 | Bullets met kleine ronde markers, 15 pt regelafstand             | Aanwezig, iets krapper                                  | Klein      |

Het voorbeeld is één pagina. Onze app ondersteunt meerdere pagina's; die
ondersteuning moet blijven werken (zie §6).

---

## 2. Ontwerpbesluiten

| Onderwerp          | Besluit                                                                                         | Reden                                                       |
| ------------------ | ----------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| Geometrie          | Marges en kolombreedte blijven≈gelijk (marge 27–40 pt, zijbalk ≈ 200 pt, rechterkolom ≈ 315 pt) | Huidige verhoudingen kloppen al; alleen de _stijl_ wijkt af |
| Bandhoogte         | 118 → 140 pt                                                                                    | Voorbeeld heeft een ruimere band                            |
| Foto               | Cirkel, diameter 126 pt, middelpunt op de zijbalkas, 60 % boven / 40 % onder de bandrand        | Zoals het voorbeeld                                         |
| Foto ring          | 3 pt witte ring, daarna 0,8 pt lichte rand                                                      | Leesbaar op elke fotoachtergrond                            |
| Foto zonder upload | Wel de ring, geen beeld; initialen in kapitalen als fallback                                    | Voorkomt een gat in de band                                 |
| Zijbalk            | Gevulde rechthoek `#e4e4e4` van onder de band tot 20 pt boven de paginarand                     | Zoals het voorbeeld                                         |
| Tijdlijn           | 1 pt lijn op vaste x, badges per sectie, holle knooppunten tussen secties                       | Sterkste visuele signatuur van het voorbeeld                |
| Iconen             | SVG-paden via `drawSvgPath`, 24 × 24 viewBox, geschaald naar 11 pt                              | Geen fontafhankelijkheid, geen binaire assets               |
| Sectiekoppen       | 8,5 → 10 pt, bold, kapitalen, tracking 1,2 pt, dunne lijn eronder                               | Zoals het voorbeeld                                         |
| Talen              | **Beslispunt** (zie §9)                                                                         | —                                                           |
| Referenties        | **Beslispunt** (zie §9)                                                                         | —                                                           |

**Belangrijke vondst:** de code-comment in `pdf.ts` stelde dat pdf-lib een ronde
uitsnede niet kan maskeren. Dat klopt niet: met `pushGraphicsState` +
`moveTo`/`appendBezierCurve`/`clip`/`endPath` klipt pdf-lib wél. Getest met een
echte PNG: het beeld wordt netjes cirkelvormig afgesneden. Het Ontwerp-document
vroeg al om een ronde foto.

**Status:** opgelost. `src/pdf/photo.ts` zet de uitsnede; `drawHeaderPhoto`
gebruikt hem met een witte ring van 3 pt. `tests/photo_test.ts` bewaakt dat het
clip-pad gesloten is en dat `renderPdf` precies één uitsnede met een afbeelding
erin oplevert.

---

## 3. Inhoudelijke gaten

Nodig om het voorbeeld te evenaren, in volgorde van zekerheid:

1. **Website** — nieuwe tekstvraag `basics.url`, label "Website of LinkedIn",
   optioneel. Mapping bestaat al in `src/resume.ts`.
2. **Adres** — extra vraag `basics.location.address` (straat + huisnummer),
   optioneel, naast de bestaande woonplaats. JSON Resume heeft dit veld.
3. **Referenties** — nieuwe groep `references[]` met `name`, `organization`,
   `relationship`, `phone`, `email`. Vereist een nieuwe stap in de wizard (7
   → 8) en een mapping in `src/resume.ts`. **Beslispunt.**
4. **Talen** — als gekozen wordt voor woorden in plaats van bolletjes, moet
   `LANGUAGE_LEVELS` als label in de PDF komen en blijven de bolletjes in de
   wizard.

---

## 4. Code-architectuur

`src/pdf.ts` is 526 regels en doet alles. Splitsen in een map met één
verantwoordelijkheid per bestand, met kleine functies en alle types in
`src/types/`.

```
src/pdf.ts            facade: renderPdf(resume, photo) → PdfResult
src/pdf/layout.ts     band-, zijbalk- en kolomgeometrie (vervangt geometry.ts)
src/pdf/theme.ts      kleuren en papierformaat
src/pdf/fonts.ts      embedFonts, embedPhoto
src/pdf/text.ts       text, formatDate, periodText, wrap, drawWrapped,
                      drawRightAligned
src/pdf/section.ts    drawSectionTitle, drawBullet, drawEntryHeading
src/pdf/photo.ts      drawRoundPhoto, clipToCircle, endCircleClip
src/pdf/header.ts     drawPageChrome (zijbalk, band, foto, naam, titel)
src/pdf/leftColumn.ts contact, skills, languages, certificates
src/pdf/rightColumn.ts profile, work, education
src/pdf/pagination.ts ensureSpace (nieuwe pagina met dunne band)
```

Nog niet gebouwd uit dit plan: `icons.ts`, `timeline.ts`, `shapes.ts` en de
`Column`-abstractie uit fase 5. Paginering gebeurt nu via `ensureSpace` met één
cursor per kolom.

Types in `src/types/`:

| Bestand               | Toevoeging                                                                                                        |
| --------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `src/types/pdf.ts`    | `Theme`, `Geometry`, `Columns`, `IconName`, `SectionSpec`, `PhotoBox`, `Column`, `RenderContext` (vervangt `Ctx`) |
| `src/types/resume.ts` | `Reference`, `Location.address`, `Basics.url` (bestaan deels)                                                     |

### Functie-inventaris (voorbeelden van de korrel)

| Functie                              | Doet precies één ding                    |
| ------------------------------------ | ---------------------------------------- |
| `drawTrackedText(page, text, box)`   | tekst met letterspacing op een vaste x/y |
| `wrapLines(text, width, font, size)` | tekst ombreken, geen tekenwerk           |
| `bandRect(theme)`                    | rechthoek van de band                    |
| `sidebarRect(theme)`                 | rechthoek van de zijbalk                 |
| `photoCenter(theme)`                 | middelpunt van de fotocirkel             |
| `drawPhotoRing(page, box)`           | alleen de ring                           |
| `clipCircle(page, box)`              | alleen het clip-pad                      |
| `drawTimelineLine(page, geometry)`   | alleen de lijn                           |
| `drawTimelineBadge(page, icon, y)`   | alleen één badge                         |
| `contactRows(basics)`                | lijst `{ icon, text }`, geen tekenwerk   |
| `drawContactRow(page, row, y)`       | één regel                                |
| `languageRows(languages)`            | lijst regels, geen tekenwerk             |
| `workEntries(work)`                  | lijst entries met regels                 |
| `sectionHeight(spec, font)`          | hoogte vóór het tekenen                  |

Regel: **pure opbouw** (lijsten, hoogtes, tekst) staat los van **tekenen**
(page-operaties). Daarmee zijn de meeste functies testbaar zonder PDF.

---

## 5. Uitvoering in fases

Elke fase is zelfstandig af te ronden en te verifiëren.

| Fase | Werk                                                                             | Verificatie                                                                               |
| ---- | -------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| 0    | Splitsen in modules, `Ctx` → `RenderContext`, geen visuele wijziging             | `sample.pdf` pixel-identiek aan voor de splitsing                                         |
| 1    | Grijze zijbalk, bandhoogte 140 pt, ronde foto met ring, fallback zonder foto     | Probe: zijbalkgrijs op (x, 700), wit in de rechterkolom, hoekpunten van de fotocirkel wit |
| 2    | Iconen, tijdlijn met badges en knooppunten, contacticonen                        | Probe: lijndikte op de tijdlijn-x, badge-vulling op elke sectie-y                         |
| 3    | Typografie: tracking, naam/titel-hiërarchie, verticale ritmiek                   | Visuele screenshot naast het voorbeeld                                                    |
| 4    | Inhoud: website, adres, referenties (na besluit), talen                          | `deno task test` + screenshot                                                             |
| 5    | Meerdere pagina's: `Column` met eigen cursor, zijbalk en tijdlijn op elke pagina | Test met een cv van 3 pagina's: geen overlappende tekst, zijbalk op elke pagina           |
| 6    | Documentatie en changelog                                                        | `README.md`, `docs/design.md`, `docs/Datamodel CV-maker.md`                               |

---

## 6. Verificatie en kwaliteitspoorten

1. **Pixelprobe (nieuw, `scripts/pdf-probe.ts`).** `pdftoppm` levert PPM (P6);
   dat is zonder dependency te lezen. Het script rendert `sample.pdf` op 150 dpi
   en controleert vaste punten: bandkleur, zijbalkgrijs, wit in de rechterkolom,
   vier hoeken van de fotocirkel wit (bewijs dat de clip werkt), tijdlijn
   aanwezig. Exit-code ≠ 0 bij afwijking, dus bruikbaar in `deno task test`.
2. **Bestaande poorten:** `deno fmt --check`, `deno lint`, `deno task check`,
   `deno task test`.
3. **Browser-rooktest (CDP):** alle 7 stappen, `errors: []`, PDF-preview in de
   iframe.
4. **Desktop-selftest (`CV_SELFTEST=1`):** foto, preview, PDF, afsluitscherm.
5. **Visuele vergelijking:** screenshot van de gerenderde PDF naast
   `docs/voorbeeld-sjabloon-cv.jpg`, per fase.

---

## 7. Risico's

| Risico                                                                     | Mitigatie                                                         |
| -------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| Clip-operatoren zijn laag-niveau; verkeerde volgorde geeft een lege pagina | Eén `clipCircle`-functie met eigen test; al bewezen werkend       |
| `drawSvgPath` schaalt anders dan verwacht (y-as)                           | Eén `drawIcon`-functie met vaste viewBox en test op grootte       |
| Meerdere pagina's + zijbalkachtergrond geeft rommelige overgangen          | `Column`-abstractie in fase 5; nu al testen met een lang cv       |
| Referenties toevoegen breekt de 7-stappen-tests                            | Stap pas toevoegen na besluit; tests bijwerken in dezelfde commit |
| Pixelprobe is gevoelig voor poppler-versies                                | Tolerantie per kanaal (±10) en vaste dpi                          |

---

## 8. Controle door vier experts

**Ontwerp / visueel.** Het voorbeeld dankt zijn samenhang aan drie dingen: de
grijze zijbalk, de ronde foto die de band doorbreekt, en de tijdlijn. Zonder die
drie blijft het een nette maar gewone PDF. Ze zijn alle drie haalbaar; de
volgorde in §5 zet ze vroeg, zodat de grootste winst eerst komt.

**Code.** 526 regels in één bestand met `Ctx` dat overal doorgegeven wordt, is
precies waar de richtlijn "pure logica los van side effects" om vraagt. De
splitsing in §4 maakt `contactRows`, `languageRows` en `workEntries` puur en
testbaar; alleen `draw*`-functies raken de pagina. Alle types naar
`src/types/pdf.ts`, zoals de projectregel voorschrijft.

**Print / leesbaarheid.** Contrasteren: `#e4e4e4` met donkerblauwe tekst haalt
ruim 7:1. De naam in de band is wit op donkerblauw (> 12:1). De ring om de foto
voorkomt dat een donkere foto in de band verdwijnt. Minimale tekstgrootte in de
zijbalk blijft 8 pt; dat is krap maar gelijk aan het voorbeeld — niet kleiner.

**Testen.** De pixelprobe is de belangrijkste toevoeging: die bewijst visuele
eigenschappen (rond, grijs, uitgelijnd) automatisch, in plaats van "even
kijken". Zonder die probe is elke volgende wijziging aan het sjabloon een gok.

---

## 9. Openstaande besluiten

1. **Referenties** — toevoegen als achtste stap, of laten vallen? Het voorbeeld
   heeft een REFERENCE-blok; het ontwerpdocument zegt nu bewust "geen
   referenties". Toevoegen betekent een nieuwe stap, nieuwe mapping en nieuwe
   tests.
2. **Talen** — woorden (`English (Fluent)`) zoals het voorbeeld, of de bestaande
   bolletjes houden? Of allebei: bolletjes én het niveau als woord ernaast.
3. **Adres** — straat + plaats toevoegen, of alleen de woonplaats houden?
4. **Website** — vraag toevoegen aan de contactstap?
5. **Zonder foto** — ring met initialen, of helemaal geen cirkel in de band?
6. **Meerdere pagina's** — _besloten:_ de zijbalk loopt door op elke pagina en
   een vervolgpagina krijgt een dunne band met alleen de naam. Zie
   `drawPageChrome("slim")` in `src/pdf/header.ts`.

---

## 10. Stand van zaken en de gemeten getallen

Het voorbeeld is opnieuw opgemeten op paginaniveau, met de schaduwrand als
buitenkant. De pagina beslaat 654 × 925 px in het bronbestand; 1 px is dus ≈
0,91 pt. Alle maten hieronder zijn daarvan afgeleid en staan als constante in
`src/pdf/layout.ts`.

| Maat                | Voorbeeld                | Nu             | Constanten                   |
| ------------------- | ------------------------ | -------------- | ---------------------------- |
| Grijze zijbalk      | 200 px = 30,6%           | 184 pt = 30,9% | `SIDEBAR_WIDTH`              |
| Tekst in de zijbalk | 22 px van de rand = 3,4% | 20 pt = 3,4%   | `SIDEBAR_PADDING`            |
| Start rechterkolom  | 218 px = 33,3%           | 204 pt = 34,3% | `SIDEBAR_WIDTH + COLUMN_GAP` |
| Marge rechts        | 33 px = 5,0%             | 40 pt = 6,7%   | `RIGHT_MARGIN`               |
| Bandhoogte          | 155 px = 140 pt          | 118 pt         | `BAND_HEIGHT`                |
| Foto                | ⌀ 155 px = 140 pt        | ⌀ 84 pt        | `PHOTO_SIZE`                 |

Twee dingen wijken bewust af:

1. **De naam staat in het voorbeeld 29 pt ingesprongen** ten opzichte van de
   rechterkolom (259 px tegen 218 px). Op verzoek staat hij nu precies op de
   rand van de rechterkolom, zodat naam, titel en inhoud één lijn vormen. Wil je
   de inspringing van het voorbeeld terug, dan is dat `HEADER_INDENT` in
   `layout.ts`.
2. **De band is nog 118 pt** in plaats van 140 pt, en de foto is 84 pt in plaats
   van 140 pt. Daardoor valt de foto niet over de bandrand heen zoals in het
   voorbeeld. Dat is een aparte visuele stap; de rest van de opmaak staat er
   niet op te wachten.

De grijze zijbalk en de kolombreedte zijn klaar. `tests/layout_test.ts` bewaakt
ze: de zijbalk moet van de paginarand tot de band lopen, smaller blijven dan een
derde van de pagina, en de naam moet op de rand van de rechterkolom staan.
