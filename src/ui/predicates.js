(() => {
  "use strict";

  const { DIALOG_KEY } = globalThis.cvConstants;

  const isAbsent = (value) => value === undefined || value === null;

  const isNode = (value) => value instanceof Node;

  const hasHref = (props) => props.href !== undefined;

  const isEventProp = (key) => key.startsWith("on");

  const isEscapeKey = (event) => event.key === DIALOG_KEY.escape;

  const isTabKey = (event) => event.key === DIALOG_KEY.tab;

  globalThis.cvPredicates = {
    isAbsent,
    isNode,
    hasHref,
    isEventProp,
    isEscapeKey,
    isTabKey,
  };
})();
