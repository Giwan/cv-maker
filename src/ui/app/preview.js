(() => {
  "use strict";

  const screens = globalThis.cvAppScreens ??= {};

  const renderPdfError = (ctx, message) => {
    const {
      h,
      button,
      screenHeader,
      actions,
      showScreen,
      focusTitle,
      state,
      PREVIEW_TITLE,
    } = ctx;
    const content = h(
      "div",
      { class: "content" },
      screenHeader(PREVIEW_TITLE),
      h(
        "div",
        { class: "card card--error", role: "alert" },
        h("p", { text: `PDF maken mislukt: ${message}` }),
      ),
      actions(
        button({
          class: "text-button",
          text: "Terug",
          onclick: () => screens.goToStep(ctx, state.stepIndex - 1),
        }),
      ),
    );
    showScreen(h("div", { class: "shell" }, screens.stepRail(ctx), content));
    focusTitle();
  };

  const pageNotice = (ctx, pageCount) => {
    const { h, ICONS, svg } = ctx;
    return pageCount > 1
      ? h(
        "div",
        { class: "notice", role: "status" },
        svg(ICONS.warning, 20),
        h("p", {
          text:
            `Je cv is ${pageCount} pagina's lang. Dat mag, maar één pagina is ideaal.`,
        }),
      )
      : h(
        "div",
        { class: "notice notice--ok", role: "status" },
        svg(ICONS.check, 20),
        h("p", { text: "Je cv past op één pagina." }),
      );
  };

  const renderPreview = async (ctx) => {
    const {
      actions,
      api,
      button,
      h,
      MIME_PDF,
      PREVIEW_SUBTITLE,
      PREVIEW_TITLE,
      screenHeader,
      showScreen,
      focusTitle,
      state,
    } = ctx;

    showScreen(
      screenHeader(PREVIEW_TITLE, PREVIEW_SUBTITLE),
      h("p", {
        class: "loading",
        role: "status",
        text: "PDF wordt gemaakt…",
      }),
    );
    focusTitle();

    let result;
    try {
      result = await api("renderPdf", state.concept);
    } catch (error) {
      renderPdfError(ctx, error.message);
      return;
    }

    if (state.previewUrl) URL.revokeObjectURL(state.previewUrl);
    const blob = new Blob([result.bytes], { type: MIME_PDF });
    state.previewUrl = URL.createObjectURL(blob);
    state.previewPages = result.pageCount;

    const frame = h("iframe", {
      class: "preview-frame",
      src: state.previewUrl,
      title: "Voorbeeld van je cv",
    });

    const content = h(
      "div",
      { class: "content" },
      screenHeader(PREVIEW_TITLE, PREVIEW_SUBTITLE),
      pageNotice(ctx, Number(result.pageCount) || 1),
      frame,
      actions(
        button({
          class: "text-button",
          text: "Inhoud aanpassen",
          onclick: () => screens.goToStep(ctx, state.stepIndex - 1),
        }),
        button({
          class: "text-button",
          text: "Opslaan als PDF",
          onclick: () => void exportPdf(ctx, false),
        }),
        button({
          class: "filled-button",
          text: "Afronden en gegevens wissen",
          onclick: () => void finishWithConfirmation(ctx),
        }),
      ),
    );
    showScreen(h("div", { class: "shell" }, screens.stepRail(ctx), content));
    focusTitle();
  };

  const exportPdf = async (ctx, finish) => {
    const { api, revokePhoto, saveNow, state, SCREEN, toast, TOAST_KIND } = ctx;
    try {
      await saveNow();
      const result = finish
        ? await api("finishSession", state.concept)
        : await api("exportSession", state.concept);
      if (finish) {
        revokePhoto();
        state.concept = null;
        state.screen = SCREEN.done;
        state.savedPath = result.path;
        ctx.render();
      } else {
        toast(`Opgeslagen: ${result.path}`, TOAST_KIND.ok);
      }
    } catch (error) {
      toast(`Opslaan mislukt: ${error.message}`, TOAST_KIND.error);
    }
  };

  const finishWithConfirmation = async (ctx) => {
    const { confirmDialog } = ctx;
    const confirmed = await confirmDialog({
      title: "Gegevens wissen?",
      message:
        "Bij afronden worden je gegevens van deze computer verwijderd. Alleen de opgeslagen PDF blijft over. Die kun je later opnieuw openen in de app om verder te bewerken.",
      confirmText: "Ja, afronden",
      cancelText: "Annuleren",
    });
    if (confirmed) await exportPdf(ctx, true);
  };

  Object.assign(screens, {
    renderPdfError,
    pageNotice,
    renderPreview,
    exportPdf,
    finishWithConfirmation,
  });
})();
