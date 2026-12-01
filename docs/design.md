# Design document — CV-maker PoC (wizard-stijl)

_Versie 2.2 — 25 november 2026. Designsysteme: **Material Design 3**
(m3.material.io), met de Google Forms-look als uitgangspunt: purper als primair,
kaarten met outline, filled text fields._

---

## 1. Ontwerpprincipe

Eén vraag = één **card**. Per kaart: vraag + antwoordelement. Geldig ingevulde
kaarten tonen rechtsboven een **groene check** (Material Symbol `check_circle`).

**Interactiemodel (beslist):** hybride. Eén **stap** per scherm, met meerdere
kaarten per stap in een **raster van twee kolommen**; binnen de stap scrollt het
formulier. Korte vragen staan half; lange vragen (textarea, periode) vol.
Foto's, rating, datum en jaar staan half. Op smalle schermen wordt het één
kolom. Het personeel leest mee, de klant ziet nooit een muur van alle vragen
tegelijk. De voortgangsbalk telt stappen, niet kaarten. **Geen kaarten in
kaarten:** een **groep** (bijv. werkervaring) is een sectie met een kop en
daaronder een raster van kaarten; de groep zelf heeft geen kader. De kaarten
binnen de groep volgen dezelfde kaartaanpak.

### Layout: desktop eerst

Dit is een **desktopapplicatie**; het venster is standaard 1120 × 800 px. De
beschikbare breedte wordt benut in plaats van een smalle gecentreerde kolom.

| Breedte  | Layout                                                                                                                                                                                                                              |
| -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ≥ 900 px | **Twee kolommen:** links een **staprail** van 240 px met alle stappen onder elkaar (`position: sticky`), rechts de inhoud. De rail scrollt nooit horizontaal; alle stappen blijven zichtbaar. Het geheel is maximaal 1120 px breed. |
| < 900 px | **Eén kolom:** dezelfde rail wordt een horizontale rij boven de inhoud; de rij scrolt horizontaal als de stappen niet passen.                                                                                                       |
| < 560 px | Kaarten worden één kolom; de navigatieknoppen staan onder elkaar.                                                                                                                                                                   |

De staprail is een `nav` met `aria-label="Stappen"`; elke stap is een gewone
knop met een nummer en de titel. De actieve stap heeft `aria-current="step"` en
de gevulde `primary`-stijl. De rail is ook op het preview-scherm zichtbaar,
zodat de klant van daar direct naar een onderdeel kan springen.

De stijl is geen eigen ontwerp maar **M3 met het Forms-palet**: dat geeft gratis
alle componentengedrag (focus-, hover- en pressed-states, toegankelijke
contrasten) en brengt het Forms-ontwerp vanzelf terug.

---

## 2. Tokenstructuur (M3)

Tokens volgen de M3-indeling: **reference → system → component**. In de code
landen alleen system tokens als CSS-custom-properties; componenten verwijzen
uitsluitend naar tokens, nooit naar hexcodes.

### Kleurrollen (system tokens, licht thema)

| Rol                                  | Waarde    | Gebruik in de app                                                                                                                        |
| ------------------------------------ | --------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `sys.color.primary`                  | `#673AB7` | Selecties (radio/checkbox), focus-underline, primaire knop, voortgangsbalk                                                               |
| `sys.color.on-primary`               | `#FFFFFF` | Tekst/iconen op primary                                                                                                                  |
| `sys.color.surface`                  | `#F0EBF8` | Pagina-achtergrond (Forms-lavendel)                                                                                                      |
| `sys.color.surface-container-lowest` | `#FFFFFF` | Card-achtergrond                                                                                                                         |
| `sys.color.on-surface`               | `#1D1B20` | Vraagtekst, labels                                                                                                                       |
| `sys.color.on-surface-variant`       | `#49454F` | Placeholders ("Jouw antwoord"), hulptekst                                                                                                |
| `sys.color.outline`                  | `#79747E` | Radio-/checkboxrand                                                                                                                      |
| `sys.color.outline-variant`          | `#DADCE0` | Card-rand, input-underline, scheidingslijnen                                                                                             |
| `sys.color.error`                    | `#B3261E` | Validatiefouten (spaarszaam in de PoC)                                                                                                   |
| `custom.color.success`               | `#188038` | Groene check op gevulde kaarten _(eigen rol — M3 heeft standaard geen success-rol; als system token vastgelegd met dezelfde contracten)_ |

### Typografie (M3-typeschaal, Roboto)

| Rol                               | Gebruik                   |
| --------------------------------- | ------------------------- |
| `headline-small` (24/32, regular) | App-titel                 |
| `title-medium` (16/24, medium)    | Vraagtekst op de kaart    |
| `body-large` (16/24)              | Antwoordtekst, invoerveld |
| `label-large` (14/20, medium)     | Knoppen, checkboxlabels   |

### Vorm en hoogte

