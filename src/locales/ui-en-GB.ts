import { TEMPLATE_ID } from "../constants/templates.ts";
import { QID } from "../constants/qids.ts";
import { PERSISTENCE_KIND } from "../constants/browser-storage.ts";
import { UI_ERROR } from "../constants/errors.ts";
import { BRITISH_ENGLISH_LOCALE } from "../constants/locale.ts";
import { VALIDATION_ERROR } from "../constants/validation.ts";
import { hasContent, orElse } from "../guards.ts";
import { joinList } from "../text-list.ts";
import { createImportSummaryParts, createStoredDateText } from "./ui-format.ts";
import { monthOptions } from "./month-options.ts";
import type { UiStrings } from "../types/locale.ts";

const INTL_LOCALE = BRITISH_ENGLISH_LOCALE;

const CANCEL = "Cancel";

const UNKNOWN_DATE = "unknown";

const storedDateText = createStoredDateText(INTL_LOCALE, UNKNOWN_DATE);

const importSummaryParts = createImportSummaryParts({
  added: "new",
  changed: "changed",
  removed: "removed",
});

function storedAtText(updated: string): string {
  return `Last saved on ${updated}.`;
}

function optionIndexText(index: number): string {
  return `Option ${index + 1}`;
}

function optionLocaleText(index: number, localeName: string): string {
  return `${optionIndexText(index)} — ${localeName}`;
}

