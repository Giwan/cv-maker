# Datamodel — CV-maker

_Dit document beschrijft de gegevenscontracten zoals de code ze gebruikt: het
vragenbestand, het concept en de mapping naar JSON Resume. Waar de bestanden
staan en hoe de lagen samenwerken staat in [architecture.md](architecture.md).
De ontwerpbeslissingen staan in §9._

---

## 1. Doel en uitgangspunten

Drie soorten data, drie contracten:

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
- **Exportmap**: `~/Documents/CV-exports/` (macOS en Windows).
- `CV_MAKER_DATA_DIR` en `CV_MAKER_EXPORT_DIR` overschrijven beide paden.

---

## 3. `cv-vragen.json` — vraagdefinities

Het formaat is de `QuestionSet` uit `src/types/questions.ts`; de standaardset in
`src/questions.ts` is het voorbeeld van een geldige set.

### 3.1 Vorm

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

| Veld        | Type   | Verplicht | Betekenis                                |
| ----------- | ------ | --------- | ---------------------------------------- |
| `id`        | string | ja        | Stabiele step-id (voor `ui.lastStepId`). |
| `title`     | string | ja        | Kop boven de stap.                       |
| `intro`     | string | nee       | Korte toelichting.                       |
| `questions` | array  | ja        | Vragen in deze stap; zie §3.3.           |

### 3.3 Question

Gemeenschappelijke velden:

| Veld          | Type     | Verplicht | Betekenis                                                                                                  |
| ------------- | -------- | --------- | ---------------------------------------------------------------------------------------------------------- |
| `qid`         | string   | ja        | Stabiele sleutel. Nooit hergebruiken voor een andere vraag.                                                |
| `type`        | string   | ja        | `text`, `textarea`, `radio`, `select`, `year`, `date`, `picklist`, `period`, `photo`, `rating` of `group`. |
| `label`       | string   | ja        | De vraagtekst.                                                                                             |
| `help`        | string   | nee       | Hulptekst onder de vraag.                                                                                  |
| `placeholder` | string   | nee       | Placeholder in het invoerveld.                                                                             |
| `required`    | boolean  | nee       | Vraag is verplicht (standaard `false`).                                                                    |
| `map`         | string   | ja*       | Pad in JSON Resume; zie §5. *Verplicht voor niet-groepen.                                                  |
| `options`     | string[] | per type  | Optielabels voor `radio`, `select`, `picklist` en `rating`.                                                |
| `allowCustom` | boolean  | nee       | Bij `picklist`: de klant mag eigen opties toevoegen.                                                       |
| `min` / `max` | number   | nee       | Bij `year`: bereik; bij `group` en `picklist`: aantal items.                                               |
| `inputMode`   | string   | nee       | Bij `text`: `text`, `tel`, `email` of `url`.                                                               |
| `maxLength`   | number   | nee       | Bij `text` en `textarea`.                                                                                  |
| `rows`        | number   | nee       | Bij `textarea`: hoogte in regels.                                                                          |
| `transform`   | string   | nee       | Bij `textarea`: `lines` (regels → stringarray) of `skills` (regels → `{name}`-array); zie §5.3.            |
| `accept`      | string[] | nee       | Bij `photo`: MIME-types (`image/jpeg`, `image/png`).                                                       |
| `maxBytes`    | number   | nee       | Bij `photo`: maximale bestandsgrootte (5 MB).                                                              |
| `repeatable`  | boolean  | nee       | Bij `group`: de klant kan meerdere items toevoegen.                                                        |
| `addLabel`    | string   | nee       | Bij `group`: tekst van de toevoegknop.                                                                     |
| `columns`     | number   | nee       | Bij `group`: aantal rasterkolommen voor de child-kaarten.                                                  |
| `questions`   | array    | ja*       | Bij `group`: de child-vragen.                                                                              |

