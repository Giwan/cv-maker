import type { Element } from "deno-dom";
import { createRef, h } from "preact";
import { assertEquals } from "./assert.ts";
import {
  createPreactDocument,
  flushEffects,
  renderInto,
} from "./preact-harness.ts";
import { PREVIEW_RAIL_WIDTH_STORAGE_KEY } from "../src/constants/preview.ts";
import { UI_NL_NL } from "../src/locales/ui-nl-NL.ts";
import type { ObjectUrls, PdfRenderPort } from "../src/types/application.ts";
import type { PreviewServices } from "../src/types/ui/preview.ts";
import { LivePreviewRail } from "../src/ui-preact/live-preview-rail.tsx";

function must(element: Element | null, what: string): Element {
  if (!element) throw new Error(`${what} ontbreekt in de testfixture`);
  return element;
}

function styleOf(element: Element): Record<string, string> {
  return (element as unknown as { style: Record<string, string> }).style;
}

function fakeObjectUrls(): ObjectUrls {
  let counter = 0;
  return {
    create: (bytes, mime) => {
      counter += 1;
      return `blob:fake-${counter}-${mime}-${bytes.byteLength}`;
    },
    revoke: () => {},
  };
}

function fakePreviewServices(): PreviewServices {
  const port: PdfRenderPort = {
    render: () =>
      Promise.resolve({
        bytes: new Uint8Array([37, 80, 68, 70]),
        pageCount: 1,
      }),
  };
  return { port, urls: fakeObjectUrls() };
}

function keydownEvent(key: string): Event {
  const event = new Event("keydown", { bubbles: true }) as Event & {
    key: string;
  };
  event.key = key;
  return event;
}

function pointerEvent(type: string, clientX: number): Event {
  const event = new Event(type, { bubbles: true }) as Event & {
    clientX: number;
    pointerId: number;
  };
  event.clientX = clientX;
  event.pointerId = 1;
  return event;
}

function railHarness(
  { open = true, wide = true, storedWidth }: {
    open?: boolean;
    wide?: boolean;
    storedWidth?: string;
  } = {},
) {
  const doc = createPreactDocument();
  globalThis.localStorage.clear();
  if (storedWidth !== undefined) {
    globalThis.localStorage.setItem(
      PREVIEW_RAIL_WIDTH_STORAGE_KEY,
      storedWidth,
    );
  }
  const root = renderInto(
    doc,
    h(LivePreviewRail as never, {
      concept: null,
      preview: fakePreviewServices(),
      open,
      wide,
      panelRef: createRef<HTMLElement>(),
      closeRef: createRef<HTMLButtonElement>(),
      onRequestClose: () => {},
    }) as never,
  );
  return { doc, root };
}

function separatorOf(root: Element): Element {
  return must(root.querySelector(".preview-rail__resize"), "scheiding");
}

Deno.test("preview rail resize: an open wide rail shows a splitter separator", async () => {
  const { doc, root } = railHarness();
  await flushEffects();

  const separator = separatorOf(root);
  assertEquals(separator.getAttribute("role"), "separator");
  assertEquals(separator.getAttribute("aria-orientation"), "vertical");
  assertEquals(separator.getAttribute("aria-valuemin"), "300");
  assertEquals(separator.getAttribute("aria-valuemax"), "660");
  assertEquals(separator.getAttribute("aria-valuenow"), "440");
  assertEquals(separator.getAttribute("tabindex"), "0");
  assertEquals(
    separator.getAttribute("aria-label"),
    UI_NL_NL.preview.railResizeLabel,
  );

  const rail = must(root.querySelector(".preview-rail"), "voorbeeldrail");
  assertEquals(styleOf(rail)["--preview-rail-width"], "440px");
  assertEquals(
    styleOf(must(doc.documentElement, "document root"))["--preview-rail-width"],
    "440px",
  );
});

Deno.test("preview rail resize: the separator stays hidden for a closed or narrow rail", async () => {
  const closed = railHarness({ open: false });
  await flushEffects();
  assertEquals(closed.root.querySelector(".preview-rail__resize"), null);

  const narrow = railHarness({ wide: false });
  await flushEffects();
  assertEquals(narrow.root.querySelector(".preview-rail__resize"), null);
});

Deno.test("preview rail resize: a stored width restores on open", async () => {
  const { root } = railHarness({ storedWidth: "500" });
  await flushEffects();

  const separator = separatorOf(root);
  assertEquals(separator.getAttribute("aria-valuenow"), "500");
  const rail = must(root.querySelector(".preview-rail"), "voorbeeldrail");
  assertEquals(styleOf(rail)["--preview-rail-width"], "500px");
});

Deno.test("preview rail resize: arrow keys nudge the width and persist it", async () => {
  const { doc, root } = railHarness();
  await flushEffects();
  const separator = separatorOf(root);

  separator.dispatchEvent(keydownEvent("ArrowLeft"));
  await flushEffects();

  assertEquals(separator.getAttribute("aria-valuenow"), "456");
  assertEquals(
    globalThis.localStorage.getItem(PREVIEW_RAIL_WIDTH_STORAGE_KEY),
    "456",
  );
  assertEquals(
    styleOf(must(doc.documentElement, "document root"))["--preview-rail-width"],
    "456px",
  );

  separator.dispatchEvent(keydownEvent("ArrowRight"));
  await flushEffects();

  assertEquals(separator.getAttribute("aria-valuenow"), "440");
  assertEquals(
    styleOf(must(doc.documentElement, "document root"))["--preview-rail-width"],
    "440px",
  );
});

Deno.test("preview rail resize: dragging the separator resizes the rail", async () => {
  const { doc, root } = railHarness();
  await flushEffects();
  const separator = separatorOf(root);

  separator.dispatchEvent(pointerEvent("pointerdown", 600));
  doc.dispatchEvent(pointerEvent("pointermove", 500));
  await flushEffects();

  assertEquals(separator.getAttribute("aria-valuenow"), "540");
  assertEquals(
    globalThis.localStorage.getItem(PREVIEW_RAIL_WIDTH_STORAGE_KEY),
    "540",
  );

  doc.dispatchEvent(pointerEvent("pointerup", 500));
  doc.dispatchEvent(pointerEvent("pointermove", 300));
  await flushEffects();

  assertEquals(separator.getAttribute("aria-valuenow"), "540");
});

Deno.test("preview rail resize: unmount during drag removes document listeners", async () => {
  const { doc, root } = railHarness();
  await flushEffects();
  separatorOf(root).dispatchEvent(pointerEvent("pointerdown", 600));

  renderInto(doc, null);
  await flushEffects();
  doc.dispatchEvent(pointerEvent("pointermove", 500));
  await flushEffects();

  assertEquals(
    globalThis.localStorage.getItem(PREVIEW_RAIL_WIDTH_STORAGE_KEY),
    null,
  );
});

Deno.test("preview rail resize: unmount releases the shared workspace width", async () => {
  const { doc, root } = railHarness();
  await flushEffects();
  assertEquals(
    styleOf(must(doc.documentElement, "document root"))["--preview-rail-width"],
    "440px",
  );

  renderInto(doc, null);
  await flushEffects();

  assertEquals(
    styleOf(must(doc.documentElement, "document root"))["--preview-rail-width"],
    undefined,
  );
  assertEquals(root.querySelector(".preview-rail"), null);
});
