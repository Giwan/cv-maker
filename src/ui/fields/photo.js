(() => {
  "use strict";

  const { PHOTO_MIME_TYPES, TOAST_KIND } = globalThis.cvConstants;

  globalThis.cvFieldBuilders ??= {};
  globalThis.cvFieldBuilders.photo = (ctx) => {
    const {
      api,
      button,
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

    const remove = async (current) => {
      const name = typeof current === "object" ? current.file : current;
      set(null);
      if (name) {
        await api("deletePhoto", name).catch(() => {});
      }
      revokePhoto();
      scheduleSave();
      render();
    };

    return (question, value, set, scope = "") => {
      const wrapper = h("div", { class: "photo" });
      const current = value && typeof value === "object" ? value.file : value;
      const preview = h("div", { class: "photo-preview" });
      if (getPhotoUrl()) {
        preview.append(h("img", { src: getPhotoUrl(), alt: "Gekozen foto" }));
      } else {
        preview.append(svg(ICONS.photo, 28));
      }

      const id = fieldId("foto", scope, question.qid);
      const input = h("input", {
        id,
        type: "file",
        accept: (question.accept ?? PHOTO_MIME_TYPES).join(","),
        class: "visually-hidden",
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
          if (previous && previous !== saved.file) {
            await api("deletePhoto", previous).catch(() => {});
          }
        } catch (error) {
          toast(`Foto opslaan mislukt: ${error.message}`, TOAST_KIND.error);
        }
      });

      const actions = h("div", { class: "photo-actions" });
      actions.append(
        h(
          "label",
          { class: "filled-button", for: id },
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
