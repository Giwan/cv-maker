(() => {
  "use strict";

  const api = globalThis.cv.call;
  const {
    ICONS,
    svg,
    h,
    toast,
    button,
    iconButton,
    focusTitle,
    confirmDialog,
  } = globalThis.cvDom;
  const {
    isEmpty,
    hasContent,
    isPresent,
    isPhotoObject,
    allowsCustom,
    slug,
    YEAR_PATTERN,
  } = globalThis.cvHelpers;
  const {
    BINDING,
    SCREEN,
    MIME_JPEG,
    MIME_PDF,
    PREVIEW_SUBTITLE,
    PREVIEW_TITLE,
    QID,
    TOAST_KIND,
  } = globalThis.cvConstants;
  const { isGroup, isPeriod, isPicklist, isYear } = globalThis.cvQuestionType;

  const isDoneScreen = (screen) => screen === SCREEN.done;
  const isStartScreen = (screen) => screen === SCREEN.start;
  const isShutdownScreen = (screen) => screen === SCREEN.shutdown;
  const isWizardScreen = (screen) => screen === SCREEN.wizard;

  const stepIndexFor = (concept) => {
    const index = steps().findIndex((step) =>
      step.id === concept?.ui?.lastStepId
    );
    return index >= 0 ? index : 0;
  };

  const app = document.getElementById("app");
  const screens = globalThis.cvAppScreens ??= {};
  const showScreen = (...nodes) => app.replaceChildren(...nodes);
  const actions = (...children) => h("div", { class: "actions" }, ...children);
  const stackedActions = (...children) =>
    h("div", { class: "actions actions--stack" }, ...children);
  const card = (...children) => h("div", { class: "card" }, ...children);

  const state = {
    questions: null,
    concept: null,
    appVersion: "",
    exportDirectory: "",
    stepIndex: 0,
    screen: SCREEN.loading,
    photoUrl: null,
    previewUrl: null,
    previewPages: 0,
    saving: false,
    pendingSave: false,
    saveTimer: 0,
    lastSaved: null,
    savedPath: "",
  };

  const steps = () => state.questions?.steps ?? [];
  const currentStep = () => steps()[state.stepIndex] ?? null;
  const answers = () => state.concept.answers;
  const answerFor = (question) => answers()[question.qid];

  const setAnswer = (question, value) => {
    if (isEmpty(value)) delete answers()[question.qid];
    else answers()[question.qid] = value;
  };

  const isGroupFilled = (question, value) => {
    if (!Array.isArray(value)) return false;
    return value.some((entry) =>
      (question.questions ?? []).some((child) => !isEmpty(entry?.[child.qid]))
    );
  };

  const isPeriodFilled = (_question, value) =>
    Boolean(value && String(value.van ?? "").trim());

  const isPicklistFilled = (_question, value) =>
    Array.isArray(value) && hasContent(value);

  const isYearFilled = (question, value) => {
    const text = String(value ?? "").trim();
    if (!YEAR_PATTERN.test(text)) return false;
    const year = Number(text);
    if (isPresent(question.min) && year < question.min) return false;
    if (isPresent(question.max) && year > question.max) return false;
    return true;
  };

  const isFilled = (question, value = answerFor(question)) => {
    if (isGroup(question.type)) return isGroupFilled(question, value);
    if (isPeriod(question.type)) return isPeriodFilled(question, value);
    if (isPicklist(question.type)) return isPicklistFilled(question, value);
    if (isYear(question.type)) return isYearFilled(question, value);
    return !isEmpty(value);
  };

  const touch = () => {
    state.concept.meta.updatedAt = new Date().toISOString();
    state.concept.ui.lastStepId = currentStep()?.id ?? "";
  };

  const hasAnswers = () => hasContent(state.concept?.answers);

  const save = async () => {
    if (state.saving) {
      state.pendingSave = true;
      return;
    }
    if (!hasAnswers()) return;
    touch();
    state.saving = true;
    try {
      await api("saveConcept", state.concept);
      state.lastSaved = new Date();
    } catch (error) {
      toast(`Opslaan mislukt: ${error.message}`, TOAST_KIND.error);
    } finally {
      state.saving = false;
      if (state.pendingSave) {
        state.pendingSave = false;
        void save();
      }
    }
  };

  const SAVE_DEBOUNCE_MS = 400;

  const scheduleSave = () => {
    clearTimeout(state.saveTimer);
    state.saveTimer = setTimeout(() => {
      void save();
    }, SAVE_DEBOUNCE_MS);
  };

  const saveNow = async () => {
    clearTimeout(state.saveTimer);
    await save();
  };

  const revokePhoto = () => {
    if (state.photoUrl) {
      URL.revokeObjectURL(state.photoUrl);
      state.photoUrl = null;
    }
  };

  const photoUrlFor = async (fileName, mime = MIME_JPEG) => {
    try {
      const bytes = await api("loadPhoto", fileName);
      if (!bytes) return null;
      const blob = new Blob([bytes], { type: mime });
      return URL.createObjectURL(blob);
    } catch {
      return null;
    }
  };

  const photoName = (value) => isPhotoObject(value) ? value.file : value;
  const photoMime = (value) => isPhotoObject(value) ? value.mime : null;

  const restorePhoto = async () => {
    const current = answers()[QID.photo];
    const name = photoName(current);
    if (typeof name !== "string" || !name) return;
    revokePhoto();
    state.photoUrl = await photoUrlFor(name, photoMime(current) ?? MIME_JPEG);
  };

  const screenHeader = (title, subtitle) => {
    document.title = `${title} — CV-Maker`;
    return h(
      "header",
      { class: "app-header" },
      h(
        "div",
        {},
        h("p", { class: "eyebrow", text: "CV-Maker" }),
        h("h1", { class: "screen-title", tabindex: "-1", text: title }),
        subtitle ? h("p", { class: "screen-subtitle", text: subtitle }) : null,
      ),
    );
  };

  const cardHead = (title, help) =>
    h(
      "div",
      { class: "card-head" },
      h(
        "div",
        {},
        h("h2", { class: "card-title", text: title }),
        help ? h("p", { class: "card-help", text: help }) : null,
      ),
    );

  const narrowPage = (title, subtitle, ...children) =>
    h("div", { class: "narrow" }, screenHeader(title, subtitle), ...children);

  const newConcept = () => {
    const now = new Date().toISOString();
    return {
      schemaVersion: 1,
      questions: { id: state.questions.id, version: state.questions.version },
      answers: {},
      ui: { lastStepId: steps()[0]?.id ?? "" },
      meta: { createdAt: now, updatedAt: now, appVersion: state.appVersion },
    };
  };

  const renderLoading = () => {
    showScreen(
      h("p", {
        class: "loading",
        role: "status",
        text: "Bezig met laden…",
      }),
    );
  };

  const ctx = {
    api,
    ICONS,
    svg,
    h,
    toast,
    focusTitle,
    isEmpty,
    hasContent,
    slug,
    BINDING,
    SCREEN,
    MIME_JPEG,
    MIME_PDF,
    PREVIEW_TITLE,
    PREVIEW_SUBTITLE,
    QID,
    TOAST_KIND,
    isGroup,
    isPeriod,
    isPicklist,
    isYear,
    isDoneScreen,
    isStartScreen,
    isShutdownScreen,
    isWizardScreen,
    stepIndexFor,
    app,
    showScreen,
    actions,
    stackedActions,
    card,
    cardHead,
    narrowPage,
    button,
    iconButton,
    confirmDialog,
    state,
    steps,
    currentStep,
    answers,
    answerFor,
    setAnswer,
    isFilled,
    touch,
    hasAnswers,
    save,
    SAVE_DEBOUNCE_MS,
    scheduleSave,
    saveNow,
    revokePhoto,
    photoUrlFor,
    restorePhoto,
    screenHeader,
    newConcept,
    renderLoading,
  };

  const render = () => {
    if (!state.questions || !state.concept) {
      if (isDoneScreen(state.screen)) screens.renderDone(ctx);
      else renderLoading();
      return;
    }
    if (isStartScreen(state.screen)) return screens.renderStart(ctx);
    if (isShutdownScreen(state.screen)) return screens.renderShutdown(ctx);
    const step = currentStep();
    if (!step || isEmpty(step.questions)) {
      void screens.renderPreview(ctx);
      return;
    }
    screens.renderWizard(ctx);
  };
  ctx.render = render;

  const startFresh = () => {
    state.concept = newConcept();
    state.stepIndex = 0;
    state.screen = SCREEN.wizard;
    render();
  };
  ctx.startFresh = startFresh;

  const { renderInput, cardShell } = globalThis.cvFields.createFields({
    ICONS,
    svg,
    h,
    toast,
    button,
    iconButton,
    api,
    hasContent,
    isEmpty,
    isPresent,
    isPhotoObject,
    allowsCustom,
    slug,
    toDateInputValue: globalThis.cvHelpers.toDateInputValue,
    focusTitle,
    isFilled,
    answerFor,
    scheduleSave,
    render: () => render(),
    getPhotoUrl: () => state.photoUrl,
    setPhotoUrl: (url) => {
      state.photoUrl = url;
    },
    revokePhoto,
    photoUrlFor,
  });
  ctx.renderInput = renderInput;
  ctx.cardShell = cardShell;

  globalThis.cvApp = { ctx, render };
})();
