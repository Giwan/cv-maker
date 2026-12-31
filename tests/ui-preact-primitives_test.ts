import type { ComponentChildren } from "preact";
import type { Element } from "deno-dom";
import { h } from "preact";
import { assertEquals } from "./assert.ts";
import { createPreactDocument, renderInto } from "./preact-harness.ts";
import { ARIA_ROLE, BUTTON_CLASS } from "../src/constants/ui.ts";
import { Card } from "../src/ui-preact/primitives/card.tsx";
import {
  Button,
  FilledButton,
  TextButton,
} from "../src/ui-preact/primitives/text-button.tsx";

function renderPrimitive(tree: ComponentChildren): Element {
  const doc = createPreactDocument();
  return renderInto(doc, tree);
}

Deno.test("TextButton composes its variant with a custom class", () => {
  const root = renderPrimitive(
    h(TextButton, {
      variant: "filled",
      className: "custom-action",
      label: "Save",
    }),
  );

  assertEquals(
    root.querySelector("button")?.getAttribute("class"),
    `${BUTTON_CLASS.filled} custom-action`,
  );
});

Deno.test("TextButton composes its default variant with a custom class", () => {
  const root = renderPrimitive(
    h(TextButton, { className: "custom-action", label: "Save" }),
  );

  assertEquals(
    root.querySelector("button")?.getAttribute("class"),
    `${BUTTON_CLASS.text} custom-action`,
  );
});

Deno.test("FilledButton accepts a custom class alongside its variant", () => {
  const root = renderPrimitive(
    h(FilledButton, { className: "custom-action", label: "Save" }),
  );

  assertEquals(
    root.querySelector("button")?.getAttribute("class"),
    `${BUTTON_CLASS.filled} custom-action`,
  );
});

Deno.test("Button renders a custom class without imposing a variant", () => {
  const root = renderPrimitive(
    h(Button, { className: "rail-step", label: "Contact" }),
  );

  assertEquals(
    root.querySelector("button")?.getAttribute("class"),
    "rail-step",
  );
});

Deno.test("Card composes its base class with a custom class", () => {
  const root = renderPrimitive(
    h(Card, { className: "card--full", children: "Content" }),
  );

  assertEquals(
    root.querySelector("div")?.getAttribute("class"),
    "card card--full",
  );
});

Deno.test("Card omits an empty custom class", () => {
  const root = renderPrimitive(h(Card, { className: "", children: "Content" }));

  assertEquals(root.querySelector("div")?.getAttribute("class"), "card");
});

Deno.test("Card forwards common semantics and field identity", () => {
  const root = renderPrimitive(
    h(Card, {
      className: "group-section",
      dataQid: "work",
      role: ARIA_ROLE.group,
      labelledBy: "work-title",
      describedBy: "work-help",
      children: "Content",
    }),
  );
  const card = root.querySelector("div");

  assertEquals(card?.getAttribute("class"), "card group-section");
  assertEquals(card?.getAttribute("data-qid"), "work");
  assertEquals(card?.getAttribute("role"), ARIA_ROLE.group);
  assertEquals(card?.getAttribute("aria-labelledby"), "work-title");
  assertEquals(card?.getAttribute("aria-describedby"), "work-help");
});
