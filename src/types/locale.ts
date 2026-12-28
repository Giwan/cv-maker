import type { TemplateId } from "./template.ts";
import type { SUPPORTED_LOCALES } from "../constants/locale.ts";
import type { PersistenceKind } from "./browser-storage.ts";
import type { UiErrorCode } from "./errors.ts";
import type { ImportSummary } from "./session.ts";
import type {
  ValidationErrorCode,
  ValidationErrorParams,
} from "./validation.ts";
import type { QuestionType } from "./question-types.ts";
import type { ShortcutAction } from "./ui/shortcuts.ts";

export type Locale = (typeof SUPPORTED_LOCALES)[number];

export interface BrowserLocaleNavigator {
  languages?: readonly string[];
  language?: string;
}

export type LocalisedText = string | Partial<Record<Locale, string>>;

export interface ResolvedOption {
  value: string;
  label: string;
}

export interface LocaleTextGap {
  path: string;
  locale: Locale;
  field: string;
}

export interface ImportSummaryLabels {
  added: string;
  changed: string;
  removed: string;
}

export interface UiErrorParams {
  readonly detail?: string;
}

export type UiErrorText = (params?: UiErrorParams) => string;

export interface ValidationTextParams extends ValidationErrorParams {
  readonly path?: string;
}

export type ValidationErrorText = (
  params?: ValidationTextParams,
) => string;

