import { assertEquals } from "./assert.ts";
import {
  clampPreviewRailWidth,
  draggedPreviewRailWidth,
  keyboardPreviewRailWidth,
  previewRailWidth,
  previewRailWidthBounds,
  storedPreviewRailWidth,
} from "../src/ui-preact/preview-rail-size.ts";

const WIDE_VIEWPORT = 1280;

Deno.test("preview rail size: bounds keep the rail usable and leave room for the shell", () => {
  assertEquals(previewRailWidthBounds(WIDE_VIEWPORT), { min: 300, max: 660 });
  assertEquals(previewRailWidthBounds(1920), { min: 300, max: 720 });
});

Deno.test("preview rail size: without a preference the rail uses the default width", () => {
  assertEquals(
    previewRailWidth({ preferred: null, viewportWidth: WIDE_VIEWPORT }),
    380,
  );
});

Deno.test("preview rail size: a preference applies inside the bounds", () => {
  assertEquals(
    previewRailWidth({ preferred: 500, viewportWidth: WIDE_VIEWPORT }),
    500,
  );
  assertEquals(
    previewRailWidth({ preferred: 100, viewportWidth: WIDE_VIEWPORT }),
    300,
  );
  assertEquals(
    previewRailWidth({ preferred: 900, viewportWidth: WIDE_VIEWPORT }),
    660,
  );
});

Deno.test("preview rail size: clamping keeps a width inside the bounds", () => {
  assertEquals(clampPreviewRailWidth(200, WIDE_VIEWPORT), 300);
  assertEquals(clampPreviewRailWidth(800, WIDE_VIEWPORT), 660);
  assertEquals(clampPreviewRailWidth(420, WIDE_VIEWPORT), 420);
});

Deno.test("preview rail size: dragging left grows the rail and dragging right shrinks it", () => {
  const drag = { startClientX: 600, startWidth: 380 };

  assertEquals(
    draggedPreviewRailWidth(drag, 500, WIDE_VIEWPORT),
    480,
  );
  assertEquals(
    draggedPreviewRailWidth(drag, 660, WIDE_VIEWPORT),
    320,
  );
});

Deno.test("preview rail size: dragging clamps at the bounds", () => {
  const drag = { startClientX: 600, startWidth: 380 };

  assertEquals(
    draggedPreviewRailWidth(drag, 100, WIDE_VIEWPORT),
    660,
  );
  assertEquals(
    draggedPreviewRailWidth(drag, 900, WIDE_VIEWPORT),
    300,
  );
});

Deno.test("preview rail size: arrow keys nudge the width and ignore other keys", () => {
  assertEquals(
    keyboardPreviewRailWidth(380, "ArrowLeft", WIDE_VIEWPORT),
    396,
  );
  assertEquals(
    keyboardPreviewRailWidth(380, "ArrowRight", WIDE_VIEWPORT),
    364,
  );
  assertEquals(keyboardPreviewRailWidth(380, "Enter", WIDE_VIEWPORT), null);
});

Deno.test("preview rail size: keyboard nudges clamp at the bounds", () => {
  assertEquals(
    keyboardPreviewRailWidth(650, "ArrowLeft", WIDE_VIEWPORT),
    660,
  );
  assertEquals(
    keyboardPreviewRailWidth(300, "ArrowRight", WIDE_VIEWPORT),
    300,
  );
});

Deno.test("preview rail size: stored values restore only sane widths", () => {
  assertEquals(storedPreviewRailWidth(null), null);
  assertEquals(storedPreviewRailWidth("450"), 450);
  assertEquals(storedPreviewRailWidth("abc"), null);
  assertEquals(storedPreviewRailWidth(""), null);
  assertEquals(storedPreviewRailWidth("-20"), null);
});
