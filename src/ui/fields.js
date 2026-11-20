/**
 * Invoervelden van de wizard. `cardShell` en `renderInput` kennen alleen de
 * afhankelijkheden die ze via `createFields` krijgen: opslaan, hertekenen,
 * foto's en de pure hulpjes. Zo blijft de schermlogica in `app.js` gescheiden
 * van het tekenen van velden.
 */
(() => {
  "use strict";

  const createFields = (deps) => {
    const {
      ICONS,
      answerFor,
      api,
      getPhotoUrl,
      h,
      isEmpty,
      isFilled,
      photoUrlFor,
      render,
      revokePhoto,
      scheduleSave,
      setPhotoUrl,
      slug,
      svg,
      toast,
      toDateInputValue,
    } = deps;

    const fieldId = (prefix, scope, qid) => `${prefix}-${scope}${slug(qid)}`;

    // ---------------------------------------------------------------------
    // Kaart
    // ---------------------------------------------------------------------

    const cardShell = (question, body, { onValid, value, scope = "" } = {}) => {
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
      const wide = ["textarea", "period"].includes(question.type);
      const card = h(
        "div",
        {
          class: `card ${wide ? "card--full" : "card--half"}`,
          dataset: { qid: `${scope}${question.qid}` },
        },
        head,
        body,
      );
      const refresh = () => {
        const filled = isFilled(
          question,
          value ? value() : answerFor(question),
        );
        card.classList.toggle("card--filled", filled);
        check.style.visibility = filled ? "visible" : "hidden";
        onValid?.(filled);
      };
      refresh();
      card.addEventListener("input", refresh);
      card.addEventListener("change", refresh);
      return card;
    };

    // ---------------------------------------------------------------------
    // Enkelvoudige velden
    // ---------------------------------------------------------------------

    const textField = (
      question,
      value,
      set,
      { multiline = false, scope = "" } = {},
    ) => {
      const id = fieldId("veld", scope, question.qid);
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

    const selectField = (question, value, set, scope = "") => {
      const id = fieldId("veld", scope, question.qid);
      const element = h("select", { id });
      if (question.placeholder) {
        element.append(h("option", { value: "", text: question.placeholder }));
      }
      for (const option of question.options ?? []) {
        element.append(h("option", { value: option, text: option }));
      }
      element.value = typeof value === "string" ? value : "";
      element.addEventListener("change", () => {
        set(element.value);
        scheduleSave();
      });
      return h("label", { class: "field", for: id }, element);
    };

    /**
     * Tekstveld met een cijfermasker: de klant typt het jaar gewoon in, zonder
     * de spinners en het scrollgedrag van een nummerveld. Het veld accepteert
     * precies vier cijfers en valideert tegen min/max.
     */
    const yearField = (question, value, set, scope = "") => {
      const id = fieldId("veld", scope, question.qid);
      const min = question.min ?? 1950;
      const max = question.max ?? new Date().getFullYear() + 6;
      const input = h("input", {
        id,
        type: "text",
        inputmode: "numeric",
        pattern: "[0-9]{4}",
        maxlength: "4",
        placeholder: question.placeholder ?? "JJJJ",
        autocomplete: "off",
        "aria-describedby": `${id}-fout`,
      });
      input.value = value === undefined || value === null ? "" : String(value);
      const error = h("p", {
        id: `${id}-fout`,
        class: "field-error",
        role: "status",
        hidden: true,
        text: `Vul een jaartal tussen ${min} en ${max} in.`,
      });
      const validate = () => {
        const text = input.value.trim();
        const year = Number(text);
        const invalid = text !== "" &&
          (!/^\d{4}$/.test(text) || year < min || year > max);
        error.hidden = !invalid;
        input.setAttribute("aria-invalid", invalid ? "true" : "false");
      };
      input.addEventListener("input", () => {
        // Alleen cijfers toestaan; plakken en IME-tekst worden opgeschoond.
        const cleaned = input.value.replace(/[^0-9]/g, "").slice(0, 4);
        if (cleaned !== input.value) input.value = cleaned;
        set(cleaned);
        validate();
        scheduleSave();
      });
      validate();
      return h("label", { class: "field", for: id }, input, error);
    };

    const dateField = (question, value, set, scope = "") => {
      const id = fieldId("veld", scope, question.qid);
      const input = h("input", { id, type: "date", autocomplete: "off" });
      input.value = value === undefined || value === null ? "" : String(value);
      input.addEventListener("input", () => {
        set(input.value);
        scheduleSave();
      });
      return h("label", { class: "field", for: id }, input);
    };

    const radioField = (question, value, set, scope = "") => {
      const name = fieldId("radio", scope, question.qid);
      const group = h("div", {
        class: "choices",
        role: "radiogroup",
        "aria-label": question.label,
      });
      for (const option of question.options ?? []) {
        const id = `${name}-${slug(option)}`;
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

    // ---------------------------------------------------------------------
    // Samengestelde velden
    // ---------------------------------------------------------------------

    const picklistField = (question, value, set, scope = "") => {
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
        const id = fieldId("pick", scope, `${question.qid}-${option}`);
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
        const id = `pick-custom-${scope}${slug(question.qid)}`;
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

    const periodField = (question, value, set, scope = "") => {
      const period = value && typeof value === "object" ? value : {};
      const base = `periode-${scope}${slug(question.qid)}`;
      const van = h("input", {
        id: `${base}-van`,
        type: "date",
        autocomplete: "off",
      });
      van.value = toDateInputValue(period.van);
      const tot = h("input", {
        id: `${base}-tot`,
        type: "date",
        autocomplete: "off",
      });
      tot.value = toDateInputValue(
        period.tot && period.tot !== "heden" ? period.tot : "",
      );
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

    const removePhoto = async (current) => {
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
    };

    const photoField = (question, value, set, scope = "") => {
      const wrapper = h("div", { class: "photo" });
      const current = value && typeof value === "object" ? value.file : value;
      const preview = h("div", { class: "photo-preview" });
      if (getPhotoUrl()) {
        preview.append(h("img", { src: getPhotoUrl(), alt: "Gekozen foto" }));
      } else {
        preview.append(svg(ICONS.photo, 28));
      }

      const id = fieldId("foto", scope, question.qid);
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
          setPhotoUrl(await photoUrlFor(saved.file, saved.mime));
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
              onclick: () => void removePhoto(current),
            },
            svg(ICONS.close, 18),
            "Verwijderen",
          ),
        );
      }

      wrapper.append(preview, actions, input);
      return wrapper;
    };

    const ratingField = (question, value, set, scope = "") => {
      const wrapper = h("div", {
        class: "rating",
        role: "radiogroup",
        "aria-label": question.label,
      });
      const name = fieldId("rating", scope, question.qid);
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

    const groupField = (question, value, set, scope = "") => {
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
        const childScope = `${scope}${question.qid}-${index}-`;
        const block = h("div", {
          class: "group-instance",
          style: `--group-columns: ${question.columns ?? 2}`,
        });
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
            childScope,
          );
          block.append(
            cardShell(child, body, {
              value: () => entry?.[child.qid],
              scope: childScope,
            }),
          );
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

    // ---------------------------------------------------------------------
    // Dispatch op vraagtype
    // ---------------------------------------------------------------------

    const fieldBuilders = {
      text: (question, value, set, scope) =>
        textField(question, value, set, { scope }),
      textarea: (question, value, set, scope) =>
        textField(question, value, set, { multiline: true, scope }),
      radio: radioField,
      select: selectField,
      year: yearField,
      date: dateField,
      picklist: picklistField,
      period: periodField,
      photo: photoField,
      rating: ratingField,
      group: groupField,
    };

    const renderInput = (question, value, set, scope = "") => {
      const build = fieldBuilders[question.type] ?? fieldBuilders.text;
      return build(question, value, set, scope);
    };

    return { renderInput, cardShell };
  };

  globalThis.cvFields = { createFields };
})();
