import { TEMPLATE_ID } from "../constants/templates.ts";
import { QID } from "../constants/qids.ts";
import { PERSISTENCE_KIND } from "../constants/browser-storage.ts";
import { UI_ERROR } from "../constants/errors.ts";
import { DUTCH_LOCALE } from "../constants/locale.ts";
import { VALIDATION_ERROR } from "../constants/validation.ts";
import { hasContent, orElse } from "../guards.ts";
import { joinList } from "../text-list.ts";
import { createImportSummaryParts, createStoredDateText } from "./ui-format.ts";
import { monthOptions } from "./month-options.ts";
import type { UiStrings } from "../types/locale.ts";

const INTL_LOCALE = DUTCH_LOCALE;

const CANCEL = "Annuleren";

const UNKNOWN_DATE = "onbekend";

const storedDateText = createStoredDateText(INTL_LOCALE, UNKNOWN_DATE);

const importSummaryParts = createImportSummaryParts({
  added: "nieuw",
  changed: "gewijzigd",
  removed: "verwijderd",
});

function storedAtText(updated: string): string {
  return `Laatst opgeslagen op ${updated}.`;
}

function optionIndexText(index: number): string {
  return `Optie ${index + 1}`;
}

function optionLocaleText(index: number, localeName: string): string {
  return `${optionIndexText(index)} — ${localeName}`;
}

