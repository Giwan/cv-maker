(() => {
  "use strict";

  globalThis.cvFieldBuilders ??= {};
  globalThis.cvFieldBuilders.select = (ctx) => {
    const { h, fieldId, cardTitleId, scheduleSave } = ctx;

    return (question, value, set, scope = "") => {
      const id = fieldId("veld", scope, question.qid);
      const element = h("select", {
        id,
        "aria-labelledby": cardTitleId(scope, question.qid),
      });
      if (question.placeholder) {
        element.append(
          h("option", { value: "", text: question.placeholder }),
        );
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
  };
})();
