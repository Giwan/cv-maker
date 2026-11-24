(() => {
  "use strict";

  const { PRESENT } = globalThis.cvConstants;

  const isPresentMarker = (value) => value === PRESENT;

  globalThis.cvFieldBuilders ??= {};
  globalThis.cvFieldBuilders.period = (ctx) => {
    const { h, slug, cardTitleId, toDateInputValue, scheduleSave } = ctx;

    return (question, value, set, scope = "") => {
      const period = value && typeof value === "object" ? value : {};
      const base = `periode-${scope}${slug(question.qid)}`;
      const titleId = cardTitleId(scope, question.qid);
      const van = h("input", {
        id: `${base}-van`,
        type: "date",
        autocomplete: "off",
        "aria-labelledby": `${titleId} ${base}-van-label`,
      });
      van.value = toDateInputValue(period.van);
      const tot = h("input", {
        id: `${base}-tot`,
        type: "date",
        autocomplete: "off",
        "aria-labelledby": `${titleId} ${base}-tot-label`,
      });
      tot.value = toDateInputValue(
        period.tot && !isPresentMarker(period.tot) ? period.tot : "",
      );
      const heden = h("input", {
        id: `${base}-heden`,
        type: "checkbox",
        "aria-labelledby": `${titleId} ${base}-heden-label`,
      });
      heden.checked = isPresentMarker(period.tot);

      const update = () => {
        const next = {
          van: van.value.trim(),
          tot: heden.checked ? PRESENT : tot.value.trim(),
        };
        if (!next.van && !next.tot) set(null);
        else set(next);
        scheduleSave();
      };

      van.addEventListener("input", update);
      tot.addEventListener("input", update);
      heden.addEventListener("change", () => {
        tot.disabled = heden.checked;
        update();
      });
      tot.disabled = heden.checked;

      return h(
        "div",
        { class: "period", role: "group", "aria-labelledby": titleId },
        h(
          "label",
          { class: "field", for: `${base}-van` },
          h("span", {
            id: `${base}-van-label`,
            class: "field-label",
            text: "Van",
          }),
          van,
        ),
        h(
          "label",
          { class: "field", for: `${base}-tot` },
          h("span", {
            id: `${base}-tot-label`,
            class: "field-label",
            text: "Tot",
          }),
          tot,
        ),
        h(
          "label",
          { class: "choice period-heden", for: `${base}-heden` },
          heden,
          h("span", { id: `${base}-heden-label`, text: "Nog bezig (heden)" }),
        ),
      );
    };
  };
})();
