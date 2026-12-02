(() => {
  "use strict";

  const { MAX_PDF_BYTES, MIME_PDF } = globalThis.cvConstants;
  const screens = globalThis.cvAppScreens ??= {};

  const openPdf = async (ctx, input) => {
    const {
      api,
      restorePhoto,
      saveNow,
      state,
      SCREEN,
      stepIndexFor,
      toast,
      TOAST_KIND,
    } = ctx;
    const file = input.files?.[0];
    if (!file) return;
    if (file.size > MAX_PDF_BYTES) {
      toast("Dit pdf-bestand is te groot.", TOAST_KIND.error);
      return;
    }
    try {
      const result = await api(
        "importCv",
        new Uint8Array(await file.arrayBuffer()),
      );
      state.concept = result.concept;
      state.stepIndex = stepIndexFor(result.concept);
      state.screen = SCREEN.wizard;
      await restorePhoto();
      await saveNow();
      ctx.render();
    } catch (error) {
      toast(`Cv openen mislukt: ${error.message}`, TOAST_KIND.error);
    }
  };

  const resumeConcept = async (ctx) => {
    const { restorePhoto, render, state, SCREEN, stepIndexFor } = ctx;
    state.screen = SCREEN.wizard;
    state.stepIndex = stepIndexFor(state.concept);
    await restorePhoto();
    render();
  };

  const startNew = async (ctx) => {
    const { api, revokePhoto, startFresh, toast, TOAST_KIND } = ctx;
    try {
      await api("clearConcept");
    } catch (error) {
      toast(`Wissen mislukt: ${error.message}`, TOAST_KIND.error);
      return;
    }
    revokePhoto();
    startFresh();
  };

  const conceptSummary = (ctx) => {
    const { QID, state } = ctx;
    const concept = state.concept;
    const updated = concept?.meta?.updatedAt
      ? new Date(concept.meta.updatedAt).toLocaleString("nl-NL")
      : "onbekend";
    const name = concept?.answers?.[QID.name] ?? "";
    return name
      ? `Laatst opgeslagen op ${updated} voor ${name}.`
      : `Laatst opgeslagen op ${updated}.`;
  };

  const openCard = (ctx) => {
    const { actions, button, card, cardHead, h } = ctx;
    const input = h("input", {
      type: "file",
      accept: MIME_PDF,
      class: "visually-hidden",
      tabindex: "-1",
      "aria-hidden": "true",
    });
    input.addEventListener("change", () => void openPdf(ctx, input));
    return card(
      cardHead(
        "Aan de slag",
        "Begin opnieuw of open een cv die je eerder als pdf hebt opgeslagen.",
      ),
      actions(
        button({
          class: "filled-button",
          text: "Nieuwe cv maken",
          onclick: () => void startNew(ctx),
        }),
        button({
          class: "text-button",
          text: "Bestaande cv openen",
          onclick: () => {
            input.value = "";
            input.click();
          },
        }),
      ),
      input,
    );
  };

  const conceptCard = (ctx) => {
    const { actions, button, card, cardHead } = ctx;
    return card(
      cardHead("Concept hervatten?", conceptSummary(ctx)),
      actions(
        button({
          class: "filled-button",
          text: "Verder gaan",
          onclick: () => void resumeConcept(ctx),
        }),
        button({
          class: "text-button",
          text: "Wissen en opnieuw beginnen",
          onclick: () => void startNew(ctx),
        }),
      ),
    );
  };

  const renderStart = (ctx) => {
    const { focusTitle, hasContent, narrowPage, showScreen, state } = ctx;
    const hasStoredConcept = hasContent(state.concept?.answers);
    showScreen(
      narrowPage(
        "CV-Maker",
        "Maak een nieuw cv of werk verder aan een bestaand cv.",
        openCard(ctx),
        hasStoredConcept ? conceptCard(ctx) : null,
      ),
    );
    focusTitle();
  };

  screens.renderStart = renderStart;
})();
