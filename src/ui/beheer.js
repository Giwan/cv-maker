(() => {
  "use strict";

  const { TOAST_KIND } = globalThis.cvConstants;

  const api = globalThis.cv.call;
  const { ICONS, svg, h, toast, button, iconButton, focusTitle } =
    globalThis.cvDom;
  const { emptyQuestion, hasContent } = globalThis.cvHelpers;
  const app = document.getElementById("app");

  const state = {
    questions: null,
    busy: false,
  };

  const { questionEditor, textInput } = globalThis.cvEditor.createEditor({
    h,
    svg,
    ICONS,
    button,
    emptyQuestion,
    hasContent,
    render: () => render(),
  });

  const renderHeader = () =>
    h(
      "header",
      { class: "app-header" },
      h("p", { class: "eyebrow", text: "CV-Maker" }),
      h("h1", {
        class: "screen-title",
        tabindex: "-1",
        text: "Vragen beheren",
      }),
      h("p", {
        class: "screen-subtitle",
        text:
          "Deze vragen bepalen wat de klant invult en waar het antwoord in het cv terechtkomt.",
      }),
    );

  const renderMeta = (questions) =>
    h(
      "p",
      { class: "editor-meta" },
      `Verzameling "${questions.title}" (${questions.id}), versie ${questions.version}.`,
    );

  const renderToolbar = () => {
    const importInput = h("input", {
      id: "import-bestand",
      type: "file",
      accept: "application/json,.json",
      class: "visually-hidden",
      tabindex: "-1",
      "aria-hidden": "true",
      onchange: (event) => void importQuestions(event.target),
    });
    return h(
      "div",
      { class: "editor-toolbar", role: "toolbar", "aria-label": "Acties" },
      iconButton(
        { class: "filled-button", onclick: () => void save() },
        ICONS.save,
        "Opslaan",
        18,
      ),
      iconButton(
        { class: "outlined-button", onclick: () => void exportQuestions() },
        ICONS.download,
        "Exporteren",
        18,
      ),
      iconButton(
        { class: "outlined-button", onclick: () => importInput.click() },
        ICONS.upload,
        "Importeren",
        18,
      ),
      importInput,
      h("a", { class: "text-button", href: "/" }, "Naar de wizard"),
    );
  };

  const addQuestionButton = (step) =>
    iconButton(
      {
        class: "text-button",
        onclick: () => {
          const qid = `vraag-${step.questions.length + 1}`;
          step.questions.push(emptyQuestion(qid));
          render();
        },
      },
      ICONS.add,
      "Vraag toevoegen",
    );

  const removeStepButton = (questions, step, stepIndex) =>
    iconButton(
      {
        class: "text-button",
        onclick: () => {
          if (!confirm(`Stap "${step.title}" verwijderen?`)) return;
          questions.steps.splice(stepIndex, 1);
          render();
        },
      },
      ICONS.trash,
      "Stap verwijderen",
    );

  const questionList = (step) => {
    const list = h("div", { class: "editor-questions" });
    step.questions.forEach((question, index) => {
      list.append(
        questionEditor(question, {
          onChange: () => {},
          onRemove: () => {
            step.questions.splice(index, 1);
            render();
          },
        }),
      );
    });
    list.append(addQuestionButton(step));
    return list;
  };

  const stepMetaFields = (step) =>
    h(
      "div",
      { class: "editor-grid" },
      textInput("id (stabiel)", step.id, (value) => {
        step.id = value.trim();
      }),
      textInput("Titel", step.title, (value) => {
        step.title = value;
      }),
      textInput("Intro (optioneel)", step.intro ?? "", (value) => {
        if (value) step.intro = value;
        else delete step.intro;
      }),
    );

  const renderStep = (questions, step, stepIndex) =>
    h(
      "details",
      { class: "editor-step", open: true },
      h(
        "summary",
        {},
        h("strong", {
          text: `Stap ${stepIndex + 1}: ${step.title || "(geen titel)"}`,
        }),
        h("span", {
          class: "editor-qid",
          text: `${step.questions.length} vragen`,
        }),
      ),
      stepMetaFields(step),
      questionList(step),
      h(
        "div",
        { class: "actions" },
        removeStepButton(questions, step, stepIndex),
      ),
    );

  const renderSteps = (questions) =>
    h(
      "div",
      { class: "editor-steps" },
      ...questions.steps.map((step, index) =>
        renderStep(questions, step, index)
      ),
    );

  const renderAddStep = (questions) =>
    h(
      "div",
      { class: "actions" },
      iconButton(
        {
          class: "text-button",
          onclick: () => {
            questions.steps.push({
              id: `stap-${questions.steps.length + 1}`,
              title: "Nieuwe stap",
              questions: [],
            });
            render();
          },
        },
        ICONS.add,
        "Stap toevoegen",
      ),
    );

  const render = () => {
    const questions = state.questions;
    if (!questions) {
      app.replaceChildren(
        h("p", {
          class: "loading",
          role: "status",
          text: "Bezig met laden…",
        }),
      );
      return;
    }
    app.replaceChildren(
      renderHeader(),
      renderMeta(questions),
      renderToolbar(),
      renderSteps(questions),
      renderAddStep(questions),
    );
    focusTitle();
  };

  const save = async () => {
    if (state.busy) return;
    state.busy = true;
    try {
      state.questions.version = (Number(state.questions.version) || 0) + 1;
      state.questions.updatedAt = new Date().toISOString();
      await api("saveQuestions", state.questions);
      toast("Vragen opgeslagen.", TOAST_KIND.ok);
      render();
    } catch (error) {
      toast(`Opslaan mislukt: ${error.message}`, TOAST_KIND.error);
    } finally {
      state.busy = false;
    }
  };

  const exportQuestions = async () => {
    try {
      const result = await api("exportQuestions");
      toast(`Geëxporteerd naar ${result.path}`, TOAST_KIND.ok);
    } catch (error) {
      toast(`Exporteren mislukt: ${error.message}`, TOAST_KIND.error);
    }
  };

  const summarizeImport = (summary) => {
    const parts = [];
    if (summary.added?.length) parts.push(`${summary.added.length} nieuw`);
    if (summary.changed?.length) {
      parts.push(`${summary.changed.length} gewijzigd`);
    }
    if (summary.removed?.length) {
      parts.push(`${summary.removed.length} verwijderd`);
    }
    return parts.length
      ? `Geïmporteerd (${
        parts.join(", ")
      }). Bestaande antwoorden blijven bewaard.`
      : "Geïmporteerd. Bestaande antwoorden blijven bewaard.";
  };

  const importQuestions = async (input) => {
    const file = input.files?.[0];
    if (!file) return;
    try {
      const summary = await api("importQuestions", await file.text());
      state.questions = summary.questions;
      render();
      toast(summarizeImport(summary), TOAST_KIND.ok);
    } catch (error) {
      toast(`Importeren mislukt: ${error.message}`, TOAST_KIND.error);
    } finally {
      input.value = "";
    }
  };

  const renderBootError = (error) => {
    app.replaceChildren(
      h("h1", {
        class: "screen-title",
        tabindex: "-1",
        text: "Vragen beheren",
      }),
      h("p", {
        class: "card card--error",
        role: "alert",
        text: `Laden mislukt: ${error.message}`,
      }),
    );
    focusTitle();
  };

  const boot = async () => {
    render();
    try {
      state.questions = (await api("loadState")).questions;
      render();
    } catch (error) {
      renderBootError(error);
    }
  };

  void boot();
})();