export interface UiStrings {
  common: {
    cancel: string;
    skipLink: string;
    siteLink: string;
    listenInstructions: string;
  };
  start: {
    heading: string;
    subtitle: string;
    localBrowserBadge: string;
    localDeviceBadge: string;
    launcherLabel: string;
    newCardTitle: string;
    newCardBody: string;
    openCardTitle: string;
    openCardBody: string;
    pdfPickerLabel: string;
    openCardHint: string;
    readMoreLabel: string;
    privacyLinkPrefix: string;
    privacyLinkSuffix: string;
    saveChoiceBody: string;
    resumeTitle: string;
    resumeLabel: string;
    wipeLabel: string;
    deleteDraftLabel: string;
    storedDraftTitle: (position: number) => string;
    resumeDraftAriaLabel: (position: number) => string;
    deleteDraftAriaLabel: (position: number) => string;
    wipeConfirmTitle: string;
    wipeConfirmMessage: string;
    wipeConfirmLabel: string;
    wipeCancelLabel: string;
    newConfirmTitle: string;
    newConfirmLabel: string;
    pdfTooLarge: string;
    unknownDate: string;
    importFailedText: (message: string) => string;
    wipeFailedText: (message: string) => string;
    badgeLabel: (webRuntime: boolean) => string;
    stepsHint: (stepCount: number) => string;
    storedSummaryText: (updatedAt: string | undefined) => string;
    storedDraftSummaryText: (updatedAt: string) => string;
  };
  wizard: {
    sectionsLabel: string;
    drawerLabel: string;
    drawerCloseLabel: string;
    progressLabel: string;
    previousLabel: string;
    nextLabel: string;
    footerNavLabel: string;
    previewLabel: string;
    requiredStepNotice: string;
    requiredFieldNotice: string;
    stepRequiredDoneLabel: string;
    stepAllFieldsLabel: string;
    saveFailedNotice: string;
    backToStartLabel: string;
    backToStartConfirmTitle: string;
    backToStartConfirmMessage: string;
    backToStartSaveHint: string;
    backToStartSaveLabel: string;
    backToStartDiscardLabel: string;
    backToStartConfirmLabel: string;
    backToStartCancelLabel: string;
    missingSummaryIntro: string;
    pdfOpenedNotice: string;
    questionSetUpdatedNotice: string;
    importConflictTitle: string;
    importConflictMessage: string;
    importConflictContinueLabel: string;
    importConflictCancelLabel: string;
    stepCountText: (stepIndex: number, totalSteps: number) => string;
    nextStepText: (nextTitle: string) => string;
    backToStartMessage: (withSave: boolean) => string;
  };
  fields: {
    answerPlaceholder: string;
    firstNameLabel: string;
    lastNameLabel: string;
    yearPlaceholder: string;
    picklistCustomPlaceholder: string;
    picklistCustomAriaLabel: string;
    picklistAddLabel: string;
    quickAddLabel: string;
    quickAddSuggestions: Readonly<Record<string, readonly string[]>>;
    quickAddAddedText: (suggestion: string) => string;
    periodVanLabel: string;
    periodTotLabel: string;
    periodHedenLabel: string;
    periodHedenAnnouncement: (checked: boolean) => string;
    periodMonthLabel: string;
    periodYearLabel: string;
    monthOptions: readonly ResolvedOption[];
    yearRangeErrorText: (min: number, max: number) => string;
    unmigratedFieldNotice: string;
    groupRemoveLabel: string;
    groupRemoveConfirmMessage: string;
    groupAddLabel: string;
    groupItemLabels: Readonly<Record<string, string>>;
    groupInstanceTitle: (label: string, position: number) => string;
    groupRemoveAriaLabel: (label: string, position: number) => string;
    groupRemoveConfirmTitle: (label: string, position: number) => string;
    ratingClearLabel: string;
    exampleLabel: string;
    cardFilledStatus: string;
    requiredMarker: string;
    requiredMarkerText: string;
  };
  finish: {
    title: string;
    subtitle: string;
    sidebarLabel: string;
    finalResumeLabel: string;
    fitsOnePage: string;
    exportTitle: string;
    exportDescription: string;
    printLabel: string;
    resumeCheckTitle: string;
    allSectionsCompleted: (count: number) => string;
    formattedOnePage: string;
    editDetailsLabel: string;
    privacyTitle: string;
    privacyDescription: string;
    finishAndClearLabel: string;
    confirmTitle: string;
    confirmMessage: string;
    confirmLabel: string;
    cancelLabel: string;
    failedPrefix: string;
    exportRequiredHint: string;
    exportStaleHint: string;
    checkBeforeFinishHint: string;
    exportCancelledText: string;
    failedText: (message: string) => string;
  };
  done: {
    title: string;
    subtitle: string;
    cardTitle: string;
    fileNote: string;
    newLabel: string;
    openLabel: string;
  };
  boot: {
    title: string;
    retryLabel: string;
    loadingText: string;
  };
  preview: {
    title: string;
    subtitle: string;
    railLabel: string;
    railSizeLabel: string;
    railToggleLabel: string;
    railCloseLabel: string;
    railResizeLabel: string;
    railEmptyText: string;
    loadingText: string;
    errorBackLabel: string;
    backLabel: string;
    frameTitle: string;
    singlePageText: string;
    unavailableNotice: string;
    exportLabel: string;
    finishLabel: string;
    photoMissingNotice: string;
    errorText: (message: string) => string;
    pageCountWarningText: (pageCount: number) => string;
    exportSuccessText: (path: string) => string;
    exportDownloadStartedText: (fileName: string) => string;
    exportFailedText: (message: string) => string;
  };
  shortcuts: {
    openLabel: string;
    title: string;
    closeLabel: string;
    actions: Readonly<Record<ShortcutAction, string>>;
  };
  menu: {
    questions: string;
    manageQuestions: string;
    backToWizard: string;
    quit: string;
  };
  saveDialog: {
    prompt: string;
    pdfFilesLabel: string;
  };
  server: {
    notFound: string;
    bundleMissing: string;
  };
  photo: {
    chooseLabel: string;
    hideLabel: string;
    showLabel: string;
    removeLabel: string;
    previewAlt: string;
    removeFailed: string;
    loadFailed: string;
    unavailableNotice: string;
    saveFailedText: (message: string) => string;
  };
  storage: {
    stateTemporary: string;
    statePdfOnly: string;
    stateBrowserRemembered: string;
    stateRemembered: string;
    rememberLabel: string;
    temporaryLabel: string;
    withdrawTitle: string;
    withdrawMessage: string;
    withdrawConfirmLabel: string;
    withdrawCancelLabel: string;
    busyLabels: Partial<Record<PersistenceKind, string>>;
  };
  tabs: {
    conflictTitle: string;
    conflictBody: string;
    takeoverLabel: string;
    takeoverShortLabel: string;
    browseLabel: string;
    busyLabel: string;
    takeoverFailed: string;
    browseNotice: string;
    takenOverTitle: string;
    takenOverBody: string;
    downloadLabel: string;
    exitLabel: string;
    unsupported: string;
  };
  editor: {
    title: string;
    subtitle: string;
    loading: string;
    save: string;
    export: string;
    import: string;
    wizard: string;
    addQuestion: string;
    addChildQuestion: string;
    addStep: string;
    newStepTitle: string;
    removeStep: string;
    removeStepAriaLabel: (position: number, title: string) => string;
    removeQuestion: string;
    saved: string;
    exportPrefix: string;
    exportFileBaseName: string;
    saveFailedPrefix: string;
    exportFailedPrefix: string;
    importFailedPrefix: string;
    loadFailedPrefix: string;
    unavailableTitle: string;
    unavailableBody: string;
    toolbarAriaLabel: string;
    transformNoneLabel: string;
    transformLinesLabel: string;
    transformSkillsLabel: string;
    maxItemsLabel: string;
    addLabelLabel: string;
    repeatableLabel: string;
    optionsLabel: string;
    allowCustomLabel: string;
    transformLabel: string;
    questionLabelLabel: string;
    qidLabel: string;
    typeLabel: string;
    questionTypeLabels: Record<QuestionType, string>;
    mapLabel: string;
    helpLabel: string;
    placeholderLabel: string;
    requiredLabel: string;
    groupChildrenHint: string;
    noLabel: string;
    removeQuestionAriaLabel: (label: string, qid: string) => string;
    stepIdLabel: string;
    stepTitleLabel: string;
    stepIntroLabel: string;
    noTitle: string;
    confirmRemoveQuestion: (label: string) => string;
    confirmRemoveStep: (title: string) => string;
    removeConfirmMessage: string;
    stepHeading: (position: number, title: string) => string;
    questionCountText: (count: number) => string;
    setMetaText: (title: string, id: string, version: number) => string;
    questionMetaText: (qid: string, type: string) => string;
    importSummaryText: (
      summary: Pick<
        ImportSummary,
        "added" | "changed" | "removed"
      >,
    ) => string;
    localeLabel: string;
    localeEditHint: string;
    canonicalLocaleTag: string;
    addLocaleLabel: string;
    completenessWarning: string;
    optionIndexLabel: (index: number) => string;
    optionLocaleAriaLabel: (index: number, localeName: string) => string;
    addOptionLabel: string;
    removeOptionAriaLabel: (index: number) => string;
  };
  shutdown: {
    title: string;
    subtitle: string;
    cardTitle: string;
    wipeHelp: string;
    emptyHelp: string;
    wipeLabel: string;
    keepLabel: string;
    backLabel: string;
    failedPrefix: string;
    confirmQuestion: string;
    confirmFallbackQuestion: string;
    failedText: (message: string) => string;
  };
  pwa: {
    title: string;
    emptyBody: string;
    unsavedBody: string;
    exportedBody: string;
    saveAction: string;
    refreshAction: string;
    dismissAction: string;
    savingAction: string;
    preparingAction: string;
    confirmTitle: string;
    confirmMessage: string;
    confirmSaveLabel: string;
    confirmRefreshLabel: string;
  };
  locale: {
    label: string;
    choiceLabel: (localeLabel: string, shortLabel: string) => string;
    fallbackNotice: (localeLabel: string) => string;
  };
  template: {
    openLabel: string;
    pageTitle: string;
    pageIntro: string;
    groupLabel: string;
    backLabel: string;
    names: Record<TemplateId, string>;
  };
  validation: Record<ValidationErrorCode, ValidationErrorText>;
  errors: Record<UiErrorCode, UiErrorText>;
}

export type MenuStrings = UiStrings["menu"];

export interface PdfStrings {
  sections: {
    profile: string;
    contact: string;
    work: string;
    education: string;
    skills: string;
    languages: string;
    certificates: string;
  };
  present: string;
  driversLicense: string;
  driversLicenseDetails: (details: string) => string;
  grade: (score: string) => string;
  noDiploma: string;
  attachmentDescription: string;
}
