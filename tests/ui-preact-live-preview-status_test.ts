import { h, render } from "preact";
import { assert, assertEquals } from "./assert.ts";
import {
  createPreactDocument,
  flushEffects,
  renderInto,
  rootOf,
} from "./preact-harness.ts";
import { SCHEMA_VERSION } from "../src/constants/schema.ts";
import { UI_EN_GB } from "../src/locales/ui-en-GB.ts";
import { UI_NL_NL } from "../src/locales/ui-nl-NL.ts";
import type { UiStrings } from "../src/types/locale.ts";
import type { ConceptFile, RenderedPdf } from "../src/types/session.ts";
import type {
  LivePreviewStatus,
  LivePreviewStatusOptions,
} from "../src/types/ui/preview.ts";
import { useLivePreviewStatus } from "../src/ui-preact/use-live-preview-status.ts";

function conceptWithAnswers(
  answers: Record<string, unknown> = { "basics.name": "Giwan" },
): ConceptFile {
  return {
    schemaVersion: SCHEMA_VERSION,
    questions: { id: "test-vragen", version: 1 },
    answers,
    ui: { lastStepId: "contact" },
    meta: {
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
      appVersion: "test",
    },
  };
}

function manualScheduler() {
  let nextTimer = 0;
  const callbacks = new Map<number, () => void>();
  return {
    scheduler: {
      setTimeout: (callback: () => void, _delayMs: number) => {
        nextTimer += 1;
        callbacks.set(nextTimer, callback);
        return nextTimer;
      },
      clearTimeout: (handle: unknown) => {
        callbacks.delete(handle as number);
      },
    },
    pendingCount: () => callbacks.size,
    runNext: () => {
      const timer = callbacks.keys().next().value as number | undefined;
      if (timer === undefined) return false;
      const callback = callbacks.get(timer);
      callbacks.delete(timer);
      callback?.();
      return true;
    },
  };
}

function objectUrlHarness() {
  let nextUrl = 0;
  const created: string[] = [];
  const revoked: string[] = [];
  return {
    urls: {
      create: (bytes: Uint8Array, mime: string) => {
        nextUrl += 1;
        const url = `blob:test-${nextUrl}-${mime}-${bytes.byteLength}`;
        created.push(url);
        return url;
      },
      revoke: (url: string) => revoked.push(url),
    },
    created,
    revoked,
  };
}

function renderedPdf(): RenderedPdf {
  return { bytes: new Uint8Array([37, 80, 68, 70]), pageCount: 1 };
}

function immediateRenderPort(renderCalls: { count: number }) {
  return {
    render: () => {
      renderCalls.count += 1;
      return Promise.resolve(renderedPdf());
    },
  };
}

function Probe(
  { options, report }: {
    options: LivePreviewStatusOptions;
    report: (status: LivePreviewStatus) => void;
  },
) {
  report(useLivePreviewStatus(options));
  return null;
}

function harness(port?: LivePreviewStatusOptions["preview"]["port"]) {
  const scheduler = manualScheduler();
  const objectUrls = objectUrlHarness();
  const renderCalls = { count: 0 };
  const preview = {
    port: port ?? immediateRenderPort(renderCalls),
    urls: objectUrls.urls,
  };
  const doc = createPreactDocument();
  let latest: LivePreviewStatus | null = null;
  const renderProbe = async (
    active: boolean,
    concept: ConceptFile | null,
    strings: UiStrings = UI_NL_NL,
  ): Promise<void> => {
    renderInto(
      doc,
      h(Probe as never, {
        options: {
          active,
          concept,
          preview,
          strings,
          scheduler: scheduler.scheduler,
        },
        report: (status: LivePreviewStatus) => {
          latest = status;
        },
      }) as never,
    );
    await flushEffects();
  };
  return {
    doc,
    scheduler,
    objectUrls,
    renderCalls,
    renderProbe,
    latest: () => latest,
    unmount: () => render(null as never, rootOf(doc) as never),
  };
}

