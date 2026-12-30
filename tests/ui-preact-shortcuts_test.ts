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
    code: "",
    ctrlKey: false,
    altKey: false,
    metaKey: false,
    typing: false,
    ...overrides,
  };
}

function altKey(key: string): ShortcutKeyInput {
  return keyInput({ key, code: key, altKey: true });
}

function altCode(code: string): ShortcutKeyInput {
  return keyInput({ code, altKey: true });
}

function openContext(): ShortcutContext {
  return {
    canGoNext: true,
    canGoPrevious: true,
    canAddItem: true,
    canPreviewToggle: true,
    canListen: true,
  };
}

function closedContext(): ShortcutContext {
  return {
    canGoNext: false,
    canGoPrevious: false,
    canAddItem: false,
    canPreviewToggle: false,
    canListen: false,
  };
}

Deno.test("shortcut map: alt+arrow right goes to the next step", () => {
  assertEquals(
    shortcutActionFor(altKey(ARROW_KEY.right), openContext()),
    SHORTCUT_ACTION.nextStep,
  );
});

Deno.test("shortcut map: alt+arrow left goes to the previous step", () => {
  assertEquals(
    shortcutActionFor(altKey(ARROW_KEY.left), openContext()),
    SHORTCUT_ACTION.previousStep,
  );
});

Deno.test("shortcut map: alt+a adds a repeatable item", () => {
  assertEquals(
    shortcutActionFor(altCode("KeyA"), openContext()),
    SHORTCUT_ACTION.addItem,
  );
});

Deno.test("shortcut map: alt+p toggles the preview pane", () => {
  assertEquals(
    shortcutActionFor(altCode("KeyP"), openContext()),
    SHORTCUT_ACTION.previewToggle,
  );
});

Deno.test("shortcut map: alt+l toggles read aloud", () => {
  assertEquals(
    shortcutActionFor(altCode("KeyL"), openContext()),
    SHORTCUT_ACTION.listen,
  );
});

Deno.test("shortcut map: letter chords match the physical key, not the typed glyph", () => {
  const context = openContext();
  assertEquals(
    shortcutActionFor(
      keyInput({ key: "å", code: "KeyA", altKey: true }),
      context,
    ),
    SHORTCUT_ACTION.addItem,
  );
});

Deno.test("shortcut map: a chord without alt does not fire", () => {
  const context = openContext();
  assertEquals(
    shortcutActionFor(
      keyInput({ key: ARROW_KEY.right, code: "ArrowRight" }),
      context,
    ),
    null,
  );
  assertEquals(
    shortcutActionFor(
      keyInput({ code: "KeyA", ctrlKey: true, altKey: true }),
      context,
    ),
    null,
  );
  assertEquals(
    shortcutActionFor(
      keyInput({ code: "KeyP", metaKey: true, altKey: true }),
      context,
    ),
    null,
  );
});

Deno.test("shortcut map: chords never fire while typing in a field", () => {
  const context = openContext();
  for (
    const input of [
      altKey(ARROW_KEY.right),
      altKey(ARROW_KEY.left),
      altCode("KeyA"),
      altCode("KeyP"),
      altCode("KeyL"),
    ]
  ) {
    assertEquals(
      shortcutActionFor({ ...input, typing: true }, context),
      null,
      `chord ${input.code || input.key} fired while typing`,
    );
  }
});

Deno.test("shortcut map: unavailable actions stay silent", () => {
  const context = closedContext();
  assertEquals(shortcutActionFor(altKey(ARROW_KEY.right), context), null);
  assertEquals(shortcutActionFor(altKey(ARROW_KEY.left), context), null);
  assertEquals(shortcutActionFor(altCode("KeyA"), context), null);
  assertEquals(shortcutActionFor(altCode("KeyP"), context), null);
  assertEquals(shortcutActionFor(altCode("KeyL"), context), null);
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
    shortcutActionFor(keyInput({ key: "?", ctrlKey: true }), context),
    null,
  );
  assertEquals(
    shortcutActionFor(keyInput({ key: "?", altKey: true }), context),
    null,
  );
});

Deno.test("shortcut map: letter chords need their exact physical key", () => {
  const context = openContext();
  assertEquals(shortcutActionFor(altCode("KeyS"), context), null);
  assertEquals(shortcutActionFor(altCode("KeyE"), context), null);
  assertEquals(shortcutActionFor(altCode("KeyX"), context), null);
});

Deno.test("shortcut help: lists every action in spec order", () => {
  assertEquals(shortcutHelpActions(), [
    SHORTCUT_ACTION.previousStep,
    SHORTCUT_ACTION.nextStep,
    SHORTCUT_ACTION.addItem,
    SHORTCUT_ACTION.previewToggle,
    SHORTCUT_ACTION.listen,
    SHORTCUT_ACTION.help,
  ]);
});

Deno.test("shortcut help: chord labels name modifiers and keys", () => {
  assertEquals(shortcutKeysLabel(SHORTCUT_ACTION.previousStep), "Alt+←");
  assertEquals(shortcutKeysLabel(SHORTCUT_ACTION.nextStep), "Alt+→");
  assertEquals(shortcutKeysLabel(SHORTCUT_ACTION.addItem), "Alt+A");
  assertEquals(shortcutKeysLabel(SHORTCUT_ACTION.previewToggle), "Alt+P");
  assertEquals(shortcutKeysLabel(SHORTCUT_ACTION.listen), "Alt+L");
  assertEquals(shortcutKeysLabel(SHORTCUT_ACTION.help), "?");
});

Deno.test("shortcut map: unknown keys never produce an action", () => {
  assertEquals(shortcutActionFor(altCode("KeyX"), openContext()), null);
  assertEquals(
    shortcutActionFor(keyInput({ key: "Enter", code: "Enter" }), openContext()),
    null,
  );
});