- Cards: hoekradius 8 px, hoogte 0 (**outline-variant**-rand 1 px — Forms-stijl,
  geen schaduw), padding 16 px. Geen kader om een groep heen.
- Hover op kaart: state layer 8% in `on-surface`; focus: 2 px `primary`-outline.
- Buttons: `shape-corner-full` (pill), conform M3 filled/text buttons.

---

## 3. Anatomie van een kaart

```
┌──────────────────────────────────────────────┐
│                                   ✓          │ ◄ success-check (alleen geldig ingevuld)
│  Wat is je volledige naam?                   │ ◄ title-medium
│                                              │
│  Jouw antwoord______________________         │ ◄ filled text field
└──────────────────────────────────────────────┘
```

- **Check:** Material Symbol `check_circle` in `custom.color.success`, 20 px,
  rechtsboven, `aria-label="Ingevuld"`. Fade-in 150 ms. Verschijnt zodra de
  kaart geldig is (tekst niet-leeg; radio/select/pick-list: ≥ 1 keuze; jaartal:
  vier cijfers binnen `min`/`max`).
- **Spacing:** kaarten 12 px onder elkaar; vraag → antwoord 12 px; radio-opties
  8 px uit elkaar. Binnen een groep dezelfde afstanden.

---

## 4. Componenten (M3 per vraagtype)

| Vraagtype         | M3-component                                 | Details                                                                                                                                                                                                                          |
| ----------------- | -------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Korte/langetekst  | **Filled text field**                        | Underline-stijl zoals Forms: underline 1 px `outline-variant`, bij focus 2 px `primary`; placeholder in `on-surface-variant`                                                                                                     |
| Enkele keuze      | **Radio button**                             | 20 px, rand `outline`; geselecteerd: stip in `primary`; label klikt mee; klikgebied ≥ 44×44 px                                                                                                                                   |
| Jaartal           | **Text field met cijfermasker**              | `<input type="text" inputmode="numeric" maxlength="4">`: vier cijfers, geen spinners of scrollgedrag. Placeholder `JJJJ`. Foutmelding onder het veld bij een ongeldig jaar. Geldt voor het afstudeerjaar en het certificaatjaar. |
| Vrije invoer      | **Textarea**                                 | Vaardigheden: één per regel, geen keuzelijst. De placeholder geeft hooguit een voorbeeld.                                                                                                                                        |
| Periode "van–tot" | Twee datumpickers + **Checkbox "tot nu"**    | Native `<input type="date">`; aangevinkt = tweede veld uitgezet (`outline-variant`) en `tot = "heden"` vastgelegd                                                                                                                |
| Foto              | **Avatar** + **Filled tonal button**         | Ronde preview 64 px, knop "Foto kiezen"; verwijderen via `close`-symbool op de preview. Halve kaart, zodat het contactraster geen lege cel heeft.                                                                                |
| Primaire actie    | **Filled button**                            | Container `primary`, label `on-primary`, pill-vorm                                                                                                                                                                               |
| Secundaire actie  | **Text button**                              | Label in `primary`                                                                                                                                                                                                               |
| Voortgang         | **Linear progress indicator** + **staprail** | Bovenaan de inhoudskolom; track `surface-container-highest`, balk `primary`; procent = deel gevulde kaarten. Links (desktop) of boven (smal) staat de aanklikbare staprail, zodat de klant direct kan springen.                  |

State layers overal conform M3: hover 8%, focus/pressed 12%, in `on-surface` (op
kaarten) of `primary` (op selecties en knoppen).

---

## 5. Statussen

| Status             | Visueel                                     |
| ------------------ | ------------------------------------------- |
| Leeg               | Neutrale kaart, geen check                  |
| Geldig ingevuld    | Groene check rechtsboven                    |
| Fout (later nodig) | Underline in `error` + fouttekst in `error` |

Hervat-scherm en afsluitscherm gebruiken dezelfde kaartaanpak: één kaart, één
vraag, knoppen onder elkaar.

---

## 6. Toegankelijkheid