export const UI_EN_GB: UiStrings = {
  common: {
    cancel: CANCEL,
    skipLink: "Skip to content",
    siteLink: "Back to the website",
    listenInstructions: "Listen to instructions",
  },
  start: {
    heading: "Get started with your CV",
    subtitle:
      "Create a new CV or continue with an existing CV you saved earlier as a PDF.",
    localBrowserBadge: "Local in your browser",
    localDeviceBadge: "On your own device",
    launcherLabel: "Choose how to begin",
    newCardTitle: "Create a new CV",
    newCardBody:
      "Start with a blank form. Fill in your name, address, work, school and skills step by step.",
    openCardTitle: "Open an existing CV",
    openCardBody:
      "Open a CV-Maker PDF from your device. Adjust details, add experience and export again.",
    pdfPickerLabel: "Choose PDF file",
    openCardHint: "Opened locally only",
    readMoreLabel: "Read more",
    privacyLinkPrefix: " ",
    privacyLinkSuffix: ".",
    saveChoiceBody:
      "Your details stay on your own device. You export a PDF yourself whenever you want.",
    resumeTitle: "Resume draft?",
    resumeLabel: "Continue",
    wipeLabel: "Delete and start over",
    deleteDraftLabel: "Delete draft",
    storedDraftTitle: (position) => `Resume draft ${position}`,
    resumeDraftAriaLabel: (position) => `Continue with draft ${position}`,
    deleteDraftAriaLabel: (position) => `Delete draft (${position})`,
    wipeConfirmTitle: "Delete draft?",
    wipeConfirmMessage:
      "The saved draft is removed from this device. This cannot be undone.",
    wipeConfirmLabel: "Yes, delete",
    wipeCancelLabel: CANCEL,
    newConfirmTitle: "Create a new CV?",
    newConfirmLabel: "Yes, create a new CV",
    pdfTooLarge: "This PDF file is too large.",
    unknownDate: UNKNOWN_DATE,
    importFailedText: (message) => `Opening the CV failed: ${message}`,
    wipeFailedText: (message) => `Deleting failed: ${message}`,
    badgeLabel: (webRuntime) =>
      webRuntime ? "Local in your browser" : "On your own device",
    stepsHint: (stepCount) => `${stepCount} clear steps`,
    storedSummaryText: (updatedAt) => storedAtText(storedDateText(updatedAt)),
    storedDraftSummaryText: (updatedAt) =>
      storedAtText(new Date(updatedAt).toLocaleString(INTL_LOCALE)),
  },
  wizard: {
    sectionsLabel: "Sections",
    drawerLabel: "Step menu",
    drawerCloseLabel: "Close step menu",
    progressLabel: "Progress",
    previousLabel: "Previous",
    nextLabel: "Next",
    footerNavLabel: "Step navigation",
    previewLabel: "To the preview",
    requiredStepNotice: "Not all required fields are filled in yet.",
    requiredFieldNotice: "This field is required.",
    stepRequiredDoneLabel: "required fields filled",
    stepAllFieldsLabel: "all fields filled",
    saveFailedNotice: "Saving failed.",
    backToStartLabel: "Start over",
    backToStartConfirmTitle: "Start over?",
    backToStartConfirmMessage: "Your details will not be kept.",
    backToStartSaveHint:
      "Save your CV as a PDF. You can open it again later and keep editing.",
    backToStartSaveLabel: "Save",
    backToStartDiscardLabel: "Do not save",
    backToStartConfirmLabel: "Yes, start over",
    backToStartCancelLabel: CANCEL,
    missingSummaryIntro: "These required fields are not filled in yet:",
    pdfOpenedNotice: "CV opened. Your answers are filled in.",
    questionSetUpdatedNotice:
      "The questions have been updated. Answers that still fit are kept.",
    importConflictTitle: "This PDF has different questions",
    importConflictMessage:
      "This PDF was made with a different question set. Answers that still fit are filled in. The rest is kept but you cannot see it.",
    importConflictContinueLabel: "Open anyway",
    importConflictCancelLabel: CANCEL,
    stepCountText: (stepIndex, totalSteps) =>
      `Step ${stepIndex + 1} of ${totalSteps}`,
    nextStepText: (nextTitle) => `Next: ${nextTitle}`,
    backToStartMessage: (withSave) =>
      withSave
        ? "Your details will not be kept. Save your CV as a PDF. You can open it again later and keep editing."
        : "Your details will not be kept.",
  },
  fields: {
    answerPlaceholder: "Your answer",
    firstNameLabel: "First name",
    lastNameLabel: "Last name",
    yearPlaceholder: "YYYY",
    picklistCustomPlaceholder: "Add your own",
    picklistCustomAriaLabel: "Add your own option",
    picklistAddLabel: "Add",
    quickAddLabel: "Quick add:",
    quickAddSuggestions: {
      [QID.highlights]: [
        "Led weekly team meetings",
        "Trained new team members",
      ],
      [QID.skills]: [
        "Teamwork",
        "Customer service",
        "Microsoft Office",
      ],
    },
    quickAddAddedText: (suggestion) => `Added task: ${suggestion}`,
    periodVanLabel: "From",
    periodTotLabel: "To",
    periodHedenLabel: "Still working (present)",
    periodHedenAnnouncement: (checked) =>
      checked
        ? "End date hidden. Your answer is kept."
        : "End date shown again.",
    periodMonthLabel: "Month",
    periodYearLabel: "Year",
    monthOptions: monthOptions({
      "01": "Jan",
      "02": "Feb",
      "03": "Mar",
      "04": "Apr",
      "05": "May",
      "06": "Jun",
      "07": "Jul",
      "08": "Aug",
      "09": "Sep",
      "10": "Oct",
      "11": "Nov",
      "12": "Dec",
    }),
    yearRangeErrorText: (min, max) => `Enter a year between ${min} and ${max}.`,
    unmigratedFieldNotice:
      "This kind of field does not work with the new view yet.",
    groupRemoveLabel: "Remove",
    groupRemoveConfirmMessage:
      "The filled-in details will be lost. This cannot be undone.",
    groupAddLabel: "Add",
    groupItemLabels: {
      languages: "Language",
      certificates: "Certificate",
    },
    groupInstanceTitle: (label, position) => `${label} ${position}`,
    groupRemoveAriaLabel: (label, position) => `Remove ${label} ${position}`,
    groupRemoveConfirmTitle: (label, position) =>
      `Remove ${label} ${position}?`,
    ratingClearLabel: "Clear",
    exampleLabel: "Example",
    cardFilledStatus: "Answer complete",
    requiredMarker: "*",
    requiredMarkerText: "required",
  },
  finish: {
    title: "Your resume is ready",
    subtitle: "Review your final A4 resume and save it as a PDF.",
    sidebarLabel: "Resume actions",
    finalResumeLabel: "Final resume",
    fitsOnePage: "Fits cleanly on 1 page",
    exportTitle: "Export your resume",
    exportDescription: "Download a clean A4 PDF ready to send to employers.",
    printLabel: "Print",
    resumeCheckTitle: "Resume check",
    allSectionsCompleted: (count) => `All ${count} sections completed`,
    formattedOnePage: "Formatted for 1 A4 page",
    editDetailsLabel: "Edit details",
    privacyTitle: "Privacy and clean-up",
    privacyDescription:
      "Save your PDF first, then clear your details from this browser window.",
    finishAndClearLabel: "Finish and clear details",
    confirmTitle: "Delete your details?",
    confirmMessage:
      "Finishing removes your details from this computer. Finishing does not save a PDF itself. A PDF you saved earlier stays. You can open it again later to keep editing.",
    confirmLabel: "Yes, finish",
    cancelLabel: CANCEL,
    failedPrefix: "Finishing failed: ",
    exportRequiredHint:
      "Save your CV as a PDF first. Then you can finish and delete your details.",
    exportStaleHint:
      "You changed the content after saving. Save the PDF again before you finish.",
    checkBeforeFinishHint:
      "Check the file. Is everything correct? Then finish and delete your details.",
    exportCancelledText: "Saving cancelled. No file was saved.",
    failedText: (message) => `Finishing failed: ${message}`,
  },
  done: {
    title: "Done",
    subtitle: "Your details have been removed from this computer.",
    cardTitle: "File",
    fileNote:
      "A PDF you saved earlier stays. You can open it again in the app to keep editing.",
    newLabel: "Create a new CV",
    openLabel: "Open an existing CV",
  },
  boot: {
    title: "Something went wrong",
    retryLabel: "Try again",
    loadingText: "Loading…",
  },
  preview: {
    title: "Check and export",
    subtitle: "This is exactly the file you save.",
    railLabel: "Preview",
    railSizeLabel: "A4",
    railToggleLabel: "Preview",
    railCloseLabel: "Close",
    railResizeLabel: "Resize preview",
    railEmptyText: "Fill in your CV to see a preview.",
    loadingText: "Creating PDF…",
    errorBackLabel: "Back",
    backLabel: "Edit content",
    frameTitle: "Preview of your curriculum vitae",
    singlePageText: "Your CV fits on one page.",
    unavailableNotice: "The preview is not available here yet.",
    exportLabel: "Save as PDF",
    finishLabel: "Finish and delete details",
    photoMissingNotice:
      "The saved photo could not be loaded. The PDF does not contain a photo.",
    errorText: (message) => `Creating the PDF failed: ${message}`,
    pageCountWarningText: (pageCount) =>
      `Your CV is ${pageCount} pages long. That is allowed, but one page is ideal.`,
    exportSuccessText: (path) => `Saved: ${path}`,
    exportDownloadStartedText: (fileName) => `Download started: ${fileName}`,
    exportFailedText: (message) => `Saving failed: ${message}`,
  },
  shortcuts: {
    openLabel: "Shortcuts",
    title: "Keyboard shortcuts",
    closeLabel: "Close",
    actions: {
      nextStep: "Go to the next step",
      previousStep: "Go to the previous step",
      saveDraft: "Save the draft",
      exportPdf: "Export the PDF",
      help: "Open this help",
    },
  },
  menu: {
    questions: "Questions",
    manageQuestions: "Manage questions…",
    backToWizard: "Back to the wizard",
    quit: "Quit",
  },
  saveDialog: {
    prompt: "Save the PDF of your curriculum vitae",
    pdfFilesLabel: "PDF files",
  },
  server: {
    notFound: "Not found",
    bundleMissing:
      "The wizard bundle is missing. Run deno task build:web first.",
  },
  photo: {
    chooseLabel: "Choose photo",
    hideLabel: "Hide photo",
    showLabel: "Show photo",
    removeLabel: "Remove",
    previewAlt: "Chosen photo",
    removeFailed: "Removing the photo failed.",
    loadFailed: "The saved photo could not be loaded.",
    unavailableNotice: "Photos do not work here yet.",
    saveFailedText: (message) => `Saving the photo failed: ${message}`,
  },
  storage: {
    stateTemporary: "Only in this window",
    statePdfOnly: "Private · Saved in PDF only",
    stateBrowserRemembered: "Saved in this browser",
    stateRemembered: "Saved on this device",
    rememberLabel: "Save on this device",
    temporaryLabel: "Do not save anymore",
    withdrawTitle: "Do not save anymore?",
    withdrawMessage:
      "The saved copy is removed from this device. The draft in this window remains.",
    withdrawConfirmLabel: "Yes, remove",
    withdrawCancelLabel: CANCEL,
    busyLabels: {
      [PERSISTENCE_KIND.saving]: "Saving…",
      [PERSISTENCE_KIND.clearing]: "Removing…",
    },
  },
  tabs: {
    conflictTitle: "This CV is already open",
    conflictBody:
      "Another tab is editing a CV right now. Take it over or only view the saved drafts.",
    takeoverLabel: "Use this tab",
    takeoverShortLabel: "Take over anyway",
    browseLabel: "Only view drafts",
    busyLabel: "Taking over…",
    takeoverFailed: "Taking over failed. Close the other tab or try again.",
    browseNotice:
      "This tab can only watch. While the other tab is open, you cannot change or delete anything here.",
    takenOverTitle: "Another tab is now active",
    takenOverBody:
      "You can now only watch in this tab. Download the PDF first if you still need it.",
    downloadLabel: "Download PDF",
    exitLabel: "To the start screen",
    unsupported:
      "This browser cannot work with multiple tabs. You cannot edit here.",
  },
  editor: {
    title: "Manage questions",
    subtitle:
      "These questions determine what you fill in and where your answer appears in the CV.",
    loading: "Loading…",
    save: "Save",
    export: "Export",
    import: "Import",
    wizard: "To the app",
    addQuestion: "Add question",
    addChildQuestion: "Add question to group",
    addStep: "Add step",
    newStepTitle: "New step",
    removeStep: "Remove step",
    removeStepAriaLabel: (position, title) =>
      `Remove step (${position}: "${title}")`,
    removeQuestion: "Remove",
    saved: "Questions saved.",
    exportPrefix: "Exported to ",
    exportFileBaseName: "cv-questions",
    saveFailedPrefix: "Saving failed: ",
    exportFailedPrefix: "Exporting failed: ",
    importFailedPrefix: "Importing failed: ",
    loadFailedPrefix: "Loading failed: ",
    unavailableTitle: "Managing questions is not available here",
    unavailableBody:
      "The question editor belongs to the desktop app. In the browser you answer the questions. Open the desktop app to manage them.",
    toolbarAriaLabel: "Actions",
    transformNoneLabel: "Plain text",
    transformLinesLabel: "Separate points",
    transformSkillsLabel: "Skills (each line becomes one)",
    maxItemsLabel: "Maximum number of items",
    addLabelLabel: "Text on the add button",
    repeatableLabel: "Repeatable (multiple items)",
    optionsLabel: "Options (one per line)",
    allowCustomLabel: "Allow custom entries",
    transformLabel: "Each line as",
    questionLabelLabel: "Label (the question text)",
    qidLabel: "qid (stable, never reuse)",
    typeLabel: "Type",
    questionTypeLabels: {
      text: "Text line",
      textarea: "Text area",
      radio: "Radio choices",
      select: "Select list",
      year: "Year",
      date: "Date",
      picklist: "Picklist",
      period: "Period",
      photo: "Photo",
      rating: "Rating",
      group: "Group",
    },
    mapLabel: "Path in the CV data (e.g. basics.name)",
    helpLabel: "Help text",
    placeholderLabel: "Placeholder",
    requiredLabel: "Required",
    groupChildrenHint: "Questions in this group:",
    noLabel: "(no label)",
    removeQuestionAriaLabel: (label, qid) =>
      `Remove question "${label}" (${qid})`,
    stepIdLabel: "id (stable)",
    stepTitleLabel: "Title",
    stepIntroLabel: "Intro (optional)",
    noTitle: "(no title)",
    confirmRemoveQuestion: (label) => `Remove question "${label}"?`,
    confirmRemoveStep: (title) => `Remove step "${title}"?`,
    removeConfirmMessage: "The removal is saved only when you click Save.",
    stepHeading: (position, title) => `Step ${position}: ${title}`,
    questionCountText: (count) =>
      `${count} ${count === 1 ? "question" : "questions"}`,
    setMetaText: (title, id, version) =>
      `Set "${title}" (${id}), version ${version}.`,
    questionMetaText: (qid, type) => `${qid} · ${type}`,
    importSummaryText: (summary) => {
      const parts = importSummaryParts(summary);
      return hasContent(parts)
        ? `Imported (${joinList(parts)}). Existing answers are kept.`
        : "Imported. Existing answers are kept.";
    },
    localeLabel: "Text language",
    localeEditHint:
      "Edit the text per language. The set's main language is always required.",
    canonicalLocaleTag: "canonical",
    addLocaleLabel: "Add language…",
    completenessWarning:
      "Not all languages are fully filled in. The main language is used for missing text.",
    optionIndexLabel: optionIndexText,
    optionLocaleAriaLabel: optionLocaleText,
    addOptionLabel: "Add option",
    removeOptionAriaLabel: (index) => `Remove option ${index + 1}`,
  },
  shutdown: {
    title: "Quit",
    subtitle: "What do you want to do with your details?",
    cardTitle: "Delete your details?",
    wipeHelp:
      "Your draft is removed from this computer. A PDF you saved earlier stays.",
    emptyHelp: "Nothing is filled in yet. You can simply close.",
    wipeLabel: "Delete details and close",
    keepLabel: "Keep and close",
    backLabel: "Back to the app",
    failedPrefix: "Quitting failed: ",
    confirmQuestion: "Delete details and quit?",
    confirmFallbackQuestion:
      "Delete your details and close?\n\nOK = delete and close. Cancel = keep and close.",
    failedText: (message) => `Quitting failed: ${message}`,
  },
  pwa: {
    title: "New version available",
    emptyBody:
      "There are no answers to lose. You can refresh when it suits you.",
    unsavedBody:
      "Refreshing can lose answers that are not in a saved PDF. Save the PDF first: it is the reliable copy you can reopen later.",
    exportedBody:
      "Your PDF is up to date. Check that the save or download finished before refreshing.",
    saveAction: "Save PDF",
    refreshAction: "Refresh",
    dismissAction: "Not now",
    savingAction: "Saving PDF…",
    preparingAction: "Preparing refresh…",
    confirmTitle: "Refresh without saving?",
    confirmMessage:
      "Your latest answers are not in a saved PDF. Save the PDF before refreshing, or refresh anyway and lose them.",
    confirmSaveLabel: "Save PDF and refresh",
    confirmRefreshLabel: "Refresh without saving",
  },
  locale: {
    label: "Language",
    choiceLabel: (localeLabel, shortLabel) => `${localeLabel} (${shortLabel})`,
    fallbackNotice: (localeLabel) =>
      `The questions are only available in ${localeLabel}.`,
  },
  template: {
    openLabel: "Template",
    pageTitle: "Template",
    pageIntro: "Choose how your CV looks. The preview updates straight away.",
    groupLabel: "Template",
    backLabel: "Back to the questions",
    names: {
      [TEMPLATE_ID.classic]: "Classic",
      [TEMPLATE_ID.classicRight]: "Classic – sidebar right",
      [TEMPLATE_ID.teal]: "Teal",
      [TEMPLATE_ID.tealRight]: "Teal – sidebar right",
      [TEMPLATE_ID.burgundy]: "Burgundy",
      [TEMPLATE_ID.burgundyRight]: "Burgundy – sidebar right",
      [TEMPLATE_ID.forest]: "Forest",
      [TEMPLATE_ID.forestRight]: "Forest – sidebar right",
      [TEMPLATE_ID.minimal]: "Minimal",
    },
  },
  validation: {
    [VALIDATION_ERROR.translationMissing]: () =>
      "Translation missing or incomplete.",
    [VALIDATION_ERROR.schemaVersion]: (params) =>
      `Expected schemaVersion ${orElse(params?.expected, "")}.`,
    [VALIDATION_ERROR.qidRequired]: () => "qid is required.",
    [VALIDATION_ERROR.qidNotUnique]: (params) =>
      `qid "${orElse(params?.qid, "")}" is not unique.`,
    [VALIDATION_ERROR.unknownQuestionType]: (params) =>
      `Unknown question type: ${orElse(params?.type, "")}.`,
    [VALIDATION_ERROR.mapRequired]: () => "map is required for a non-group.",
    [VALIDATION_ERROR.optionsRequired]: () =>
      "This question type needs options.",
    [VALIDATION_ERROR.groupQuestionRequired]: () =>
      "A group needs at least one question.",
    [VALIDATION_ERROR.questionObject]: () => "Question must be an object.",
    [VALIDATION_ERROR.stepObject]: () => "Step must be an object.",
    [VALIDATION_ERROR.idRequired]: () => "id is required.",
    [VALIDATION_ERROR.questionsList]: () => "questions must be a list.",
    [VALIDATION_ERROR.versionInteger]: () => "version must be a whole number.",
    [VALIDATION_ERROR.questionSetObject]: () =>
      "The question file must be an object.",
    [VALIDATION_ERROR.stepsNonEmptyList]: () =>
      "steps must be a non-empty list.",
    [VALIDATION_ERROR.conceptObject]: () => "The concept must be an object.",
    [VALIDATION_ERROR.questionsIdRequired]: () => "questionsId is required.",
    [VALIDATION_ERROR.questionsVersionRequired]: () =>
      "questionsVersion is required.",
    [VALIDATION_ERROR.answersObject]: () => "answers must be an object.",
    [VALIDATION_ERROR.unknown]: () => "Unknown validation error.",
  },
  errors: {
    [UI_ERROR.invalidUiLocale]: () => "Invalid UI locale.",
    [UI_ERROR.invalidConcept]: () => "Invalid concept.",
    [UI_ERROR.invalidTransportData]: () =>
      "The application data could not be decoded.",
    [UI_ERROR.runtimeUnavailable]: () =>
      "The desktop runtime is unavailable or incomplete.",
    [UI_ERROR.missingConcept]: () => "There is no active CV yet.",
    [UI_ERROR.invalidQuestionsJson]: () =>
      "This file is not a valid question set.",
    [UI_ERROR.invalidStoredQuestionSet]: (params) =>
      `Invalid question file: ${orElse(params?.detail, "")}`,
    [UI_ERROR.invalidImportedQuestionSet]: (params) =>
      `This question set is not valid: ${orElse(params?.detail, "")}`,
    [UI_ERROR.pdfDamagedData]: () => "The CV data in this PDF is damaged.",
    [UI_ERROR.pdfNotCvMaker]: () => "This PDF was not created by CV-Maker.",
    [UI_ERROR.pdfDifferentVersion]: () =>
      "This CV PDF was created with a different version of CV-Maker.",
    [UI_ERROR.pdfTooLarge]: () => "This PDF file is too large.",
    [UI_ERROR.pdfInvalidFile]: () => "This file is not a valid PDF.",
    [UI_ERROR.pdfMissingCvData]: () =>
      "This PDF does not contain CV-Maker data.",
    [UI_ERROR.photoMimeNotAllowed]: () =>
      "Only JPEG or PNG photos are allowed.",
    [UI_ERROR.photoTooLarge]: () => "The photo is larger than 5 MB.",
    [UI_ERROR.photoCanvasUnavailable]: () =>
      "This browser cannot process photos.",
    [UI_ERROR.photoEncodeFailed]: () => "The photo could not be converted.",
    [UI_ERROR.indexedDbUnavailable]: () =>
      "This browser cannot store your data.",
    [UI_ERROR.storageWriteFailed]: () => "Saving to this device failed.",
    [UI_ERROR.storageReadFailed]: () => "Reading your saved data failed.",
    [UI_ERROR.storageClearFailed]: () => "Clearing your saved data failed.",
    [UI_ERROR.writeOwnershipLost]: () => "This tab can now only watch.",
    [UI_ERROR.activeDraftDiscard]: () =>
      "The open draft cannot be deleted here.",
    [UI_ERROR.saveDialogUnavailable]: () =>
      "Saving via a dialog does not work here.",
    [UI_ERROR.saveDialogFailed]: (params) =>
      `The native save dialog failed: ${
        orElse(params?.detail, "unknown error")
      }`,
    [UI_ERROR.saveDialogNoLocation]: () =>
      "The save dialog did not return a location.",
    [UI_ERROR.exportMissingPath]: () =>
      "The desktop export did not return a path.",
  },
};
