import { h } from "preact";
import { assertEquals } from "./assert.ts";
import {
  createPreactDocument,
  flushEffects,
  renderInto,
} from "./preact-harness.ts";
import { UI_NL_NL } from "../src/locales/ui-nl-NL.ts";
import { APP_NAME } from "../src/constants/app.ts";
import { BootErrorScreen } from "../src/ui-preact/boot-error-screen.tsx";

Deno.test("boot error screen: the document title names the screen and the app", async () => {
  const doc = createPreactDocument();
  renderInto(
    doc,
    h(BootErrorScreen as never, {
      message: "mislukt",
      onRetry: () => {},
    }) as never,
  );
  await flushEffects();
  assertEquals(document.title, `${UI_NL_NL.boot.title} — ${APP_NAME}`);
});
