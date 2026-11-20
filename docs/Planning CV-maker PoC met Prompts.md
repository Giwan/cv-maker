# Planning document — CV-maker PoC

_Per stap: doel, duur en een kant-en-klare prompt. Prompts zijn geschreven om
direct geplakt te worden in een codeerassistent of als opdrachtomschrijving.
Volgorde is deels vrij: stap 2 en 3 zijn onafhankelijk._

> **Vastgestelde keuzes (19-11-2026):** communicatie via in-process bindings
> (`win.bind()`), niet via REST; permissies
> `--allow-read --allow-write --allow-env`; cv-datamodel = JSON Resume
> (`schema.json`); vragen in `cv-vragen.json` met stabiele `qid`'s; vraageditor
> krijgt import/export; bij afsluiten volgt een bevestigingsscherm voor het
> wissen van gegevens. **Interactiemodel:** hybride — één stap per scherm,
> meerdere kaarten per stap, scrollen binnen de stap. **Conceptopslag:** in de
> app-datamap, niet in de exportmap. **PDF-sjabloon:**
> `docs/voorbeeld-sjabloon-cv.jpg` is de target; alleen talen krijgen
> niveau-bolletjes; certificaten in plaats van referenties. **Iconen en font:**
> inline SVG + systeemfont-stack. **Foto:** kopiëren naar de app-datamap.
> **Afsluiten:** in-app scherm met native `confirm()` als fallback.
> **Vraageditor:** menu-item + route `/beheer`. **Preview:** echte
> PDF-voorvertoning, alleen inhoud aanpassen, meerdere pagina's toegestaan
> (ideaal één). **Tests:** `deno test` voor de pure logica, UI handmatig.
> **Privacy:** platte JSON in de app-datamap, wissen bij afronden/afsluiten.
> **Testmachines:** door de opdrachtgever; build + testscript per OS. Later:
> netwerk-update van vragen en een 24-uurs privacy-timer.

---

## Stap 1 — Venster + UI↔backend-koppeling _(½ dag)_

**Doel:** toolchain bewezen; venster opent; formulier reaching backend.

**Prompt:**

> Maak een minimale desktop-applicatie met Deno ≥ 2.9 (`deno desktop`). Eén
> bestand `main.ts` dat met `Deno.serve()` een HTML-pagina serveert met het
> label "CV-maker PoC". De pagina bevat een formulier met twee invoervelden
> (naam, telefoonnummer) en een knop "Volgende". Bij klikken stuurt de pagina
> via `fetch` een POST naar `/api/check`; de backend antwoordt met JSON
> (`{ ok: true, ontvangen: "<naam>" }`) en de pagina toont de bevestiging. Geen
> opslag, geen frameworks, geen npm-packages. Voeg een `deno.json` toe met
> app-naam en identifier, en een taak `deno task dev` die de app met `--hmr`
> start. Vermeld kort hoe je start en hoe je later crosscompilt naar Windows en
> macOS.
>
> Acceptatie: `deno task dev` (of de gebouwde app) opent een venster met het
> formulier; knopdruk toont de backend-bevestiging; venster sluiten beëindigt
> het proces zonder fouten. Let op: `deno desktop main.ts` compileert alleen en
> opent géén venster.

---

## Stap 2 — Conceptopslag + herstel _(1 dag)_

**Doel:** werk gaat nooit verloren; sessie eindigt bewust.

**Prompt:**

> Breid de app uit met conceptopslag, via in-process bindings (`win.bind()`). Na
> elke (debounced) wijziging schrijft de backend de volledige sessiestatus als
> één JSON-bestand naar de app-datamap:
> `~/Library/Application Support/CV-maker/.concept.json` (macOS) of
> `%APPDATA%\CV-maker\.concept.json` (Windows). Bewust niet in de exportmap: het
> concept bevat persoonsgegevens. Schrijf atomair: eerst naar een tijdelijk
> bestand, dan hernoemen. Bij opstarten: bestaat het conceptbestand, toon dan de
> vraag "Vorige sessie hervatten of wissen?" en handel dienovereenkomstig. Voeg
> aan de wizard een afsluitscherm toe met drie knoppen: "Later verder" (concept
> blijft), "Opslaan als PDF en gegevens wissen" en "Sessie afronden" (concept
> verwijderd, bevestiging getoond). Sluit de gebruiker het venster, toon dan een
> bevestigingsscherm voor het wissen van de gegevens; zonder bevestiging blijft
> het concept staan. Zet de permissies op het dev- én build-commando:
> `deno desktop --allow-read --allow-write --allow-env main.ts` (in `deno.json`
> als taak). `deno.json` kent geen permissieveld; permissies worden bij het
> compileren ingebakken en de paden verschillen per machine. `--allow-env` is
> nodig om de app-datamap te bepalen (`HOME`/`APPDATA`). Geen database, geen
> meerdere sessies.
>
> Acceptatie: invoer overleeft app-herstart; "Sessie afronden" wist het
> conceptbestand; een per ongeluk gesloten venster verliest geen werk; crash
> tijdens het schrijven kan het concept niet beschadigen (test door
> hernoemen-simulatie).