Deno.test("live preview status: an eligible concept renders after the debounce and adopts the object URL", async () => {
  const scene = harness();
  await scene.renderProbe(true, conceptWithAnswers());

  assertEquals(scene.scheduler.pendingCount(), 1);
  assertEquals(scene.renderCalls.count, 0);
  assertEquals(scene.latest()?.pending, true);

  assert(scene.scheduler.runNext());
  await flushEffects();

  assertEquals(scene.renderCalls.count, 1);
  assertEquals(scene.objectUrls.created.length, 1);
  assertEquals(scene.latest()?.objectUrl, scene.objectUrls.created[0]);
  assertEquals(scene.latest()?.pending, false);
  assertEquals(scene.latest()?.error, null);
  scene.unmount();
});

Deno.test("live preview status: an ineligible concept never schedules a render", async () => {
  const scene = harness();
  await scene.renderProbe(true, null);

  assertEquals(scene.scheduler.pendingCount(), 0);
  assertEquals(scene.renderCalls.count, 0);
  assertEquals(scene.latest()?.objectUrl, null);
  scene.unmount();
});

Deno.test("live preview status: an inactive rail never schedules a render", async () => {
  const scene = harness();
  await scene.renderProbe(false, conceptWithAnswers());

  assertEquals(scene.scheduler.pendingCount(), 0);
  assertEquals(scene.renderCalls.count, 0);
  scene.unmount();
});

Deno.test("live preview status: unmounting releases the held object URL", async () => {
  const scene = harness();
  await scene.renderProbe(true, conceptWithAnswers());
  assert(scene.scheduler.runNext());
  await flushEffects();
  const adopted = scene.objectUrls.created[0];

  scene.unmount();

  assertEquals(scene.objectUrls.revoked, [adopted]);
});

Deno.test("live preview status: closing the rail revokes the held object URL and clears the status", async () => {
  const scene = harness();
  const concept = conceptWithAnswers();
  await scene.renderProbe(true, concept);
  assert(scene.scheduler.runNext());
  await flushEffects();
  const adopted = scene.objectUrls.created[0];

  await scene.renderProbe(false, concept);

  assertEquals(scene.objectUrls.revoked, [adopted]);
  assertEquals(scene.latest()?.objectUrl, null);
  assertEquals(scene.latest()?.pending, false);
  assertEquals(scene.latest()?.error, null);
  scene.unmount();
});

Deno.test("live preview status: a concept change replaces the object URL and revokes the previous one", async () => {
  const scene = harness();
  await scene.renderProbe(true, conceptWithAnswers());
  assert(scene.scheduler.runNext());
  await flushEffects();
  const first = scene.objectUrls.created[0];

  await scene.renderProbe(
    true,
    conceptWithAnswers({ "basics.name": "Ander" }),
  );
  assertEquals(scene.objectUrls.revoked, []);
  assertEquals(scene.latest()?.pending, true);

  assert(scene.scheduler.runNext());
  await flushEffects();

  assertEquals(scene.objectUrls.created.length, 2);
  assertEquals(scene.objectUrls.revoked, [first]);
  assertEquals(scene.latest()?.objectUrl, scene.objectUrls.created[1]);
  scene.unmount();
});

Deno.test("live preview status: a stale in-flight render is never adopted", async () => {
  let resolveRender: (result: RenderedPdf) => void = () => {};
  const deferredPort = {
    render: () =>
      new Promise<RenderedPdf>((resolve) => {
        resolveRender = resolve;
      }),
  };
  const scene = harness(deferredPort);
  const concept = conceptWithAnswers();
  await scene.renderProbe(true, concept);
  assert(scene.scheduler.runNext());
  await flushEffects();

  await scene.renderProbe(false, concept);
  resolveRender?.(renderedPdf());
  await flushEffects();

  assertEquals(scene.objectUrls.created.length, 0);
  assertEquals(scene.latest()?.objectUrl, null);
  scene.unmount();
});

Deno.test("live preview status: a UI locale switch does not regenerate the preview", async () => {
  const scene = harness();
  const concept = conceptWithAnswers();
  await scene.renderProbe(true, concept, UI_NL_NL);
  assert(scene.scheduler.runNext());
  await flushEffects();

  await scene.renderProbe(true, concept, UI_EN_GB);

  assertEquals(scene.renderCalls.count, 1);
  assertEquals(scene.objectUrls.created.length, 1);
  assertEquals(scene.scheduler.pendingCount(), 0);
  scene.unmount();
});
