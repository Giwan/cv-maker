(() => {
  "use strict";

  globalThis.cvFieldBuilders ??= {};
  globalThis.cvFieldBuilders.date = (ctx) => {
    const { h, fieldId, scheduleSave } = ctx;

    return (question, value, set, scope = "") => {
      const id = fieldId("veld", scope, question.qid);
      const input = h("input", { id, type: "date", autocomplete: "off" });
      input.value = value === undefined || value === null ? "" : String(value);
      input.addEventListener("input", () => {
        set(input.value);
        scheduleSave();
      });
      return h("label", { class: "field", for: id }, input);
    };
  };
})();
