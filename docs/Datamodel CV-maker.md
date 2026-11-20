# Datamodel — CV-maker

_Versie 0.1 — 19 november 2026. Ontwerp vóór de code. Hoort bij het Technisch
Architectuurdocument v1.3 en `design.md` v2.1._

---

## 1. Doel en uitgangspunten

Dit document legt het contract vast tussen de drie soorten data in de app:

1. **Vraagdefinities** — wat er gevraagd wordt (beheer-zijde).
2. **Sessiestatus** — wat de klant heeft ingevuld (autosave).
3. **Het cv** — het eindproduct, volgens [JSON Resume](https://jsonresume.org)
   (`schema.json`).

Uitgangspunten:

- **Antwoorden worden op `qid` opgeslagen**, niet als JSON Resume. Daardoor
  overleeft invoer een nieuw vragenbestand: dezelfde `qid` = dezelfde vraag.
- **Eén bron van waarheid per gegeven.** De vraagdefinitie bepaalt het label,
  het type en de plek in het cv; de sessiestatus bevat alleen antwoorden.
- **Geen database.** Twee JSON-bestanden en één PDF per sessie.
- **Alles lokaal.** Geen netwerk, geen externe assets.

---

## 2. Bestanden en hun rollen

| Bestand                               | Rol                       | Locatie                                           | Levensduur                             |
| ------------------------------------- | ------------------------- | ------------------------------------------------- | -------------------------------------- |
| `cv-vragen.json`                      | Vraagdefinities (beheer)  | app-datamap; standaardset meegebakken in de build | Blijft staan tot de editor hem wijzigt |
| `.concept.json`                       | Sessiestatus (antwoorden) | app-datamap                                       | Tot afronden of wissen                 |
| `CV - <naam> - <yyyy-mm-dd HHmm>.pdf` | Eindproduct               | exportmap                                         | Blijft staan                           |

- **App-datamap** (per gebruiker): `~/Library/Application Support/CV-maker/`
  (macOS), `%APPDATA%\CV-maker\` (Windows).
- **Exportmap**: `~/Documents/CV-exports/` (macOS),
  `%USERPROFILE%\Documents\CV-exports\` (Windows).

> **Beslist (Q2):** het concept staat in de **app-datamap**, niet in de
> exportmap. Het concept bevat persoonsgegevens en hoort niet in de map die het
> personeel als "exports" deelt of opruimt. De PDF gaat wél naar de exportmap.

---

## 3. `cv-vragen.json` — vraagdefinities

### 3.1 Vorm

```json
{
  "schemaVersion": 1,
  "id": "nl-standaard",
  "version": 1,
  "title": "CV-maker standaardvragen",
  "locale": "nl-NL",
  "updatedAt": "2026-11-19T00:00:00.000Z",
  "steps": []
}
```

| Veld            | Type              | Verplicht | Betekenis                                            |
| --------------- | ----------------- | --------- | ---------------------------------------------------- |
| `schemaVersion` | number            | ja        | Versie van het bestandsformaat. Nu `1`.              |
| `id`            | string            | ja        | Stabiele id van de vragenverzameling.                |
| `version`       | number            | ja        | Inhoudsversie; ophogen bij elke opslag in de editor. |
| `title`         | string            | ja        | Naam van de verzameling (voor import/export).        |
| `locale`        | string            | nee       | Taal van de labels. Nu `nl-NL`.                      |
| `updatedAt`     | string (ISO 8601) | ja        | Tijdstip van de laatste wijziging.                   |
| `steps`         | array             | ja        | Geordende stappen; zie §3.2.                         |

### 3.2 Step

```json
{
  "id": "contact",
  "title": "Contactgegevens",
  "intro": "Vul je basisgegevens in.",
  "questions": []
}
```

| Veld        | Type   | Verplicht | Betekenis                                |
| ----------- | ------ | --------- | ---------------------------------------- |
| `id`        | string | ja        | Stabiele step-id (voor `ui.lastStepId`). |
| `title`     | string | ja        | Kop boven de stap.                       |
| `intro`     | string | nee       | Korte toelichting.                       |
| `questions` | array  | ja        | Vragen in deze stap; zie §3.3.           |

### 3.3 Question

Elke vraag heeft deze gemeenschappelijke velden:

| Veld       | Type             | Verplicht | Betekenis                                                                                        |
| ---------- | ---------------- | --------- | ------------------------------------------------------------------------------------------------ |
| `qid`      | string           | ja        | Stabiele sleutel. Nooit hergebruiken voor een andere vraag.                                      |
| `type`     | string           | ja        | `text`, `textarea`, `radio`, `select`, `year`, `picklist`, `period`, `photo`, `rating`, `group`. |
| `label`    | string           | ja        | De vraagtekst.                                                                                   |
| `help`     | string           | nee       | Hulptekst onder de vraag.                                                                        |
| `required` | boolean          | nee       | Vraag is verplicht (standaard `false`).                                                          |
| `map`      | string \| object | ja        | Pad in JSON Resume; zie §5.                                                                      |

Per type:

| Type       | Extra velden                                                              |
| ---------- | ------------------------------------------------------------------------- |
| `text`     | `placeholder`, `inputMode` (`text`, `tel`, `email`, `url`), `maxLength`   |
| `textarea` | `placeholder`, `rows`, `maxLength`, `transform` (`lines` of `skills`)     |
| `radio`    | `options: [{ value, label }]`                                             |
| `select`   | `options: [{ value, label }]`, `placeholder`                              |
| `year`     | `placeholder`, `min`, `max` (getallen; standaard 1950 en huidig jaar + 6) |
| `picklist` | `options: [{ value, label }]`, `search` (boolean), `min`, `max`           |
| `period`   | `map: { van, tot }`; datumpickers; vinkje "heden" zet `tot = "heden"`     |
| `photo`    | `accept: ["image/jpeg", "image/png"]`, `maxBytes`                         |
| `group`    | `repeatable`, `min`, `max`, `addLabel`, `questions` (child-vragen)        |

Voorbeeld van een groep:

```json
{
  "qid": "work",
  "type": "group",
  "label": "Werkervaring",
  "map": "work",
  "repeatable": true,
  "min": 0,
  "max": 10,
  "addLabel": "Werkervaring toevoegen",
  "questions": [
    {
      "qid": "position",
      "type": "text",
      "label": "Functietitel",
      "map": "position"
    },
    { "qid": "name", "type": "text", "label": "Werkgever", "map": "name" },
    {
      "qid": "period",
      "type": "period",
      "label": "Periode",
      "map": { "van": "startDate", "tot": "endDate" }
    },
    {
      "qid": "highlights",
      "type": "picklist",
      "label": "Taken en resultaten",
      "map": "highlights",
      "options": []
    }
  ]
}
```

### 3.4 `qid`-regels

- **Stabiel:** een `qid` hoort bij één vraag en wordt nooit hergebruikt.
- **Top-level:** patroon `^[a-z0-9]+(\.[a-z0-9]+)*$` (bijv. `basics.name`).
- **Child van een groep:** alleen het laatste segment (bijv. `position`), uniek
  binnen de groep. De groep levert de context.
- **Verplaatsen** van een vraag tussen stappen: `qid` blijft gelijk.
- **Verwijderen** van een vraag: de `qid` vervalt; het antwoord blijft in het
  concept bewaard (niet stilzwijgend wissen).
- **Hernoemen** van een label: `qid` blijft gelijk.

### 3.5 Versiebeheer

- `schemaVersion` verandert alleen bij een formaatwijziging die oudere builds
  niet kunnen lezen.
- `version` hoogt de editor op bij elke opslag.
- Het concept bewaart `{ id, version }` van de gebruikte vragen (§4). Bij een
  afwijkende versie hergebruikt de app antwoorden op `qid` (§7).

---

## 4. `.concept.json` — sessiestatus

### 4.1 Vorm

```json
{
  "schemaVersion": 1,
  "questions": { "id": "nl-standaard", "version": 1 },
  "answers": {
    "basics.name": "Ada Lovelace",
    "basics.phone": "06 1234 5678",
    "basics.photo": { "file": "foto-2026-11-19.jpg", "mime": "image/jpeg" },
    "work": [
      {
        "position": "Software Engineer",
        "name": "Acme",
        "period": { "van": "2020-01", "tot": "heden" }
      }
    ]
  },
  "ui": { "lastStepId": "werk" },
  "meta": {
    "createdAt": "2026-11-19T10:00:00.000Z",
    "updatedAt": "2026-11-19T10:42:00.000Z",
    "appVersion": "0.2.0"
  }
}
```

| Veld            | Betekenis                                       |
| --------------- | ----------------------------------------------- |
| `schemaVersion` | Versie van het conceptformaat. Nu `1`.          |
| `questions`     | Verwijzing naar de gebruikte vragenverzameling. |
| `answers`       | Antwoorden op `qid`; zie §4.2.                  |
| `ui.lastStepId` | Laatst geopende stap, voor "hervatten".         |
| `meta`          | Tijdstempels en app-versie.                     |

### 4.2 Antwoordvormen

| Vraagtype                   | Opgeslagen vorm                                       |
| --------------------------- | ----------------------------------------------------- |
| `text`, `textarea`, `radio` | `string`                                              |
| `picklist`                  | `string[]`                                            |
| `period`                    | `{ "van": "2020-01", "tot": "heden" }` (of een datum) |
| `photo`                     | `{ "file": "foto-….jpg", "mime": "image/jpeg" }`      |
| `group`                     | `Array<Record<childQid, AnswerValue>>`                |

- Niet ingevuld = `null` of weggelaten. Een lege string telt als leeg.
- `tot: "heden"` betekent "nog bezig"; bij het maken van het cv wordt `endDate`
  weggelaten (JSON Resume: lopende functie).
- Bij een foto staat het bestand zelf in de app-datamap; het concept bewaart
  alleen de bestandsnaam en het MIME-type.

### 4.3 Autosave en herstel

- **Debounce:** 400 ms na de laatste wijziging.
- **Altijd opslaan:** bij stapwissel en vóór het sluiten van het venster.
- **Atomair:** schrijf naar `.concept.tmp`, dan `rename` naar `.concept.json`.
- **Herstel:** bestaat het concept bij het opstarten, toon dan _"Vorige sessie
  hervatten of wissen?"_. "Wissen" verwijdert het bestand en de foto.
- **Afronden:** "Sessie afronden" verwijdert het concept en de foto.

---

## 5. Mapping naar JSON Resume

De builder leest `answers` + `cv-vragen.json` en produceert één JSON Resume-
document. Daarna rendert de PDF-generator dat document.

### 5.1 Vaste velden

| `qid`                          | JSON Resume-pad                                           |
| ------------------------------ | --------------------------------------------------------- |
| `basics.name`                  | `basics.name`                                             |
| `basics.label`                 | `basics.label`                                            |
| `basics.email`                 | `basics.email`                                            |
| `basics.phone`                 | `basics.phone`                                            |
| `basics.city`                  | `basics.location.city`                                    |
| `basics.summary`               | `basics.summary`                                          |
| `basics.photo`                 | `basics.image` + `basics.custom.photoPath`                |
| `basics.driversLicense`        | `basics.custom.driversLicense` (`Ja`/`Nee`)               |
| `basics.driversLicenseDetails` | `basics.custom.driversLicenseDetails` (categorie en land) |

### 5.2 Groepen

| Groep          | JSON Resume      | Child-mapping                                                                                                                                                                                      |
| -------------- | ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `work`         | `work[]`         | `position` → `position`, `name` → `name`, `period` → `startDate`/`endDate`, `highlights` → `highlights`                                                                                            |
| `education`    | `education[]`    | `institution` → `institution`, `studyType` → `studyType`, `diploma` → `custom.diploma`, `year` → `endDate`                                                                                         |
| `skills`       | `skills[]`       | vrije tekst, één vaardigheid per regel → `{ name }`                                                                                                                                                |
| `languages`    | `languages[]`    | `language` → `language`, `level` → `fluency` (bolletjes 1–5)                                                                                                                                       |
| `certificates` | `certificates[]` | `name` → `name`, `issuer` → `issuer`, `date` → `date` (jaartal, `YYYY`)                                                                                                                            |
| `references`   | `references[]`   | `name` → `name`, `organization` → `organization`, `relationship` → `relationship`, `phone` → `custom.phone`, `email` → `custom.email` _(niet in de standaardset; het sjabloon toont certificaten)_ |

### 5.3 Regels

- **Lege secties weglaten:** een array zonder entries vervalt; een lege string
  vervalt. Alleen ingevulde informatie komt in het cv (en dus in de PDF).
- **Periode:** `van` → `startDate`, `tot` → `endDate`; bij `"heden"` vervalt
  `endDate`.
- **Foto:** `basics.image` krijgt een `file://`-URI naar het bestand;
  `basics.custom.photoPath` bewaart het pad. De PDF embedt de bytes.
- **Meta:** `meta.version` = app-versie, `meta.lastModified` = ISO-tijdstip.
- **`additionalProperties`:** het JSON Resume-schema staat extra velden toe;
  eigen toevoegingen staan onder `custom` en worden door de PDF genegeerd.

---

## 6. Standaardset (voorstel)

| Step                     | Vragen (qid)                                                                                                                                          |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Contactgegevens       | `basics.name`, `basics.label`, `basics.email`, `basics.phone`, `basics.city`, `basics.photo`, `basics.driversLicense`, `basics.driversLicenseDetails` |
| 2. Profiel               | `basics.summary` (textarea)                                                                                                                           |
| 3. Werkervaring          | groep `work`: `position`, `name`, `period`, `highlights`                                                                                              |
| 4. Opleiding             | groep `education`: `institution`, `studyType`, `diploma`, `year`                                                                                      |
| 5. Vaardigheden en talen | `skills` (vrije tekst, één per regel); groep `languages`: `language`, `level` (1–5, telt de bolletjes)                                                |
| 6. Certificaten          | groep `certificates`: `name`, `issuer`, `date` (jaartal)                                                                                              |
| 7. Afronden              | geen vragen; review + export                                                                                                                          |

**Presentatie (Q1):** hybride — één stap per scherm, meerdere kaarten per stap,
scrollen binnen de stap. Een groep is binnen een stap een herhaalbaar blok met
"toevoegen"/"verwijderen"-knoppen.

**Vaardigheden (Q8):** de klant vult vaardigheden vrij in, één per regel. Er is
geen keuzelijst; de placeholder geeft hooguit een voorbeeld. De editor beheert
geen standaardopties meer voor vaardigheden.

**Talen en bolletjes (Q3):** alleen de talensectie toont een niveau als
bolletjes. `level` is een geheel getal 1–5; de PDF toont vijf stippen waarvan
`level` gevuld zijn. De labels: 1 = basis, 2 = redelijk, 3 = goed, 4 = zeer
goed, 5 = moedertaal/vloeiend. In JSON Resume wordt dit de tekst bij `fluency`.

**Geen referenties (Q3):** het sjabloon toont **certificaten** in de
linkerkolom, geen referenties. De referentiegroep blijft in het datamodel
bestaan (JSON Resume ondersteunt hem), maar staat niet in de standaardset.

Bewust **niet** in de standaardset: `profiles`, `projects`, `awards`,
`publications`, `volunteer`, `interests`, `references`, `objective`. Die kunnen
later als vraag worden toegevoegd; het datamodel ondersteunt ze al.

**Preview en paginering (Q8b):** de preview is een **echte PDF-voorvertoning**,
gegenereerd door dezelfde `pdf-lib`-code als de export. De klant past **alleen
inhoud** aan (tekst inkorten, items verwijderen, een sectie uitzetten), niet de
opmaak. **Meerdere pagina's zijn altijd toegestaan**; de preview toont of het op
één pagina past en waarschuwt bij overflow. Ideaal is één pagina, maar dat is
een doel, geen harde eis.

---

## 7. Import en export van vragen

### 7.1 Exportvorm

```json
{
  "kind": "cv-maker-questions",
  "schemaVersion": 1,
  "exportedAt": "2026-11-19T12:00:00.000Z",
  "source": { "app": "CV-maker", "appVersion": "0.2.0" },
  "questions": {
    "schemaVersion": 1,
    "id": "nl-standaard",
    "version": 2,
    "steps": []
  }
}
```

- **Export:** schrijf naar de exportmap als
  `cv-vragen - <yyyy-mm-dd HHmm>.json`; toon het pad. Overschrijf nooit stil.
- **Import:** bestandskeuze in de webview (`<input type="file">`), inhoud via
  een binding naar de backend. `deno desktop` heeft geen native bestandskiezer;
  de webview-keuze werkt wel.

### 7.2 Hergebruik bij import

1. Valideer de envelope en de vraagdefinities.
2. Toon een samenvatting: nieuw / gewijzigd / verwijderd.
3. Na bevestiging: schrijf `cv-vragen.json` en verhoog `version`.
4. **Antwoorden:** match op `qid`. Bestaande `qid` → antwoord blijft. Nieuwe
   `qid` → leeg. Verdwenen `qid` → antwoord blijft bewaard in het concept, maar
   verschijnt niet in de wizard of het cv.
5. **Groepen:** match op de groep-`qid`; daarbinnen op child-`qid`. Een
   gewijzigd child-`qid` telt als een nieuwe vraag.

---

## 8. Validatie

Validatie gebeurt op drie momenten: bij opslaan in de editor, bij import en bij
het lezen van het concept bij opstarten.

- **Verplichte velden:** `schemaVersion`, `id`, `version`, `steps`; per step
  `id`, `title`, `questions`; per vraag `qid`, `type`, `label`, `map`.
- **Uniciteit:** `qid` uniek binnen de set (top-level) of binnen de groep.
- **Bekende types:** onbekend `type` = fout.
- **Opties:** `radio` en `picklist` hebben minstens één optie; `picklist` met
  `min`/`max` controleert het aantal.
- **Datums:** `period.van` en `period.tot` volgen het JSON Resume-patroon
  (`YYYY`, `YYYY-MM` of `YYYY-MM-DD`); `tot` mag `"heden"` zijn.
- **Foutafhandeling:** geen stille reparatie. Toon de fout met het pad (bijv.
  `steps[2].questions[1].options`) en schrijf niets weg.

Een handmatige validator (geen extra dependency) is voldoende voor dit schema.
Zie grillvraag Q9.

---

## 9. Beslissingen

| #   | Beslissing                                                                                                                            |
| --- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Q1  | Interactiemodel: hybride — één stap per scherm, meerdere kaarten per stap, scrollen binnen de stap.                                   |
| Q2  | Concept in de app-datamap; PDF in de exportmap.                                                                                       |
| Q3  | PDF-sjabloon volgens `docs/voorbeeld-sjabloon-cv.jpg`; alleen talen krijgen niveau-bolletjes; certificaten in plaats van referenties. |
| Q4  | Iconen als inline SVG; systeemfont-stack (geen fontbestand).                                                                          |
| Q5  | Foto kopiëren naar de app-datamap; `file://`-URI in JSON Resume; verwijderen bij afronden/wissen.                                     |
| Q6  | In-app afsluitscherm; native `confirm()` als fallback.                                                                                |
| Q7  | Vraageditor via menu-item + route `/beheer`.                                                                                          |
| Q8  | Standaardset zoals §6; vaardigheden als vrije tekst (één per regel), geen keuzelijst.                                                 |
| Q8b | Preview is een echte PDF; alleen inhoud aanpassen; meerdere pagina's toegestaan, ideaal één.                                          |
| Q9  | `deno test` voor de pure logica; UI handmatig.                                                                                        |
| Q10 | Platte JSON in de app-datamap; wissen bij afronden en bevestigd afsluiten; 24-uurs timer in v2.                                       |
| Q11 | Testmachines door de opdrachtgever; build + testscript per OS; CI als buildcheck.                                                     |

Geen openstaande punten meer.
