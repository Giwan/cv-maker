# Planning — CV-maker

_De pilot is afgerond en de PoC is goedgekeurd — het project gaat verder. Dit
document volgt de voortgang: wat de pilot heeft opgeleverd en wat er nog moet.
De actuele stand van de code staat in [architecture.md](architecture.md) en de
ontwerpbeslissingen in §9 van het [Datamodel](Datamodel%20CV-maker.md)._

---

## Pilot — afgerond

| Stap | Inhoud                             | Status                                                              |
| ---- | ---------------------------------- | ------------------------------------------------------------------- |
| 1    | Venster + UI↔backend-koppeling     | ✅ gebouwd                                                          |
| 2    | Conceptopslag + herstel            | ✅ gebouwd                                                          |
| 3    | PDF-export met tweekoloms-sjabloon | ✅ gebouwd                                                          |
| 4    | Vraageditor                        | ✅ gebouwd                                                          |
| 5    | Wizard-ontwerp + toegankelijkheid  | ✅ gebouwd                                                          |
| 6    | Cross-compile + distributie        | ⏳ deels — builds cross-compilen, nog niet op echte machines getest |
| 7    | PoC-demonstratie                   | ✅ uitgevoerd; PoC goedgekeurd                                      |

---

## Nog te doen

| # | Feature                                        | Status     | Hangt af van |
| - | ---------------------------------------------- | ---------- | ------------ |
| 1 | Windows-versie afronden en testen              | ⏳ bezig   | —            |
| 2 | E-mail met PDF/DOCX vóór het wissen            | 🔲 ontwerp | 4 (DOCX)     |
| 3 | Eerder gemaakt cv inlezen en verder bewerken   | 🔲 ontwerp | —            |
| 4 | DOCX-export                                    | 🔲 ontwerp | —            |
| 5 | Ondersteuning voor meerdere templates          | 🔲 ontwerp | —            |
| 6 | Centraal vragenbeheer (organisatie, bijv. UWV) | 🔲 ontwerp | —            |

### 1. Windows-versie afronden en testen

De cross-compile werkt (`deno task build:all`), maar de builds zijn nog niet op
echte machines gedraaid. Te verifiëren op Windows: de exportmap- en
app-datamappaden, de PDF-preview in WebView2 (blob-URL in een iframe; de
terugvaloptie is `pdfjs-dist` op canvas), de afsluitflow en de OS-tekstschaling.
Daarna de acceptatietest: een onafhankelijke gebruiker maakt op Windows én macOS
een cv met alleen de instructies.

Acceptatiescript (uit de pilot-demonstratie):

1. Start de app op een schone computer (geen dev-tools).
2. Maak een cv met een klant-rolspeler: tekst, radio, keuzelijst, periode met
   "heden", foto.
3. Sluit het venster → kies ervoor de gegevens te bewaren → herstart →
   "hervatten" → werk is er nog.
4. Exporteer de PDF en wijs de bestandslocatie aan.
5. Rond af → concept is weg; wijs de app-datamap (concept) en de exportmap (PDF)
   aan.
6. Evalueer: tijd per cv, eerste reactie van personeel en rolspeler.

Desktopacceptatie blijft een afzonderlijke, handmatige stap. Voor macOS worden
**development (`deno task dev`) en de productiebundel (`dist/CV-Maker.app`)
apart** beoordeeld. Draai vooraf `deno task verify` en
`deno task desktop:check`; gebruik `deno task desktop:doctor` terwijl de
betreffende app draait bij twijfel over naamgeving. Noteer Deno-/macOS-versie,
dev of productie, datum en waarneming. Een geslaagde metadata-/opstartcontrole
vinkt deze visuele stappen niet af:

- [ ] Naam in Cmd+Tab is `CV-Maker` (dev en productie afzonderlijk).
- [ ] Dock toont de juiste naam en het bedoelde icoon (dev en productie).
- [ ] Applicatiemenu toont de bedoelde naam en Afsluiten werkt (dev en
      productie).
- [ ] Bewaren en afsluiten, herstarten en hervatten werken zonder dubbele
      instantie.

Voor Windows worden taakbalk/Alt+Tab, icoon, venstertitel en afsluiten apart op
een echte Windows-machine beoordeeld. De macOS-taken geven daar geen native
succes en vervangen deze acceptatie niet. Deze lijst blijft open totdat de
betreffende waarnemingen daadwerkelijk zijn vastgelegd.

### 2. E-mail met PDF/DOCX vóór het wissen

