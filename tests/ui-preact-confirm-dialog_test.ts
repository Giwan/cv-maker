import type { Document, Element } from "deno-dom";
import { h } from "preact";
import { useState } from "preact/hooks";
import { assert, assertEquals } from "./assert.ts";
import {
  clickIn,
  createPreactDocument,
  flushEffects,
  focusedInHarness,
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
  const event = new Event("keydown", { bubbles: true }) as Event & {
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

function dialogButtons(root: Element): Element[] {
  return [...root.querySelectorAll(".dialog button")] as Element[];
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
  must(root.querySelector('[role="dialog"]'), "dialoog").dispatchEvent(
    keydown(key, shiftKey),
  );
}

Deno.test("dialog: exposes the modal dialog contract with title, message and two actions", async () => {
  const { root } = renderDialog();
  await flushEffects();
  const panel = must(root.querySelector('[role="dialog"]'), "dialoog");
  assertEquals(panel.getAttribute("aria-modal"), "true");
  assertEquals(panel.getAttribute("aria-labelledby"), "dialog-title");
  assertEquals(panel.getAttribute("aria-describedby"), "dialog-message");
  assertEquals(
    panel.querySelector("#dialog-title")?.textContent,
    CONTENT.title,
  );
  assertEquals(
    panel.querySelector("#dialog-message")?.textContent,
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

Deno.test("dialog: the background becomes inert while the dialog is open and restores on close", async () => {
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
  assertEquals(alreadyInert.getAttribute("inert"), "inert");
  assertEquals(sibling.getAttribute("inert"), "");
  const panel = must(root.querySelector('[role="dialog"]'), "dialoog");
  assertEquals(panel.getAttribute("inert"), null);
  await clickIn(dialogButtons(root)[0]);
  await flushEffects();
  assertEquals(root.querySelector('[role="dialog"]'), null);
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

Deno.test("dialog: Escape cancels the dialog", async () => {
  let cancels = 0;
  const { root } = renderDialog({
    onCancel: () => {
      cancels += 1;
    },
  });
  await flushEffects();
  pressOnPanel(root, DIALOG_KEY.escape);
  await flushEffects();
  assertEquals(cancels, 1);
});

Deno.test("dialog: Tab on the last button traps focus back to the first", async () => {
  const { doc, root } = renderDialog();
  const active = patchActiveElement(doc);
  await flushEffects();
  const [cancel, confirm] = dialogButtons(root);
  active.setActive(confirm);
  pressOnPanel(root, DIALOG_KEY.tab);
  await flushEffects();
  assert(focusedInHarness() === cancel);
});

Deno.test("dialog: shift+Tab on the first button traps focus to the last", async () => {
  const { doc, root } = renderDialog();
  const active = patchActiveElement(doc);
  await flushEffects();
  const [cancel, confirm] = dialogButtons(root);
  active.setActive(cancel);
  pressOnPanel(root, DIALOG_KEY.tab, true);
  await flushEffects();
  assert(focusedInHarness() === confirm);
});

Deno.test("dialog: Tab in the middle of the dialog leaves natural focus movement alone", async () => {
  const { doc, root } = renderDialog();
  const active = patchActiveElement(doc);
  await flushEffects();
  const [cancel] = dialogButtons(root);
  active.setActive(cancel);
  const before = focusedInHarness();
  pressOnPanel(root, DIALOG_KEY.tab);
  await flushEffects();
  assert(focusedInHarness() === before);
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
  await clickIn(dialogButtons(root)[0]);
  await flushEffects();
  assertEquals(root.querySelector('[role="dialog"]'), null);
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

Deno.test("dialog: Escape and Tab stay inside the dialog and never reach ancestor handlers", async () => {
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
