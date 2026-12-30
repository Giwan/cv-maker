import { assertEquals } from "./assert.ts";
import {
  createImportSummaryParts,
  createStoredDateText,
} from "../src/locales/ui-format.ts";

Deno.test("createStoredDateText: returns the unknown label for missing or invalid dates", () => {
  const storedDateText = createStoredDateText("en-GB", "unknown");
  assertEquals(storedDateText(undefined), "unknown");
  assertEquals(storedDateText(""), "unknown");
  assertEquals(storedDateText("not-a-date"), "unknown");
});

Deno.test("createStoredDateText: formats a valid date in the given locale", () => {
  const storedDateText = createStoredDateText("en-GB", "unknown");
  const updatedAt = "2024-03-01T12:00:00.000Z";
  assertEquals(
    storedDateText(updatedAt),
    new Date(updatedAt).toLocaleString("en-GB"),
  );
});

Deno.test("createImportSummaryParts: lists only the non-empty changes", () => {
  const importSummaryParts = createImportSummaryParts({
    added: "added",
    changed: "changed",
    removed: "removed",
  });
  assertEquals(
    importSummaryParts({ added: ["a", "b"], changed: ["c"], removed: [] }),
    ["2 added", "1 changed"],
  );
  assertEquals(
    importSummaryParts({ added: [], changed: [], removed: ["x"] }),
    ["1 removed"],
  );
  assertEquals(importSummaryParts({ added: [], changed: [], removed: [] }), []);
});
