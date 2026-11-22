(() => {
  "use strict";

  globalThis.cvFieldBuilders ??= {};
  globalThis.cvFieldBuilders.date = (ctx) => {
    const { h, fieldId, cardTitleId, scheduleSave } = ctx;

    return (question, value, set, scope = "") => {
      const id = fieldId("veld", scope, question.qid);
      const input = h("input", {
        id,
        type: "date",
        autocomplete: "off",
        "aria-labelledby": cardTitleId(scope, question.qid),
      });
      input.value = value === undefined || value === null ? "" : String(value);
      input.addEventListener("input", () => {
        set(input.value);
        scheduleSave();
      });
      return h("label", { class: "field", for: id }, input);
    };
  };
})();
