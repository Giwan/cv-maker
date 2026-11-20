# Design document — CV-maker PoC (wizard-stijl)

_Versie 2.1 — 19 november 2026. Designsysteme: **Material Design 3**
(m3.material.io), met de Google Forms-look als uitgangspunt: purper als primair,
kaarten met outline, filled text fields._

---

## 1. Ontwerpprincipe

Eén vraag = één **card**. Per kaart: vraag + antwoordelement. Geldig ingevulde
kaarten tonen rechtsboven een **groene check** (Material Symbol `check_circle`).

**Interactiemodel (beslist):** hybride. Eén **stap** per scherm, met meerdere
kaarten per stap in één kolom; binnen de stap scrollt het formulier. Het
personeel leest mee, de klant ziet nooit een muur van alle vragen tegelijk. De
voortgangsbalk telt stappen, niet kaarten. Een **groep** (bijv. werkervaring) is
binnen een stap een herhaalbaar blok met "toevoegen"/"verwijderen"-knoppen; de
kaarten binnen de groep volgen dezelfde kaartaanpak.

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
  geen schaduw), padding 24 px.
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
  kaart geldig is (tekst niet-leeg; radio/pick-list: ≥ 1 keuze).
- **Spacing:** kaarten 16 px onder elkaar; vraag → antwoord 16 px; radio-opties
  8 px uit elkaar.

---

## 4. Componenten (M3 per vraagtype)

| Vraagtype         | M3-component                             | Details                                                                                                                                                                                                      |
| ----------------- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Korte/langetekst  | **Filled text field**                    | Underline-stijl zoals Forms: underline 1 px `outline-variant`, bij focus 2 px `primary`; placeholder in `on-surface-variant`                                                                                 |
| Enkele keuze      | **Radio button**                         | 20 px, rand `outline`; geselecteerd: stip in `primary`; label klikt mee; klikgebied ≥ 44×44 px                                                                                                               |
| Pick-list         | **Checkbox**                             | Vierkant, zelfde kleurgedrag; meerdere selecties; bij > 8 opties een zoekveld (eigen component, Forms-stijl); een veld "Eigen toevoegen" laat de klant een eigen optie toevoegen zonder de lijst te wijzigen |
| Periode "van–tot" | Twee text fields + **Checkbox "tot nu"** | Aangevinkt = tweede veld uitgezet (`outline-variant`) en `tot = "heden"` vastgelegd                                                                                                                          |
| Foto              | **Avatar** + **Filled tonal button**     | Ronde preview 64 px, knop "Foto kiezen"; verwijderen via `close`-symbool op de preview                                                                                                                       |
| Primaire actie    | **Filled button**                        | Container `primary`, label `on-primary`, pill-vorm                                                                                                                                                           |
| Secundaire actie  | **Text button**                          | Label in `primary`                                                                                                                                                                                           |
| Voortgang         | **Linear progress indicator**            | Bovenaan; track `surface-container-highest`, balk `primary`; procent = deel gevulde kaarten                                                                                                                  |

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
  focus-outline in `primary`.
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
- **Roboto:** zelfde principe — Roboto woff2 meebundelen, of als pragmatische
  PoC-keuze het systeemfont als fallback accepteren
  (`font-family: Roboto, Arial, sans-serif`). Op veel Windows-systemen is Roboto
  niet standaard aanwezig; bij afwijkende rendering in de demo dus font
  meebundelen.
- `tokens.css` bevat uitsluitend de system tokens (§2); componentklassen
  verwijzen alleen naar tokens.
- Card-component is één herbruikbare functie met props: `vraag`, `type`,
  `opties`, `waarde`, `geldig`.
- Layout: één kolom, max-width 720 px, gecentreerd; desktop-only voor de PoC.
- Afwijkingen van M3 (bijv. kaartrand op hoogte 0 in plaats van elevation) staan
  bij het component genoteerd als bewuste Forms-adaptatie — niet als bug.

---

## 8. PDF-sjabloon (los van de wizard)

Het PDF-sjabloon is een eigen ontwerp en volgt `docs/voorbeeld-sjabloon-cv.jpg`,
niet de M3-tokens van de wizard:

- Donkere kopband met naam en functietitel; ronde foto linksboven.
- Twee kolommen: links contact, vaardigheden, talen en certificaten; rechts
  profiel, werkervaring en opleiding.
- **Alleen talen** krijgen een niveau als bolletjes (vijf stippen, gevuld naar
  niveau). Vaardigheden krijgen gewone bullets.
- **Geen referenties** in het sjabloon; certificaten nemen die plek in.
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
