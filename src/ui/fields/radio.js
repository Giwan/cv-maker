(() => {
  "use strict";

  globalThis.cvFieldBuilders ??= {};
  globalThis.cvFieldBuilders.radio = (ctx) => {
    const { h, fieldId, cardTitleId, radioInput, slug } = ctx;

    return (question, value, set, scope = "") => {
      const name = fieldId("radio", scope, question.qid);
      const group = h("div", {
        class: "choices",
        role: "radiogroup",
        "aria-labelledby": cardTitleId(scope, question.qid),
      });
      for (const option of question.options ?? []) {
        const id = `${name}-${slug(option)}`;
        const input = radioInput(name, id, option, set, value === option);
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
  };
})();
