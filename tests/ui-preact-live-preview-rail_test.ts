import { h, render } from "preact";
import { assertEquals } from "./assert.ts";
import {
  createPreactDocument,
  flushEffects,
  focusedInHarness,
  renderInto,
  rootOf,
} from "./preact-harness.ts";
import type { PreviewServices } from "../src/types/ui/preview.ts";
import { LivePreviewRail } from "../src/ui-preact/live-preview-rail.tsx";

function previewHarness() {
  return {
    port: {
      render: () =>
        Promise.resolve({
          bytes: new Uint8Array([37, 80, 68, 70]),
          pageCount: 1,
        }),
    },
    urls: {
      create: () => "blob:test",
      revoke: () => {},
    },
  };
}

async function renderRail(
  doc: ReturnType<typeof createPreactDocument>,
  open: boolean,
  wide: boolean,
): Promise<void> {
  renderInto(
    doc,
    h(LivePreviewRail as never, {
      concept: null,
      preview: previewHarness() as PreviewServices,
      open,
      wide,
      onRequestClose: () => {},
    }) as never,
  );
  await flushEffects();
}

Deno.test("live preview rail: opening the narrow overlay moves focus to its close button", async () => {
  const doc = createPreactDocument();
  await renderRail(doc, false, false);
  const closeButton = doc.querySelector(".preview-rail__close");
  assertEquals(focusedInHarness() === closeButton, false);

  await renderRail(doc, true, false);

  assertEquals(focusedInHarness() === closeButton, true);
  render(null as never, rootOf(doc) as never);
});

Deno.test("live preview rail: opening the wide column never moves focus into the rail", async () => {
  const doc = createPreactDocument();
  await renderRail(doc, false, true);
  const closeButton = doc.querySelector(".preview-rail__close");

  await renderRail(doc, true, true);

  assertEquals(focusedInHarness() === closeButton, false);
  render(null as never, rootOf(doc) as never);
});

Deno.test("live preview rail: mounting an already open overlay does not steal focus", async () => {
  const doc = createPreactDocument();
  await renderRail(doc, true, false);
  const closeButton = doc.querySelector(".preview-rail__close");

  assertEquals(focusedInHarness() === closeButton, false);
  render(null as never, rootOf(doc) as never);
});
