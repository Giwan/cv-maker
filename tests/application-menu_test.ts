import { assertEquals } from "./assert.ts";
import { MENU_ID } from "../src/constants/menu.ts";
import { UI_EN_GB } from "../src/locales/ui-en-GB.ts";
import { applicationMenu } from "../src/runtime/desktop/application-menu.ts";

Deno.test("applicationMenu renders the supplied native menu labels", () => {
  const menu = applicationMenu(UI_EN_GB.menu);
  const questions = menu[1].submenu;

  assertEquals(menu[0].submenu?.items[0].item?.label, UI_EN_GB.menu.quit);
  assertEquals(menu[0].submenu?.items[0].item?.id, MENU_ID.quit);
  assertEquals(questions?.label, UI_EN_GB.menu.questions);
  assertEquals(
    questions?.items.map((item) => item.item?.label),
    [UI_EN_GB.menu.manageQuestions, UI_EN_GB.menu.backToWizard],
  );
});
