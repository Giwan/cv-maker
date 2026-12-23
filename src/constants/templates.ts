export const TEMPLATE_ID = {
  classic: "classic",
  classicRight: "classic-right",
  teal: "teal",
  tealRight: "teal-right",
  burgundy: "burgundy",
  burgundyRight: "burgundy-right",
  forest: "forest",
  forestRight: "forest-right",
  minimal: "minimal",
} as const;

export const TEMPLATE_IDS = Object.values(TEMPLATE_ID);

export const DEFAULT_TEMPLATE_ID = TEMPLATE_ID.classic;

export const SIDEBAR_SIDE = { left: "left", right: "right" } as const;
