(() => {
  "use strict";

  const { isGroup, isPeriod, isTextarea } = globalThis.cvQuestionType;

  const cardShell = (
    ctx,
    question,
    body,
    { onValid, value, scope = "" } = {},
  ) => {
    const { h, svg, ICONS, isFilled, answerFor, cardTitleId } = ctx;
    const titleId = cardTitleId(scope, question.qid);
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
        h("h2", {
          id: titleId,
          class: "card-title",
          text: question.label,
        }),
        question.help
          ? h("p", { class: "card-help", text: question.help })
          : null,
      ),
      check,
    );
    const wide = isTextarea(question.type) || isPeriod(question.type);
    const card = h(
      "div",
      {
        class: `card ${wide ? "card--full" : "card--half"}`,
        dataset: { qid: `${scope}${question.qid}` },
        role: isGroup(question.type) ? "group" : null,
        "aria-labelledby": isGroup(question.type) ? titleId : null,
      },
      head,
      body,
    );
    const refresh = () => {
      const filled = isFilled(question, value ? value() : answerFor(question));
      card.classList.toggle("card--filled", filled);
      check.style.visibility = filled ? "visible" : "hidden";
      onValid?.(filled);
    };
    refresh();
    card.addEventListener("input", refresh);
    card.addEventListener("change", refresh);
    return card;
  };

  const createFields = (deps) => {
    const fieldId = (prefix, scope, qid) =>
      `${prefix}-${scope}${deps.slug(qid)}`;

    const cardTitleId = (scope, qid) => `titel-${scope}${deps.slug(qid)}`;

    const radioInput = (name, id, value, set, checked) => {
      const input = deps.h("input", { type: "radio", name, id, value });
      input.checked = checked;
      input.addEventListener("change", () => {
        if (input.checked) {
          set(value);
          deps.scheduleSave();
        }
      });
      return input;
    };

    const ctx = { ...deps, fieldId, cardTitleId, radioInput };
    const built = {};

    const renderInput = (question, value, set, scope = "") => {
      const builders = globalThis.cvFieldBuilders ?? {};
      const build = built[question.type] ??=
        (builders[question.type] ?? builders.text)(ctx);
      return build(question, value, set, scope);
    };

    ctx.renderInput = renderInput;
    ctx.cardShell = (question, body, options) =>
      cardShell(ctx, question, body, options);

    return { renderInput, cardShell: ctx.cardShell };
  };

  globalThis.cvFields = { createFields };
})();
