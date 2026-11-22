(() => {
  "use strict";

  const buildText = (ctx) => {
    const { h, fieldId, scheduleSave } = ctx;

    return (question, value, set, { multiline = false, scope = "" } = {}) => {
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
  };

  globalThis.cvFieldBuilders ??= {};
  globalThis.cvFieldBuilders.text = (ctx) => {
    const field = buildText(ctx);
    return (question, value, set, scope = "") =>
      field(question, value, set, { scope });
  };
  globalThis.cvFieldBuilders.textarea = (ctx) => {
    const field = buildText(ctx);
    return (question, value, set, scope = "") =>
      field(question, value, set, { multiline: true, scope });
  };
})();
