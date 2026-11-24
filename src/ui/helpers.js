(() => {
  "use strict";

  const hasContent = (value) => {
    if (value === undefined || value === null) return false;
    if (typeof value === "string") return value.trim() !== "";
    if (Array.isArray(value)) return value.length > 0;
    if (typeof value === "object") return Object.keys(value).length > 0;
    return true;
  };

  const isEmpty = (value) => !hasContent(value);

  const isPresent = (value) => value !== undefined && value !== null;

  const isPhotoObject = (value) => value !== null && typeof value === "object";

  const allowsCustom = (question) => question.allowCustom !== false;

  const slug = (value) => String(value).replace(/[^a-z0-9]/gi, "-");

  const YEAR_PATTERN = /^\d{4}$/;

  const toDateInputValue = (value) => {
    const raw = String(value ?? "").trim();
    if (/^\d{4}$/.test(raw)) return `${raw}-01-01`;
    if (/^\d{4}-\d{2}$/.test(raw)) return `${raw}-01`;
    return raw;
  };

  const emptyQuestion = (qid) => ({
    qid,
    type: "text",
    label: "",
    map: `custom.${qid}`,
  });

  globalThis.cvHelpers = {
    hasContent,
    isEmpty,
    isPresent,
    isPhotoObject,
    allowsCustom,
    slug,
    YEAR_PATTERN,
    toDateInputValue,
    emptyQuestion,
  };
})();
