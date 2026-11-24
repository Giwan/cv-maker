(() => {
  "use strict";

  const screens = globalThis.cvAppScreens ??= {};

  const groupSection = (ctx, question, body, hideTitle = false) => {
    const { h, slug } = ctx;
    const titleId = `titel-${slug(question.qid)}`;
    const showTitle = !hideTitle;
    return h(
      "section",
      {
        class: "group-section",
        dataset: { qid: question.qid },
        "aria-labelledby": showTitle ? titleId : null,
        "aria-label": showTitle ? null : question.label,
      },
      !showTitle && !question.help ? null : h(
        "div",
        { class: "group-section-head" },
        showTitle
          ? h("h2", {
            id: titleId,
            class: "group-section-title",
            text: question.label,
          })
          : null,
        question.help
          ? h("p", { class: "card-help", text: question.help })
          : null,
      ),
      body,
    );
  };

  const stepRail = (ctx) => {
    const { h, button, steps, state } = ctx;
    const list = steps();
    const rail = h("ol", { class: "step-rail" });
    for (let index = 0; index < list.length; index++) {
      const step = list[index];
      const current = index === state.stepIndex;
      rail.append(
        h(
          "li",
          {},
          button(
            {
              class: current ? "rail-step rail-step--current" : "rail-step",
              "aria-current": current ? "step" : null,
              onclick: () => goToStep(ctx, index),
            },
            h("span", {
              class: "rail-step__number",
              "aria-hidden": "true",
              text: String(index + 1),
            }),
            h("span", { class: "rail-step__title", text: step.title }),
          ),
        ),
      );
    }
    return h("nav", { "aria-label": "Stappen" }, rail);
  };

  const progressBar = (ctx) => {
    const { h, steps, state } = ctx;
    const total = steps().length;
    const percent = Math.round(((state.stepIndex + 1) / total) * 100);
    return h(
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
          "aria-valuetext": `Stap ${state.stepIndex + 1} van ${total}`,
          "aria-label": "Voortgang",
        },
        h("div", { class: "progress-bar", style: `width:${percent}%` }),
      ),
      h("p", {
        class: "step-count",
        text: `Stap ${state.stepIndex + 1} van ${total}`,
      }),
    );
  };

  const stepCards = (ctx, step) => {
    const { h, renderInput, answerFor, setAnswer, cardShell, isGroup } = ctx;
    const cards = h("div", { class: "cards" });
    for (const question of step.questions) {
      const body = renderInput(
        question,
        answerFor(question),
        (next) => setAnswer(question, next),
      );
      if (isGroup(question.type)) {
        const isGroupTitle = step.title === question.label;
        cards.append(groupSection(ctx, question, body, isGroupTitle));
      } else {
        cards.append(cardShell(question, body));
      }
    }
    return cards;
  };

  const wizardNav = (ctx) => {
    const { h, button, steps, state } = ctx;
    const total = steps().length;
    return h(
      "div",
      { class: "wizard-nav" },
      button({
        class: "text-button",
        text: "Vorige",
        disabled: state.stepIndex === 0,
        onclick: () => goToStep(ctx, state.stepIndex - 1),
      }),
      button({
        class: "filled-button",
        text: state.stepIndex === total - 1 ? "Naar de preview" : "Volgende",
        onclick: () => goToStep(ctx, state.stepIndex + 1),
      }),
    );
  };

  const renderWizard = (ctx) => {
    const { h, currentStep, screenHeader, showScreen, focusTitle } = ctx;
    const step = currentStep();
    const content = h(
      "div",
      { class: "content" },
      screenHeader(step.title, step.intro),
      progressBar(ctx),
      stepCards(ctx, step),
      wizardNav(ctx),
    );
    showScreen(h("div", { class: "shell" }, stepRail(ctx), content));
    focusTitle();
  };

  const goToStep = async (ctx, index) => {
    const { saveNow, steps, state, SCREEN } = ctx;
    const target = Math.max(0, Math.min(index, steps().length - 1));
    await saveNow();
    state.stepIndex = target;
    state.screen = SCREEN.wizard;
    ctx.render();
    globalThis.scrollTo({ top: 0 });
  };

  Object.assign(screens, {
    groupSection,
    stepRail,
    progressBar,
    stepCards,
    wizardNav,
    renderWizard,
    goToStep,
  });
})();
