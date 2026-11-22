(() => {
  "use strict";

  const screens = globalThis.cvAppScreens ??= {};

  const renderShutdown = (ctx) => {
    const {
      app,
      button,
      card,
      cardHead,
      narrowPage,
      render,
      SCREEN,
      showScreen,
      stackedActions,
      state,
    } = ctx;

    const help =
      state.concept && Object.keys(state.concept.answers ?? {}).length > 0
        ? "Je concept wordt van deze computer verwijderd. Een al opgeslagen PDF blijft staan."
        : "Er is nog niets ingevuld. Je kunt gewoon sluiten.";

    showScreen(
      narrowPage(
        "Afsluiten",
        "Wat wil je met je gegevens doen?",
        card(
          cardHead("Gegevens wissen?", help),
          stackedActions(
            button({
              class: "filled-button",
              text: "Gegevens wissen en sluiten",
              onclick: () => void closeApp(ctx, true),
            }),
            button({
              class: "text-button",
              text: "Bewaren en sluiten",
              onclick: () => void closeApp(ctx, false),
            }),
            button({
              class: "text-button",
              text: "Terug naar de wizard",
              onclick: () => {
                state.screen = SCREEN.wizard;
                render();
              },
            }),
          ),
        ),
      ),
    );
    app.querySelector(".filled-button")?.focus();
  };

  const closeApp = async (ctx, clear) => {
    const { api, BINDING, saveNow, toast, TOAST_KIND } = ctx;
    try {
      await saveNow();
      if (clear) await api("clearConcept");
      await api(BINDING.closeApp, { clear });
    } catch (error) {
      toast(`Afsluiten mislukt: ${error.message}`, TOAST_KIND.error);
      const confirmed = confirm("Gegevens wissen en afsluiten?");
      await api(BINDING.closeApp, { clear: confirmed }).catch(() => {});
    }
  };

  globalThis.cvShutdown = () => {
    const ctx = globalThis.cvApp.ctx;
    ctx.state.screen = ctx.SCREEN.shutdown;
    renderShutdown(ctx);
  };

  Object.assign(screens, { renderShutdown, closeApp });
})();