---

## Stap 3 — PDF-export met tweekoloms-sjabloon _(1–2 dagen)_

**Doel:** bewijs van het enige echte technische risico: de tweekoloms-layout in
pdf-lib.

**Prompt:**

> Voeg PDF-export toe met `pdf-lib` (npm-import, backend-zijde); het cv volgt
> het JSON Resume-schema in `schema.json`. Gebruik
> `docs/voorbeeld-sjabloon-cv.jpg` als target: donkere kopband met naam en
> functietitel, ronde foto linksboven, en twee kolommen — links contact,
> vaardigheden, talen (met niveau-bolletjes) en certificaten; rechts profiel,
> werkervaring en opleiding. Geen referenties. Gebruik vaste paginagrootte (A4),
> zorg dat lange teksten afbreken en niet overlopen. Op de afsluitpagina van de
> wizard komt een derde knop: "Opslaan als PDF en gegevens wissen" — genereert
> de PDF naar de exportmap, verwijdert het conceptbestand, en toont het pad van
> het gemaakte bestand. Bestandsnaam: `CV - <naam> - <yyyy-mm-dd HHmm>.pdf`;
> nooit stilzwijgend overschrijven. Prototipeer eerst alléén de layout met
> hardcodet voorbeeldtekst voordat je hem koppelt aan het formulier.
>
> Voeg vóór de export een **echte PDF-voorvertoning** toe: de backend genereert
> de PDF met dezelfde code als de export en geeft de bytes via een binding
> terug; de webview toont ze in een `<iframe>`/`<embed>` met een blob-URL. Werkt
> de ingebouwde PDF-viewer niet, gebruik dan `pdfjs-dist` als fallback. De klant
> past **alleen inhoud** aan (tekst inkorten, items verwijderen, een sectie
> uitzetten), niet de opmaak. Meerdere pagina's zijn altijd toegestaan; de
> preview toont of het op één pagina past en waarschuwt bij overflow. Ideaal is
> één pagina.
>
> Acceptatie: PDF opent in elke PDF-lezer op Windows en macOS; kolommen staan
> netjes; geen afgekapte tekst bij lange invoer; bestandsnaam bevat de naam van
> de persoon; de preview toont dezelfde PDF als de export en waarschuwt
> zichtbaar bij overflow naar pagina 2.

---

## Stap 4 — Vraageditor _(1–2 dagen)_

**Doel:** vragen beheerbaar zonder JSON te editen.

**Prompt:**

> Bouw in de app een apart beheerscherm: de vraageditor. Het scherm leest en
> schrijft `cv-vragen.json` in de per-user app-datamap; de standaardset is
> meegebakken en read-only, de editor werkt op de overschrijfbare kopie. Elke
> vraag krijgt een stabiele `qid`. Ondersteun de vraagtypen: korte/langetekst,
> enkele keuze (radio, met optielijst toevoegen/verwijderen), pick-list
> (meerdere antwoorden), en periode "van–tot" (twee datumvelden plus vinkje
> "heden", dat `tot = "heden"` zet in het datamodel:
> `type Periode = { van: string; tot: string | "heden" }`). Stappen zijn
> sleep-sorteerbaar. Voeg een import- en exportfunctie toe: exporteer het
> vragenbestand als los overdraagbaar bestand en importeer dat in een andere
> versie van de app; bij import worden bestaande antwoorden hergebruikt op
> `qid`, nieuwe vragen blijven leeg. Valideer het JSON vóór het wegschrijven en
> toon een duidelijke foutmelding bij ongeldige invoer. Laat de wizard de vragen
> dynamisch renderen op basis van dit bestand — geen hardgecodeerde stappen
> meer.
>
> Acceptatie: een nieuwe vraag in de editor verschijnt na opslaan in de wizard;
> "van–tot + heden" slaat correct op; ongeldig JSON kan niet weggeschreven
> worden; geëxporteerde vragen zijn in een andere build te importeren en
> hergebruiken bestaande antwoorden op `qid`.

