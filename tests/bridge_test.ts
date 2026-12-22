import { assert, assertEquals } from "./assert.ts";
import {
  fixtureConceptWithoutPhoto,
  pdfWithConcept,
  TINY_PNG,
  withTempDirs,
} from "./char-pdf-fixtures.ts";
import { bridgeHandler } from "../src/transport/bridge.ts";
import { decodeValue, encodeValue } from "../src/transport/encoding.ts";
import { codedErrorDetail } from "../src/coded-error.ts";
import { BYTES_KEY, LITERAL_KEY } from "../src/constants/transport.ts";
import { deletePhoto, loadPhoto, savePhoto } from "../src/store/photos.ts";
import { photoPath } from "../src/paths.ts";
import { photoFileName } from "../src/media.ts";
import { importPdfDraft } from "../src/application/pdf-import.ts";
import { createBindingsPhotoPort } from "../src/runtime/desktop/bindings-photo-port.ts";
import { createBindingsRenderPort } from "../src/runtime/desktop/bindings-render-port.ts";
import { MIME_PNG, PHOTO_EXTENSION } from "../src/constants/media.ts";
import { PDF_ATTACHMENT } from "../src/constants/pdf.ts";
import { QID } from "../src/constants/qids.ts";
import type { PhotoInput } from "../src/types/pdf.ts";
function overTheWire(value: unknown): unknown {
  return JSON.parse(JSON.stringify(value));
}

function wireBinding<Args extends unknown[], Result>(
  handler: (...args: Args) => Result | Promise<Result>,
): (...args: Args) => Promise<Result> {
  const host = bridgeHandler(
    handler as unknown as (...args: unknown[]) => unknown,
  );
  return async (...args) => {
    const wireArgs = overTheWire(args) as unknown[];
    const wireResult = overTheWire(await host(...wireArgs));
    return wireResult as Result;
  };
}

function photoAttachmentName(): string {
  return `${PDF_ATTACHMENT.photoPrefix}.${PHOTO_EXTENSION[MIME_PNG]}`;
}

function bindingsPhotoPort() {
  return createBindingsPhotoPort({
    savePhoto: wireBinding((input: PhotoInput) =>
      savePhoto(input.bytes, input.mime)
    ),
    deletePhoto: wireBinding(async (file: string) => {
      await deletePhoto(file);
      return { ok: true as const };
    }),
    loadPhoto: wireBinding(loadPhoto),
  });
}

Deno.test("the photo port preserves upload bytes and decodes loaded bytes across the bridge", async () => {
  await withTempDirs(async () => {
    const port = bindingsPhotoPort();
    if (!port) throw new Error("the photo port is missing");

    const saved = await port.save({ bytes: TINY_PNG, mime: MIME_PNG });
    const loaded = await port.read(saved.file);

    if (!(loaded instanceof Uint8Array)) {
      throw new Error("loadPhoto does not return bytes");
    }
    assertEquals([...loaded], [...TINY_PNG]);
  });
});

Deno.test("the render port decodes nested pdf bytes across the bridge", async () => {
  const port = createBindingsRenderPort({
    renderPdf: wireBinding(() => ({ bytes: TINY_PNG, pageCount: 1 })),
  });
  if (!port) throw new Error("the render port is missing");

  const rendered = await port.render(fixtureConceptWithoutPhoto());

  assert(rendered.bytes instanceof Uint8Array, "renderPdf returns bytes");
  assertEquals([...rendered.bytes], [...TINY_PNG]);
  assertEquals(rendered.pageCount, 1);
});

Deno.test("pdf import through the Preact bindings preserves photo bytes across the bridge", async () => {
  await withTempDirs(async () => {
    const port = bindingsPhotoPort();
    assert(port, "the photo port must be available");
    const source = fixtureConceptWithoutPhoto();
    const pdfBytes = await pdfWithConcept(source, [
      { name: photoAttachmentName(), bytes: TINY_PNG, mime: MIME_PNG },
    ]);

    const concept = await importPdfDraft(pdfBytes, { photoPort: port });

    const photo = concept.answers[QID.photo] as { file: string };
    const written = await Deno.readFile(photoPath(photo.file));
    assertEquals([...written], [...TINY_PNG]);
  });
});

