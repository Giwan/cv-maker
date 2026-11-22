(() => {
  "use strict";

  const screens = globalThis.cvAppScreens ??= {};

  const renderDone = (ctx) => {
    const {
      actions,
      button,
      card,
      focusTitle,
      h,
      narrowPage,
      showScreen,
      startFresh,
      state,
    } = ctx;

    showScreen(
      narrowPage(
        "Klaar",
        "Je cv is opgeslagen en je gegevens zijn gewist.",
        card(
          h("h2", { class: "card-title", text: "Bestand" }),
          h("p", { class: "path", text: state.savedPath ?? "" }),
          actions(
            button({
              class: "filled-button",
              text: "Nieuwe cv maken",
              onclick: startFresh,
            }),
          ),
        ),
      ),
    );
    focusTitle();
  };

  screens.renderDone = renderDone;
})();
