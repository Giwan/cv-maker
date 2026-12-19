import { assert, assertEquals } from "./assert.ts";
import {
  errorMessage,
  fixtureConcept,
  fixtureConceptWithoutPhoto,
  jpegPhoto,
  pdfWithConcept,
  TINY_JPEG,
  TINY_PNG,
  withTempDirs,
} from "./char-pdf-fixtures.ts";
import {
  MAX_PHOTO_BYTES,
  MIME_JPEG,
  MIME_PNG,
  PHOTO_EXTENSION,
  PHOTO_MIME_TYPES,
} from "../src/constants/media.ts";
import { PDF_ATTACHMENT } from "../src/constants/pdf.ts";
import { QID } from "../src/constants/qids.ts";
import { importCvPdf } from "../src/cv-import.ts";
import { isEmpty, isString } from "../src/guards.ts";
import { renderPdf } from "../src/pdf.ts";
import { extractPhoto, loadCvPdf } from "../src/pdf/data.ts";
import { photoPath } from "../src/paths.ts";
import { loadPhoto, readPhotoFor, savePhoto } from "../src/store/photos.ts";

function photoAttachmentName(extension: string): string {
  return `${PDF_ATTACHMENT.photoPrefix}.${extension}`;
}

async function thrownKind(action: () => Promise<unknown>): Promise<string> {
  try {
    await action();
    return "no throw";
  } catch (error) {
    return typeof error;
  }
}

Deno.test("savePhoto accepts jpeg and png without inspecting image bytes", async () => {
  await withTempDirs(async () => {
    for (const mime of PHOTO_MIME_TYPES) {
      const bytes = new Uint8Array([1, 2, 3]);
      const saved = await savePhoto(bytes, mime);

      assertEquals(saved.mime, mime);
      assert(
        saved.file.endsWith(`.${PHOTO_EXTENSION[mime]}`),
        "de extensie volgt het mime-type",
      );
      assertEquals([...await Deno.readFile(photoPath(saved.file))], [...bytes]);
    }
  });
});

Deno.test("savePhoto accepts exactly five megabytes and rejects one byte more", async () => {
  await withTempDirs(async () => {
    const exact = new Uint8Array(MAX_PHOTO_BYTES);
    const saved = await savePhoto(exact, MIME_PNG);
    assertEquals(
      (await Deno.stat(photoPath(saved.file))).size,
      MAX_PHOTO_BYTES,
    );

    const tooLarge = new Uint8Array(MAX_PHOTO_BYTES + 1);
    assertEquals(
      await errorMessage(() => savePhoto(tooLarge, MIME_PNG)),
      "De foto is groter dan 5 MB.",
    );
  });
});

Deno.test("savePhoto rejects unsupported mime types before writing anything", async () => {
  await withTempDirs(async ({ dataDir }) => {
    for (const mime of ["image/gif", "image/jpg", "IMAGE/PNG"]) {
      assertEquals(
        await errorMessage(() => savePhoto(new Uint8Array([1]), mime)),
        "Alleen JPEG- of PNG-foto's zijn toegestaan.",
      );
    }

    assert(
      isEmpty([...Deno.readDirSync(dataDir)]),
      "er is toch een foto geschreven",
    );
  });
});

Deno.test("renderPdf treats any non-png mime as jpeg and stores the attachment as jpg", async () => {
  const photo = { bytes: TINY_JPEG, mime: "image/webp" };
  const rendered = await renderPdf({
    resume: { basics: { name: "Mime Example" } },
    photo,
    concept: fixtureConceptWithoutPhoto(),
  });
  const { doc } = await loadCvPdf(rendered.bytes);
  const extracted = extractPhoto(doc);

  assertEquals(extracted?.mime, MIME_JPEG);
  assertEquals([...(extracted?.bytes ?? [])], [...TINY_JPEG]);
});

Deno.test("invalid png bytes throw a string while invalid jpeg bytes throw an Error", async () => {
  const renderPng = () =>
    renderPdf({
      resume: { basics: { name: "Bad Png" } },
      photo: { bytes: new Uint8Array([1, 2, 3]), mime: MIME_PNG },
    });
  const renderJpeg = () =>
    renderPdf({
      resume: { basics: { name: "Bad Jpeg" } },
      photo: { bytes: new Uint8Array([1, 2, 3]), mime: MIME_JPEG },
    });

  assertEquals(await thrownKind(renderPng), "string");
  assertEquals(await errorMessage(renderPng), "The input is not a PNG file!");
  assertEquals(await thrownKind(renderJpeg), "object");
  assertEquals(await errorMessage(renderJpeg), "SOI not found in JPEG");
});

Deno.test("import accepts corrupted photo bytes because only mime and size are checked", async () => {
  await withTempDirs(async () => {
    const corrupted = new Uint8Array([1, 2, 3]);
    const bytes = await pdfWithConcept(fixtureConcept(), [
      {
        name: photoAttachmentName(PHOTO_EXTENSION[MIME_PNG]),
        bytes: corrupted,
        mime: MIME_PNG,
      },
    ]);
    const imported = await importCvPdf(bytes);
    const answer = imported.concept.answers[QID.photo] as { file?: unknown };
    if (!isString(answer.file)) {
      throw new Error("foto-antwoord ontbreekt");
    }

    assertEquals([...(await loadPhoto(answer.file) ?? [])], [...corrupted]);
  });
});

Deno.test("import rejects an oversized photo attachment with the photo size message", async () => {
  await withTempDirs(async () => {
    const bytes = await pdfWithConcept(fixtureConcept(), [
      {
        name: photoAttachmentName(PHOTO_EXTENSION[MIME_PNG]),
        bytes: new Uint8Array(MAX_PHOTO_BYTES + 1),
        mime: MIME_PNG,
      },
    ]);

    assertEquals(
      await errorMessage(() => importCvPdf(bytes)),
      "De foto is groter dan 5 MB.",
    );
  });
});

Deno.test("readPhotoFor derives the mime type from the file extension instead of the answer", async () => {
  await withTempDirs(async () => {
    const file = "fixture-wrong-extension.jpg";
    await Deno.writeFile(photoPath(file), TINY_PNG);
    const concept = fixtureConcept();
    concept.answers[QID.photo] = { file, mime: MIME_PNG };

    const photo = await readPhotoFor(concept);
    assertEquals(photo?.mime, MIME_JPEG);
    assertEquals([...(photo?.bytes ?? [])], [...TINY_PNG]);
  });
});

Deno.test("readPhotoFor silently returns undefined when the photo file is missing", async () => {
  await withTempDirs(async () => {
    const concept = fixtureConcept();
    assertEquals(await readPhotoFor(concept), undefined);
  });
});

Deno.test("the jpeg photo bytes survive rendering and attachment extraction unchanged", async () => {
  const photo = jpegPhoto();
  const rendered = await renderPdf({
    resume: { basics: { name: "Jpeg Example" } },
    photo,
    concept: fixtureConceptWithoutPhoto(),
  });
  const { doc } = await loadCvPdf(rendered.bytes);
  const extracted = extractPhoto(doc);

  assertEquals(extracted?.mime, MIME_JPEG);
  assertEquals([...(extracted?.bytes ?? [])], [...photo.bytes]);
});
