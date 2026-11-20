/**
 * CV-maker — vraageditor (`/beheer`).
 *
 * Beheert `cv-vragen.json`: stappen, vragen, opties en de koppeling naar JSON
 * Resume. Import/export gaat via de exportmap; bij import worden antwoorden op
 * bestaande `qid`'s hergebruikt (zie docs/Datamodel CV-maker.md §7).
 */
(() => {
  "use strict";

  const api = globalThis.cv.call;
  const { ICONS, svg, h, toast } = globalThis.cvDom;
  const app = document.getElementById("app");

  const TYPES = [
    "text",
    "textarea",
    "radio",
    "picklist",
    "period",
    "photo",
    "rating",
    "group",
  ];

  const state = {
    questions: null,
    busy: false,
  };

  // -------------------------------------------------------------------------
  // Velden
  // -------------------------------------------------------------------------

  const textInput = (label, value, onInput, props = {}) => {
    const input = h("input", { type: "text", value: value ?? "", ...props });
    input.addEventListener("input", () => onInput(input.value));
    return h(
      "label",
      { class: "field" },
      h("span", { class: "field-label", text: label }),
      input,
    );
  };

  const textArea = (label, value, onInput, props = {}) => {
    const area = h("textarea", { rows: "3", ...props });
    area.value = value ?? "";
    area.addEventListener("input", () => onInput(area.value));
    return h(
      "label",
      { class: "field" },
      h("span", { class: "field-label", text: label }),
      area,
    );
  };

  const checkbox = (label, checked, onChange) => {
    const input = h("input", { type: "checkbox" });
    input.checked = Boolean(checked);
    input.addEventListener("change", () => onChange(input.checked));
    return h("label", { class: "choice" }, input, label);
  };

  const select = (label, value, options, onChange) => {
    const element = h("select", {});
    for (const option of options) {
      const item = h("option", { value: option, text: option });
      element.append(item);
    }
    element.value = value;
    element.addEventListener("change", () => onChange(element.value));
    return h(
      "label",
      { class: "field" },
      h("span", { class: "field-label", text: label }),
      element,
    );
  };

  // -------------------------------------------------------------------------
  // Vraag-editor
  // -------------------------------------------------------------------------

  const questionEditor = (question, path, { onChange, onRemove, depth }) => {
    const update = () => {
      onChange?.();
    };

    const summary = h(
      "div",
      { class: "editor-question-head" },
      h("strong", { text: question.label || "(geen label)" }),
      h("span", {
        class: "editor-qid",
        text: `${question.qid} · ${question.type}`,
      }),
      h(
        "button",
        {
          type: "button",
          class: "text-button",
          title: "Vraag verwijderen",
          onclick: () => {
            if (confirm(`Vraag "${question.label}" verwijderen?`)) onRemove?.();
          },
        },
        svg(ICONS.trash, 16),
        "Verwijderen",
      ),
    );

    const body = h("div", { class: "editor-grid" });
    body.append(
      textInput("Label (de vraagtekst)", question.label, (value) => {
        question.label = value;
        update();
      }),
      textInput("qid (stabiel, nooit hergebruiken)", question.qid, (value) => {
        question.qid = value.trim();
        update();
      }),
      select("Type", question.type, TYPES, (value) => {
        question.type = value;
        if (value === "group" && !Array.isArray(question.questions)) {
          question.questions = [];
        }
        if (value === "picklist" || value === "radio" || value === "rating") {
          question.options ??= [];
        }
        if (value === "group") delete question.map;
        else question.map ??= "";
        update();
        render();
      }),
      textInput(
        "Pad in JSON Resume (bijv. basics.name)",
        question.map ?? "",
        (value) => {
          question.map = value.trim();
          update();
        },
      ),
      textInput("Hulptekst", question.help ?? "", (value) => {
        if (value) question.help = value;
        else delete question.help;
        update();
      }),
      textInput("Placeholder", question.placeholder ?? "", (value) => {
        if (value) question.placeholder = value;
        else delete question.placeholder;
        update();
      }),
    );

    if (question.type === "group") {
      body.append(
        textInput(
          "Maximaal aantal items",
          String(question.max ?? ""),
          (value) => {
            const number = Number(value);
            if (Number.isFinite(number) && number > 0) question.max = number;
            else delete question.max;
            update();
          },
        ),
        textInput(
          "Tekst op de toevoegknop",
          question.addLabel ?? "",
          (value) => {
            if (value) question.addLabel = value;
            else delete question.addLabel;
            update();
          },
        ),
      );
    }

    if (["radio", "picklist", "rating"].includes(question.type)) {
      body.append(
        textArea(
          "Opties (één per regel)",
          (question.options ?? []).join("\n"),
          (value) => {
            const options = value.split("\n").map((line) => line.trim()).filter(
              Boolean,
            );
            question.options = options;
            update();
          },
        ),
      );
    }

    if (question.type === "picklist") {
      body.append(
        checkbox(
          "Eigen toevoeging toestaan",
          question.allowCustom !== false,
          (checked) => {
            question.allowCustom = checked;
            update();
          },
        ),
      );
    }

    if (question.type === "textarea") {
      body.append(
        checkbox(
          "Elke regel als los punt in het cv",
          question.transform === "lines",
          (checked) => {
            if (checked) question.transform = "lines";
            else delete question.transform;
            update();
          },
        ),
      );
    }

    if (question.type === "group") {
      body.append(
        checkbox(
          "Herhaalbaar (meerdere items)",
          question.repeatable !== false,
          (checked) => {
            question.repeatable = checked;
            update();
          },
        ),
      );
    }

    body.append(
      checkbox("Verplicht", question.required === true, (checked) => {
        question.required = checked;
        update();
      }),
    );

    const children = h("div", { class: "editor-children" });
    if (question.type === "group") {
      const list = question.questions ?? [];
      children.append(
        h("p", { class: "editor-hint", text: "Vragen in deze groep:" }),
      );
      list.forEach((child, index) => {
        children.append(
          questionEditor(child, `${path}.${index}`, {
            depth: depth + 1,
            onChange: update,
            onRemove: () => {
              list.splice(index, 1);
              render();
            },
          }),
        );
      });
      children.append(
        h(
          "button",
          {
            type: "button",
            class: "text-button",
            onclick: () => {
              const qid = `vraag-${list.length + 1}`;
              list.push({
                qid,
                type: "text",
                label: "",
                map: `custom.${qid}`,
              });
              render();
            },
          },
          svg(ICONS.add, 16),
          "Vraag in groep toevoegen",
        ),
      );
    }

    const details = h(
      "details",
      { class: "editor-question" },
      h("summary", {}, summary),
      body,
      children,
    );
    return details;
  };

  // -------------------------------------------------------------------------
  // Scherm
  // -------------------------------------------------------------------------

  const render = () => {
    const questions = state.questions;
    if (!questions) {
      app.replaceChildren(
        h("p", { class: "loading", text: "Bezig met laden…" }),
      );
      return;
    }

    const steps = h("div", { class: "editor-steps" });

    questions.steps.forEach((step, stepIndex) => {
      const list = h("div", { class: "editor-questions" });

      step.questions.forEach((question, questionIndex) => {
        list.append(
          questionEditor(question, `${stepIndex}.${questionIndex}`, {
            depth: 0,
            onChange: () => {},
            onRemove: () => {
              step.questions.splice(questionIndex, 1);
              render();
            },
          }),
        );
      });

      list.append(
        h(
          "button",
          {
            type: "button",
            class: "text-button",
            onclick: () => {
              const qid = `vraag-${step.questions.length + 1}`;
              step.questions.push({
                qid,
                type: "text",
                label: "",
                map: `custom.${qid}`,
              });
              render();
            },
          },
          svg(ICONS.add, 16),
          "Vraag toevoegen",
        ),
      );

      const details = h(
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
        ),
        list,
        h(
          "div",
          { class: "actions" },
          h(
            "button",
            {
              type: "button",
              class: "text-button",
              onclick: () => {
                if (!confirm(`Stap "${step.title}" verwijderen?`)) return;
                questions.steps.splice(stepIndex, 1);
                render();
              },
            },
            svg(ICONS.trash, 16),
            "Stap verwijderen",
          ),
        ),
      );
      steps.append(details);
    });

    const header = h(
      "header",
      { class: "app-header" },
      h("p", { class: "eyebrow", text: "CV-maker" }),
      h("h1", { class: "screen-title", text: "Vragen beheren" }),
      h("p", {
        class: "screen-subtitle",
        text:
          "Deze vragen bepalen wat de klant invult en waar het antwoord in het cv terechtkomt.",
      }),
    );

    const toolbar = h(
      "div",
      { class: "editor-toolbar" },
      h(
        "button",
        {
          type: "button",
          class: "filled-button",
          onclick: () => void save(),
        },
        svg(ICONS.save, 18),
        "Opslaan",
      ),
      h(
        "button",
        {
          type: "button",
          class: "outlined-button",
          onclick: () => void exportQuestions(),
        },
        svg(ICONS.download, 18),
        "Exporteren",
      ),
      h(
        "label",
        { class: "outlined-button", for: "import-bestand" },
        svg(ICONS.upload, 18),
        "Importeren",
      ),
      h("input", {
        id: "import-bestand",
        type: "file",
        accept: "application/json,.json",
        class: "visually-hidden",
        onchange: (event) => void importQuestions(event.target),
      }),
      h(
        "a",
        { class: "text-button", href: "/" },
        "Naar de wizard",
      ),
    );

    const meta = h(
      "p",
      { class: "editor-meta" },
      `Verzameling "${questions.title}" (${questions.id}), versie ${questions.version}.`,
    );

    app.replaceChildren(
      header,
      meta,
      toolbar,
      steps,
      h(
        "div",
        { class: "actions" },
        h(
          "button",
          {
            type: "button",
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
          svg(ICONS.add, 16),
          "Stap toevoegen",
        ),
      ),
    );
  };

  // -------------------------------------------------------------------------
  // Acties
  // -------------------------------------------------------------------------

  const save = async () => {
    if (state.busy) return;
    state.busy = true;
    try {
      state.questions.version = (Number(state.questions.version) || 0) + 1;
      state.questions.updatedAt = new Date().toISOString();
      await api("saveQuestions", state.questions);
      toast("Vragen opgeslagen.", "ok");
      render();
    } catch (error) {
      toast(`Opslaan mislukt: ${error.message}`, "error");
    } finally {
      state.busy = false;
    }
  };

  const exportQuestions = async () => {
    try {
      const result = await api("exportQuestions");
      toast(`Geëxporteerd naar ${result.path}`, "ok");
    } catch (error) {
      toast(`Exporteren mislukt: ${error.message}`, "error");
    }
  };

  const importQuestions = async (input) => {
    const file = input.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const summary = await api("importQuestions", text);
      state.questions = summary.questions;
      render();
      const parts = [];
      if (summary.added?.length) parts.push(`${summary.added.length} nieuw`);
      if (summary.changed?.length) {
        parts.push(`${summary.changed.length} gewijzigd`);
      }
      if (summary.removed?.length) {
        parts.push(`${summary.removed.length} verwijderd`);
      }
      toast(
        parts.length
          ? `Geïmporteerd (${
            parts.join(", ")
          }). Bestaande antwoorden blijven bewaard.`
          : "Geïmporteerd. Bestaande antwoorden blijven bewaard.",
        "ok",
      );
    } catch (error) {
      toast(`Importeren mislukt: ${error.message}`, "error");
    } finally {
      input.value = "";
    }
  };

  // -------------------------------------------------------------------------
  // Opstarten
  // -------------------------------------------------------------------------

  const boot = async () => {
    render();
    try {
      const loaded = await api("loadState");
      state.questions = loaded.questions;
      render();
    } catch (error) {
      app.replaceChildren(
        h("h1", { class: "screen-title", text: "Vragen beheren" }),
        h("p", {
          class: "card card--error",
          text: `Laden mislukt: ${error.message}`,
        }),
      );
    }
  };

  void boot();
})();