De app wist het concept bij afronden — bewust, voor de privacy. Daardoor is de
geëxporteerde PDF het enige dat overblijft, en die staat op de computer van de
vestiging. De klant moet het cv ook zelf mee kunnen nemen: bij het afronden een
e-mail sturen met de PDF (en straks de DOCX) als bijlage, vóór de gegevens
worden gewist.

Dit is de eerste feature die het offline-uitgangspunt doorbreekt. Te ontwerpen:

- **Verzendwijze.** Een `mailto:`-link kan geen bijlagen meesturen, dus de keuze
  is: SMTP integreren (server van de organisatie, met inloggegevens in beheer)
  of het bestand eerst opslaan en de mail handmatig laten versturen. SMTP vraagt
  netwerktoegang en beheer van credentials — dat raakt de permissies en het
  beveiligingsmodel.
- **Vanaf-adres.** Verstuurt de vestiging (één organisatie-adres) of namens de
  medewerker?
- **Privacy.** Het e-mailadres van de klant is al een veld in de wizard; na het
  versturen wissen we alles zoals nu. De verzonden mail zelf valt buiten de app
  — dat moet expliciet in de privacyafweging.
- **Volgorde bij afronden:** eerst mailen en bevestigen dat dat gelukt is, dan
  pas wissen. Een mislukte verzending mag het concept niet wissen.

### 3. Eerder gemaakt cv inlezen en verder bewerken

Als gebruiker wil ik een eerder gemaakt cv inlezen en verder bewerken. Nu is dat
onmogelijk: bij afronden wordt het concept gewist en de PDF is niet terug om te
zetten naar antwoorden.

De natuurlijke vorm: bij de export naast de PDF ook een **databestand** in de
exportmap schrijven (de antwoorden op `qid`, hetzelfde formaat als het concept).
De wizard krijgt een optie "bestaand cv openen" die zo'n bestand inleest als
nieuw concept; daarna is alles weer te bewerken en opnieuw te exporteren. De
`qid`-regels dekken wat er gebeurt als het vragenbestand intussen is gewijzigd.
Te ontwerpen:

- **Bestandsvorm.** Conceptformaat hergebruiken of een eigen exportenvelop zoals
  bij het vragenbestand (§7 van het [Datamodel](Datamodel%20CV-maker.md))? De
  foto moet mee — alleen de bestandsnaam in het databestand is niet genoeg als
  de app-datamap al is leeggemaakt.
- **Privacy.** Dit bestand bevat wéér alle persoonsgegevens; in de exportmap is
  dat de keuze van de klant, maar de afrondflow moet dat expliciet maken.
- **Teruglezen uit DOCX/PDF** is een alternatief zonder extra bestand, maar
  verliesachtig en fragiel; niet de voorkeur.

### 4. DOCX-export

Naast de PDF een bewerkbaar Word-document exporteren, op hetzelfde JSON
Resume-document als bron. Organisaties die cv's nabewerken of in een eigen
huisstijl gieten, hebben aan een PDF niets. Open keuze: formaatkeuze bij
afronden (PDF, DOCX of beide) en welke docx-bibliotheek zonder
npm-infrastructuur in Deno past.

### 5. Ondersteuning voor meerdere templates

Nu is er één sjabloon, hard opgebouwd in `src/pdf/`. De scheiding tussen
datamodel (JSON Resume) en rendering is er al; een template wordt dan een eigen
renderer achter de gemeenschappelijke ingang `renderSession`. Te ontwerpen: hoe
templates worden geregistreerd, waar de klant of het beheer er een kiest, en hoe
de preview per template werkt.

### 6. Centraal vragenbeheer voor een organisatie (voorbeeld UWV)

Nu staat het vragenbestand lokaal per machine en gaat import/export met de hand
via JSON-bestanden. Voor een organisatie met meerdere vestigingen is één
centrale bron nodig waar werkplekken het vragenbestand vandaan halen (admin-push
of netwerk-update), met versiebeheer en een offline-fallback op het laatst
opgeslagen bestand. De `qid`-regels (§7 van het
[Datamodel](Datamodel%20CV-maker.md)) dekken al wat er met lopende concepten
gebeurt bij een update. Te ontwerpen: waar de bron staat (netwerkshare, interne
server), hoe werkplekken authenticeren en hoe een update wordt uitgerold.

### Kleinere v2-ideeën

- 24-uurs privacy-timer: de app sluit na maximaal 24 uur en wist de gegevens.
- Versleuteling van het conceptbestand.
