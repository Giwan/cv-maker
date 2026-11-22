(() => {
  "use strict";

  const { TOAST_KIND } = globalThis.cvConstants;

  const ICONS = {
    check:
      "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm-1.2 13.6-4-4 1.4-1.4 2.6 2.6 5.6-5.6 1.4 1.4-7 7Z",
    close:
      "M18.3 5.7 12 12l6.3 6.3-1.4 1.4L10.6 13.4 4.3 19.7 2.9 18.3l6.3-6.3L2.9 5.7l1.4-1.4 6.3 6.3 6.3-6.3 1.4 1.4Z",
    photo:
      "M9 3 7.2 5H4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-3.2L15 3H9Zm3 4a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z",
    add: "M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6V5Z",
    trash:
      "M9 3h6l1 2h4v2H4V5h4l1-2ZM5 8h14l-1 12a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 8Z",
    warning: "M12 2 1 21h22L12 2Zm-1 7h2v6h-2V9Zm0 8h2v2h-2v-2Z",
    download:
      "M12 3v10.2l3.6-3.6L17 11l-5 5-5-5 1.4-1.4L12 13.2V3h0ZM4 19h16v2H4v-2Z",
    upload:
      "M12 21V10.8l-3.6 3.6L7 13l5-5 5 5-1.4 1.4L12 10.8V21h0ZM4 3h16v2H4V3Z",
    save:
      "M5 3h11l3 3v15H5V3Zm2 2v4h8V5H7Zm5 7a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Z",
  };

  const svg = (path, size = 20) => {
    const element = document.createElementNS(
      "http://www.w3.org/2000/svg",
      "svg",
    );
    element.setAttribute("viewBox", "0 0 24 24");
    element.setAttribute("width", String(size));
    element.setAttribute("height", String(size));
    element.setAttribute("aria-hidden", "true");
    element.setAttribute("focusable", "false");
    const shape = document.createElementNS(
      "http://www.w3.org/2000/svg",
      "path",
    );
    shape.setAttribute("d", path);
    shape.setAttribute("fill", "currentColor");
    element.append(shape);
    return element;
  };

  const PROP = { class: "class", text: "text", dataset: "dataset" };

  const LINK_TAGS = new Set(["a"]);
  const INPUT_TAGS = new Set(["input"]);
  const TAB_RESTRICTED_TAGS = new Set(["button", "summary"]);
  const TAB_RESTRICTED_INPUT_TYPES = new Set(["checkbox", "radio"]);

  const needsTabindex = (tag, props) => {
    if (props.tabindex !== undefined && props.tabindex !== null) return false;
    if (LINK_TAGS.has(tag)) return props.href !== undefined;
    if (INPUT_TAGS.has(tag)) return TAB_RESTRICTED_INPUT_TYPES.has(props.type);
    return TAB_RESTRICTED_TAGS.has(tag);
  };

  const h = (tag, props = {}, ...children) => {
    const element = document.createElement(tag);
    if (needsTabindex(tag, props)) element.setAttribute("tabindex", "0");
    for (const [key, value] of Object.entries(props || {})) {
      if (value === undefined || value === null || value === false) continue;
      if (key === PROP.class) element.className = value;
      else if (key === PROP.text) element.textContent = value;
      else if (key === PROP.dataset) Object.assign(element.dataset, value);
      else if (key.startsWith("on") && typeof value === "function") {
        element.addEventListener(key.slice(2).toLowerCase(), value);
      } else if (value === true) element.setAttribute(key, "");
      else element.setAttribute(key, String(value));
    }
    for (const child of children.flat(Infinity)) {
      if (child === null || child === undefined || child === false) continue;
      element.append(
        child instanceof Node ? child : document.createTextNode(String(child)),
      );
    }
    return element;
  };

  const TOAST_DURATION_MS = 4800;
  let toastTimer = 0;
  const toast = (message, kind = TOAST_KIND.info) => {
    const element = document.getElementById("toast");
    if (!element) return;
    const isError = kind === TOAST_KIND.error;
    element.setAttribute("role", isError ? "alert" : "status");
    element.setAttribute("aria-live", isError ? "assertive" : "polite");
    element.textContent = message;
    element.className = `toast toast--${kind} toast--visible`;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      element.className = "toast";
    }, TOAST_DURATION_MS);
  };

  const focusTitle = () =>
    document.querySelector(".screen-title")?.focus({ preventScroll: true });

  const button = (props = {}, ...children) =>
    h("button", { type: "button", ...props }, ...children);

  const iconButton = (props, icon, label, size = 16) =>
    button(props, svg(icon, size), label);

  globalThis.cvDom = { ICONS, svg, h, toast, button, iconButton, focusTitle };
})();
