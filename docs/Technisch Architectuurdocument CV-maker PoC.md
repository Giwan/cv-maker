# Technisch Architectuurdocument — CV-maker PoC

_Versie 1.3 — 19 november 2026. Beknopte versie voor de pilot; uitbreidingen
voor latere versies staan apart genoemd._

_Vastgestelde keuzes: communicatie via in-process bindings (`win.bind()`);
cv-datamodel = JSON Resume (`schema.json`); vragen in `cv-vragen.json` met
stabiele `qid`'s; permissies `--allow-read --allow-write --allow-env`;
bevestiging bij afsluiten voor het wissen van gegevens. Interactiemodel hybride
(stap + kaarten); concept in de app-datamap; PDF-sjabloon volgens
`docs/voorbeeld-sjabloon-cv.jpg`; iconen als inline SVG met systeemfont; foto in
de app-datamap; preview als echte PDF; tests met `deno test` voor de pure
logica; concept als platte JSON (wissen bij afronden/afsluiten). Later:
netwerk-update van vragen en een 24-uurs privacy-timer._

---

## 1. In het kort

De pilot is een **proof of concept**: laten zien hoe de invoer werkt, hoe het
ontwerp voelt en hoe gemakkelijk een klant met behulp van personeel een
Nederlands cv maakt. De app moet functioneel zijn, maar bewust mager: één
sjabloon, PDF-export, geen overtollige functies.

