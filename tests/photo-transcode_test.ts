import { assert, assertEquals } from "./assert.ts";
import { pngPhoto, TINY_PNG } from "./char-pdf-fixtures.ts";
import { codedErrorDetail } from "../src/coded-error.ts";
import { UI_ERROR } from "../src/constants/errors.ts";
import { isPresent } from "../src/guards.ts";
import { MIME_JPEG, MIME_PNG } from "../src/constants/media.ts";
import type { BrowserPhotoPort } from "../src/types/application.ts";
import type { Clock } from "../src/types/clock.ts";
import type { UiErrorCode } from "../src/types/errors.ts";
import { createMemoryPhotoPort } from "../src/runtime/browser/memory-photo-port.ts";
import { transcodePhotoInput } from "../src/runtime/browser/photo-transcode.ts";
import { createTranscodedPhotoPort } from "../src/runtime/browser/transcoded-photo-port.ts";

const FIXED_MOMENT = new Date("2026-02-03T04:05:06.000Z");

const fixedClock: Clock = {
  now: () => new Date(FIXED_MOMENT.getTime()),
};

function installBrowserImaging(
  documentValue: unknown,
  decodeValue: unknown,
): () => void {
  const target = globalThis as Record<string, unknown>;
  const document = target.document;
  const decode = target.createImageBitmap;
  target.document = documentValue;
  target.createImageBitmap = decodeValue;
  return () => {
    if (isPresent(document)) target.document = document;
    else delete target.document;
    if (isPresent(decode)) target.createImageBitmap = decode;
    else delete target.createImageBitmap;
  };
}

function withBrowserImaging<T>(
  documentValue: unknown,
  decodeValue: unknown,
  run: () => Promise<T>,
): Promise<T> {
  const restore = installBrowserImaging(documentValue, decodeValue);
  return run().finally(restore);
}

function withoutBrowserImaging(run: () => Promise<void>): Promise<void> {
  return withBrowserImaging(undefined, undefined, run);
}

function bitmapFixture(): ImageBitmap {
  return { width: 2, height: 2, close: () => {} } as unknown as ImageBitmap;
}

function contextFixture(): CanvasRenderingContext2D {
  return {
    fillStyle: "",
    fillRect: () => {},
    drawImage: () => {},
  } as unknown as CanvasRenderingContext2D;
}

function canvasFixture(
  context: CanvasRenderingContext2D | null,
  blob: Blob | null,
): HTMLCanvasElement {
  return {
    width: 0,
    height: 0,
    getContext: () => context,
    toBlob: (callback: BlobCallback) => callback(blob),
  } as unknown as HTMLCanvasElement;
}

function documentWithCanvas(canvas: HTMLCanvasElement): Document {
  return { createElement: () => canvas } as unknown as Document;
}

function codedErrorForTest(code: UiErrorCode): Error {
  return Object.assign(new Error(code), { code });
}

async function transcodeErrorCode(
  canvas: HTMLCanvasElement,
): Promise<string | null> {
  let code: string | null = null;
  await withBrowserImaging(
    documentWithCanvas(canvas),
    () => Promise.resolve(bitmapFixture()),
    async () => {
      try {
        await transcodePhotoInput(pngPhoto());
      } catch (cause) {
        code = codedErrorDetail(cause)?.code ?? null;
      }
    },
  );
  return code;
}

Deno.test("photo transcode: without browser imaging the original input passes through", async () => {
  await withoutBrowserImaging(async () => {
    const input = pngPhoto();
    const result = await transcodePhotoInput(input);
    assert(result === input, "de invoer had onaangeroerd moeten blijven");
    assertEquals(result.mime, MIME_PNG);
  });
});

Deno.test("photo transcode: a failing decoder keeps the original input", async () => {
  await withBrowserImaging(
    { createElement: () => ({}) },
    () => Promise.reject(new Error("decode failed")),
    async () => {
      const input = pngPhoto();
      const result = await transcodePhotoInput(input);
      assert(result === input, "de invoer had onaangeroerd moeten blijven");
    },
  );
});

