import { assert, assertEquals } from "./assert.ts";
import { codedErrorDetail } from "../src/coded-error.ts";
import { UI_ERROR } from "../src/constants/errors.ts";
import { uiLocaleFromBindingInput } from "../src/runtime/desktop/ui-locale-binding.ts";

Deno.test("UI locale binding: a valid locale passes through", () => {
  assertEquals(uiLocaleFromBindingInput({ locale: "en-GB" }), "en-GB");
});

Deno.test("UI locale binding: an invalid locale is a coded error", () => {
  let code: string | null = null;
  try {
    uiLocaleFromBindingInput({ locale: "fr-FR" });
  } catch (cause) {
    code = codedErrorDetail(cause)?.code ?? null;
  }
  assert(code !== null, "expected a coded error");
  assertEquals(code, UI_ERROR.invalidUiLocale);
});
