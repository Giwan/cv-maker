/**
 * CV-maker — wizard.
 *
 * Eén stap per scherm, meerdere kaarten per stap (Q1). De kaart is de eenheid:
 * één vraag, één antwoordelement, een groene check zodra hij geldig is.
 *
 * De client praat via `bindings` met Deno. Buiten `deno desktop` (gewoon in de
 * browser) gebruikt hij hetzelfde contract via `POST /api`, zodat de UI ook
 * zonder desktop-build te testen is.
 */
(() => {
  "use strict";

  const api = globalThis.cv.call;

  // -------------------------------------------------------------------------
  // Hulpjes
  // -------------------------------------------------------------------------

  const { ICONS, svg, h, toast } = globalThis.cvDom;
  const app = document.getElementById("app");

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
  };

  const steps = () => state.questions?.steps ?? [];
  const currentStep = () => steps()[state.stepIndex] ?? null;

  const answers = () => state.concept.answers;

  const isEmpty = (value) => {
    if (value === undefined || value === null) return true;
    if (typeof value === "string") return value.trim() === "";
    if (Array.isArray(value)) return value.length === 0;
    if (typeof value === "object") return Object.keys(value).length === 0;
    return false;
  };

  const answerFor = (question) => answers()[question.qid];

  const setAnswer = (question, value) => {
    if (isEmpty(value)) delete answers()[question.qid];
    else answers()[question.qid] = value;
  };

  /** Is deze kaart "geldig ingevuld" (voor de groene check)? */
  const isFilled = (question) => {
    const value = answerFor(question);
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

  const photoUrlFor = async (fileName) => {
    try {
      const bytes = await api("loadPhoto", fileName);
      if (!bytes) return null;
      const blob = new Blob([bytes], { type: "image/jpeg" });
      return URL.createObjectURL(blob);
    } catch {
      return null;
    }
  };

  // -------------------------------------------------------------------------
  // Kaarten
  // -------------------------------------------------------------------------

  const cardShell = (question, body, { onValid } = {}) => {
    const check = h(
      "span",
      { class: "check", "aria-hidden": "true" },
      svg(ICONS.check, 20),
    );
    const head = h(
      "div",
      { class: "card-head" },
      h(
        "div",
        {},
        h("h2", { class: "card-title", text: question.label }),
        question.help
          ? h("p", { class: "card-help", text: question.help })
          : null,
      ),
      check,
    );
    const card = h(
      "div",
      { class: "card", dataset: { qid: question.qid } },
      head,
      body,
    );
    const refresh = () => {
      const filled = isFilled(question);
      card.classList.toggle("card--filled", filled);
      check.style.visibility = filled ? "visible" : "hidden";
      onValid?.(filled);
    };
    refresh();
    card.addEventListener("input", refresh);
    card.addEventListener("change", refresh);
    return card;
  };

  const textField = (question, value, set, { multiline = false } = {}) => {
    const id = `veld-${question.qid.replace(/[^a-z0-9]/gi, "-")}`;
    const input = multiline
      ? h("textarea", {
        id,
        rows: String(question.rows ?? 4),
        placeholder: question.placeholder ?? "Jouw antwoord",
        maxlength: question.maxLength ? String(question.maxLength) : null,
      })
      : h("input", {
        id,
        type: "text",
        placeholder: question.placeholder ?? "Jouw antwoord",
        inputmode: question.inputMode ?? null,
        maxlength: question.maxLength ? String(question.maxLength) : null,
        autocomplete: "off",
      });
    input.value = typeof value === "string" ? value : "";
    input.addEventListener("input", () => {
      set(input.value);
      scheduleSave();
    });
    return h("label", { class: "field", for: id }, input);
  };

  const radioField = (question, value, set) => {
    const name = `radio-${question.qid.replace(/[^a-z0-9]/gi, "-")}`;
    const group = h("div", {
      class: "choices",
      role: "radiogroup",
      "aria-label": question.label,
    });
    for (const option of question.options ?? []) {
      const id = `${name}-${option.replace(/[^a-z0-9]/gi, "-")}`;
      const input = h("input", { type: "radio", name, id, value: option });
      input.checked = value === option;
      input.addEventListener("change", () => {
        if (input.checked) {
          set(option);
          scheduleSave();
        }
      });
      group.append(
        h(
          "label",
          { class: "choice", for: id },
          input,
          h("span", { text: option }),
        ),
      );
    }
    return group;
  };

  const picklistField = (question, value, set) => {
    const selected = Array.isArray(value) ? [...value] : [];
    const wrapper = h("div", { class: "picklist" });
    const list = h("div", { class: "choices" });

    const options = [...(question.options ?? [])];
    for (const item of selected) {
      if (!options.includes(item)) options.push(item);
    }

    const sync = () => {
      set(selected.length > 0 ? [...selected] : null);
      scheduleSave();
      wrapper.dispatchEvent(new Event("change", { bubbles: true }));
    };

    for (const option of options) {
      const id = `pick-${question.qid.replace(/[^a-z0-9]/gi, "-")}-${
        option.replace(/[^a-z0-9]/gi, "-")
      }`;
      const input = h("input", { type: "checkbox", id, value: option });
      input.checked = selected.includes(option);
      input.addEventListener("change", () => {
        const index = selected.indexOf(option);
        if (input.checked && index === -1) selected.push(option);
        if (!input.checked && index !== -1) selected.splice(index, 1);
        sync();
      });
      list.append(
        h(
          "label",
          { class: "choice", for: id },
          input,
          h("span", { text: option }),
        ),
      );
    }
    wrapper.append(list);

    if (question.allowCustom !== false) {
      const id = `pick-custom-${question.qid.replace(/[^a-z0-9]/gi, "-")}`;
      const custom = h("input", {
        id,
        type: "text",
        placeholder: "Eigen toevoegen",
        autocomplete: "off",
      });
      const add = h(
        "button",
        {
          type: "button",
          class: "text-button",
          onclick: () => {
            const name = custom.value.trim();
            if (!name) return;
            if (!selected.includes(name)) selected.push(name);
            custom.value = "";
            sync();
            render();
          },
        },
        svg(ICONS.add, 16),
        "Toevoegen",
      );
      wrapper.append(
        h(
          "div",
          { class: "picklist-custom" },
          h("label", { class: "field", for: id }, custom),
          add,
        ),
      );
    }
    return wrapper;
  };

  const periodField = (question, value, set) => {
    const period = value && typeof value === "object" ? value : {};
    const base = `periode-${question.qid.replace(/[^a-z0-9]/gi, "-")}`;
    const van = h("input", {
      id: `${base}-van`,
      type: "text",
      placeholder: "2020-01",
      autocomplete: "off",
    });
    van.value = period.van ?? "";
    const tot = h("input", {
      id: `${base}-tot`,
      type: "text",
      placeholder: "2024-12",
      autocomplete: "off",
    });
    tot.value = period.tot && period.tot !== "heden" ? period.tot : "";
    const heden = h("input", { id: `${base}-heden`, type: "checkbox" });
    heden.checked = period.tot === "heden";

    const update = () => {
      const next = {
        van: van.value.trim(),
        tot: heden.checked ? "heden" : tot.value.trim(),
      };
      if (!next.van && !next.tot) set(null);
      else set(next);
      scheduleSave();
    };

    van.addEventListener("input", update);
    tot.addEventListener("input", update);
    heden.addEventListener("change", () => {
      tot.disabled = heden.checked;
      update();
    });
    tot.disabled = heden.checked;

    return h(
      "div",
      { class: "period" },
      h(
        "label",
        { class: "field", for: `${base}-van` },
        h("span", { class: "field-label", text: "Van" }),
        van,
      ),
      h(
        "label",
        { class: "field", for: `${base}-tot` },
        h("span", { class: "field-label", text: "Tot" }),
        tot,
      ),
      h(
        "label",
        { class: "choice period-heden", for: `${base}-heden` },
        heden,
        h("span", { text: "Nog bezig (heden)" }),
      ),
    );
  };

  const photoField = (question, value, set) => {
    const wrapper = h("div", { class: "photo" });
    const current = value && typeof value === "object" ? value.file : value;
    const preview = h("div", { class: "photo-preview" });
    if (state.photoUrl) {
      preview.append(h("img", { src: state.photoUrl, alt: "Gekozen foto" }));
    } else {
      preview.append(svg(ICONS.photo, 28));
    }

    const id = `foto-${question.qid.replace(/[^a-z0-9]/gi, "-")}`;
    const input = h("input", {
      id,
      type: "file",
      accept: (question.accept ?? ["image/jpeg", "image/png"]).join(","),
      class: "visually-hidden",
    });
    input.addEventListener("change", async () => {
      const file = input.files?.[0];
      if (!file) return;
      try {
        const bytes = new Uint8Array(await file.arrayBuffer());
        const previous = typeof current === "object" && current
          ? current.file
          : current;
        const saved = await api("savePhoto", { bytes, mime: file.type });
        revokePhoto();
        state.photoUrl = await photoUrlFor(saved.file);
        set({ file: saved.file, mime: saved.mime });
        scheduleSave();
        render();
        // Vervangen foto's laten geen bestand achter in de app-datamap.
        if (previous && previous !== saved.file) {
          try {
            await api("deletePhoto", previous);
          } catch {
            // Oude foto is al weg.
          }
        }
      } catch (error) {
        toast(`Foto opslaan mislukt: ${error.message}`, "error");
      }
    });

    const actions = h("div", { class: "photo-actions" });
    actions.append(
      h(
        "label",
        { class: "filled-button", for: id },
        svg(ICONS.photo, 18),
        "Foto kiezen",
      ),
    );
    if (current) {
      actions.append(
        h(
          "button",
          {
            type: "button",
            class: "text-button",
            onclick: async () => {
              const name = typeof current === "object" ? current.file : current;
              set(null);
              if (name) {
                try {
                  await api("deletePhoto", name);
                } catch {
                  // Foto is al weg.
                }
              }
              revokePhoto();
              scheduleSave();
              render();
            },
          },
          svg(ICONS.close, 18),
          "Verwijderen",
        ),
      );
    }

    wrapper.append(preview, actions, input);
    return wrapper;
  };

  const ratingField = (question, value, set) => {
    const wrapper = h("div", {
      class: "rating",
      role: "radiogroup",
      "aria-label": question.label,
    });
    const name = `rating-${question.qid.replace(/[^a-z0-9]/gi, "-")}`;
    for (const [index, option] of (question.options ?? []).entries()) {
      const id = `${name}-${index}`;
      const input = h("input", { type: "radio", name, id, value: option });
      input.checked = value === option;
      input.addEventListener("change", () => {
        if (input.checked) {
          set(option);
          scheduleSave();
        }
      });
      wrapper.append(
        h(
          "label",
          { class: "rating-option", for: id },
          input,
          h("span", { text: option }),
        ),
      );
    }
    return wrapper;
  };

  const groupField = (question, value, set) => {
    const entries = Array.isArray(value) ? value : [];
    const wrapper = h("div", { class: "group" });

    const write = (index, child, childValue) => {
      const list = Array.isArray(value) ? value : [];
      list[index] = list[index] ?? {};
      if (isEmpty(childValue)) delete list[index][child.qid];
      else list[index][child.qid] = childValue;
      const filled = list.filter((entry) =>
        Object.keys(entry ?? {}).length > 0
      );
      set(filled.length > 0 ? list : null);
      scheduleSave();
    };

    entries.forEach((entry, index) => {
      const block = h("div", { class: "group-instance" });
      block.append(
        h(
          "div",
          { class: "group-instance-head" },
          h("h3", {
            class: "group-instance-title",
            text: `${question.label} ${index + 1}`,
          }),
          h(
            "button",
            {
              type: "button",
              class: "text-button",
              onclick: () => {
                const list = Array.isArray(value) ? [...value] : [];
                list.splice(index, 1);
                set(list.length > 0 ? list : null);
                scheduleSave();
                render();
              },
            },
            svg(ICONS.trash, 18),
            "Verwijderen",
          ),
        ),
      );

      for (const child of question.questions ?? []) {
        const body = renderInput(
          child,
          entry?.[child.qid],
          (next) => write(index, child, next),
        );
        block.append(cardShell(child, body));
      }
      wrapper.append(block);
    });

    const max = question.max ?? 10;
    if (entries.length < max) {
      wrapper.append(
        h(
          "button",
          {
            type: "button",
            class: "text-button group-add",
            onclick: () => {
              const list = Array.isArray(value) ? [...value] : [];
              list.push({});
              set(list);
              scheduleSave();
              render();
            },
          },
          svg(ICONS.add, 18),
          question.addLabel ?? "Toevoegen",
        ),
      );
    }
    return wrapper;
  };

  const renderInput = (question, value, set) => {
    switch (question.type) {
      case "textarea":
        return textField(question, value, set, { multiline: true });
      case "radio":
        return radioField(question, value, set);
      case "picklist":
        return picklistField(question, value, set);
      case "period":
        return periodField(question, value, set);
      case "photo":
        return photoField(question, value, set);
      case "rating":
        return ratingField(question, value, set);
      case "group":
        return groupField(question, value, set);
      default:
        return textField(question, value, set);
    }
  };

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

  const renderLoading = () => {
    app.replaceChildren(h("p", { class: "loading", text: "Bezig met laden…" }));
  };

  const renderResume = () => {
    const concept = state.concept;
    const updated = concept?.meta?.updatedAt
      ? new Date(concept.meta.updatedAt).toLocaleString("nl-NL")
      : "onbekend";
    const name = concept?.answers?.["basics.name"] ?? "";

    app.replaceChildren(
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
            onclick: () => {
              state.screen = "wizard";
              const index = steps().findIndex((step) =>
                step.id === concept?.ui?.lastStepId
              );
              state.stepIndex = index >= 0 ? index : 0;
              void restorePhoto();
              render();
            },
          }),
          h("button", {
            type: "button",
            class: "text-button",
            text: "Wissen en opnieuw beginnen",
            onclick: async () => {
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
            },
          }),
        ),
      ),
    );
  };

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

  const restorePhoto = async () => {
    const current = answers()["basics.photo"];
    const name = current && typeof current === "object"
      ? current.file
      : current;
    if (typeof name !== "string" || !name) return;
    revokePhoto();
    state.photoUrl = await photoUrlFor(name);
  };

  const renderWizard = () => {
    const step = currentStep();
    if (!step) {
      renderPreview();
      return;
    }
    if (step.questions.length === 0) {
      renderPreview();
      return;
    }

    const total = steps().length;
    const percent = Math.round(((state.stepIndex + 1) / total) * 100);

    const cards = h("div", { class: "cards" });
    for (const question of step.questions) {
      const body = renderInput(
        question,
        answerFor(question),
        (next) => setAnswer(question, next),
      );
      cards.append(cardShell(question, body));
    }

    const nav = h(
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

    app.replaceChildren(
      screenHeader(step.title, step.intro),
      h(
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
      ),
      cards,
      nav,
    );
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

  const renderPreview = async () => {
    app.replaceChildren(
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
      app.replaceChildren(
        screenHeader("Controleer en exporteer"),
        h(
          "div",
          { class: "card card--error" },
          h("p", { text: `PDF maken mislukt: ${error.message}` }),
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

    const pages = Number(result.pageCount) || 1;
    const notice = pages > 1
      ? h(
        "div",
        { class: "notice", role: "status" },
        svg(ICONS.warning, 20),
        h("p", {
          text:
            `Je cv is ${pages} pagina's lang. Dat mag, maar één pagina is het ideaal.`,
        }),
      )
      : h(
        "div",
        { class: "notice notice--ok", role: "status" },
        svg(ICONS.check, 20),
        h("p", { text: "Je cv past op één pagina." }),
      );

    app.replaceChildren(
      screenHeader(
        "Controleer en exporteer",
        "Dit is precies het bestand dat je opslaat.",
      ),
      notice,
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
    app.replaceChildren(
      screenHeader("Klaar", "Je cv is opgeslagen en je gegevens zijn gewist."),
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
            onclick: () => {
              state.concept = newConcept();
              state.stepIndex = 0;
              state.screen = "wizard";
              render();
            },
          }),
        ),
      ),
    );
  };

  const renderShutdown = () => {
    const hasData = Boolean(state.concept && Object.keys(answers()).length > 0);
    app.replaceChildren(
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

  const render = () => {
    if (!state.questions || !state.concept) {
      if (state.screen === "done") {
        renderDone();
        return;
      }
      renderLoading();
      return;
    }
    if (state.screen === "resume") {
      renderResume();
      return;
    }
    if (state.screen === "shutdown") {
      renderShutdown();
      return;
    }
    if (state.screen === "wizard") {
      const step = currentStep();
      if (!step || step.questions.length === 0) {
        void renderPreview();
        return;
      }
      renderWizard();
      return;
    }
    renderWizard();
  };

  // -------------------------------------------------------------------------
  // Opstarten
  // -------------------------------------------------------------------------

  const boot = async () => {
    renderLoading();
    try {
      const loaded = await api("loadState");
      state.questions = loaded.questions;
      state.appVersion = loaded.appVersion ?? "";
      state.exportDirectory = loaded.exportDirectory ?? "";
      if (
        loaded.concept && Object.keys(loaded.concept.answers ?? {}).length > 0
      ) {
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
      render();
    } catch (error) {
      app.replaceChildren(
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
    }
  };

  // Bij het sluiten van het venster vraagt de backend om het afsluitscherm.
  globalThis.addEventListener("beforeunload", () => {
    clearTimeout(state.saveTimer);
    if (hasAnswers()) void api("saveConcept", state.concept);
  });

  void boot();
})();
