import { h, render } from "preact";
import { assertEquals } from "./assert.ts";
import {
  createPreactDocument,
  flushEffects,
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
  report(usePreviewPanel({ wide, available }));
  return null;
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
  return {
    renderProbe,
    latest: () => latest,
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
