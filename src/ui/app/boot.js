(() => {
  "use strict";

  const renderBootError = (ctx, error) => {
    const { actions, button, focusTitle, h, screenHeader, showScreen } = ctx;
    showScreen(
      screenHeader("Er ging iets mis"),
      h(
        "div",
        { class: "card card--error", role: "alert" },
        h("p", { text: String(error.message ?? error) }),
      ),
      actions(
        button({
          class: "filled-button",
          text: "Opnieuw proberen",
          onclick: () => void boot(ctx),
        }),
      ),
    );
    focusTitle();
  };

  const adoptLoadedState = async (ctx, loaded) => {
    const {
      api,
      hasContent,
      newConcept,
      SCREEN,
      state,
      stepIndexFor,
    } = ctx;
    state.questions = loaded.questions;
    state.appVersion = loaded.appVersion ?? "";
    state.exportDirectory = loaded.exportDirectory ?? "";
    if (hasContent(loaded.concept?.answers)) {
      state.concept = loaded.concept;
    } else {
      if (loaded.concept) await api("clearConcept");
      state.concept = newConcept();
    }
    state.stepIndex = stepIndexFor(state.concept);
    state.screen = SCREEN.start;
  };

  const boot = async (ctx) => {
    const { api, renderLoading } = ctx;
    renderLoading();
    try {
      await adoptLoadedState(ctx, await api("loadState"));
      ctx.render();
    } catch (error) {
      renderBootError(ctx, error);
    }
  };

  globalThis.addEventListener("beforeunload", () => {
    const ctx = globalThis.cvApp?.ctx;
    if (!ctx) return;
    clearTimeout(ctx.state.saveTimer);
    if (ctx.hasAnswers()) void ctx.api("saveConcept", ctx.state.concept);
  });

  const ctx = globalThis.cvApp.ctx;
  void boot(ctx);
})();
