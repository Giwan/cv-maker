import { assert, assertEquals } from "./assert.ts";
import { SCHEMA_VERSION } from "../src/constants/schema.ts";
import { UI_NL_NL } from "../src/locales/ui-nl-NL.ts";
import type { ConceptFile } from "../src/types/session.ts";
import type {
  LivePreviewStatus,
  LivePreviewStatusSetter,
} from "../src/types/ui/preview.ts";
import {
  EMPTY_LIVE_PREVIEW_STATUS,
  readyLivePreviewStatus,
} from "../src/ui-preact/live-preview-status.ts";
import { scheduleLivePreviewRender } from "../src/ui-preact/live-preview-render.ts";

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
  const revoked: string[] = [];
  return {
    urls: {
      create: (bytes: Uint8Array, mime: string) => {
        nextUrl += 1;
        return `blob:test-${nextUrl}-${mime}-${bytes.byteLength}`;
      },
      revoke: (url: string) => revoked.push(url),
    },
    revoked,
  };
}

function statusHarness(initial: LivePreviewStatus = EMPTY_LIVE_PREVIEW_STATUS) {
  let status = initial;
  const setStatus: LivePreviewStatusSetter = (update) => {
    status = typeof update === "function" ? update(status) : update;
  };
  return { setStatus, current: () => status };
}

async function flushAsync(): Promise<void> {
  await Promise.resolve();
  await Promise.resolve();
}

function renderContext(
  outcome: "success" | "failure",
  initialStatus = EMPTY_LIVE_PREVIEW_STATUS,
  initialUrl: string | null = null,
) {
  const scheduler = manualScheduler();
  const objectUrls = objectUrlHarness();
  const status = statusHarness(initialStatus);
  const objectUrlRef = { current: initialUrl };
  let renderCalls = 0;
  const context = {
    concept: conceptWithAnswers(),
    preview: {
      port: {
        render: () => {
          renderCalls += 1;
          if (outcome === "failure") {
            return Promise.reject(new Error("render mislukt"));
          }
          return Promise.resolve({
            bytes: new Uint8Array([37, 80, 68, 70]),
            pageCount: 1,
          });
        },
      },
      urls: objectUrls.urls,
    },
    objectUrlRef,
    strings: () => UI_NL_NL,
    setStatus: status.setStatus,
    scheduler: scheduler.scheduler,
  };
  return {
    context,
    scheduler,
    objectUrls,
    status,
    objectUrlRef,
    renderCalls: () => renderCalls,
  };
}

Deno.test("live preview render: schedules the render, adopts the object URL and marks the preview ready", async () => {
  const harness = renderContext("success");
  scheduleLivePreviewRender(harness.context);
  assertEquals(harness.scheduler.pendingCount(), 1);
  assertEquals(harness.status.current().pending, true);
  assertEquals(harness.renderCalls(), 0);

  assert(harness.scheduler.runNext());
  await flushAsync();

  assertEquals(harness.renderCalls(), 1);
  assert(
    harness.status.current().objectUrl?.startsWith("blob:test-1-") ?? false,
  );
  assertEquals(
    harness.objectUrlRef.current,
    harness.status.current().objectUrl,
  );
  assertEquals(harness.status.current().pending, false);
  assertEquals(harness.status.current().error, null);
});

Deno.test("live preview render: cancellation before the debounce prevents rendering", () => {
  const harness = renderContext("success");
  const cancel = scheduleLivePreviewRender(harness.context);
  cancel();

  assertEquals(harness.scheduler.pendingCount(), 0);
  assertEquals(harness.scheduler.runNext(), false);
  assertEquals(harness.renderCalls(), 0);
});

Deno.test("live preview render: a new object URL replaces and revokes the previous one", async () => {
  const harness = renderContext(
    "success",
    readyLivePreviewStatus("blob:previous"),
    "blob:previous",
  );
  scheduleLivePreviewRender(harness.context);
  assert(harness.scheduler.runNext());
  await flushAsync();

  assertEquals(harness.objectUrls.revoked, ["blob:previous"]);
  assert(
    harness.status.current().objectUrl?.startsWith("blob:test-1-") ?? false,
  );
  assertEquals(
    harness.objectUrlRef.current,
    harness.status.current().objectUrl,
  );
});

Deno.test("live preview render: failure keeps the previous preview and records the error", async () => {
  const harness = renderContext(
    "failure",
    readyLivePreviewStatus("blob:previous"),
    "blob:previous",
  );
  scheduleLivePreviewRender(harness.context);
  assert(harness.scheduler.runNext());
  await flushAsync();

  assertEquals(harness.status.current().objectUrl, "blob:previous");
  assertEquals(harness.objectUrlRef.current, "blob:previous");
  assertEquals(harness.status.current().pending, false);
  assertEquals(harness.status.current().error, "render mislukt");
  assertEquals(harness.objectUrls.revoked, []);
});
