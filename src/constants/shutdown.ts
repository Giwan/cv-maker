export const CV_SHUTDOWN_GLOBAL = "cvShutdown";
export const CV_SHUTDOWN_SCRIPT =
  `typeof window.${CV_SHUTDOWN_GLOBAL} === "function" ? window.${CV_SHUTDOWN_GLOBAL}() !== false : false`;
