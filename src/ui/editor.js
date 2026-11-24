(() => {
  "use strict";

  const { QUESTION_TYPES, TRANSFORM } = globalThis.cvConstants;
  const { isGroup, isOptionQuestion, isPicklist, isTextarea } =
    globalThis.cvQuestionType;
  const { allowsCustom } = globalThis.cvHelpers;

  const createEditor = (deps) => {
    const { h, svg, ICONS, render, button, emptyQuestion, hasContent } = deps;

    const fieldLabel = (label, control) =>
      h(
        "label",
        { class: "field" },
        h("span", { class: "field-label", text: label }),
        control,
      );

    const textInput = (label, value, onInput, props = {}) => {
      const input = h("input", { type: "text", value: value ?? "", ...props });
      input.addEventListener("input", () => onInput(input.value));
      return fieldLabel(label, input);
    };

    const textArea = (label, value, onInput, props = {}) => {
      const area = h("textarea", { rows: "3", ...props });
      area.value = value ?? "";
      area.addEventListener("input", () => onInput(area.value));
      return fieldLabel(label, area);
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
        const optionValue = typeof option === "string" ? option : option.value;
        const optionLabel = typeof option === "string" ? option : option.label;
        element.append(
          h("option", { value: optionValue, text: optionLabel }),
        );
      }
      element.value = value;
      element.addEventListener("change", () => onChange(element.value));
      return fieldLabel(label, element);
    };

    const syncTypeFields = (question) => {
      if (isGroup(question.type) && !Array.isArray(question.questions)) {
        question.questions = [];
      }
      if (isOptionQuestion(question.type)) {
        question.options ??= [];
      }
      if (isGroup(question.type)) delete question.map;
      else question.map ??= "";
    };

    const labelField = (question, update) =>
      textInput("Label (de vraagtekst)", question.label, (value) => {
        question.label = value;
        update();
      });

    const qidField = (question, update) =>
      textInput("qid (stabiel, nooit hergebruiken)", question.qid, (value) => {
        question.qid = value.trim();
        update();
      });

    const typeField = (question, update) =>
      select("Type", question.type, QUESTION_TYPES, (value) => {
        question.type = value;
        syncTypeFields(question);
        update();
        render();
      });

    const mapField = (question, update) =>
      textInput(
        "Pad in JSON Resume (bijv. basics.name)",
        question.map ?? "",
        (value) => {
          question.map = value.trim();
          update();
        },
      );

    const helpField = (question, update) =>
      textInput("Hulptekst", question.help ?? "", (value) => {
        if (value) question.help = value;
        else delete question.help;
        update();
      });

    const placeholderField = (question, update) =>
      textInput("Placeholder", question.placeholder ?? "", (value) => {
        if (value) question.placeholder = value;
        else delete question.placeholder;
        update();
      });

    const groupLimitFields = (question, update) => [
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
    ];

    const optionsField = (question, update) =>
      textArea(
        "Opties (één per regel)",
        (question.options ?? []).join("\n"),
        (value) => {
          question.options = value.split("\n").map((line) => line.trim())
            .filter(hasContent);
          update();
        },
      );

    const picklistFields = (question, update) => [
      checkbox(
        "Eigen toevoeging toestaan",
        allowsCustom(question),
        (checked) => {
          question.allowCustom = checked;
          update();
        },
      ),
    ];

    const textareaFields = (question, update) => [
      select(
        "Elke regel als",
        question.transform ?? "",
        [
          { value: "", label: "Gewone tekst" },
          { value: TRANSFORM.lines, label: "Losse punten" },
          { value: TRANSFORM.skills, label: "Vaardigheden (naam-objecten)" },
        ],
        (value) => {
          if (value) question.transform = value;
          else delete question.transform;
          update();
        },
      ),
    ];

    const repeatableField = (question, update) =>
      checkbox(
        "Herhaalbaar (meerdere items)",
        question.repeatable !== false,
        (checked) => {
          question.repeatable = checked;
          update();
        },
      );

    const requiredField = (question, update) =>
      checkbox("Verplicht", question.required === true, (checked) => {
        question.required = checked;
        update();
      });

    const extraFields = (question, update) => {
      if (isGroup(question.type)) {
        return [
          ...groupLimitFields(question, update),
          repeatableField(question, update),
        ];
      }
      if (isOptionQuestion(question.type)) {
        const fields = [optionsField(question, update)];
        if (isPicklist(question.type)) {
          fields.push(...picklistFields(question, update));
        }
        return fields;
      }
      if (isTextarea(question.type)) {
        return textareaFields(question, update);
      }
      return [];
    };

    const removeButton = (question, onRemove) =>
      button(
        {
          class: "text-button",
          title: "Vraag verwijderen",
          onclick: (event) => {
            event.preventDefault();
            event.stopPropagation();
            if (confirm(`Vraag "${question.label}" verwijderen?`)) onRemove?.();
          },
        },
        svg(ICONS.trash, 16),
        "Verwijderen",
      );

    const questionSummary = (question, onRemove) =>
      h(
        "div",
        { class: "editor-question-head" },
        h("strong", { text: question.label || "(geen label)" }),
        h("span", {
          class: "editor-qid",
          text: `${question.qid} · ${question.type}`,
        }),
        removeButton(question, onRemove),
      );

    const childEditorList = (question, update) => {
      const children = h("div", { class: "editor-children" });
      if (!isGroup(question.type)) return children;
      const list = question.questions ?? [];
      children.append(
        h("p", { class: "editor-hint", text: "Vragen in deze groep:" }),
      );
      list.forEach((child, index) => {
        children.append(
          questionEditor(child, {
            onChange: update,
            onRemove: () => {
              list.splice(index, 1);
              render();
            },
          }),
        );
      });
      children.append(
        button(
          {
            class: "text-button",
            onclick: () => {
              const qid = `vraag-${list.length + 1}`;
              list.push(emptyQuestion(qid));
              render();
            },
          },
          svg(ICONS.add, 16),
          "Vraag in groep toevoegen",
        ),
      );
      return children;
    };

    function questionEditor(question, { onChange, onRemove }) {
      const update = () => onChange?.();
      const body = h("div", { class: "editor-grid" });
      body.append(
        labelField(question, update),
        qidField(question, update),
        typeField(question, update),
        mapField(question, update),
        helpField(question, update),
        placeholderField(question, update),
      );
      body.append(...extraFields(question, update));
      body.append(requiredField(question, update));

      return h(
        "details",
        { class: "editor-question" },
        h("summary", {}, questionSummary(question, onRemove)),
        body,
        childEditorList(question, update),
      );
    }

    return {
      questionEditor,
      textInput,
      textArea,
      checkbox,
      select,
      TYPES: QUESTION_TYPES,
    };
  };

  globalThis.cvEditor = { createEditor };
})();
