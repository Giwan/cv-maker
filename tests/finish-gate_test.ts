import { assertEquals } from "./assert.ts";
import { SCHEMA_VERSION } from "../src/constants/schema.ts";
import { UI_EN_GB } from "../src/locales/ui-en-GB.ts";
import type { ConceptFile } from "../src/types/session.ts";
import type { ExportServices } from "../src/types/ui/export.ts";
import {
  finishActionDisabled,
  finishGateHint,
  privacyBodyText,
} from "../src/ui-preact/finish-gate.ts";

const concept: ConceptFile = {
  schemaVersion: SCHEMA_VERSION,
  questions: { id: "set", version: 1 },
  answers: {},
  ui: { lastStepId: "step" },
  meta: { createdAt: "2024-01-01", updatedAt: "2024-01-01", appVersion: "1" },
};

function exportServices(
  current: boolean,
  anyExport: boolean,
): ExportServices {
  return {
    hasCurrentExportForDraft: () => current,
    hasExportForDraft: () => anyExport,
    hasUnexportedAnswers: () => false,
    port: {
      writesBeforeReturning: false,
      exportPdf: () => Promise.resolve(null),
    },
  };
}

Deno.test("finishGateHint: no export services means no hint", () => {
  assertEquals(finishGateHint(concept, undefined, UI_EN_GB), null);
});

Deno.test("finishGateHint: a current export means no hint", () => {
  assertEquals(
    finishGateHint(concept, exportServices(true, true), UI_EN_GB),
    null,
  );
});

Deno.test("finishGateHint: a stale export asks for a new PDF", () => {
  assertEquals(
    finishGateHint(concept, exportServices(false, true), UI_EN_GB),
    UI_EN_GB.finish.exportStaleHint,
  );
});

Deno.test("finishGateHint: no export asks for the first PDF", () => {
  assertEquals(
    finishGateHint(concept, exportServices(false, false), UI_EN_GB),
    UI_EN_GB.finish.exportRequiredHint,
  );
});

Deno.test("finishActionDisabled: busy or a hint disables the action", () => {
  assertEquals(finishActionDisabled(true, null), true);
  assertEquals(finishActionDisabled(false, "hint"), true);
  assertEquals(finishActionDisabled(false, null), false);
});

Deno.test("privacyBodyText: shows the hint or the default description", () => {
  assertEquals(privacyBodyText("hint", UI_EN_GB), "hint");
  assertEquals(
    privacyBodyText(null, UI_EN_GB),
    UI_EN_GB.finish.privacyDescription,
  );
});
