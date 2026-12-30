import type { Element } from "deno-dom";
import { h } from "preact";
import { assert, assertEquals, assertIncludes } from "./assert.ts";
import {
  PERSISTENCE_KIND,
  STORAGE_MODE,
} from "../src/constants/browser-storage.ts";
import { CHECK_CIRCLE_ICON_PATH } from "../src/constants/icons.ts";
import { UI_ERROR } from "../src/constants/errors.ts";
import { BRITISH_ENGLISH_LOCALE } from "../src/constants/locale.ts";
import { UI_EN_GB } from "../src/locales/ui-en-GB.ts";
import { StorageControl } from "../src/ui-preact/storage-control.tsx";
import type { BrowserStorageState } from "../src/types/browser-storage.ts";
import {
  clickIn,
  createPreactDocument,
  disabledOf,
  renderInto,
} from "./preact-harness.ts";
import { browserStorageStateFixture } from "./session-fixtures.ts";

function renderControl(
  state: BrowserStorageState,
  handlers: { onRemember?: () => void; onTemporary?: () => void } = {},
): Element {
  const doc = createPreactDocument();
  return renderInto(
    doc,
    h(StorageControl, {
      state,
      onRemember: handlers.onRemember ?? (() => {}),
      onTemporary: handlers.onTemporary ?? (() => {}),
    }),
    BRITISH_ENGLISH_LOCALE,
  );
}

function buttonWithText(root: Element, text: string): Element {
  const found = [...root.querySelectorAll("button")].find((button) =>
    button.textContent.trim() === text
  );
  if (!found) throw new Error(`knop '${text}' ontbreekt in de testfixture`);
  return found;
}

Deno.test("StorageControl: temporary mode offers saving on this device", async () => {
  let remembered = false;
  const root = renderControl(browserStorageStateFixture(), {
    onRemember: () => {
      remembered = true;
    },
  });

  assert(
    root.textContent.includes(UI_EN_GB.storage.stateTemporary),
    "temporary mode must show the temporary state label",
  );
  const action = buttonWithText(root, UI_EN_GB.storage.rememberLabel);
  assertEquals(
    action.getAttribute("class")?.includes("storage-action--primary"),
    true,
    "the remember action must be the primary action",
  );
  await clickIn(action);
  assertEquals(remembered, true, "the action must call onRemember");
});

Deno.test("StorageControl: remembered mode asks before withdrawing", async () => {
  let withdrew = false;
  const root = renderControl(
    browserStorageStateFixture({ storageMode: STORAGE_MODE.remembered }),
    {
      onTemporary: () => {
        withdrew = true;
      },
    },
  );

  assert(
    root.textContent.includes(UI_EN_GB.storage.stateBrowserRemembered),
    "remembered mode must show the in-browser state label",
  );
  assertEquals(
    root.querySelector(".storage-action--primary"),
    null,
    "the withdraw action must not be primary",
  );
  const stateIcon = root.querySelector(".storage-footnote__icon");
  assertEquals(
    stateIcon?.querySelector("path")?.getAttribute("d"),
    CHECK_CIRCLE_ICON_PATH,
    "the remembered state must show a check circle",
  );
  assertIncludes(
    stateIcon?.getAttribute("class") ?? "",
    "storage-footnote__icon--saved",
    "the remembered state icon must carry the saved style hook",
  );
  await clickIn(buttonWithText(root, UI_EN_GB.storage.temporaryLabel));
  assert(
    root.querySelector("dialog") != null,
    "the withdraw action must open the confirmation dialog",
  );
  assert(
    root.textContent.includes(UI_EN_GB.storage.withdrawTitle),
    "the dialog must show the withdraw title",
  );
  assertEquals(withdrew, false, "the dialog must not withdraw yet");
});

Deno.test("StorageControl: cancelling the withdrawal keeps storage", async () => {
  let withdrew = false;
  const root = renderControl(
    browserStorageStateFixture({ storageMode: STORAGE_MODE.remembered }),
    {
      onTemporary: () => {
        withdrew = true;
      },
    },
  );

  await clickIn(buttonWithText(root, UI_EN_GB.storage.temporaryLabel));
  await clickIn(buttonWithText(root, UI_EN_GB.storage.withdrawCancelLabel));
  assertEquals(
    root.querySelector("dialog"),
    null,
    "cancel must close the dialog",
  );
  assertEquals(withdrew, false, "cancel must not call onTemporary");
});

Deno.test("StorageControl: confirming the withdrawal calls onTemporary", async () => {
  let withdrew = false;
  const root = renderControl(
    browserStorageStateFixture({ storageMode: STORAGE_MODE.remembered }),
    {
      onTemporary: () => {
        withdrew = true;
      },
    },
  );

  await clickIn(buttonWithText(root, UI_EN_GB.storage.temporaryLabel));
  await clickIn(buttonWithText(root, UI_EN_GB.storage.withdrawConfirmLabel));
  assertEquals(withdrew, true, "confirm must call onTemporary");
  assertEquals(
    root.querySelector("dialog"),
    null,
    "confirm must close the dialog",
  );
});

Deno.test("StorageControl: a saving persistence disables the action", () => {
  const state: BrowserStorageState = {
    ...browserStorageStateFixture(),
    persistence: {
      kind: PERSISTENCE_KIND.saving,
      startedAt: "2026-01-01T00:00:00.000Z",
    },
  };
  const root = renderControl(state);

  const busyLabel = UI_EN_GB.storage.busyLabels[PERSISTENCE_KIND.saving];
  if (!busyLabel) throw new Error("busy label ontbreekt in de testfixture");
  const action = buttonWithText(root, busyLabel);
  assertEquals(
    disabledOf(action),
    true,
    "the action must be disabled while saving",
  );
});

Deno.test("StorageControl: a clearing persistence shows its busy label", () => {
  const state: BrowserStorageState = {
    ...browserStorageStateFixture(),
    persistence: { kind: PERSISTENCE_KIND.clearing },
  };
  const root = renderControl(state);

  const busyLabel = UI_EN_GB.storage.busyLabels[PERSISTENCE_KIND.clearing];
  if (!busyLabel) throw new Error("busy label ontbreekt in de testfixture");
  assertEquals(
    disabledOf(buttonWithText(root, busyLabel)),
    true,
    "the action must be disabled while clearing",
  );
});

Deno.test("StorageControl: a failed persistence shows the error", () => {
  const state: BrowserStorageState = {
    ...browserStorageStateFixture(),
    persistence: {
      kind: PERSISTENCE_KIND.saveFailed,
      code: UI_ERROR.invalidConcept,
      retriable: true,
    },
  };
  const root = renderControl(state);

  assert(
    root.textContent.includes(UI_EN_GB.errors[UI_ERROR.invalidConcept]()),
    "a failed persistence must show the matching error",
  );
});
