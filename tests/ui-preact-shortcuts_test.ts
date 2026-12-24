import { assertEquals } from "./assert.ts";
import { SHORTCUT_ACTION } from "../src/constants/shortcuts.ts";
import { ARROW_KEY } from "../src/constants/ui.ts";
import {
  shortcutActionFor,
  shortcutHelpActions,
  shortcutKeysLabel,
} from "../src/ui-preact/shortcuts.ts";
import type {
  ShortcutContext,
  ShortcutKeyInput,
} from "../src/types/ui/shortcuts.ts";

function keyInput(overrides: Partial<ShortcutKeyInput> = {}): ShortcutKeyInput {
  return {
    key: "",
    ctrlKey: false,
    altKey: false,
    metaKey: false,
    typing: false,
    ...overrides,
  };
}

function chord(key: string): ShortcutKeyInput {
  return keyInput({ key, ctrlKey: true, altKey: true });
}

function openContext(): ShortcutContext {
  return {
    canGoNext: true,
    canGoPrevious: true,
    canSave: true,
    canExport: true,
  };
}

function closedContext(): ShortcutContext {
  return {
    canGoNext: false,
    canGoPrevious: false,
    canSave: false,
    canExport: false,
  };
}

Deno.test("shortcut map: ctrl+alt+arrow right goes to the next step", () => {
  assertEquals(
    shortcutActionFor(chord(ARROW_KEY.right), openContext()),
    SHORTCUT_ACTION.nextStep,
  );
});

Deno.test("shortcut map: ctrl+alt+arrow left goes to the previous step", () => {
  assertEquals(
    shortcutActionFor(chord(ARROW_KEY.left), openContext()),
    SHORTCUT_ACTION.previousStep,
  );
});

Deno.test("shortcut map: ctrl+alt+s saves the draft", () => {
  assertEquals(
    shortcutActionFor(chord("s"), openContext()),
    SHORTCUT_ACTION.saveDraft,
  );
});

Deno.test("shortcut map: ctrl+alt+e exports the PDF", () => {
  assertEquals(
    shortcutActionFor(chord("e"), openContext()),
    SHORTCUT_ACTION.exportPdf,
  );
});

Deno.test("shortcut map: a chord without both modifiers does not fire", () => {
  const context = openContext();
  assertEquals(
    shortcutActionFor(
      keyInput({ key: ARROW_KEY.right, ctrlKey: true }),
      context,
    ),
    null,
  );
  assertEquals(
    shortcutActionFor(
      keyInput({ key: ARROW_KEY.right, altKey: true }),
      context,
    ),
    null,
  );
  assertEquals(
    shortcutActionFor(
      keyInput({ key: ARROW_KEY.right, metaKey: true, altKey: true }),
      context,
    ),
    null,
  );
});

Deno.test("shortcut map: chords never fire while typing in a field", () => {
  const context = openContext();
  for (const key of [ARROW_KEY.right, ARROW_KEY.left, "s", "e"]) {
    assertEquals(
      shortcutActionFor(
        keyInput({ key, ctrlKey: true, altKey: true, typing: true }),
        context,
      ),
      null,
      `chord ${key} fired while typing`,
    );
  }
});

Deno.test("shortcut map: unavailable actions stay silent", () => {
  const context = closedContext();
  assertEquals(shortcutActionFor(chord(ARROW_KEY.right), context), null);
  assertEquals(shortcutActionFor(chord(ARROW_KEY.left), context), null);
  assertEquals(shortcutActionFor(chord("s"), context), null);
  assertEquals(shortcutActionFor(chord("e"), context), null);
});

Deno.test("shortcut map: question mark opens help without modifiers", () => {
  assertEquals(
    shortcutActionFor(keyInput({ key: "?" }), closedContext()),
    SHORTCUT_ACTION.help,
  );
});

Deno.test("shortcut map: question mark with modifiers does not open help", () => {
  const context = openContext();
  assertEquals(
    shortcutActionFor(
      keyInput({ key: "?", ctrlKey: true }),
      context,
    ),
    null,
  );
  assertEquals(
    shortcutActionFor(
      keyInput({ key: "?", altKey: true }),
      context,
    ),
    null,
  );
});

Deno.test("shortcut map: an uppercase letter is not the save chord", () => {
  assertEquals(
    shortcutActionFor(chord("S"), openContext()),
    null,
  );
});

Deno.test("shortcut help: lists every action in a stable order", () => {
  assertEquals(shortcutHelpActions(), [
    SHORTCUT_ACTION.nextStep,
    SHORTCUT_ACTION.previousStep,
    SHORTCUT_ACTION.saveDraft,
    SHORTCUT_ACTION.exportPdf,
    SHORTCUT_ACTION.help,
  ]);
});

Deno.test("shortcut help: chord labels name modifiers and keys", () => {
  assertEquals(shortcutKeysLabel(SHORTCUT_ACTION.nextStep), "Ctrl+Alt+→");
  assertEquals(shortcutKeysLabel(SHORTCUT_ACTION.previousStep), "Ctrl+Alt+←");
  assertEquals(shortcutKeysLabel(SHORTCUT_ACTION.saveDraft), "Ctrl+Alt+S");
  assertEquals(shortcutKeysLabel(SHORTCUT_ACTION.exportPdf), "Ctrl+Alt+E");
  assertEquals(shortcutKeysLabel(SHORTCUT_ACTION.help), "?");
});

Deno.test("shortcut map: unknown keys never produce an action", () => {
  assertEquals(shortcutActionFor(chord("x"), openContext()), null);
  assertEquals(
    shortcutActionFor(keyInput({ key: "Enter" }), openContext()),
    null,
  );
});