export const UI_NL_NL: UiStrings = {
  common: {
    cancel: CANCEL,
    skipLink: "Direct naar de inhoud",
    siteLink: "Terug naar de website",
    listenInstructions: "Luister naar de instructies",
  },
  start: {
    heading: "Aan de slag met je CV",
    subtitle:
      "Maak een nieuw CV of werk verder aan een bestaand CV dat je eerder als PDF hebt opgeslagen.",
    localBrowserBadge: "Lokaal in je browser",
    localDeviceBadge: "Op je eigen apparaat",
    launcherLabel: "Kies hoe je wilt beginnen",
    newCardTitle: "Nieuw CV maken",
    newCardBody:
      "Begin met een leeg formulier. Vul stap voor stap je naam, adres, werk, school en vaardigheden in.",
    openCardTitle: "Bestaand CV openen",
    openCardBody:
      "Open een CV-Maker pdf vanaf je apparaat. Pas gegevens aan, voeg ervaring toe en maak een nieuwe pdf.",
    pdfPickerLabel: "Kies PDF-bestand",
    openCardHint: "Alleen lokaal geopend",
    readMoreLabel: "Lees meer",
    privacyLinkPrefix: " ",
    privacyLinkSuffix: ".",
    saveChoiceBody:
      "Gegevens blijven op je eigen apparaat. Een PDF exporteer je zelf wanneer je wilt.",
    resumeTitle: "Concept hervatten?",
    resumeLabel: "Verder gaan",
    wipeLabel: "Wissen en opnieuw beginnen",
    deleteDraftLabel: "Concept verwijderen",
    storedDraftTitle: (position) => `Concept ${position} hervatten`,
    resumeDraftAriaLabel: (position) => `Verder gaan met concept ${position}`,
    deleteDraftAriaLabel: (position) => `Concept verwijderen (${position})`,
    wipeConfirmTitle: "Concept wissen?",
    wipeConfirmMessage:
      "Het opgeslagen concept wordt van dit apparaat verwijderd. Dit kun je niet ongedaan maken.",
    wipeConfirmLabel: "Ja, wissen",
    wipeCancelLabel: CANCEL,
    newConfirmTitle: "Nieuwe CV maken?",
    newConfirmLabel: "Ja, nieuwe CV maken",
    pdfTooLarge: "Dit PDF-bestand is te groot.",
    unknownDate: UNKNOWN_DATE,
    importFailedText: (message) => `CV openen mislukt: ${message}`,
    wipeFailedText: (message) => `Wissen mislukt: ${message}`,
    badgeLabel: (webRuntime) =>
      webRuntime ? "Lokaal in je browser" : "Op je eigen apparaat",
    stepsHint: (stepCount) => `${stepCount} overzichtelijke stappen`,
    storedSummaryText: (updatedAt) => storedAtText(storedDateText(updatedAt)),
    storedDraftSummaryText: (updatedAt) =>
      storedAtText(new Date(updatedAt).toLocaleString(INTL_LOCALE)),
  },
  wizard: {
    sectionsLabel: "Onderdelen",
    drawerLabel: "Stappenmenu",
    drawerCloseLabel: "Stappenmenu sluiten",
    progressLabel: "Voortgang",
    previousLabel: "Vorige",
    nextLabel: "Volgende",
    footerNavLabel: "Stapnavigatie",
    previewLabel: "Naar het voorbeeld",
    requiredStepNotice: "Nog niet alle verplichte velden zijn ingevuld.",
    requiredFieldNotice: "Dit veld is verplicht.",
    stepRequiredDoneLabel: "verplichte velden ingevuld",
    stepAllFieldsLabel: "alle velden ingevuld",
    saveFailedNotice: "Opslaan mislukt.",
    backToStartLabel: "Opnieuw",
    backToStartConfirmTitle: "Opnieuw beginnen?",
    backToStartConfirmMessage: "Je gegevens worden niet bewaard.",
    backToStartSaveHint:
      "Sla je CV op als PDF. Die kun je later weer openen en verder bewerken.",
    backToStartSaveLabel: "Opslaan",
    backToStartDiscardLabel: "Niet opslaan",
    backToStartConfirmLabel: "Ja, opnieuw beginnen",
    backToStartCancelLabel: CANCEL,
    missingSummaryIntro: "Deze verplichte velden zijn nog niet ingevuld:",
    pdfOpenedNotice: "CV geopend. Je antwoorden zijn ingevuld.",
    questionSetUpdatedNotice:
      "De vragen zijn bijgewerkt. Antwoorden die nog passen, blijven bewaard.",
    importConflictTitle: "Deze PDF heeft andere vragen",
    importConflictMessage:
      "Deze PDF is gemaakt met een andere set vragen. Antwoorden die nog passen, worden ingevuld. De rest blijft bewaard, maar je ziet ze niet.",
    importConflictContinueLabel: "Toch openen",
    importConflictCancelLabel: CANCEL,
    stepCountText: (stepIndex, totalSteps) =>
      `Stap ${stepIndex + 1} van ${totalSteps}`,
    nextStepText: (nextTitle) => `Volgende: ${nextTitle}`,
    backToStartMessage: (withSave) =>
      withSave
        ? "Je gegevens worden niet bewaard. Sla je CV op als PDF. Die kun je later weer openen en verder bewerken."
        : "Je gegevens worden niet bewaard.",
  },
  fields: {
    answerPlaceholder: "Jouw antwoord",
    firstNameLabel: "Voornaam",
    lastNameLabel: "Achternaam",
    yearPlaceholder: "JJJJ",
    picklistCustomPlaceholder: "Eigen toevoegen",
    picklistCustomAriaLabel: "Eigen optie toevoegen",
    picklistAddLabel: "Toevoegen",
    quickAddLabel: "Snel toevoegen:",
    quickAddSuggestions: {
      [QID.highlights]: [
        "Wekelijkse teamvergaderingen geleid",
        "Nieuwe teamleden getraind",
      ],
      [QID.skills]: [
        "Teamwork",
        "Klantenservice",
        "Microsoft Office",
      ],
    },
    quickAddAddedText: (suggestion) => `Taak toegevoegd: ${suggestion}`,
    periodVanLabel: "Van",
    periodTotLabel: "Tot",
    periodHedenLabel: "Nog bezig (heden)",
    periodHedenAnnouncement: (checked) =>
      checked
        ? "Einddatum verborgen. Je antwoord blijft bewaard."
        : "Einddatum weer zichtbaar.",
    periodMonthLabel: "Maand",
    periodYearLabel: "Jaar",
    monthOptions: monthOptions({
      "01": "jan",
      "02": "feb",
      "03": "mrt",
      "04": "apr",
      "05": "mei",
      "06": "jun",
      "07": "jul",
      "08": "aug",
      "09": "sep",
      "10": "okt",
      "11": "nov",
      "12": "dec",
    }),
    yearRangeErrorText: (min, max) =>
      `Vul een jaartal tussen ${min} en ${max} in.`,
    unmigratedFieldNotice:
      "Dit soort veld werkt nog niet met de nieuwe weergave.",
    groupRemoveLabel: "Verwijderen",
    groupRemoveConfirmMessage:
      "De gegevens die je hier invulde, gaan verloren. Dat kun je niet terugdraaien.",
    groupAddLabel: "Toevoegen",
    groupItemLabels: {
      languages: "Taal",
      certificates: "Certificaat",
    },
    groupInstanceTitle: (label, position) => `${label} ${position}`,
    groupRemoveAriaLabel: (label, position) =>
      `${label} ${position} verwijderen`,
    groupRemoveConfirmTitle: (label, position) =>
      `${label} ${position} verwijderen?`,
    ratingClearLabel: "Wissen",
    exampleLabel: "Voorbeeld",
    cardFilledStatus: "Antwoord ingevuld",
    requiredMarker: "*",
    requiredMarkerText: "verplicht",
  },
  finish: {
    title: "Je CV is klaar",
    subtitle: "Bekijk je definitieve A4-CV en sla het op als PDF.",
    sidebarLabel: "CV-acties",
    finalResumeLabel: "Definitieve CV",
    fitsOnePage: "Past netjes op 1 pagina",
    exportTitle: "Exporteer je CV",
    exportDescription:
      "Download een nette A4-PDF die klaar is om naar werkgevers te sturen.",
    printLabel: "Afdrukken",
    resumeCheckTitle: "CV-controle",
    allSectionsCompleted: (count) => `Alle ${count} onderdelen ingevuld`,
    formattedOnePage: "Opgemaakt voor 1 A4-pagina",
    editDetailsLabel: "Gegevens bewerken",
    privacyTitle: "Privacy en opruimen",
    privacyDescription:
      "Sla eerst je PDF op, wis daarna je gegevens uit dit browservenster.",
    finishAndClearLabel: "Afronden en gegevens wissen",
    confirmTitle: "Gegevens wissen?",
    confirmMessage:
      "Bij afronden worden je gegevens van deze computer verwijderd. Afronden slaat zelf geen PDF op. Een PDF die je eerder hebt opgeslagen blijft staan. Die kun je later opnieuw openen om verder te bewerken.",
    confirmLabel: "Ja, afronden",
    cancelLabel: CANCEL,
    failedPrefix: "Afronden mislukt: ",
    exportRequiredHint:
      "Sla eerst je CV op als PDF. Daarna kun je afronden en je gegevens wissen.",
    exportStaleHint:
      "Je hebt de inhoud na het opslaan aangepast. Sla de PDF opnieuw op voordat je afrondt.",
    checkBeforeFinishHint:
      "Controleer het bestand. Klopt alles? Rond dan af en wis je gegevens.",
    exportCancelledText: "Opslaan geannuleerd. Er is geen bestand opgeslagen.",
    failedText: (message) => `Afronden mislukt: ${message}`,
  },
  done: {
    title: "Klaar",
    subtitle: "Je gegevens zijn van deze computer verwijderd.",
    cardTitle: "Bestand",
    fileNote:
      "Een PDF die je eerder hebt opgeslagen blijft staan. Die kun je opnieuw openen in de app om verder te bewerken.",
    newLabel: "Nieuwe CV maken",
    openLabel: "Bestaand CV openen",
  },
  boot: {
    title: "Er ging iets mis",
    retryLabel: "Opnieuw proberen",
    loadingText: "Bezig met laden…",
  },
  preview: {
    title: "Controleer en exporteer",
    subtitle: "Dit is precies het bestand dat je opslaat.",
    railLabel: "Voorbeeld",
    railSizeLabel: "A4",
    railToggleLabel: "Voorbeeld",
    railCloseLabel: "Sluiten",
    railResizeLabel: "Pas de grootte van het voorbeeld aan",
    railEmptyText: "Vul je CV in om een voorbeeld te zien.",
    loadingText: "PDF wordt gemaakt…",
    errorBackLabel: "Terug",
    backLabel: "Inhoud aanpassen",
    frameTitle: "Voorbeeld van je curriculum vitae",
    singlePageText: "Je CV past op één pagina.",
    unavailableNotice: "Het voorbeeld is hier nog niet beschikbaar.",
    exportLabel: "Opslaan als PDF",
    finishLabel: "Afronden en gegevens wissen",
    photoMissingNotice:
      "De opgeslagen foto kon niet worden geladen. De PDF bevat geen foto.",
    errorText: (message) => `PDF maken mislukt: ${message}`,
    pageCountWarningText: (pageCount) =>
      `Je CV is ${pageCount} pagina's lang. Dat mag, maar één pagina is ideaal.`,
    exportSuccessText: (path) => `Opgeslagen: ${path}`,
    exportDownloadStartedText: (fileName) => `Download gestart: ${fileName}`,
    exportFailedText: (message) => `Opslaan mislukt: ${message}`,
  },
  shortcuts: {
    openLabel: "Sneltoetsen",
    title: "Sneltoetsen",
    closeLabel: "Sluiten",
    actions: {
      nextStep: "Ga naar de volgende stap",
      previousStep: "Ga naar de vorige stap",
      saveDraft: "Sla het concept op",
      exportPdf: "Exporteer de pdf",
      help: "Open deze hulp",
    },
  },
  menu: {
    questions: "Vragen",
    manageQuestions: "Vragen beheren…",
    backToWizard: "Terug naar de wizard",
    quit: "Afsluiten",
  },
  saveDialog: {
    prompt: "Sla de PDF van je curriculum vitae op",
    pdfFilesLabel: "PDF-bestanden",
  },
  server: {
    notFound: "Niet gevonden",
    bundleMissing:
      "De wizardbundle ontbreekt. Draai eerst deno task build:web.",
  },
  photo: {
    chooseLabel: "Foto kiezen",
    hideLabel: "Foto verbergen",
    showLabel: "Foto tonen",
    removeLabel: "Verwijderen",
    previewAlt: "Gekozen foto",
    removeFailed: "Foto verwijderen mislukt.",
    loadFailed: "De opgeslagen foto kon niet worden geladen.",
    unavailableNotice: "Foto's kun je hier nog niet gebruiken.",
    saveFailedText: (message) => `Foto opslaan mislukt: ${message}`,
  },
  storage: {
    stateTemporary: "Alleen in dit venster",
    statePdfOnly: "Privé · alleen opgeslagen in PDF",
    stateBrowserRemembered: "Opgeslagen in deze browser",
    stateRemembered: "Bewaard op dit apparaat",
    rememberLabel: "Bewaar op dit apparaat",
    temporaryLabel: "Niet meer bewaren",
    withdrawTitle: "Niet meer bewaren?",
    withdrawMessage:
      "De opgeslagen kopie wordt van dit apparaat verwijderd. Het concept in dit venster blijft bestaan.",
    withdrawConfirmLabel: "Ja, verwijderen",
    withdrawCancelLabel: CANCEL,
    busyLabels: {
      [PERSISTENCE_KIND.saving]: "Bewaren…",
      [PERSISTENCE_KIND.clearing]: "Verwijderen…",
    },
  },
  tabs: {
    conflictTitle: "Deze CV is al geopend",
    conflictBody:
      "Een ander tabblad bewerkt nu een CV. Neem het over of bekijk alleen de opgeslagen concepten.",
    takeoverLabel: "Dit tabblad gebruiken",
    takeoverShortLabel: "Toch overnemen",
    browseLabel: "Alleen concepten bekijken",
    busyLabel: "Overnemen…",
    takeoverFailed:
      "Overnemen is niet gelukt. Sluit het andere tabblad of probeer het opnieuw.",
    browseNotice:
      "Dit tabblad kan alleen meekijken. Zolang het andere tabblad open is, kun je hier niets wijzigen of verwijderen.",
    takenOverTitle: "Een ander tabblad is nu actief",
    takenOverBody:
      "Je kunt in dit tabblad nu alleen meekijken. Download eerst de PDF als je die nog nodig hebt.",
    downloadLabel: "PDF downloaden",
    exitLabel: "Naar het beginscherm",
    unsupported:
      "Deze browser werkt niet veilig met meerdere tabbladen. Bewerken kan dus niet.",
  },
  editor: {
    title: "Vragen beheren",
    subtitle:
      "Deze vragen bepalen wat je invult en waar je antwoord in het CV komt.",
    loading: "Bezig met laden…",
    save: "Opslaan",
    export: "Exporteren",
    import: "Importeren",
    wizard: "Naar de app",
    addQuestion: "Vraag toevoegen",
    addChildQuestion: "Vraag in groep toevoegen",
    addStep: "Stap toevoegen",
    newStepTitle: "Nieuwe stap",
    removeStep: "Stap verwijderen",
    removeStepAriaLabel: (position, title) =>
      `Stap verwijderen (${position}: "${title}")`,
    removeQuestion: "Verwijderen",
    saved: "Vragen opgeslagen.",
    exportPrefix: "Geëxporteerd naar ",
    exportFileBaseName: "cv-vragen",
    saveFailedPrefix: "Opslaan mislukt: ",
    exportFailedPrefix: "Exporteren mislukt: ",
    importFailedPrefix: "Importeren mislukt: ",
    loadFailedPrefix: "Laden mislukt: ",
    unavailableTitle: "Vragen beheren is hier niet beschikbaar",
    unavailableBody:
      "De vraageditor hoort bij de desktop-app. In de browser beantwoord je de vragen. Open de desktop-app om ze te beheren.",
    toolbarAriaLabel: "Acties",
    transformNoneLabel: "Gewone tekst",
    transformLinesLabel: "Losse punten",
    transformSkillsLabel: "Vaardigheden (elke regel wordt er een)",
    maxItemsLabel: "Maximaal aantal items",
    addLabelLabel: "Tekst op de toevoegknop",
    repeatableLabel: "Herhaalbaar (meerdere items)",
    optionsLabel: "Opties (één per regel)",
    allowCustomLabel: "Eigen toevoeging toestaan",
    transformLabel: "Elke regel als",
    questionLabelLabel: "Label (de vraagtekst)",
    qidLabel: "qid (stabiel, nooit hergebruiken)",
    typeLabel: "Type",
    questionTypeLabels: {
      text: "Tekstregel",
      textarea: "Tekstblok",
      radio: "Keuzerondjes",
      select: "Keuzelijst",
      year: "Jaartal",
      date: "Datum",
      picklist: "Meerkeuzelijst",
      period: "Periode",
      photo: "Foto",
      rating: "Beoordeling",
      group: "Groep",
    },
    mapLabel: "Pad in de CV-gegevens (bijv. basics.name)",
    helpLabel: "Hulptekst",
    placeholderLabel: "Placeholder",
    requiredLabel: "Verplicht",
    groupChildrenHint: "Vragen in deze groep:",
    noLabel: "(geen label)",
    removeQuestionAriaLabel: (label, qid) =>
      `Vraag "${label}" (${qid}) verwijderen`,
    stepIdLabel: "id (stabiel)",
    stepTitleLabel: "Titel",
    stepIntroLabel: "Intro (optioneel)",
    noTitle: "(geen titel)",
    confirmRemoveQuestion: (label) => `Vraag "${label}" verwijderen?`,
    confirmRemoveStep: (title) => `Stap "${title}" verwijderen?`,
    removeConfirmMessage:
      "De verwijdering wordt pas bewaard als je op Opslaan klikt.",
    stepHeading: (position, title) => `Stap ${position}: ${title}`,
    questionCountText: (count) =>
      `${count} ${count === 1 ? "vraag" : "vragen"}`,
    setMetaText: (title, id, version) =>
      `Verzameling "${title}" (${id}), versie ${version}.`,
    questionMetaText: (qid, type) => `${qid} · ${type}`,
    importSummaryText: (summary) => {
      const parts = importSummaryParts(summary);
      return hasContent(parts)
        ? `Geïmporteerd (${
          joinList(parts)
        }). Bestaande antwoorden blijven bewaard.`
        : "Geïmporteerd. Bestaande antwoorden blijven bewaard.";
    },
    localeLabel: "Taal van de tekst",
    localeEditHint:
      "Bewerk de tekst per taal. De hoofdtaal van de verzameling is altijd verplicht.",
    canonicalLocaleTag: "hoofdtaal",
    addLocaleLabel: "Taal toevoegen…",
    completenessWarning:
      "Niet alle talen zijn helemaal ingevuld. Dan gebruikt je cv de hoofdtaal.",
    optionIndexLabel: optionIndexText,
    optionLocaleAriaLabel: optionLocaleText,
    addOptionLabel: "Optie toevoegen",
    removeOptionAriaLabel: (index) => `Optie ${index + 1} verwijderen`,
  },
  shutdown: {
    title: "Afsluiten",
    subtitle: "Wat wil je met je gegevens doen?",
    cardTitle: "Gegevens wissen?",
    wipeHelp:
      "Je concept wordt van deze computer verwijderd. Een PDF die je eerder opsloeg, blijft staan.",
    emptyHelp: "Er is nog niets ingevuld. Je kunt gewoon sluiten.",
    wipeLabel: "Gegevens wissen en sluiten",
    keepLabel: "Bewaren en sluiten",
    backLabel: "Terug naar de app",
    failedPrefix: "Afsluiten mislukt: ",
    confirmQuestion: "Gegevens wissen en afsluiten?",
    confirmFallbackQuestion:
      "Wil je je gegevens wissen en sluiten?\n\nOK = wissen en sluiten. Annuleren = bewaren en sluiten.",
    failedText: (message) => `Afsluiten mislukt: ${message}`,
  },
  pwa: {
    title: "Nieuwe versie beschikbaar",
    emptyBody:
      "Er zijn geen antwoorden om te verliezen. Je kunt vernieuwen wanneer het jou uitkomt.",
    unsavedBody:
      "Vernieuwen kan antwoorden kwijtraken die nog niet in een opgeslagen pdf staan. Sla de pdf eerst op: dat is de betrouwbare kopie die je later opnieuw opent.",
    exportedBody:
      "Je pdf is up-to-date. Controleer voor het vernieuwen of het opslaan of downloaden is afgerond.",
    saveAction: "Pdf opslaan",
    refreshAction: "Vernieuwen",
    dismissAction: "Nu niet",
    savingAction: "Pdf wordt opgeslagen…",
    preparingAction: "Vernieuwen wordt voorbereid…",
    confirmTitle: "Vernieuwen zonder opslaan?",
    confirmMessage:
      "Je nieuwste antwoorden staan nog niet in een opgeslagen pdf. Sla de pdf op voordat je vernieuwt, of vernieuw toch en verlies ze.",
    confirmSaveLabel: "Pdf opslaan en vernieuwen",
    confirmRefreshLabel: "Zonder opslaan vernieuwen",
  },
  locale: {
    label: "Taal",
    choiceLabel: (localeLabel, shortLabel) => `${localeLabel} (${shortLabel})`,
    fallbackNotice: (localeLabel) =>
      `De vragen zijn alleen in ${localeLabel} beschikbaar.`,
  },
  template: {
    openLabel: "Sjabloon",
    pageTitle: "Sjabloon",
    pageIntro: "Kies hoe je cv eruitziet. Het voorbeeld past zich direct aan.",
    groupLabel: "Sjabloon",
    backLabel: "Terug naar de vragen",
    names: {
      [TEMPLATE_ID.classic]: "Klassiek",
      [TEMPLATE_ID.classicRight]: "Klassiek – zijbalk rechts",
      [TEMPLATE_ID.teal]: "Petrol",
      [TEMPLATE_ID.tealRight]: "Petrol – zijbalk rechts",
      [TEMPLATE_ID.burgundy]: "Bordeaux",
      [TEMPLATE_ID.burgundyRight]: "Bordeaux – zijbalk rechts",
      [TEMPLATE_ID.forest]: "Bos",
      [TEMPLATE_ID.forestRight]: "Bos – zijbalk rechts",
      [TEMPLATE_ID.minimal]: "Minimal",
    },
  },
  validation: {
    [VALIDATION_ERROR.translationMissing]: () =>
      "Vertaling mist of onvolledig.",
    [VALIDATION_ERROR.schemaVersion]: (params) =>
      `Verwacht schemaVersion ${orElse(params?.expected, "")}.`,
    [VALIDATION_ERROR.qidRequired]: () => "qid is verplicht.",
    [VALIDATION_ERROR.qidNotUnique]: (params) =>
      `qid "${orElse(params?.qid, "")}" is niet uniek.`,
    [VALIDATION_ERROR.unknownQuestionType]: (params) =>
      `Onbekend vraagtype: ${orElse(params?.type, "")}.`,
    [VALIDATION_ERROR.mapRequired]: () =>
      "map is verplicht voor een niet-groep.",
    [VALIDATION_ERROR.optionsRequired]: () =>
      "Dit vraagtype heeft opties nodig.",
    [VALIDATION_ERROR.groupQuestionRequired]: () =>
      "Een groep heeft minstens één vraag.",
    [VALIDATION_ERROR.questionObject]: () => "Vraag moet een object zijn.",
    [VALIDATION_ERROR.stepObject]: () => "Stap moet een object zijn.",
    [VALIDATION_ERROR.idRequired]: () => "id is verplicht.",
    [VALIDATION_ERROR.questionsList]: () => "questions moet een lijst zijn.",
    [VALIDATION_ERROR.versionInteger]: () =>
      "version moet een geheel getal zijn.",
    [VALIDATION_ERROR.questionSetObject]: () =>
      "Het vragenbestand moet een object zijn.",
    [VALIDATION_ERROR.stepsNonEmptyList]: () =>
      "steps moet een niet-lege lijst zijn.",
    [VALIDATION_ERROR.conceptObject]: () => "Het concept moet een object zijn.",
    [VALIDATION_ERROR.questionsIdRequired]: () => "questionsId is verplicht.",
    [VALIDATION_ERROR.questionsVersionRequired]: () =>
      "questionsVersion is verplicht.",
    [VALIDATION_ERROR.answersObject]: () => "answers moet een object zijn.",
    [VALIDATION_ERROR.unknown]: () => "Onbekende validatiefout.",
  },
  errors: {
    [UI_ERROR.invalidUiLocale]: () => "Ongeldige gebruikersinterface-taal.",
    [UI_ERROR.invalidConcept]: () => "Ongeldig concept.",
    [UI_ERROR.invalidTransportData]: () =>
      "De toepassingsgegevens konden niet worden gedecodeerd.",
    [UI_ERROR.runtimeUnavailable]: () =>
      "De desktopruntime is niet beschikbaar of onvolledig.",
    [UI_ERROR.missingConcept]: () => "Er is nog geen actieve CV.",
    [UI_ERROR.invalidQuestionsJson]: () =>
      "Dit bestand is geen geldige vragenlijst.",
    [UI_ERROR.invalidStoredQuestionSet]: (params) =>
      `Ongeldig vragenbestand: ${orElse(params?.detail, "")}`,
    [UI_ERROR.invalidImportedQuestionSet]: (params) =>
      `Deze vragenlijst klopt niet: ${orElse(params?.detail, "")}`,
    [UI_ERROR.pdfDamagedData]: () =>
      "De CV-gegevens in deze pdf zijn beschadigd.",
    [UI_ERROR.pdfNotCvMaker]: () => "Deze pdf is niet door CV-Maker gemaakt.",
    [UI_ERROR.pdfDifferentVersion]: () =>
      "Deze CV-pdf is gemaakt met een andere versie van CV-Maker.",
    [UI_ERROR.pdfTooLarge]: () => "Dit pdf-bestand is te groot.",
    [UI_ERROR.pdfInvalidFile]: () => "Dit bestand is geen geldige pdf.",
    [UI_ERROR.pdfMissingCvData]: () =>
      "Deze pdf bevat geen CV-gegevens van CV-Maker.",
    [UI_ERROR.photoMimeNotAllowed]: () =>
      "Alleen JPEG- of PNG-foto's zijn toegestaan.",
    [UI_ERROR.photoTooLarge]: () => "De foto is groter dan 5 MB.",
    [UI_ERROR.photoCanvasUnavailable]: () =>
      "Deze browser kan geen foto's verwerken.",
    [UI_ERROR.photoEncodeFailed]: () => "De foto kon niet worden omgezet.",
    [UI_ERROR.indexedDbUnavailable]: () =>
      "Deze browser kan je gegevens niet bewaren.",
    [UI_ERROR.storageWriteFailed]: () =>
      "Opslaan op dit apparaat is niet gelukt.",
    [UI_ERROR.storageReadFailed]: () =>
      "Lezen van je bewaarde gegevens is niet gelukt.",
    [UI_ERROR.storageClearFailed]: () =>
      "Het wissen van je bewaarde gegevens is niet gelukt.",
    [UI_ERROR.writeOwnershipLost]: () => "Dit tabblad mag nu alleen meekijken.",
    [UI_ERROR.activeDraftDiscard]: () =>
      "Het open concept kun je hier niet verwijderen.",
    [UI_ERROR.saveDialogUnavailable]: () =>
      "Opslaan via een dialoogvenster werkt hier niet.",
    [UI_ERROR.saveDialogFailed]: (params) =>
      `Het native opslaan-dialoogvenster is mislukt: ${
        orElse(params?.detail, "onbekende fout")
      }`,
    [UI_ERROR.saveDialogNoLocation]: () =>
      "Het opslaan-dialoogvenster gaf geen locatie terug.",
    [UI_ERROR.exportMissingPath]: () => "De desktop-export gaf geen pad terug.",
  },
};
