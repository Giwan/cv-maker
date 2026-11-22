(() => {
  "use strict";

  globalThis.cvFieldBuilders ??= {};
  globalThis.cvFieldBuilders.rating = (ctx) => {
    const { h, fieldId, cardTitleId, radioInput } = ctx;

    return (question, value, set, scope = "") => {
      const wrapper = h("div", {
        class: "rating",
        role: "radiogroup",
        "aria-labelledby": cardTitleId(scope, question.qid),
      });
      const name = fieldId("rating", scope, question.qid);
      for (const [index, option] of (question.options ?? []).entries()) {
        const id = `${name}-${index}`;
        const input = radioInput(name, id, option, set, value === option);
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
  };
})();
