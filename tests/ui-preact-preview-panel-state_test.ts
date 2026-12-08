import { assertEquals } from "./assert.ts";
import {
  closedPreviewPanelVisibility,
  INITIAL_PREVIEW_PANEL_VISIBILITY,
  isPreviewPanelOpen,
  isPreviewPanelToggleVisible,
  toggledPreviewPanelVisibility,
} from "../src/ui-preact/preview-panel-state.ts";

Deno.test("preview panel state: wide panels are open without a toggle by default", () => {
  const view = {
    ...INITIAL_PREVIEW_PANEL_VISIBILITY,
    wide: true,
    available: true,
  };

  assertEquals(isPreviewPanelOpen(view), true);
  assertEquals(isPreviewPanelToggleVisible(view), false);
});

Deno.test("preview panel state: narrow panels start closed behind a visible toggle", () => {
  const view = {
    ...INITIAL_PREVIEW_PANEL_VISIBILITY,
    wide: false,
    available: true,
  };

  assertEquals(isPreviewPanelOpen(view), false);
  assertEquals(isPreviewPanelToggleVisible(view), true);
});

Deno.test("preview panel state: wide toggles change only the wide dismissal", () => {
  const hidden = toggledPreviewPanelVisibility(
    INITIAL_PREVIEW_PANEL_VISIBILITY,
    true,
  );

  assertEquals(hidden.hiddenOnWide, true);
  assertEquals(hidden.overlayOpen, false);
  assertEquals(
    isPreviewPanelOpen({ ...hidden, wide: true, available: true }),
    false,
  );
  assertEquals(
    isPreviewPanelToggleVisible({ ...hidden, wide: true, available: true }),
    true,
  );
});

Deno.test("preview panel state: narrow close changes only the overlay", () => {
  const openOverlay = toggledPreviewPanelVisibility(
    INITIAL_PREVIEW_PANEL_VISIBILITY,
    false,
  );
  assertEquals(openOverlay.overlayOpen, true);

  const closed = closedPreviewPanelVisibility(openOverlay, false);
  assertEquals(closed.overlayOpen, false);
  assertEquals(closed.hiddenOnWide, false);
});
