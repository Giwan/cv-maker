(() => {
  "use strict";

  globalThis.cvFieldBuilders ??= {};
  globalThis.cvFieldBuilders.picklist = (ctx) => {
    const {
      h,
      svg,
      ICONS,
      allowsCustom,
      fieldId,
      cardTitleId,
      hasContent,
      slug,
      scheduleSave,
      render,
      button,
    } = ctx;

    return (question, value, set, scope = "") => {
      const selected = Array.isArray(value) ? [...value] : [];
      const wrapper = h("div", {
        class: "picklist",
        role: "group",
        "aria-labelledby": cardTitleId(scope, question.qid),
      });
      const list = h("div", { class: "choices" });

      const options = [...(question.options ?? [])];
      for (const item of selected) {
        if (!options.includes(item)) options.push(item);
      }

      const sync = () => {
        set(hasContent(selected) ? [...selected] : null);
        scheduleSave();
        wrapper.dispatchEvent(new Event("change", { bubbles: true }));
      };

      for (const option of options) {
        const id = fieldId("pick", scope, `${question.qid}-${option}`);
        const input = h("input", { type: "checkbox", id, value: option });
        input.checked = selected.includes(option);
        input.addEventListener("change", () => {
          const index = selected.indexOf(option);
          if (input.checked && index === -1) selected.push(option);
          if (!input.checked && index !== -1) selected.splice(index, 1);
          sync();
        });
        list.append(
          h(
            "label",
            { class: "choice", for: id },
            input,
            h("span", { text: option }),
          ),
        );
      }
      wrapper.append(list);

      if (allowsCustom(question)) {
        const id = `pick-custom-${scope}${slug(question.qid)}`;
        const custom = h("input", {
          id,
          type: "text",
          placeholder: "Eigen toevoegen",
          autocomplete: "off",
          "aria-label": "Eigen optie toevoegen",
        });
        const add = button(
          { class: "text-button", type: "submit" },
          svg(ICONS.add, 16),
          "Toevoegen",
        );
        const submit = (event) => {
          event.preventDefault();
          const name = custom.value.trim();
          if (!name) return;
          if (!selected.includes(name)) selected.push(name);
          const focusId = fieldId(
            "pick",
            scope,
            `${question.qid}-${name}`,
          );
          custom.value = "";
          sync();
          render();
          document.getElementById(focusId)?.focus();
        };
        wrapper.append(
          h(
            "form",
            { class: "picklist-custom", onsubmit: submit },
            h("label", { class: "field", for: id }, custom),
            add,
          ),
        );
      }
      return wrapper;
    };
  };
})();
