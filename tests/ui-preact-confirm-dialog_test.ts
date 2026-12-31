import type { Document, Element } from "deno-dom";
import { h } from "preact";
import { useState } from "preact/hooks";
import { assert, assertEquals } from "./assert.ts";
import {
  clickIn,
  createPreactDocument,
  flushEffects,
  focusedInHarness,
  focusIn,
  renderInto,
} from "./preact-harness.ts";
import { BUTTON_CLASS, DIALOG_KEY } from "../src/constants/ui.ts";
import { ConfirmDialog } from "../src/ui-preact/confirm-dialog.tsx";

const CONTENT = {
  title: "Gegevens wissen?",
  message: "Alleen de pdf blijft over.",
  confirmLabel: "Ja, afronden",
  cancelLabel: "Annuleren",
};

function keydown(key: string, shiftKey = false): Event {
  const event = new Event("keydown", {
    bubbles: true,
    cancelable: true,
  }) as Event & {
    key: string;
    shiftKey: boolean;
  };
  event.key = key;
  event.shiftKey = shiftKey;
  return event;
}

function patchActiveElement(doc: Document) {
  let active: Element | null = null;
  Object.defineProperty(doc, "activeElement", {
    get: () => active,
    configurable: true,
  });
  return {
    setActive(element: Element | null): void {
      active = element;
    },
  };
}

function must(element: Element | null, what: string): Element {
  if (!element) throw new Error(`${what} ontbreekt in de testfixture`);
  return element;
}

function panel(root: Element): Element {
  return must(root.querySelector("dialog"), "dialoog");
}

function dialogButtons(root: Element): Element[] {
  return [...root.querySelectorAll("dialog button")] as Element[];
}

function dialogProps(overrides: Record<string, unknown> = {}) {
  return {
    title: CONTENT.title,
    message: CONTENT.message,
    confirmLabel: CONTENT.confirmLabel,
    cancelLabel: CONTENT.cancelLabel,
    onConfirm: () => {},
    onCancel: () => {},
    ...overrides,
  };
}

function renderDialog(props: Record<string, unknown> = {}) {
  const doc = createPreactDocument();
  const root = renderInto(
    doc,
    h("div", {}, [
      h("button", { id: "sibling" }, "buiten de dialoog"),
      h(ConfirmDialog as never, dialogProps(props)) as never,
    ]) as never,
  );
  return { doc, root };
}

function pressOnPanel(root: Element, key: string, shiftKey = false): void {
  panel(root).dispatchEvent(keydown(key, shiftKey));
}

function cancelOnPanel(root: Element): Event {
  const event = new Event("cancel", { bubbles: true, cancelable: true });
  panel(root).dispatchEvent(event);
  return event;
}

Deno.test("dialog: exposes the native modal contract with title, message and two actions", async () => {
  const { root } = renderDialog();
  await flushEffects();
  const dialog = panel(root);
  assertEquals(dialog.getAttribute("open"), "");
  assertEquals(dialog.getAttribute("role"), null);
  assertEquals(dialog.getAttribute("aria-modal"), null);
  assertEquals(dialog.getAttribute("aria-labelledby"), "dialog-title");
  assertEquals(dialog.getAttribute("aria-describedby"), "dialog-message");
  assertEquals(dialog.querySelector("#dialog-title")?.tagName, "H1");
  assertEquals(
    dialog.querySelector("#dialog-title")?.textContent,
    CONTENT.title,
  );
  assertEquals(
    dialog.querySelector("#dialog-message")?.textContent,
    CONTENT.message,
  );
  const buttons = dialogButtons(root);
  assertEquals(buttons.length, 2);
  assertEquals(buttons[0].textContent, CONTENT.cancelLabel);
  assertEquals(buttons[1].textContent, CONTENT.confirmLabel);
  assertEquals(buttons[1].getAttribute("class"), BUTTON_CLASS.filled);
});

Deno.test("dialog: initial focus lands on the cancel button for the destructive confirm", async () => {
  const { root } = renderDialog();
  await flushEffects();
  const [cancel] = dialogButtons(root);
  assert(focusedInHarness() === cancel);
});

Deno.test("dialog: native modal opening does not manually inert the background", async () => {
  const doc = createPreactDocument();
  function Harness() {
    const [open, setOpen] = useState(true);
    return h("div", {}, [
      h("button", { id: "sibling" }, "buiten de dialoog"),
      h("div", { id: "already-inert", inert: "inert" }),
      open
        ? h(
          ConfirmDialog as never,
          dialogProps({
            onCancel: () => setOpen(false),
          }),
        ) as never
        : null,
    ]);
  }
  const root = renderInto(doc, h(Harness as never, {}) as never);
  await flushEffects();
  const sibling = must(root.querySelector("#sibling"), "sibling");
  const alreadyInert = must(
    root.querySelector("#already-inert"),
    "already inert",
  );
  assertEquals(panel(root).getAttribute("open"), "");
  assertEquals(sibling.getAttribute("inert"), null);
  assertEquals(alreadyInert.getAttribute("inert"), "inert");
  await clickIn(dialogButtons(root)[0]);
  await flushEffects();
  assertEquals(root.querySelector("dialog"), null);
  assertEquals(sibling.getAttribute("inert"), null);
  assertEquals(alreadyInert.getAttribute("inert"), "inert");
});

