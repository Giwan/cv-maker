export const PAGE = {
  wizard: "/",
  beheer: "/beheer",
} as const;

export const MENU_ID = {
  quit: "quit",
  beheer: "beheer",
  wizard: "wizard",
} as const;

export const PREACT_PAGES = [PAGE.wizard, PAGE.beheer] as const;
