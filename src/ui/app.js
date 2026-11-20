/**
 * CV-maker — wizard.
 *
 * Eén stap per scherm, meerdere kaarten per stap (Q1). De kaart is de eenheid:
 * één vraag, één antwoordelement, een groene check zodra hij geldig is.
 *
 * De client praat via `bindings` met Deno. Buiten `deno desktop` (gewoon in de
 * browser) gebruikt hij hetzelfde contract via `POST /api`, zodat de UI ook
 * zonder desktop-build te testen is.
 *
 * De invoervelden staan in `fields.js`; de pure hulpjes in `helpers.js`.
 */
(() => {
  "use strict";

  const api = globalThis.cv.call;
  const { ICONS, svg, h, toast } = globalThis.cvDom;
  const { isEmpty } = globalThis.cvHelpers;
  const app = document.getElementById("app");
  const showScreen = (...nodes) => app.replaceChildren(...nodes);

  // -------------------------------------------------------------------------
  // Status
  // -------------------------------------------------------------------------

  const state = {
    questions: null,
    concept: null,
    appVersion: "",
    exportDirectory: "",
    stepIndex: 0,
    screen: "loading",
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

  /** Is deze kaart "geldig ingevuld" (voor de groene check)? */
  const isFilled = (question, value = answerFor(question)) => {
    if (question.type === "group") {
      if (!Array.isArray(value)) return false;
      return value.some((entry) =>
        (question.questions ?? []).some((child) => !isEmpty(entry?.[child.qid]))
      );
    }
    if (question.type === "period") {
      return Boolean(value && String(value.van ?? "").trim());
    }
    if (question.type === "picklist") {
      return Array.isArray(value) && value.length > 0;
    }
    if (question.type === "year") {
      const text = String(value ?? "").trim();
      if (!/^\d{4}$/.test(text)) return false;
      const year = Number(text);
      if (question.min !== undefined && year < question.min) return false;
      if (question.max !== undefined && year > question.max) return false;
      return true;
    }
    return !isEmpty(value);
  };

  // -------------------------------------------------------------------------
  // Opslaan
  // -------------------------------------------------------------------------

  const touch = () => {
    state.concept.meta.updatedAt = new Date().toISOString();
    state.concept.ui.lastStepId = currentStep()?.id ?? "";
  };

  const hasAnswers = () =>
    Boolean(
      state.concept && Object.keys(state.concept.answers ?? {}).length > 0,
    );

  const save = async () => {
    if (state.saving) {
      state.pendingSave = true;
      return;
    }
    // Een leeg concept niet wegschrijven: dan zou een volgende start ten
    // onrechte "Welkom terug" tonen.
    if (!hasAnswers()) return;
    touch();
    state.saving = true;
    try {
      await api("saveConcept", state.concept);
      state.lastSaved = new Date();
    } catch (error) {
      toast(`Opslaan mislukt: ${error.message}`, "error");
    } finally {
      state.saving = false;
      if (state.pendingSave) {
        state.pendingSave = false;
        void save();
      }
    }
  };

  const scheduleSave = () => {
    clearTimeout(state.saveTimer);
    state.saveTimer = setTimeout(() => {
      void save();
    }, 400);
  };

  const saveNow = async () => {
    clearTimeout(state.saveTimer);
    await save();
  };

  // -------------------------------------------------------------------------
  // Foto's
  // -------------------------------------------------------------------------

  const revokePhoto = () => {
    if (state.photoUrl) {
      URL.revokeObjectURL(state.photoUrl);
      state.photoUrl = null;
    }
  };

  const photoUrlFor = async (fileName, mime = "image/jpeg") => {
    try {
      const bytes = await api("loadPhoto", fileName);
      if (!bytes) return null;
      const blob = new Blob([bytes], { type: mime });
      return URL.createObjectURL(blob);
    } catch {
      return null;
    }
  };

  const restorePhoto = async () => {
    const current = answers()["basics.photo"];
    const name = current && typeof current === "object"
      ? current.file
      : current;
    if (typeof name !== "string" || !name) return;
    const mime = current && typeof current === "object" ? current.mime : null;
    revokePhoto();
    state.photoUrl = await photoUrlFor(name, mime ?? "image/jpeg");
  };

  // -------------------------------------------------------------------------
  // Velden
  // -------------------------------------------------------------------------

  const { renderInput, cardShell } = globalThis.cvFields.createFields({
    ICONS,
    svg,
    h,
    toast,
    api,
    isEmpty,
    slug: globalThis.cvHelpers.slug,
    toDateInputValue: globalThis.cvHelpers.toDateInputValue,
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

  // -------------------------------------------------------------------------
  // Schermen
  // -------------------------------------------------------------------------

  const screenHeader = (title, subtitle) =>
    h(
      "header",
      { class: "app-header" },
      h(
        "div",
        {},
        h("p", { class: "eyebrow", text: "CV-maker" }),
        h("h1", { class: "screen-title", text: title }),
        subtitle ? h("p", { class: "screen-subtitle", text: subtitle }) : null,
      ),
    );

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
    showScreen(h("p", { class: "loading", text: "Bezig met laden…" }));
  };

  const renderResume = () => {
    const concept = state.concept;
    const updated = concept?.meta?.updatedAt
      ? new Date(concept.meta.updatedAt).toLocaleString("nl-NL")
      : "onbekend";
    const name = concept?.answers?.["basics.name"] ?? "";

    const resumeConcept = () => {
      state.screen = "wizard";
      const index = steps().findIndex((step) =>
        step.id === concept?.ui?.lastStepId
      );
      state.stepIndex = index >= 0 ? index : 0;
      void restorePhoto();
      render();
    };

    const discardConcept = async () => {
      try {
        await api("clearConcept");
      } catch (error) {
        toast(`Wissen mislukt: ${error.message}`, "error");
        return;
      }
      revokePhoto();
      state.concept = newConcept();
      state.stepIndex = 0;
      state.screen = "wizard";
      render();
    };

    showScreen(
      h(
        "div",
        { class: "narrow" },
        screenHeader(
          "Welkom terug",
          "Er staat nog een concept van een vorige sessie.",
        ),
        h(
          "div",
          { class: "card" },
          h(
            "div",
            { class: "card-head" },
            h(
              "div",
              {},
              h("h2", { class: "card-title", text: "Concept hervatten?" }),
              h("p", {
                class: "card-help",
                text: name
                  ? `Laatst opgeslagen op ${updated} voor ${name}.`
                  : `Laatst opgeslagen op ${updated}.`,
              }),
            ),
          ),
          h(
            "div",
            { class: "actions" },
            h("button", {
              type: "button",
              class: "filled-button",
              text: "Verder gaan",
              onclick: resumeConcept,
            }),
            h("button", {
              type: "button",
              class: "text-button",
              text: "Wissen en opnieuw beginnen",
              onclick: () => void discardConcept(),
            }),
          ),
        ),
      ),
    );
  };

  /**
   * Een groep is een sectie, geen kaart: zo ontstaan geen kaarten in kaarten.
   * Heet de groep hetzelfde als de stap (Opleiding, Werkervaring, Certificaten),
   * dan slaan we de kop over; de stapstitel zegt het al.
   */
  const groupSection = (question, body, hideTitle = false) =>
    h(
      "section",
      { class: "group-section", dataset: { qid: question.qid } },
      hideTitle && !question.help ? null : h(
        "div",
        { class: "group-section-head" },
        hideTitle ? null : h("h2", {
          class: "group-section-title",
          text: question.label,
        }),
        question.help
          ? h("p", { class: "card-help", text: question.help })
          : null,
      ),
      body,
    );

  /**
   * Stapnavigatie: elke stap is direct aanklikbaar, zodat de klant niet via
   * "Vorige" terug hoeft te klikken om iets eerder in het formulier te wijzigen.
   * Op een desktopvenster staat de navigatie als rail links; op een smal venster
   * wordt dezelfde rail een horizontale rij boven de inhoud. De huidige stap is
   * gevuld; de rest is een rustige outline.
   */
  const stepRail = () => {
    const list = steps();
    const nav = h("nav", { class: "step-rail", "aria-label": "Stappen" });
    for (let index = 0; index < list.length; index++) {
      const step = list[index];
      const current = index === state.stepIndex;
      nav.append(
        h(
          "button",
          {
            type: "button",
            class: current ? "rail-step rail-step--current" : "rail-step",
            "aria-current": current ? "step" : null,
            onclick: () => goToStep(index),
          },
          h("span", { class: "rail-step__number", text: String(index + 1) }),
          h("span", { class: "rail-step__title", text: step.title }),
        ),
      );
    }
    return nav;
  };

  const progressBar = () => {
    const total = steps().length;
    const percent = Math.round(((state.stepIndex + 1) / total) * 100);
    return h(
      "div",
      { class: "progress-wrap" },
      h(
        "div",
        {
          class: "progress",
          role: "progressbar",
          "aria-valuemin": "0",
          "aria-valuemax": "100",
          "aria-valuenow": String(percent),
          "aria-label": "Voortgang",
        },
        h("div", { class: "progress-bar", style: `width:${percent}%` }),
      ),
      h("p", {
        class: "step-count",
        text: `Stap ${state.stepIndex + 1} van ${total}`,
      }),
    );
  };

  const stepCards = (step) => {
    const cards = h("div", { class: "cards" });
    for (const question of step.questions) {
      const body = renderInput(
        question,
        answerFor(question),
        (next) => setAnswer(question, next),
      );
      if (question.type === "group") {
        cards.append(
          groupSection(question, body, step.title === question.label),
        );
      } else {
        cards.append(cardShell(question, body));
      }
    }
    return cards;
  };

  const wizardNav = () => {
    const total = steps().length;
    return h(
      "div",
      { class: "wizard-nav" },
      h("button", {
        type: "button",
        class: "text-button",
        text: "Vorige",
        disabled: state.stepIndex === 0,
        onclick: () => goToStep(state.stepIndex - 1),
      }),
      h("button", {
        type: "button",
        class: "filled-button",
        text: state.stepIndex === total - 1 ? "Naar de preview" : "Volgende",
        onclick: () => goToStep(state.stepIndex + 1),
      }),
    );
  };

  const renderWizard = () => {
    const step = currentStep();
    const content = h(
      "div",
      { class: "content" },
      screenHeader(step.title, step.intro),
      progressBar(),
      stepCards(step),
      wizardNav(),
    );
    showScreen(h("div", { class: "shell" }, stepRail(), content));
    app.querySelector(".wizard-nav .filled-button")?.focus({
      preventScroll: true,
    });
  };

  const goToStep = async (index) => {
    const target = Math.max(0, Math.min(index, steps().length - 1));
    await saveNow();
    state.stepIndex = target;
    state.screen = "wizard";
    render();
    globalThis.scrollTo({ top: 0 });
  };

  const renderPdfError = (message) => {
    const content = h(
      "div",
      { class: "content" },
      screenHeader("Controleer en exporteer"),
      h(
        "div",
        { class: "card card--error" },
        h("p", { text: `PDF maken mislukt: ${message}` }),
      ),
      h(
        "div",
        { class: "actions" },
        h("button", {
          type: "button",
          class: "text-button",
          text: "Terug",
          onclick: () => goToStep(state.stepIndex - 1),
        }),
      ),
    );
    showScreen(h("div", { class: "shell" }, stepRail(), content));
  };

  const pageNotice = (pageCount) =>
    pageCount > 1
      ? h(
        "div",
        { class: "notice", role: "status" },
        svg(ICONS.warning, 20),
        h("p", {
          text:
            `Je cv is ${pageCount} pagina's lang. Dat mag, maar één pagina is het ideaal.`,
        }),
      )
      : h(
        "div",
        { class: "notice notice--ok", role: "status" },
        svg(ICONS.check, 20),
        h("p", { text: "Je cv past op één pagina." }),
      );

  const renderPreview = async () => {
    showScreen(
      screenHeader(
        "Controleer en exporteer",
        "Dit is precies het bestand dat je opslaat.",
      ),
      h("p", { class: "loading", text: "PDF wordt gemaakt…" }),
    );

    let result;
    try {
      result = await api("renderPdf", state.concept);
    } catch (error) {
      renderPdfError(error.message);
      return;
    }

    if (state.previewUrl) URL.revokeObjectURL(state.previewUrl);
    const blob = new Blob([result.bytes], { type: "application/pdf" });
    state.previewUrl = URL.createObjectURL(blob);
    state.previewPages = result.pageCount;

    const frame = h("iframe", {
      class: "preview-frame",
      src: state.previewUrl,
      title: "Voorbeeld van je cv",
    });

    const content = h(
      "div",
      { class: "content" },
      screenHeader(
        "Controleer en exporteer",
        "Dit is precies het bestand dat je opslaat.",
      ),
      pageNotice(Number(result.pageCount) || 1),
      frame,
      h(
        "div",
        { class: "actions" },
        h("button", {
          type: "button",
          class: "text-button",
          text: "Inhoud aanpassen",
          onclick: () => goToStep(state.stepIndex - 1),
        }),
        h("button", {
          type: "button",
          class: "text-button",
          text: "Opslaan als PDF",
          onclick: () => void exportPdf(false),
        }),
        h("button", {
          type: "button",
          class: "filled-button",
          text: "Afronden en gegevens wissen",
          onclick: () => void exportPdf(true),
        }),
      ),
    );
    showScreen(h("div", { class: "shell" }, stepRail(), content));
  };

  const exportPdf = async (finish) => {
    try {
      await saveNow();
      const result = finish
        ? await api("finishSession", state.concept)
        : await api("exportSession", state.concept);
      if (finish) {
        revokePhoto();
        state.concept = null;
        state.screen = "done";
        state.savedPath = result.path;
        render();
      } else {
        toast(`Opgeslagen: ${result.path}`, "ok");
      }
    } catch (error) {
      toast(`Opslaan mislukt: ${error.message}`, "error");
    }
  };

  const renderDone = () => {
    const startNew = () => {
      state.concept = newConcept();
      state.stepIndex = 0;
      state.screen = "wizard";
      render();
    };
    showScreen(
      h(
        "div",
        { class: "narrow" },
        screenHeader(
          "Klaar",
          "Je cv is opgeslagen en je gegevens zijn gewist.",
        ),
        h(
          "div",
          { class: "card" },
          h("h2", { class: "card-title", text: "Bestand" }),
          h("p", { class: "path", text: state.savedPath ?? "" }),
          h(
            "div",
            { class: "actions" },
            h("button", {
              type: "button",
              class: "filled-button",
              text: "Nieuwe cv maken",
              onclick: startNew,
            }),
          ),
        ),
      ),
    );
  };

  const renderShutdown = () => {
    const hasData = Boolean(state.concept && Object.keys(answers()).length > 0);
    showScreen(
      h(
        "div",
        { class: "narrow" },
        screenHeader("Afsluiten", "Wat wil je met je gegevens doen?"),
        h(
          "div",
          { class: "card" },
          h(
            "div",
            { class: "card-head" },
            h(
              "div",
              {},
              h("h2", { class: "card-title", text: "Gegevens wissen?" }),
              h("p", {
                class: "card-help",
                text: hasData
                  ? "Je concept wordt van deze computer verwijderd. Een al opgeslagen PDF blijft staan."
                  : "Er is nog niets ingevuld. Je kunt gewoon sluiten.",
              }),
            ),
          ),
          h(
            "div",
            { class: "actions actions--stack" },
            h("button", {
              type: "button",
              class: "filled-button",
              text: "Gegevens wissen en sluiten",
              onclick: () => void closeApp(true),
            }),
            h("button", {
              type: "button",
              class: "text-button",
              text: "Bewaren en sluiten",
              onclick: () => void closeApp(false),
            }),
            h("button", {
              type: "button",
              class: "text-button",
              text: "Terug naar de wizard",
              onclick: () => {
                state.screen = "wizard";
                render();
              },
            }),
          ),
        ),
      ),
    );
    app.querySelector(".filled-button")?.focus();
  };

  const closeApp = async (clear) => {
    try {
      await saveNow();
      if (clear) await api("clearConcept");
      await api("closeApp", { clear });
    } catch (error) {
      toast(`Afsluiten mislukt: ${error.message}`, "error");
      // Laatste vangnet: de native bevestiging.
      const confirmed = confirm("Gegevens wissen en afsluiten?");
      try {
        await api("closeApp", { clear: confirmed });
      } catch {
        // Niets meer aan te doen.
      }
    }
  };

  /** Wordt door de backend aangeroepen als het venster wil sluiten. */
  globalThis.cvShutdown = () => {
    state.screen = "shutdown";
    renderShutdown();
  };

  // -------------------------------------------------------------------------
  // Render
  // -------------------------------------------------------------------------

  function render() {
    if (!state.questions || !state.concept) {
      if (state.screen === "done") renderDone();
      else renderLoading();
      return;
    }
    if (state.screen === "resume") return renderResume();
    if (state.screen === "shutdown") return renderShutdown();
    const step = currentStep();
    if (!step || step.questions.length === 0) {
      void renderPreview();
      return;
    }
    renderWizard();
  }

  // -------------------------------------------------------------------------
  // Opstarten
  // -------------------------------------------------------------------------

  const renderBootError = (error) => {
    showScreen(
      screenHeader("Er ging iets mis"),
      h(
        "div",
        { class: "card card--error" },
        h("p", { text: String(error.message ?? error) }),
      ),
      h(
        "div",
        { class: "actions" },
        h("button", {
          type: "button",
          class: "filled-button",
          text: "Opnieuw proberen",
          onclick: () => void boot(),
        }),
      ),
    );
  };

  const adoptLoadedState = async (loaded) => {
    state.questions = loaded.questions;
    state.appVersion = loaded.appVersion ?? "";
    state.exportDirectory = loaded.exportDirectory ?? "";
    const hasStoredConcept = loaded.concept &&
      Object.keys(loaded.concept.answers ?? {}).length > 0;
    if (hasStoredConcept) {
      state.concept = loaded.concept;
      state.screen = "resume";
    } else {
      if (loaded.concept) await api("clearConcept");
      state.concept = newConcept();
      state.screen = "wizard";
    }
    const index = steps().findIndex((step) =>
      step.id === state.concept?.ui?.lastStepId
    );
    state.stepIndex = index >= 0 ? index : 0;
    if (state.screen === "wizard") await restorePhoto();
  };

  const boot = async () => {
    renderLoading();
    try {
      await adoptLoadedState(await api("loadState"));
      render();
    } catch (error) {
      renderBootError(error);
    }
  };

  // Bij het sluiten van het venster vraagt de backend om het afsluitscherm.
  globalThis.addEventListener("beforeunload", () => {
    clearTimeout(state.saveTimer);
    if (hasAnswers()) void api("saveConcept", state.concept);
  });

  void boot();
})();