Een `year`-vraag is in de UI een tekstveld met cijfermasker (vier cijfers,
bereikcontrole op `min`/`max`). Een `period`-vraag toont twee datumpickers plus
een vinkje "Nog bezig (heden)".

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
    "basics.photo": { "file": "foto-2026-11-19.jpg", "mime": "image/jpeg" },
    "work": [
      {
        "position": "Software Engineer",
        "name": "Acme",
        "period": { "van": "2020-01-01", "tot": "heden" }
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

| Vraagtype                                             | Opgeslagen vorm                                                  |
| ----------------------------------------------------- | ---------------------------------------------------------------- |
| `text`, `textarea`, `radio`, `select`, `year`, `date` | `string`                                                         |
| `picklist`                                            | `string[]`                                                       |
| `rating`                                              | `string` (het optielabel; het niveau volgt uit de optievolgorde) |
| `period`                                              | `{ "van": "YYYY-MM-DD", "tot": "YYYY-MM-DD" \| "heden" }`        |
| `photo`                                               | `{ "file": "<bestandsnaam>", "mime": "image/jpeg" }`             |
| `group`                                               | `Array<Record<childQid, AnswerValue>>`                           |

- Niet ingevuld = `null` of weggelaten. Een lege string telt als leeg.
- `tot: "heden"` betekent "nog bezig"; bij het maken van het cv wordt `endDate`
  weggelaten (JSON Resume: lopende functie).
- Bij een foto staat het bestand zelf in de app-datamap; het concept bewaart
  alleen de bestandsnaam en het MIME-type.

### 4.3 Autosave en herstel

- **Debounce:** 400 ms na de laatste wijziging.
- **Altijd opslaan:** bij stapwissel en vóór het sluiten van het venster.
- **Atomair:** schrijf naar `.concept.json.tmp`, dan `rename` naar
  `.concept.json`.
- **Herstel:** bestaat het concept bij het opstarten met antwoorden, dan opent
  het hervatscherm.
- **Afronden:** "Sessie afronden" verwijdert het concept en de foto.

---

## 5. Mapping naar JSON Resume

`src/resume.ts` leest `answers` + `cv-vragen.json` en produceert één JSON
Resume-document. Daarna rendert de PDF-generator dat document. De mapping is
generiek: `map` is een pad in het resume (`basics.name` of, in een groep,
`position`); elk ingevuld antwoord landt op zijn pad.

### 5.1 Vaste velden in de standaardset

| `qid`                          | JSON Resume-pad                                           |
| ------------------------------ | --------------------------------------------------------- |
| `basics.name`                  | `basics.name`                                             |
| `basics.label`                 | `basics.label`                                            |
| `basics.email`                 | `basics.email`                                            |
| `basics.phone`                 | `basics.phone`                                            |
| `basics.location.city`         | `basics.location.city`                                    |
| `basics.summary`               | `basics.summary`                                          |
| `basics.photo`                 | `basics.image` + `basics.custom.photoPath`                |
| `basics.driversLicense`        | `basics.custom.driversLicense` (`Ja`/`Nee`)               |
| `basics.driversLicenseDetails` | `basics.custom.driversLicenseDetails` (categorie en land) |

### 5.2 Groepen in de standaardset

| Groep          | JSON Resume      | Child-mapping                                                                                                                |
| -------------- | ---------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `work`         | `work[]`         | `position` → `position`, `name` → `name`, `period` → `startDate`/`endDate`, `highlights` → `highlights` (regels via `lines`) |
| `education`    | `education[]`    | `institution` → `institution`, `studyType` → `studyType`, `diploma` → `custom.diploma`, `year` → `endDate`                   |
| `languages`    | `languages[]`    | `language` → `language`, `level` → `fluency` + `custom.level`                                                                |
| `certificates` | `certificates[]` | `name` → `name`, `issuer` → `issuer`, `date` → `date` (jaartal)                                                              |

Vaardigheden is geen groep maar een `textarea` met `transform: "skills"`: elke
regel wordt een `{ name }` in `skills[]`.

### 5.3 Regels

- **Lege secties weglaten:** een array zonder entries vervalt; een lege string
  vervalt. Alleen ingevulde informatie komt in het cv (en dus in de PDF).
- **Periode:** `van` → `startDate`, `tot` → `endDate`; bij `"heden"` vervalt
  `endDate`.
- **Rating:** `fluency` krijgt het optielabel (`Goed`); `custom.level` krijgt
  het positienummer (1–5) dat de PDF als bolletjes tekent.
- **Transform:** `lines` splitst een textarea in een stringarray, `skills` in
  een `{name}`-array. Zonder transform landt de waarde ongewijzigd op `map`.
- **Foto:** `basics.image` krijgt een `file://`-URI naar het bestand;
  `basics.custom.photoPath` bewaart het pad. De PDF embedt de bytes.
- **`additionalProperties`:** het JSON Resume-schema staat extra velden toe;
  eigen toevoegingen staan onder `custom` en worden door de PDF genegeerd.

---

## 6. Standaardset

Zeven stappen (`src/questions.ts`):

| Step                     | Vragen (qid)                                                                                                                                                               |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Contactgegevens       | `basics.name` (verplicht), `basics.label`, `basics.phone`, `basics.email`, `basics.location.city`, `basics.photo`, `basics.driversLicense`, `basics.driversLicenseDetails` |
| 2. Profiel               | `basics.summary` (textarea)                                                                                                                                                |
| 3. Werkervaring          | groep `work` (max 8): `position`, `name`, `period`, `highlights` (textarea, één regel per punt)                                                                            |
| 4. Opleiding             | groep `education` (max 6): `institution`, `studyType`, `diploma` (ja/nee), `year`                                                                                          |
| 5. Vaardigheden en talen | `skills` (vrije tekst, één per regel); groep `languages` (max 6): `language`, `level` (rating 1–5)                                                                         |
| 6. Certificaten          | groep `certificates` (max 6, drie kolommen): `name`, `issuer`, `date` (jaartal)                                                                                            |
| 7. Afronden              | geen vragen; review + export                                                                                                                                               |

De taalniveaus zijn `Basis`, `Redelijk`, `Goed`, `Zeer goed`, `Moedertaal`; de
PDF toont vijf stippen waarvan `custom.level` gevuld zijn.

Bewust **niet** in de standaardset: `profiles`, `projects`, `awards`,
`publications`, `volunteer`, `interests`, `references`. Die kunnen later als
vraag worden toegevoegd; het datamodel ondersteunt ze al.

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

- **Export:** schrijf naar de exportmap als `cv-vragen - <yyyy-mm-dd HHmm>.json`
  via `uniquePath`; overschrijft nooit.
- **Import:** bestandskeuze in de webview (`<input type="file">`), inhoud via
  een binding naar de backend. Een kale `QuestionSet` zonder envelop wordt ook
  geaccepteerd.

### 7.2 Hergebruik bij import

1. Valideer de envelop en de vraagdefinities.
2. Toon een samenvatting: nieuw / gewijzigd / verwijderd (op `qid`, met
   groep-`qid` als pad voor children).
3. Na bevestiging: schrijf `cv-vragen.json` en verhoog `version`.
4. **Antwoorden:** match op `qid`. Bestaande `qid` → antwoord blijft. Nieuwe
   `qid` → leeg. Verdwenen `qid` → antwoord blijft bewaard in het concept, maar
   verschijnt niet in de wizard of het cv.
5. **Groepen:** match op de groep-`qid`; daarbinnen op child-`qid`. Een
   gewijzigd child-`qid` telt als een nieuwe vraag.

---

## 8. Validatie

`src/validate.ts` valideert bij opslaan in de editor, bij import en bij het
lezen van vragenbestand en concept.

- **Verplichte velden:** `schemaVersion`, `id`, `version`, `steps`; per step
  `id`, `title`, `questions`; per vraag `qid`, `type`, `label`; `map` voor
  niet-groepen.
- **Uniciteit:** `qid` uniek binnen de set (top-level) of binnen de groep.
- **Bekende types:** onbekend `type` = fout.
- **Opties:** `radio`, `select`, `picklist` en `rating` hebben minstens één
  optie.
- **Groepen:** minstens één child-vraag.
- **Foutafhandeling:** geen stille reparatie. De fout meldt het pad (bijv.
  `steps[2].questions[1].options`) en er wordt niets weggeschreven. Een ongeldig
  opgeslagen vragenbestand valt bij het laden terug op de standaardset.

---

## 9. Beslissingen

_De ontwerpbeslissingen van de pilot. Verwijzingen in het Technisch
Architectuurdocument en de Planning verwijzen hierheen._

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