---

## Stap 5 — Wizard-ontwerp + toegankelijkheid _(2–3 dagen)_

**Doel:** het demo-waardige deel: ontwerp en gebruiksgemak.

**Prompt:**

> Herontwerp de wizard volgens het PoC-doel: grote knoppen en grote tekst, één
> onderwerp per stap, meerdere kaarten per stap (scrollen binnen de stap),
> duidelijke voortgangsbalk, altijd terug en vooruit kunnen, niets van de invoer
> raakt weg tijdens de sessie. Pick-lists voor vaardigheden en certificaten met
> zoekfunctionaliteit; foto-upload via bestandskeuze met directe voorvertoning.
> Toegankelijkheid: volledige toetsenbordnavigatie, labels op alle velden,
> zichtbare focus-indicatoren, WCAG-conform contrast, schaalbare tekst. Lege
> secties worden overgeslagen in de PDF-rendering (alleen ingevulde informatie
> tonen). Maak de UI-styling centraal in één stylesheet.
>
> Acceptatie: wizard is volledig bedienbaar met alleen het toetsenbord; de
> volumeknop van het OS verandert niets aan de UI-schaal (tekst schaalt mee met
> systeeminstelling); cv toont alleen ingevulde secties.

---

## Stap 6 — Cross-compile + distributie _(1 dag)_

**Doel:** twee draaiende builds, downloadbaar.

**Prompt:**

> Stel de crosscompilatie in voor Windows en macOS vanaf één bouwmachine met
> `deno desktop --all-targets`. Documenteer per OS: het te produceren bestand,
> waar het neergezet wordt (gedeelde map of downloadlocatie), en de
> startinstructie voor het personeel. Test beide builds op een echte machine van
> elk OS. Controleer of de exportmap per OS correct wordt bepaald (geen
> hardgecodeerde paden).
>
> Acceptatie: een onafhankelijke persoon kan op Windows én macOS, met alleen de
> instructies, de app downloaden, starten, een cv maken en het PDF-bestand in de
> exportmap vinden.

---

## Stap 7 — PoC-demonstratie _(½ dag)_

**Doel:** het proof of concept bewijzen, niet presenteren.

Vastleggen als demonstratiescenario (geen prompt nodig, maar wel voor te
bereiden):

1. Start de app op een schone computer (geen dev-tools).
2. Maak een cv met een klant-rolspeler: tekst, radio, pick-list, periode met
   "heden", foto.
3. Sluit het venster → kies ervoor de gegevens te bewaren → herstart →
   "hervatten" → werk is er nog.
4. Exporteer PDF, wijs de bestandslocatie aan.
5. Rond af → concept is weg; wijs de app-datamap (concept) en de exportmap (PDF)
   aan.
6. Evalueer: tijd per cv, eerste reactie van personeel en rolspeler.

---

## Totale omvang en doorloop

| Fase   | Inhoud                                                  | Indicatie  |
| ------ | ------------------------------------------------------- | ---------- |
| Week 1 | Stappen 1–3: fundament + conceptopslag + PDF (de spike) | ~3–4 dagen |
| Week 2 | Stappen 4–5: vraageditor + wizard-ontwerp               | ~4–5 dagen |
| Week 3 | Stap 6 + 7: distributie + demonstratie                  | ~1,5 dag   |

**Exit-criterium per stap:** acceptatiecriteria gehaald op Windows én macOS, of
expliciet als bekend probleem weggezet. Eén stap tegelijk; niet verder dan de
openstaande acceptatiecriteria.

**Bekende randen:** `deno desktop` is een jonge toolchain — verwacht de meeste
wrijving in stap 1 en 6, niet in de webwerkstappen. Auto-update op Windows
bestaat niet; geen onderdeel van de PoC.

---

## Latere uitbreidingen _(na de PoC)_

- Netwerk-update van het vragenbestand (admin-push), als één
  distributiemechanisme met app-updates.
- 24-uurs privacy-timer: de applicatie sluit na maximaal 24 uur automatisch af
  en verwijdert de gegevens.
- DOCX-export op hetzelfde datamodel (JSON Resume).
