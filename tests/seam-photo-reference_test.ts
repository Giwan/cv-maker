import { assert, assertEquals } from "./assert.ts";
import {
  FIXTURE_PHOTO_FILE,
  fixtureConcept,
  resolvedFixtureQuestions,
  withTempDirs,
} from "./char-pdf-fixtures.ts";
import { PHOTO_REFERENCE_SCHEME } from "../src/constants/media.ts";
import { joinPath, photoPath } from "../src/paths.ts";
import { isWindows } from "../src/platform.ts";
import { toResume } from "../src/resume.ts";
import { desktopPhotoReference } from "../src/runtime/desktop/photo-reference.ts";
import { dependencyClosure, readSourceFiles } from "./source-scan.ts";

function customPhotoPath(resume: ReturnType<typeof toResume>): unknown {
  return (resume.basics.custom as Record<string, unknown>).photoPath;
}

Deno.test("the pure resume mapping emits a portable photo reference", () => {
  const resume = toResume(fixtureConcept(), resolvedFixtureQuestions());
  const expected = `${PHOTO_REFERENCE_SCHEME}${FIXTURE_PHOTO_FILE}`;

  assertEquals(resume.basics.image, expected);
  assertEquals(customPhotoPath(resume), expected);
});

Deno.test("the desktop adapter resolves the reference to the legacy path and file URI", async () => {
  await withTempDirs(({ dataDir }) => {
    const reference = desktopPhotoReference(FIXTURE_PHOTO_FILE);
    const expectedPath = joinPath(dataDir, FIXTURE_PHOTO_FILE);
    const uriPath = expectedPath.replace(/\\/g, "/");
    const prefix = isWindows() ? "file:///" : "file://";
    const resume = toResume(
      fixtureConcept(),
      resolvedFixtureQuestions(),
      desktopPhotoReference,
    );

    assertEquals(reference.path, expectedPath);
    assertEquals(reference.path, photoPath(FIXTURE_PHOTO_FILE));
    assertEquals(reference.image, `${prefix}${uriPath}`);
    assertEquals(resume.basics.image, reference.image);
    assertEquals(customPhotoPath(resume), reference.path);
    return Promise.resolve();
  });
});

Deno.test("the pure resume dependency closure contains no path or platform module", async () => {
  const closure = dependencyClosure(await readSourceFiles(), ["src/resume.ts"]);

  assert(!closure.includes("src/paths.ts"));
  assert(!closure.includes("src/platform.ts"));
  assert(!closure.includes("src/env.ts"));
});
