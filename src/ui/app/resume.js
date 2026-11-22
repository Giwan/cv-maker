(() => {
  "use strict";

  const screens = globalThis.cvAppScreens ??= {};

  const renderResume = (ctx) => {
    const {
      actions,
      api,
      button,
      card,
      cardHead,
      focusTitle,
      narrowPage,
      QID,
      render,
      restorePhoto,
      revokePhoto,
      SCREEN,
      showScreen,
      startFresh,
      state,
      steps,
      toast,
      TOAST_KIND,
    } = ctx;

    const concept = state.concept;
    const updated = concept?.meta?.updatedAt
      ? new Date(concept.meta.updatedAt).toLocaleString("nl-NL")
      : "onbekend";
    const name = concept?.answers?.[QID.name] ?? "";
    const summary = name
      ? `Laatst opgeslagen op ${updated} voor ${name}.`
      : `Laatst opgeslagen op ${updated}.`;

    const resumeConcept = () => {
      state.screen = SCREEN.wizard;
      const index = steps().findIndex((step) =>
        step.id === concept?.ui?.lastStepId
      );
      state.stepIndex = index >= 0 ? index : 0;
      void restorePhoto();
      render();
    };

    const discardConcept = async () => {
      try {
        await api("clearConcept");
      } catch (error) {
        toast(`Wissen mislukt: ${error.message}`, TOAST_KIND.error);
        return;
      }
      revokePhoto();
      startFresh();
    };

    showScreen(
      narrowPage(
        "Welkom terug",
        "Er staat nog een concept van een vorige sessie.",
        card(
          cardHead("Concept hervatten?", summary),
          actions(
            button({
              class: "filled-button",
              text: "Verder gaan",
              onclick: resumeConcept,
            }),
            button({
              class: "text-button",
              text: "Wissen en opnieuw beginnen",
              onclick: () => void discardConcept(),
            }),
          ),
        ),
      ),
    );
    focusTitle();
  };

  screens.renderResume = renderResume;
})();
