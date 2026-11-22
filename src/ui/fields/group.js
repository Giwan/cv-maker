(() => {
  "use strict";

  globalThis.cvFieldBuilders ??= {};
  globalThis.cvFieldBuilders.group = (ctx) => {
    const {
      button,
      cardShell,
      h,
      ICONS,
      isEmpty,
      focusTitle,
      render,
      renderInput,
      scheduleSave,
      svg,
    } = ctx;

    const groupRoot = (scope, qid) =>
      document.querySelector(`[data-qid="${scope}${qid}"] > .group`);

    const instances = (scope, qid) =>
      groupRoot(scope, qid)?.querySelectorAll(":scope > .group-instance") ??
        [];

    const firstField = (block) =>
      block.querySelector("input, select, textarea") ??
        block.querySelector("button");

    const focus = (target) => {
      if (target) target.focus();
      else focusTitle();
    };

    const focusNewInstance = (scope, qid) => {
      const blocks = instances(scope, qid);
      focus(blocks[blocks.length - 1] && firstField(blocks[blocks.length - 1]));
    };

    const focusGroupControl = (scope, qid) => {
      const add = groupRoot(scope, qid)
        ?.querySelector(":scope > .group-add");
      const blocks = instances(scope, qid);
      const lastRemove = blocks[blocks.length - 1]
        ?.querySelector(".group-instance-head button");
      focus(add ?? lastRemove);
    };

    return (question, value, set, scope = "") => {
      const entries = Array.isArray(value) ? value : [];
      const wrapper = h("div", { class: "group" });

      const write = (index, child, childValue) => {
        const list = Array.isArray(value) ? value : [];
        list[index] = list[index] ?? {};
        if (isEmpty(childValue)) delete list[index][child.qid];
        else list[index][child.qid] = childValue;
        const filled = list.filter((entry) =>
          Object.keys(entry ?? {}).length > 0
        );
        set(filled.length > 0 ? list : null);
        scheduleSave();
      };

      entries.forEach((entry, index) => {
        const childScope = `${scope}${question.qid}-${index}-`;
        const block = h("div", {
          class: "group-instance",
          style: `--group-columns: ${question.columns ?? 2}`,
        });
        block.append(
          h(
            "div",
            { class: "group-instance-head" },
            h("h3", {
              class: "group-instance-title",
              text: `${question.label} ${index + 1}`,
            }),
            button(
              {
                class: "text-button",
                "aria-label": `${question.label} ${index + 1} verwijderen`,
                onclick: () => {
                  const list = Array.isArray(value) ? [...value] : [];
                  list.splice(index, 1);
                  set(list.length > 0 ? list : null);
                  scheduleSave();
                  render();
                  focusGroupControl(scope, question.qid);
                },
              },
              svg(ICONS.trash, 18),
              "Verwijderen",
            ),
          ),
        );

        for (const child of question.questions ?? []) {
          const body = renderInput(
            child,
            entry?.[child.qid],
            (next) => write(index, child, next),
            childScope,
          );
          block.append(
            cardShell(child, body, {
              value: () => entry?.[child.qid],
              scope: childScope,
            }),
          );
        }
        wrapper.append(block);
      });

      const max = question.max ?? 10;
      if (entries.length < max) {
        wrapper.append(
          button(
            {
              class: "text-button group-add",
              onclick: () => {
                const list = Array.isArray(value) ? [...value] : [];
                list.push({});
                set(list);
                scheduleSave();
                render();
                focusNewInstance(scope, question.qid);
              },
            },
            svg(ICONS.add, 18),
            question.addLabel ?? "Toevoegen",
          ),
        );
      }
      return wrapper;
    };
  };
})();