Deno.test("photo transcode: a document without a canvas API is a coded canvas failure", async () => {
  let code: string | null = null;
  await withBrowserImaging(
    { createElement: () => ({}) },
    () => Promise.resolve(bitmapFixture()),
    async () => {
      try {
        await transcodePhotoInput(pngPhoto());
      } catch (cause) {
        code = codedErrorDetail(cause)?.code ?? null;
      }
    },
  );
  assertEquals(code, UI_ERROR.photoCanvasUnavailable);
});

Deno.test("photo transcode: a missing canvas context is a coded canvas failure", async () => {
  const code = await transcodeErrorCode(canvasFixture(null, null));
  assertEquals(code, UI_ERROR.photoCanvasUnavailable);
});

Deno.test("photo transcode: a missing JPEG blob is a coded encode failure", async () => {
  const code = await transcodeErrorCode(canvasFixture(contextFixture(), null));
  assertEquals(code, UI_ERROR.photoEncodeFailed);
});

Deno.test("photo transcode: a successful canvas encode returns JPEG bytes", async () => {
  const result = await withBrowserImaging(
    documentWithCanvas(
      canvasFixture(contextFixture(), new Blob([new Uint8Array([9])])),
    ),
    () => Promise.resolve(bitmapFixture()),
    () => transcodePhotoInput(pngPhoto()),
  );
  assertEquals(result.mime, MIME_JPEG);
  assertEquals([...result.bytes], [9]);
});

Deno.test("transcoded photo port: save stores the transcoded image while the rest delegates", async () => {
  const inner = createMemoryPhotoPort(fixedClock);
  const transcoded = { bytes: new Uint8Array([7, 7, 7]), mime: MIME_JPEG };
  const seen: string[] = [];
  const port = createTranscodedPhotoPort(inner, (input) => {
    seen.push(input.mime);
    return Promise.resolve(transcoded);
  });

  const saved = await port.save(pngPhoto());

  assertEquals(seen, [MIME_PNG]);
  assertEquals(saved.mime, MIME_JPEG);
  assert(
    saved.file.endsWith(".jpg"),
    "de extensie volgt de getranscodeerde mime",
  );
  assertEquals([...(await port.read(saved.file) ?? [])], [7, 7, 7]);

  const browserPort = port as BrowserPhotoPort;
  browserPort.seed("foto-seed.png", { bytes: TINY_PNG, mime: MIME_PNG });
  assertEquals([...(await port.read("foto-seed.png") ?? [])], [...TINY_PNG]);

  await port.remove(saved.file);
  assertEquals(await port.read(saved.file), null);
});

async function assertCodedFailureFallsBack(code: UiErrorCode): Promise<void> {
  const inner = createMemoryPhotoPort(fixedClock);
  const input = pngPhoto();
  const port = createTranscodedPhotoPort(
    inner,
    () => Promise.reject(codedErrorForTest(code)),
  );

  const saved = await port.save(input);

  assertEquals(saved.mime, MIME_PNG);
  assertEquals([...(await port.read(saved.file) ?? [])], [...input.bytes]);
}

Deno.test("transcoded photo port: a canvas failure saves the original image", async () => {
  await assertCodedFailureFallsBack(UI_ERROR.photoCanvasUnavailable);
});

Deno.test("transcoded photo port: an encode failure saves the original image", async () => {
  await assertCodedFailureFallsBack(UI_ERROR.photoEncodeFailed);
});

Deno.test("transcoded photo port: an unknown transcode failure still propagates", async () => {
  const inner = createMemoryPhotoPort(fixedClock);
  const failure = new Error("unexpected transcode failure");
  const port = createTranscodedPhotoPort(inner, () => Promise.reject(failure));

  let seen: unknown = null;
  try {
    await port.save(pngPhoto());
  } catch (cause) {
    seen = cause;
  }

  assert(seen === failure, "unknown failures must not be swallowed");
});
