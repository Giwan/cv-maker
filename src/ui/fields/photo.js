(() => {
  "use strict";

  const { PHOTO_MIME_TYPES, TOAST_KIND } = globalThis.cvConstants;

  globalThis.cvFieldBuilders ??= {};
  globalThis.cvFieldBuilders.photo = (ctx) => {
    const {
      api,
      button,
      cardTitleId,
      fieldId,
      getPhotoUrl,
      h,
      ICONS,
      photoUrlFor,
      render,
      revokePhoto,
      scheduleSave,
      setPhotoUrl,
      svg,
      toast,
    } = ctx;

    const refocusTrigger = (triggerId) =>
      document.getElementById(triggerId)?.focus();

    return (question, value, set, scope = "") => {
      const remove = async (current) => {
        const name = typeof current === "object" ? current.file : current;
        set(null);
        if (name) {
          await api("deletePhoto", name).catch(() => {});
        }
        revokePhoto();
        scheduleSave();
        render();
        refocusTrigger(triggerId);
      };

      const wrapper = h("div", {
        class: "photo",
        role: "group",
        "aria-labelledby": cardTitleId(scope, question.qid),
      });
      const current = value && typeof value === "object" ? value.file : value;
      const preview = h("div", { class: "photo-preview" });
      if (getPhotoUrl()) {
        preview.append(h("img", { src: getPhotoUrl(), alt: "Gekozen foto" }));
      } else {
        preview.append(svg(ICONS.photo, 28));
      }

      const id = fieldId("foto", scope, question.qid);
      const triggerId = `${id}-kiezen`;
      const input = h("input", {
        id,
        type: "file",
        accept: (question.accept ?? PHOTO_MIME_TYPES).join(","),
        class: "visually-hidden",
        tabindex: "-1",
        "aria-hidden": "true",
      });
      input.addEventListener("change", async () => {
        const file = input.files?.[0];
        if (!file) return;
        try {
          const bytes = new Uint8Array(await file.arrayBuffer());
          const previous = typeof current === "object" && current
            ? current.file
            : current;
          const saved = await api("savePhoto", { bytes, mime: file.type });
          revokePhoto();
          setPhotoUrl(await photoUrlFor(saved.file, saved.mime));
          set({ file: saved.file, mime: saved.mime });
          scheduleSave();
          render();
          refocusTrigger(triggerId);
          if (previous && previous !== saved.file) {
            await api("deletePhoto", previous).catch(() => {});
          }
        } catch (error) {
          toast(`Foto opslaan mislukt: ${error.message}`, TOAST_KIND.error);
        }
      });

      const actions = h("div", { class: "photo-actions" });
      actions.append(
        button(
          {
            id: triggerId,
            class: "filled-button",
            onclick: () => input.click(),
          },
          svg(ICONS.photo, 18),
          "Foto kiezen",
        ),
      );
      if (current) {
        actions.append(
          button(
            {
              class: "text-button",
              onclick: () => void remove(current),
            },
            svg(ICONS.close, 18),
            "Verwijderen",
          ),
        );
      }

      wrapper.append(preview, actions, input);
      return wrapper;
    };
  };
})();
