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
      isWizardScreen,
      newConcept,
      restorePhoto,
      SCREEN,
      state,
      steps,
    } = ctx;
    state.questions = loaded.questions;
    state.appVersion = loaded.appVersion ?? "";
    state.exportDirectory = loaded.exportDirectory ?? "";
    const hasStoredConcept = loaded.concept &&
      Object.keys(loaded.concept.answers ?? {}).length > 0;
    if (hasStoredConcept) {
      state.concept = loaded.concept;
      state.screen = SCREEN.resume;
    } else {
      if (loaded.concept) await api("clearConcept");
      state.concept = newConcept();
      state.screen = SCREEN.wizard;
    }
    const index = steps().findIndex((step) =>
      step.id === state.concept?.ui?.lastStepId
    );
    state.stepIndex = index >= 0 ? index : 0;
    if (isWizardScreen(state.screen)) await restorePhoto();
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