for (
  const feedback of [
    {},
    { error: "Opslaan mislukt" },
    { notice: "Even geduld" },
    { error: "Opslaan mislukt", notice: "Even geduld" },
  ]
) {
  Deno.test(`dialog: feedback roles for ${JSON.stringify(feedback)}`, async () => {
    const { root } = renderDialog(feedback);
    await flushEffects();
    assertEquals(
      root.querySelector('[role="alert"]')?.textContent,
      feedback.error,
    );
    assertEquals(
      root.querySelector('[role="status"]')?.textContent,
      feedback.notice,
    );
  });
}

Deno.test("dialog: optional save button invokes its own action", async () => {
  let saves = 0;
  const save = { label: "Opslaan", onSave: () => saves++ };
  const { root } = renderDialog({ save });
  await flushEffects();
  const [, confirm, button] = dialogButtons(root);
  assertEquals(confirm.getAttribute("class"), BUTTON_CLASS.text);
  assertEquals(button.getAttribute("class"), BUTTON_CLASS.filled);
  assertEquals(button.textContent, save.label);
  await clickIn(button);
  assertEquals(saves, 1);
});

Deno.test("dialog: a cancel request cancels while the parent owns closing", async () => {
  let cancels = 0;
  const { root } = renderDialog({
    onCancel: () => {
      cancels += 1;
    },
  });
  await flushEffects();
  const event = cancelOnPanel(root);
  await flushEffects();
  assertEquals(cancels, 1);
  assertEquals(event.defaultPrevented, true);
});

Deno.test("dialog: a cancel request is prevented without cancelling while busy", async () => {
  let cancels = 0;
  const { root } = renderDialog({
    busy: true,
    onCancel: () => {
      cancels += 1;
    },
  });
  await flushEffects();
  const event = cancelOnPanel(root);
  await flushEffects();
  assertEquals(cancels, 0);
  assertEquals(event.defaultPrevented, true);
  assertEquals(panel(root).getAttribute("open"), "");
});

Deno.test("dialog: Tab on the last action wraps to the first", async () => {
  const { root } = renderDialog();
  await flushEffects();
  const [cancel, confirm] = dialogButtons(root);
  focusIn(confirm);
  pressOnPanel(root, DIALOG_KEY.tab);
  await flushEffects();
  assert(focusedInHarness() === cancel);
});

Deno.test("dialog: Shift+Tab on the first action wraps to the last", async () => {
  const { root } = renderDialog();
  await flushEffects();
  const [cancel, confirm] = dialogButtons(root);
  focusIn(cancel);
  pressOnPanel(root, DIALOG_KEY.tab, true);
  await flushEffects();
  assert(focusedInHarness() === confirm);
});

Deno.test("dialog: Tab between actions leaves natural focus movement alone", async () => {
  const save = { label: "Opslaan", onSave: () => {} };
  const { root } = renderDialog({ save });
  await flushEffects();
  const [, confirm] = dialogButtons(root);
  focusIn(confirm);
  pressOnPanel(root, DIALOG_KEY.tab);
  await flushEffects();
  assert(focusedInHarness() === confirm);
});

Deno.test("dialog: closing returns focus to the element that opened the dialog", async () => {
  const doc = createPreactDocument();
  const active = patchActiveElement(doc);
  function Harness() {
    const [open, setOpen] = useState(true);
    return h("div", {}, [
      h("button", { id: "opener" }, "open de dialoog"),
      open
        ? h(
          ConfirmDialog as never,
          dialogProps({
            onCancel: () => setOpen(false),
          }),
        ) as never
        : null,
    ]);
  }
  const root = renderInto(doc, h(Harness as never, {}) as never);
  const opener = must(root.querySelector("#opener"), "opener");
  active.setActive(opener);
  await flushEffects();
  const events: string[] = [];
  const dialogRecord = panel(root) as unknown as Record<string, unknown>;
  const close = dialogRecord.close as () => void;
  dialogRecord.close = () => {
    events.push("close");
    close();
  };
  const openerRecord = opener as unknown as Record<string, unknown>;
  const focus = openerRecord.focus as () => void;
  openerRecord.focus = () => {
    events.push("focus");
    focus.call(opener);
  };
  await clickIn(dialogButtons(root)[0]);
  await flushEffects();
  assertEquals(root.querySelector("dialog"), null);
  assertEquals(events, ["close", "focus"]);
  assert(focusedInHarness() === opener);
});

Deno.test("dialog: the confirm action forwards the choice", async () => {
  let confirms = 0;
  const { root } = renderDialog({
    onConfirm: () => {
      confirms += 1;
    },
  });
  await flushEffects();
  await clickIn(dialogButtons(root)[1]);
  assertEquals(confirms, 1);
});

Deno.test("dialog: Escape and Tab never reach ancestor key handlers", async () => {
  const doc = createPreactDocument();
  let outerKeys = 0;
  const root = renderInto(
    doc,
    h("div", {
      onKeyDown: () => {
        outerKeys += 1;
      },
    }, h(ConfirmDialog as never, dialogProps()) as never) as never,
  );
  await flushEffects();
  pressOnPanel(root, DIALOG_KEY.escape);
  pressOnPanel(root, DIALOG_KEY.tab);
  await flushEffects();
  assertEquals(outerKeys, 0);
});
