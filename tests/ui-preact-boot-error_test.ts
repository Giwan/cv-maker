import { h } from "preact";
import { assertEquals } from "./assert.ts";
import {
  createPreactDocument,
  flushEffects,
  renderInto,
} from "./preact-harness.ts";
import { APP_NAME } from "../src/constants/app.ts";
import { BOOT_COPY } from "../src/constants/finish.ts";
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
  assertEquals(document.title, `${BOOT_COPY.title} — ${APP_NAME}`);
});
