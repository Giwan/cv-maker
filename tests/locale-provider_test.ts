import { h } from "preact";
import { assertEquals } from "./assert.ts";
import { createPreactDocument, renderInto } from "./preact-harness.ts";
import { UiLocaleProvider } from "../src/ui-preact/locale-provider.tsx";
import { useStrings } from "../src/ui-preact/locale-context.ts";

function CancelProbe() {
  return h("span", null, useStrings().common.cancel);
}

Deno.test("locale provider starts from the launch locale before effects run", () => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, "location");
  Object.defineProperty(globalThis, "location", {
    value: { search: "?lang=en-GB" },
    configurable: true,
  });
  try {
    const doc = createPreactDocument();
    const root = renderInto(
      doc,
      h(UiLocaleProvider as never, {}, h(CancelProbe as never, {})) as never,
    );
    assertEquals(root.textContent, "Cancel");
  } finally {
    if (descriptor) Object.defineProperty(globalThis, "location", descriptor);
    else delete (globalThis as { location?: unknown }).location;
  }
});