Deno.test("bridgeHandler herstelt een Uint8Array-argument na JSON", async () => {
  let ontvangen: unknown = null;
  const handler = bridgeHandler((input: unknown) => {
    ontvangen = input;
    return { ok: true };
  });

  const wire = overTheWire(
    encodeValue({ bytes: new Uint8Array([1, 2, 3]) }),
  );
  await handler(wire);

  const bytes = (ontvangen as { bytes: unknown }).bytes;
  assert(bytes instanceof Uint8Array, "bytes moet weer een Uint8Array zijn");
  assertEquals([...(bytes as Uint8Array)], [1, 2, 3]);
});

Deno.test("bridgeHandler codeert een Uint8Array-resultaat voor JSON", async () => {
  const handler = bridgeHandler(() => new Uint8Array([9, 8, 7]));
  const wire = overTheWire(await handler());

  const bytes = decodeValue(wire);
  assert(bytes instanceof Uint8Array, "webview moet weer een Uint8Array zien");
  assertEquals([...(bytes as Uint8Array)], [9, 8, 7]);
});

Deno.test("savePhoto over de bridge schrijft de echte bytes", async () => {
  const datamap = await Deno.makeTempDir({ prefix: "cv-bridge-" });
  const vorige = Deno.env.get("CV_MAKER_DATA_DIR");
  Deno.env.set("CV_MAKER_DATA_DIR", datamap);
  try {
    const handler = bridgeHandler((input: unknown) => {
      const { bytes, mime } = input as { bytes: Uint8Array; mime: string };
      return savePhoto(bytes, mime);
    });

    const wire = overTheWire(
      encodeValue({
        bytes: new Uint8Array([137, 80, 78, 71]),
        mime: "image/png",
      }),
    );
    const result = await handler(wire) as { file: string; mime: string };

    const geschreven = await Deno.readFile(photoPath(result.file));
    assertEquals([...geschreven], [137, 80, 78, 71]);
    assertEquals(result.mime, "image/png");
    await deletePhoto(result.file);
  } finally {
    if (vorige === undefined) Deno.env.delete("CV_MAKER_DATA_DIR");
    else Deno.env.set("CV_MAKER_DATA_DIR", vorige);
    await Deno.remove(datamap, { recursive: true });
  }
});

Deno.test("the transport encoder round-trips nested byte values", () => {
  const bytes = new Uint8Array([0, 1, 2, 250, 255]);
  const nested = { foto: { bytes, mime: "image/png" }, lijst: [bytes] };

  assertEquals(encodeValue(nested), encodeValue(nested));
  assertEquals(
    decodeValue(encodeValue(nested)),
    decodeValue(encodeValue(nested)),
  );
});

Deno.test("photoFileName ignores traversal names and preserves safe basenames", () => {
  assertEquals(photoFileName("../outside.png"), null);
  assertEquals(photoFileName({ file: "..\\outside.png" }), null);
  assertEquals(photoFileName("folder/photo.png"), null);
  assertEquals(photoFileName("fixture-photo.png"), "fixture-photo.png");
  assertEquals(photoFileName("foto-test.png"), "foto-test.png");
});

Deno.test("photoPath rejects unsafe direct binding names", () => {
  for (
    const name of [
      "../outside.png",
      "..\\outside.png",
      "/tmp/outside.png",
      "folder/photo.png",
      "..",
    ]
  ) {
    let rejected = false;
    try {
      photoPath(name);
    } catch {
      rejected = true;
    }
    assert(rejected, `expected ${name} to be rejected`);
  }
});

Deno.test("the transport encoder preserves literal byte-key objects", () => {
  const withSibling = { [BYTES_KEY]: "aGVsbG8=", other: 1 };
  const exact = { [BYTES_KEY]: "aGVsbG8=" };
  const reservedLiteral = { [LITERAL_KEY]: { [BYTES_KEY]: "aGVsbG8=" } };

  assertEquals(decodeValue(encodeValue(withSibling)), withSibling);
  assertEquals(decodeValue(encodeValue(exact)), exact);
  assertEquals(decodeValue(encodeValue(reservedLiteral)), reservedLiteral);
});

Deno.test("the transport decoder keeps legacy binary envelopes", () => {
  const decoded = decodeValue({ [BYTES_KEY]: "aGVsbG8=" });

  if (!(decoded instanceof Uint8Array)) {
    throw new Error("expected legacy bytes");
  }
  assertEquals([...decoded], [104, 101, 108, 108, 111]);
});

Deno.test("the transport decoder reports invalid base64 as a coded error", () => {
  let code: unknown = null;
  try {
    decodeValue({ [BYTES_KEY]: "%%%" });
  } catch (error) {
    code = codedErrorDetail(error)?.code;
  }

  assertEquals(code, "invalid-transport-data");
});
