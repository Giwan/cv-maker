(() => {
  "use strict";

  const YEAR_LENGTH = 4;
  const YEAR_PATTERN = new RegExp(`^\\d{${YEAR_LENGTH}}$`);
  const EARLIEST_YEAR = 1950;
  const YEARS_AHEAD = 6;

  globalThis.cvFieldBuilders ??= {};
  globalThis.cvFieldBuilders.year = (ctx) => {
    const { h, fieldId, cardTitleId, hasContent, scheduleSave } = ctx;

    return (question, value, set, scope = "") => {
      const id = fieldId("veld", scope, question.qid);
      const min = question.min ?? EARLIEST_YEAR;
      const max = question.max ?? new Date().getFullYear() + YEARS_AHEAD;
      const input = h("input", {
        id,
        type: "text",
        inputmode: "numeric",
        pattern: "[0-9]{4}",
        maxlength: String(YEAR_LENGTH),
        placeholder: question.placeholder ?? "JJJJ",
        autocomplete: "off",
        "aria-labelledby": cardTitleId(scope, question.qid),
        "aria-describedby": `${id}-fout`,
      });
      input.value = value === undefined || value === null ? "" : String(value);
      const error = h("p", {
        id: `${id}-fout`,
        class: "field-error",
        role: "status",
        hidden: true,
        text: `Vul een jaartal tussen ${min} en ${max} in.`,
      });
      const validate = () => {
        const text = input.value.trim();
        const year = Number(text);
        const invalid = hasContent(text) &&
          (!YEAR_PATTERN.test(text) || year < min || year > max);
        error.hidden = !invalid;
        input.setAttribute("aria-invalid", invalid ? "true" : "false");
      };
      input.addEventListener("input", () => {
        const cleaned = input.value.replace(/[^0-9]/g, "").slice(
          0,
          YEAR_LENGTH,
        );
        if (cleaned !== input.value) input.value = cleaned;
        set(cleaned);
        validate();
        scheduleSave();
      });
      validate();
      return h("label", { class: "field", for: id }, input, error);
    };
  };
})();