De app is een klein desktopprogramma dat lokaal op de computer draait (Windows
én macOS). Alles blijft op die computer: er wordt niets verstuurd of online
gezet. Werk kan niet zomaar verloren gaan — de app bewaart het huidige invulwerk
automatisch als conceptbestand en wist dat zodra de sessie is afgerond. Bij het
afsluiten van de app vraagt de app expliciet of de gegevens gewist mogen worden;
pas na bevestiging verdwijnen ze. Alleen het geëxporteerde cv-bestand blijft
daarna over, in één vaste map. Het cv zelf volgt het
[JSON Resume](https://jsonresume.org)-schema (`schema.json`).

---

## 2. Architectuur

```
Instellingscomputer (Windows / macOS)
└── CV-maker desktop-app (Deno ≥ 2.9, "deno desktop")
    ├── Webview-venster  ◄── OS-eigen browsermotor, localhost-only
    │   ├──  Wizard: invulschermen voor de klant
    │   └──  Vraageditor: beheerscherm voor vragen (zie §3.4)
    │        └── import/export van cv-vragen.json
    └── Deno-runtime (TypeScript)
        ├── win.bind(): in-process koppeling met de webview (geen REST)
        ├── conceptopslag: 1 JSON-bestand, autosave (app-datamap)
        ├── PDF-generatie (pdf-lib) → exportmap
        ├── cv-vragen.json (app-datamap; default meegebakken in de build)
        └── cv-datamodel = JSON Resume (schema.json)
```

Geen internet nodig, geen server, geen database. De interne server van de app
luistert uitsluitend op het eigen apparaat (127.0.0.1) en is per ontwerp niet
van buitenaf bereikbaar.

---

## 3. Onderdelen _(technisch)_

### 3.1 Runtime

| Onderdeel        | Keuze                                                                                                       |
| ---------------- | ----------------------------------------------------------------------------------------------------------- |
| Runtime          | Deno ≥ 2.9 met `deno desktop`                                                                               |
| Backend          | OS-webview (WebView2 op Windows, WebKit op macOS) — kleine binaries, cross-compile vanaf één machine        |
| Taal             | TypeScript voor UI en logica                                                                                |
| Communicatie     | In-process bindings (`win.bind()`); `Deno.serve()` serveert alleen de shell. Alle logica testbaar zonder UI |
| Datamodel cv     | JSON Resume (`schema.json`)                                                                                 |
| Datamodel vragen | Eigen schema in `cv-vragen.json`, met stabiele `qid`'s per vraag                                            |

De bindings vervoeren JSON. Binaire gegevens (foto's en PDF's) gaan daarom als
`{ __bytes: base64 }` over de lijn; beide transports (bindings en REST)
gebruiken dezelfde vorm. Zie `src/transport/encoding.ts` en
`src/transport/bridge.ts`.

### 3.2 Wizard (klant-zijde)

Gewone web-UI: grote knoppen, stap-voor-stap, altijd terug. Pick-lists voor
vaardigheden en certificaten; foto via bestandskeuze. Toegankelijkheid
(toetsenbord, contrast, schaalbare tekst) zit ingebakken in de v1-build.

### 3.3 Conceptopslag en sessie-einde

RAM-only (alles weg bij venster sluit) is te fragiel voor de doelgroep: een per
ongeluk gesloten venster kost alle ingetypte werk en frustreert bij eerste
gebruik. Daarom:

1. **Autosave:** de volledige sessiestatus wordt bij elke stap weggeschreven als
   één conceptbestand in de **app-datamap**
   (`~/Library/Application Support/CV-maker/.concept.json` op macOS,
   `%APPDATA%\CV-maker\.concept.json` op Windows). Bewust niet in de exportmap:
   het concept bevat persoonsgegevens en de exportmap is de map die het
   personeel deelt en opruimt.
2. **Herstel bij herstart:** bestaat het conceptbestand bij het opstarten, dan
   vraagt de app: _"Vorige sessie hervatten of wissen?"_. Per ongeluk
   wegwerpwork is er niet; opzettelijk wissen is altijd mogelijk.
3. **Expliciete afronding:** het afsluitscherm van de wizard biedt _"Opslaan als
   PDF en gegevens wissen"_ en _"Later verder"_. "Later verder" bewaart het
   conceptbestand; afronden wist het — de gegevens verdwijnen pas wanneer de
   sessie bewust afgerond wordt.
4. **Bevestiging bij afsluiten:** sluit de gebruiker het venster, dan verschijnt
   een bevestigingsscherm voor het wissen van de gegevens. Zonder bevestiging
   blijft het conceptbestand staan, zodat een per ongeluk gesloten venster geen
   werk kost.
5. **Vangnet:** het concept ligt in de app-datamap en wordt door de app zelf
   verwijderd bij afronden en bij een bevestigd afsluiten. De 24-uurs timer (v2)
   dekt crashes en geforceerd afsluiten af. De exportmap met PDF's valt al onder
   de bestaande opschoonchecklist.

Geen database, geen meerdere sessies, geen versiegeschiedenis: precies één
conceptbestand, heroverwriten bij elke stap.

**Gewijzigde vragen.** Vragen hebben een stabiele `qid`. Wordt een nieuw
vragenbestand ingeladen, dan hergebruikt de app de antwoorden die op `qid`
matchen; nieuwe vragen blijven leeg en antwoorden zonder bijbehorende vraag
blijven bewaard (niet stilzwijgend gewist).

**Latere uitbreiding (niet in de PoC).** Een tijdslot van maximaal 24 uur dat de
applicatie automatisch afsluit en de gegevens verwijdert, als privacyvangnet
voor gedeelde computers.

Niet-ingevulde secties worden bij rendering overgeslagen (randgeval-principe);
gaten bespreekt de interviewer — daarvoor is geen code nodig.

### 3.4 Vraageditor (beheer-zijde)

Eén apart scherm in de app waarmee de vragen worden opgesteld. Handmatig JSON
bewerken is te foutgevoelig — zeker bij radio-opties en datumreeksen. De editor
biedt:

| Vraagtype              | Ondersteuning                                                            |
| ---------------------- | ------------------------------------------------------------------------ |
| Korte/langetekst       | invoerveld met label                                                     |
| Enkele keuze (radio)   | optielijst toevoegen/verwijderen                                         |
| Keuzelijst (pick-list) | zoals radio, meerdere antwoorden                                         |
| Periode "van–tot"      | twee datumvelden + vinkje _"heden"_ → zet `tot = heden` in het datamodel |
| Volgorde               | slepen om stappen te herordenen                                          |

Het scherm is de enige plek waar vragen worden beheerd; handmatig JSON bewerken
is niet nodig. De editor schrijft `cv-vragen.json` in de per-user app-datamap
(de standaardset is meegebakken in de build en blijft read-only; de editor werkt
op de overschrijfbare kopie). Bij het schrijven wordt het JSON eerst
gevalideerd.

**Import/export.** De vraageditor kan het vragenbestand exporteren naar een los,
overdraagbaar bestand en dat in een andere versie van de app weer importeren. Zo
draag je nieuwe vragen over tussen builds zonder de app opnieuw te compileren.
Bij import worden bestaande antwoorden hergebruikt op `qid` (zie §3.3). Op
termijn kan dit importbestand ook via een netwerk-update worden aangeleverd; in
de PoC blijft het bij een lokaal bestand.

```ts
type Periode = { van: string; tot: string | "heden" };
```

### 3.5 Export

**v1: alleen PDF**, rechtstreeks gegenereerd in de backend met `pdf-lib`,
geschreven naar de vaste exportmap (standaard `Documenten\CV-exports`; macOS
`~/Documents/CV-exports`). Het cv dat wordt weggeschreven volgt `schema.json`
(JSON Resume); de PDF wordt uit dat model gerenderd. Het sjabloon is
`docs/voorbeeld-sjabloon-cv.jpg`: donkere kopband met naam en functietitel,
ronde foto linksboven, en twee kolommen — links contact, vaardigheden, talen
(met niveau-bolletjes) en certificaten; rechts profiel, werkervaring en
opleiding. **Geen referenties** in het sjabloon. De DOCX-variant met
meerkoloms-layout kost meer werk en staat bewust in een latere versie (v2), op
hetzelfde datamodel. Bestandsnaam: `CV - <naam> - <yyyy-mm-dd HHmm>.pdf`; een
bestaand bestand wordt nooit stilzwijgend overschreven. Foto's worden als
JPEG/PNG ingesloten en opgeruimd bij afronden/wissen.

### 3.6 Preview vóór export

De wizard toont vóór de export een **echte PDF-voorvertoning**. De backend
genereert de PDF met dezelfde `pdf-lib`-code als de export en geeft de bytes via
een binding terug; de webview toont ze in een `<iframe>`/`<embed>` met een
blob-URL. Werkt de ingebouwde PDF-viewer van de webview niet, dan is
`pdfjs-dist` (canvas-rendering) de fallback. De preview is read-only; aanpassen
gebeurt in de wizard.

De klant past **alleen inhoud** aan (tekst inkorten, items verwijderen, een
sectie uitzetten), niet de opmaak. Meerdere pagina's zijn altijd toegestaan; de
preview toont of het op één pagina past en waarschuwt bij overflow. Ideaal is
één pagina, maar dat is een doel, geen harde eis.

### 3.7 Tests

`deno test` dekt de pure logica: het JSON Resume-mapping, de validator, de
atomaire schrijf/lees van het concept en het hergebruik van antwoorden op `qid`.
De UI en de visuele PDF-kwaliteit worden handmatig beoordeeld. Geen extra
testdependency; `deno test` zit ingebouwd.

---

## 4. Beveiliging en gegevensstromen

- Netwerk: geen in de PoC; de interne server bindt alleen op 127.0.0.1 en is
  niet extern bereikbaar. (Een latere netwerk-update van vragen is de enige
  voorziene uitzondering.)
- Bestandssysteem: de build krijgt `--allow-read --allow-write --allow-env` (als
  CLI-flag op het `deno desktop`-commando; `deno.json` kent geen permissieveld).
  Bewust breder dan één map: `deno desktop` bakt permissies in bij het
  compileren en kent geen runtime-toestemmingsvraag, terwijl de thuismap per
  machine verschilt. `--allow-env` is nodig om de app-datamap te bepalen
  (`HOME`/`APPDATA`). Er wordt uitsluitend in de app-datamap en de exportmap
  gelezen/geschreven.
- Gegevens: niets verlaat de machine; geen analytics of telemetrie.
- Restgegevens op gedeelde computers worden beheerst door: automatisch wissen
  bij afronding (§3.3), wissen bij bevestigd afsluiten, en de bestaande
  opschoonchecklist voor de exportmap. De 24-uurs timer (v2) is het vangnet voor
  crashes.
- Toestemming/consent: **niet in de pilot**; op te nemen in de eerste
  productieversie, tekst dan te bevestigen met de privacyverantwoordelijke.

---

## 5. Distributie

Voor de pilot is geen installer of ondertekening nodig. De app wordt als
**downloadbaar bestand** beschikbaar gesteld (bijvoorbeeld een gedeelde map of
downloadpagina); wie het bestand ophaalt, kan het direct draaien op Windows of
macOS. Per besturingssysteem is er een aparte build; beide zijn vanaf één
bouwmachine te crosscompilen.

Bij een eventuele demo op vreemde Macs is notarisatie met een Apple Developer ID
alsnog nodig — alleen regelen als dat scenario zich voordoet.

---

## 6. Scope

**In de pilot (PoC):** wizard-ontwerp en gebruiksgemak demonstreren · één
tweekoloms CV-sjabloon · PDF-export · conceptopslag met hervatten/wissen ·
vraageditor met import/export · bevestiging bij afsluiten · downloadbare
distributie.

**Bewust uitgesteld:**

| Item                                                     | Wanneer                                                                                |
| -------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| DOCX-export                                              | v2 — nadat de PDF-flow bevalt                                                          |
| Consent-checkbox                                         | eerste productieversie                                                                 |
| 24-uurs privacy-timer (auto-afsluiten + gegevens wissen) | v2                                                                                     |
| Volledig automatische opruiming van exports              | v2                                                                                     |
| Netwerk-update van vragen                                | v2 — als één distributiemechanisme ontwerpen (auto-update bestaat nog niet op Windows) |
| Meertalige vragen, extra sjablonen                       | v2, alleen als de kernflow in de pilot bewezen is                                      |

---

## 7. Risico's

| Risico                                                        | Mitigatie                                                                                                                                                                                                           |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `deno desktop` is jonge toolchain                             | Spike-week vooraf: build, export, conceptopslag en draaien op beide OS'en bewijzen. Browser-variant is een fallback zonder herschrijven van de UI                                                                   |
| Ingebakken permissies en per-machine paden                    | Bewust `--allow-read --allow-write --allow-env`; alleen app-datamap en exportmap gebruiken                                                                                                                          |
| Conceptbestand blijft achter na crash of geforceerd afsluiten | Herstelvraag bij herstart (§3.3); bevestiging bij normaal afsluiten; 24-uurs timer als latere mitigatie. Het concept staat in de app-datamap en valt dus niet onder de bestaande opschoonchecklist van de exportmap |
| Tweekoloms-PDF-layout kost renderwerk                         | Prototype dit eerst; pdf-lib geeft volledige positionele controle                                                                                                                                                   |
| Demo op vreemde Macs                                          | Notarisatie alleen regelen als dit scenario speelt                                                                                                                                                                  |
