import { Fragment, h, render } from "preact";
import { assertEquals } from "./assert.ts";
import {
  createPreactDocument,
  flushEffects,
  focusedInHarness,
  focusIn,
  renderInto,
  rootOf,
} from "./preact-harness.ts";
import type { PreviewPanel } from "../src/types/ui/panels.ts";
import { usePreviewPanel } from "../src/ui-preact/use-preview-panel.ts";

function Probe(
  { wide, available, report }: {
    wide: boolean;
    available: boolean;
    report: (panel: PreviewPanel) => void;
  },
) {
  const panel = usePreviewPanel({ wide, available });
  report(panel);
  return h(
    Fragment,
    null,
    h("button", {
      type: "button",
      ref: panel.toggleRef,
      onClick: panel.toggle,
    }, "toggle"),
    h(
      "aside",
      { ref: panel.panelRef },
      h("button", {
        type: "button",
        ref: panel.closeRef,
        onClick: panel.close,
      }, "close"),
    ),
  );
}

function harness() {
  const doc = createPreactDocument();
  let latest: PreviewPanel | null = null;
  const renderProbe = async (
    wide: boolean,
    available: boolean,
  ): Promise<void> => {
    renderInto(
      doc,
      h(Probe as never, {
        wide,
        available,
        report: (panel: PreviewPanel) => {
          latest = panel;
        },
      }) as never,
    );
    await flushEffects();
  };
  const toggleButton = () => doc.querySelector("button");
  const closeButton = () => doc.querySelector("aside button");
  return {
    renderProbe,
    latest: () => latest,
    toggleButton,
    closeButton,
    unmount: () => render(null as never, rootOf(doc) as never),
  };
}

Deno.test("preview panel: a wide panel is open by default and closes on dismissal", async () => {
  const scene = harness();
  await scene.renderProbe(true, true);
  assertEquals(scene.latest()?.open, true);
  assertEquals(scene.latest()?.showToggle, false);

  scene.latest()?.close();
  await flushEffects();

  assertEquals(scene.latest()?.open, false);
  assertEquals(scene.latest()?.showToggle, true);
  scene.unmount();
});

Deno.test("preview panel: losing availability resets the wide dismissal to the default", async () => {
  const scene = harness();
  await scene.renderProbe(true, true);
  scene.latest()?.close();
  await flushEffects();
  assertEquals(scene.latest()?.open, false);

  await scene.renderProbe(true, false);
  assertEquals(scene.latest()?.open, false);

  await scene.renderProbe(true, true);
  assertEquals(scene.latest()?.open, true);
  assertEquals(scene.latest()?.showToggle, false);
  scene.unmount();
});

Deno.test("preview panel: losing availability closes the narrow overlay", async () => {
  const scene = harness();
  await scene.renderProbe(false, true);
  assertEquals(scene.latest()?.open, false);

  scene.latest()?.toggle();
  await flushEffects();
  assertEquals(scene.latest()?.open, true);

  await scene.renderProbe(false, false);
  assertEquals(scene.latest()?.open, false);
  scene.unmount();
});

Deno.test("preview panel focus: opening through a focused toggle moves focus to the close button", async () => {
  const scene = harness();
  await scene.renderProbe(true, true);
  scene.latest()?.close();
  await flushEffects();

  focusIn(scene.toggleButton());
  scene.latest()?.toggle();
  await flushEffects();

  assertEquals(focusedInHarness() === scene.closeButton(), true);
  scene.unmount();
});

Deno.test("preview panel focus: an availability-driven opening never moves focus", async () => {
  const scene = harness();
  await scene.renderProbe(true, false);
  assertEquals(scene.latest()?.open, false);

  await scene.renderProbe(true, true);

  assertEquals(scene.latest()?.open, true);
  assertEquals(focusedInHarness() === scene.closeButton(), false);
  scene.unmount();
});

Deno.test("preview panel focus: closing with focus inside the panel returns focus to the toggle", async () => {
  const scene = harness();
  await scene.renderProbe(true, true);
  focusIn(scene.closeButton());

  scene.latest()?.close();
  await flushEffects();

  assertEquals(focusedInHarness() === scene.toggleButton(), true);
  scene.unmount();
});

Deno.test("preview panel focus: closing with focus outside the panel leaves focus alone", async () => {
  const scene = harness();
  await scene.renderProbe(true, true);

  scene.latest()?.close();
  await flushEffects();

  assertEquals(focusedInHarness() === scene.toggleButton(), false);
  scene.unmount();
});

Deno.test("preview panel focus: mounting an already open panel does not steal focus", async () => {
  const scene = harness();
  await scene.renderProbe(true, true);

  assertEquals(scene.latest()?.open, true);
  assertEquals(focusedInHarness() === null, true);
  scene.unmount();
});
