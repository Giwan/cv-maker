import { APP_NAME } from "../../constants/app.ts";
import { MENU_ID } from "../../constants/menu.ts";
import type { MenuItem } from "../../types/desktop.ts";
import type { MenuStrings } from "../../types/locale.ts";

function menuItem(label: string, id: string, accelerator: string): MenuItem {
  return { item: { label, id, accelerator, enabled: true } };
}

function appMenu(labels: MenuStrings): MenuItem {
  return {
    submenu: {
      label: APP_NAME,
      items: [
        menuItem(labels.quit, MENU_ID.quit, "CmdOrCtrl+Q"),
      ],
    },
  };
}

function questionsMenu(labels: MenuStrings): MenuItem {
  return {
    submenu: {
      label: labels.questions,
      items: [
        menuItem(
          labels.manageQuestions,
          MENU_ID.beheer,
          "CmdOrCtrl+Shift+E",
        ),
        menuItem(labels.backToWizard, MENU_ID.wizard, "CmdOrCtrl+1"),
      ],
    },
  };
}

export function applicationMenu(labels: MenuStrings): MenuItem[] {
  return [appMenu(labels), questionsMenu(labels)];
}
