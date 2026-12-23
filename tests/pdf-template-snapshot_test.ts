import { assertEquals } from "./assert.ts";
import {
  contentSnapshot,
  SNAPSHOT_RESUMES,
  snapshotUrl,
} from "./pdf-snapshot.ts";
import { renderPdf } from "../src/pdf.ts";

for (const [name, resume] of Object.entries(SNAPSHOT_RESUMES)) {
  Deno.test(`de klassieke sjabloon blijft gelijk aan de snapshot: ${name}`, async () => {
    const { bytes } = await renderPdf({ resume });
    const expected = await Deno.readTextFile(snapshotUrl(name));
    assertEquals(await contentSnapshot(bytes), expected);
  });
}