- Contrast: `on-surface` op wit = 15+:1; `primary` (#673AB7) op wit ≈ 6:1 — WCAG
  AA gehaald.
- De check is nooit de enige informatiedrager: `aria-label="Ingevuld"` +
  voortgangsbalk melden de status aan schermlezers.
- Volledige toetsenbordnavigatie; focusvolgorde kaart voor kaart; zichtbare
  focus-outline in `primary`. De staprail bestaat uit gewone knoppen met
  `aria-current="step"` op de actieve stap.
- Klikgebied van alle keuze-elementen ≥ 44×44 px.

---

## 7. Assets en implementatie-notities

- **Offline verplicht:** de app draait lokaal en mag geen enkele externe aanroep
  doen — dus géén Google-CDN-links (ook geen `<link href="fonts.googleapis…">`).
  Dit is bovendien de GDPR-veilige route: het laden van Google-fonts vanaf hun
  CDN stuurt IP-adressen naar Google en is in de EU al tot een klacht geleid.
- **Iconen:** Material Symbols als self-hosted WOFF2 — bijvoorbeeld via de
  npm-package `material-symbols` (bevat uitsluitend fonts + CSS) of het
  variabele font van fonts.google.com/icons, gebundeld in de app-map. Benodigde
  iconen: `check_circle`, `close`, eventueel `photo_camera`.
- **Logo:** een wit document met een profielsilhouet op een paarse achtergrond.
  De vormen zijn groot en vlak, zodat het merkteken ook op favicon- en
  dock-formaat leesbaar blijft. `src/ui/favicon.svg` is de vectorbron;
  `assets/icons/` bevat de gerenderde app-iconen.
- **Roboto:** zelfde principe — Roboto woff2 meebundelen, of als pragmatische
  PoC-keuze het systeemfont als fallback accepteren
  (`font-family: Roboto, Arial, sans-serif`). Op veel Windows-systemen is Roboto
  niet standaard aanwezig; bij afwijkende rendering in de demo dus font
  meebundelen.
- `tokens.css` bevat uitsluitend de system tokens (§2); componentklassen
  verwijzen alleen naar tokens.
- Card-component is één herbruikbare functie met props: `vraag`, `type`,
  `opties`, `waarde`, `geldig`.
- Layout: raster van twee kolommen op desktop, één kolom op smalle schermen;
  max-width 720 px, gecentreerd; desktop-only voor de PoC.
- Afwijkingen van M3 (bijv. kaartrand op hoogte 0 in plaats van elevation) staan
  bij het component genoteerd als bewuste Forms-adaptatie — niet als bug.

---

## 8. PDF-sjabloon (los van de wizard)

Het PDF-sjabloon is een eigen ontwerp en volgt `docs/voorbeeld-sjabloon-cv.jpg`,
niet de M3-tokens van de wizard:

- Donkere kopband met naam en functietitel; ronde foto linksboven.
- **Grijze zijbalk** vanaf de linkerpaginarand tot de onderkant van de band,
  over de volle hoogte van de pagina. De zijbalk is 184 pt breed (31% van de
  A4-breedte); de tekst erbinnen houdt 20 pt afstand tot beide randen.
- **Naam en functietitel** staan links uitgelijnd op de rand van de
  rechterkolom, niet gecentreerd. Ze staan dus verticaal op één lijn met de
  inhoud rechts.
- Twee kolommen: links contact, vaardigheden, talen en certificaten; rechts
  profiel, werkervaring en opleiding. De rechterkolom begint na de zijbalk plus
  20 pt tussenruimte en houdt 40 pt marge rechts.
- **Sectiekoppen zonder bullet:** alleen de titel in kapitalen en een dunne
  lijn. De inhoud (vaardigheden, taken) houdt gewone bullets.
- **Alleen talen** krijgen een niveau als bolletjes (vijf stippen, gevuld naar
  niveau). Vaardigheden krijgen gewone bullets.
- **Geen referenties** in het sjabloon; certificaten nemen die plek in.
- Heeft de klant een rijbewijs, dan staat het als regel in het contactblok:
  `Rijbewijs: B — Nederland`. Zonder rijbewijs vervalt de regel.
- Lege secties worden overgeslagen; lange teksten breken af binnen de kolom.

---

## 9. Preview vóór export

De preview is een **echte PDF-voorvertoning** in de webview, geen
HTML-benadering: de backend genereert dezelfde PDF als de export en de webview
toont die in een `<iframe>`/`<embed>` met een blob-URL. De preview is read-only.

- **Overflow:** past de inhoud niet op één pagina, dan toont de preview een
  duidelijke waarschuwing met het paginanummer. Meerdere pagina's zijn altijd
  toegestaan; één pagina is het ideaal.
- **Aanpassen:** de klant past alleen **inhoud** aan — tekst inkorten, items
  verwijderen of een sectie uitzetten. De opmaak (font, kleur, kolombreedte)
  blijft vast.
- **Terug naar de wizard:** vanuit de preview gaat de klant terug naar de
  betreffende stap; de preview ververst na elke wijziging.
- **Export:** de knop "Opslaan als PDF en gegevens wissen" gebruikt exact
  dezelfde PDF-bytes als de preview.
- **Bevestiging:** "Afronden en gegevens wissen" opent eerst een M3-basic dialog
  (shape 28 px, titel 24 px, supporting text, actions rechtsonder) met
  "Annuleren" en "Ja, afronden". De waarschuwing zegt dat de gegevens van de
  computer worden verwijderd, dat alleen de PDF overblijft en dat die PDF niet
  opnieuw in de app is in te lezen. Annuleren of Escape breekt het afronden af;
  de focus blijft in de dialoog en keert daarna terug naar de knop.
