import { Element } from "deno-dom";
import { assert, assertEquals } from "./assert.ts";
import {
  fixtureConceptWithoutPhoto,
  fixtureRenderView,
} from "./char-pdf-fixtures.ts";
import { createPreactDocument } from "./preact-harness.ts";
import { timestamp } from "../src/naming.ts";
import {
  createBrowserExportPort,
  createSavePickerDestination,
} from "../src/runtime/browser/browser-export-port.ts";
import type { Clock } from "../src/types/clock.ts";
import type { ObjectUrls, TimeoutScheduler } from "../src/types/application.ts";
import type { BrowserExportPortOptions } from "../src/types/runtime-browser.ts";
import type { PdfExportInput } from "../src/types/storage.ts";
import type {
  SavePickerFileHandle,
  SavePickerOptions,
  ShowSaveFilePicker,
} from "../src/types/ui/export.ts";

const FIXED_MOMENT = new Date("2026-02-03T04:05:06.000Z");

const fixedClock: Clock = {
  now: () => new Date(FIXED_MOMENT.getTime()),
};

function exportInput(): PdfExportInput {
  return {
    suggestedBaseName: "CV - Ada Example",
    bytes: new Uint8Array([37, 80, 68, 70]),
    pageCount: 1,
  };
}

function expectedSuggestedName(): string {
  return `CV - Ada Example - ${timestamp(FIXED_MOMENT)}.pdf`;
}

function fakeHandle(name: string) {
  const writes: Uint8Array[] = [];
  let closes = 0;
  const handle: SavePickerFileHandle = {
    name,
    createWritable: () =>
      Promise.resolve({
        write: (data: Uint8Array) => {
          writes.push(data);
          return Promise.resolve();
        },
        close: () => {
          closes += 1;
          return Promise.resolve();
        },
      }),
  };
  return { handle, writes, closes: () => closes };
}

function pickerRecording(
  outcome: (options: SavePickerOptions) => Promise<SavePickerFileHandle>,
) {
  const calls: SavePickerOptions[] = [];
  const picker: ShowSaveFilePicker = (options) => {
    calls.push(options);
    return outcome(options);
  };
  return { picker, calls };
}

Deno.test("save picker destination: offers the picker in downloads with the timestamped name and writes the bytes through the stream", async () => {
  const chosen = fakeHandle("cv-gekozen.pdf");
  const { picker, calls } = pickerRecording(() =>
    Promise.resolve(chosen.handle)
  );
  const destination = createSavePickerDestination(picker, fixedClock);

  const result = await destination.exportPdf(exportInput());

  assertEquals(calls.length, 1);
  assertEquals(calls[0].startIn, "downloads");
  assertEquals(calls[0].suggestedName, expectedSuggestedName());
  assertEquals(chosen.writes.length, 1);
  assertEquals([...chosen.writes[0]], [37, 80, 68, 70]);
  assertEquals(chosen.closes(), 1);
  assertEquals(result, { fileName: "cv-gekozen.pdf" });
});

Deno.test("save picker destination: a user cancel is a neutral null instead of an error", async () => {
  const { picker } = pickerRecording(() =>
    Promise.reject(new DOMException("afgebroken", "AbortError"))
  );
  const destination = createSavePickerDestination(picker, fixedClock);

  const result = await destination.exportPdf(exportInput());

  assertEquals(result, null);
});

Deno.test("save picker destination: a non-abort picker failure surfaces honestly", async () => {
  const { picker } = pickerRecording(() =>
    Promise.reject(new DOMException("niet toegestaan", "SecurityError"))
  );
  const destination = createSavePickerDestination(picker, fixedClock);

  const failure = await destination.exportPdf(exportInput()).then(
    () => "geen fout",
    (error: unknown) => (error as Error).message,
  );

  assertEquals(failure, "niet toegestaan");
});

Deno.test("save picker destination: a failing write surfaces honestly instead of claiming success", async () => {
  const handle: SavePickerFileHandle = {
    name: "cv.pdf",
    createWritable: () =>
      Promise.resolve({
        write: () => Promise.reject(new Error("schijf vol")),
        close: () => Promise.resolve(),
      }),
  };
  const { picker } = pickerRecording(() => Promise.resolve(handle));
  const destination = createSavePickerDestination(picker, fixedClock);

  const failure = await destination.exportPdf(exportInput()).then(
    () => "geen fout",
    (error: unknown) => (error as Error).message,
  );

  assertEquals(failure, "schijf vol");
});

function fakeObjectUrls(): ObjectUrls {
  return {
    create: () => "blob:download-1",
    revoke: () => {},
  };
}

async function withPickerInstalled(
  picker: ShowSaveFilePicker,
  run: () => Promise<void>,
): Promise<void> {
  const target = globalThis as Record<string, unknown>;
  const original = target.showSaveFilePicker;
  target.showSaveFilePicker = picker;
  try {
    await run();
  } finally {
    if (original === undefined) {
      delete target.showSaveFilePicker;
    } else {
      target.showSaveFilePicker = original;
    }
  }
}

function immediateScheduler(): TimeoutScheduler {
  return {
    setTimeout: (callback) => {
      callback();
      return null;
    },
    clearTimeout: () => {},
  };
}

function exportPortOptions(): BrowserExportPortOptions {
  return {
    view: fixtureRenderView(),
    photoPort: null,
    urls: fakeObjectUrls(),
    clock: fixedClock,
    scheduler: immediateScheduler(),
  };
}

Deno.test("browser export port: with the picker available the export writes through the handle and reports written", async () => {
  const chosen = fakeHandle("CV - Ada Example.pdf");
  const { picker } = pickerRecording(() => Promise.resolve(chosen.handle));
  await withPickerInstalled(picker, async () => {
    createPreactDocument();
    const port = createBrowserExportPort(exportPortOptions());
    if (!port) throw new Error("de browser-exportpoort ontbreekt");

    const result = await port.exportPdf(fixtureConceptWithoutPhoto());

    assertEquals(port.writesBeforeReturning, true);
    assertEquals(result, {
      pageCount: 1,
      fileName: "CV - Ada Example.pdf",
      written: true,
    });
    assert(chosen.writes.length > 0);
    assertEquals(chosen.closes(), 1);
  });
});

Deno.test("browser export port: a picker cancel yields a neutral null export result", async () => {
  const { picker } = pickerRecording(() =>
    Promise.reject(new DOMException("afgebroken", "AbortError"))
  );
  await withPickerInstalled(picker, async () => {
    createPreactDocument();
    const port = createBrowserExportPort(exportPortOptions());
    if (!port) throw new Error("de browser-exportpoort ontbreekt");

    const result = await port.exportPdf(fixtureConceptWithoutPhoto());

    assertEquals(result, null);
  });
});

async function withoutAnchorClickSupport(
  run: () => Promise<void>,
): Promise<void> {
  const proto = Element.prototype as unknown as Record<string, unknown>;
  const original = proto.click;
  proto.click = () => {};
  try {
    await run();
  } finally {
    if (original === undefined) {
      delete proto.click;
    } else {
      proto.click = original;
    }
  }
}

Deno.test("browser export port: without the picker the blob fallback claims no completed write", async () => {
  await withoutAnchorClickSupport(async () => {
    createPreactDocument();
    const port = createBrowserExportPort(exportPortOptions());
    if (!port) throw new Error("de browser-exportpoort ontbreekt");

    const result = await port.exportPdf(fixtureConceptWithoutPhoto());

    assertEquals(port.writesBeforeReturning, false);
    assertEquals(result, {
      pageCount: 1,
      fileName: expectedSuggestedName(),
      written: false,
    });
  });
});
