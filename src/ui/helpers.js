/**
 * Pure hulpjes voor de schermen. Geen DOM en geen status, zodat zowel de wizard
 * als de vraageditor ze kunnen gebruiken.
 */
(() => {
  "use strict";

  /** Waar als de waarde inhoud heeft: geen lege string, lijst of object. */
  const hasContent = (value) => {
    if (value === undefined || value === null) return false;
    if (typeof value === "string") return value.trim() !== "";
    if (Array.isArray(value)) return value.length > 0;
    if (typeof value === "object") return Object.keys(value).length > 0;
    return true;
  };

  const isEmpty = (value) => !hasContent(value);

  /** Maakt van vrije tekst een bruikbaar `id`- of `name`-stuk. */
  const slug = (value) => String(value).replace(/[^a-z0-9]/gi, "-");

  /**
   * Oude concepten bewaren `YYYY` of `YYYY-MM`; een `<input type="date">`
   * verwacht `YYYY-MM-DD`.
   */
  const toDateInputValue = (value) => {
    const raw = String(value ?? "").trim();
    if (/^\d{4}$/.test(raw)) return `${raw}-01-01`;
    if (/^\d{4}-\d{2}$/.test(raw)) return `${raw}-01`;
    return raw;
  };

  globalThis.cvHelpers = { hasContent, isEmpty, slug, toDateInputValue };
})();
