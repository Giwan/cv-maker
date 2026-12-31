import type { Element } from "deno-dom";
import { assert } from "./assert.ts";
import { GROUP_FOCUS } from "../src/constants/fields.ts";
import { UI_CLASS } from "../src/constants/ui.ts";
import { focusGroupTarget } from "../src/ui-preact/fields/group-focus.ts";
import type { GroupFocusRequest } from "../src/types/ui/fields.ts";
import {
  createPreactDocument,
  focusedInHarness,
  focusIn,
} from "./preact-harness.ts";

function buildGroupDom(
  doc: ReturnType<typeof createPreactDocument>,
  options: { instances: number; addButton: boolean; screenTitle: boolean },
) {
  const root = doc.createElement("div");
  for (let index = 0; index < options.instances; index += 1) {
    const block = doc.createElement("div");
    block.setAttribute("class", UI_CLASS.groupInstance);
    const head = doc.createElement("div");
    head.setAttribute("class", UI_CLASS.groupInstanceHead);
    const remove = doc.createElement("button");
    remove.setAttribute("class", `remove-${index}`);
    head.appendChild(remove);
    block.appendChild(head);
    const input = doc.createElement("input");
    input.setAttribute("class", `field-${index}`);
    block.appendChild(input);
    root.appendChild(block);
  }
  if (options.addButton) {
    const add = doc.createElement("button");
    add.setAttribute("class", UI_CLASS.groupAdd);
    root.appendChild(add);
  }
  doc.body.appendChild(root);
  if (options.screenTitle) {
    const title = doc.createElement("h1");
    title.setAttribute("class", UI_CLASS.screenTitle);
    doc.body.appendChild(title);
  }
  return root;
}

function focus(request: GroupFocusRequest, root: Element | null): void {
  focusGroupTarget(root as unknown as HTMLElement | null, request);
}

Deno.test("focusGroupTarget: focuses the first field of the new instance", () => {
  const doc = createPreactDocument();
  const root = buildGroupDom(doc, {
    instances: 2,
    addButton: true,
    screenTitle: true,
  });

  focus({ kind: GROUP_FOCUS.newInstance }, root);
  assert(
    focusedInHarness() === root.querySelector(`.field-1`),
    "the last instance field must be focused",
  );
});

Deno.test("focusGroupTarget: falls back to the screen title without instances", () => {
  const doc = createPreactDocument();
  const root = buildGroupDom(doc, {
    instances: 0,
    addButton: false,
    screenTitle: true,
  });

  focus({ kind: GROUP_FOCUS.newInstance }, root);
  assert(
    focusedInHarness() === doc.querySelector(`.${UI_CLASS.screenTitle}`),
    "the screen title must be focused when there is no instance",
  );
});

Deno.test("focusGroupTarget: focuses the remove button of the given index", () => {
  const doc = createPreactDocument();
  const root = buildGroupDom(doc, {
    instances: 2,
    addButton: true,
    screenTitle: true,
  });

  focus({ kind: GROUP_FOCUS.removeInstance, index: 0 }, root);
  assert(
    focusedInHarness() === root.querySelector(`.remove-0`),
    "the indexed remove button must be focused",
  );
});

Deno.test("focusGroupTarget: falls back to the title for a missing index", () => {
  const doc = createPreactDocument();
  const root = buildGroupDom(doc, {
    instances: 1,
    addButton: true,
    screenTitle: true,
  });

  focus({ kind: GROUP_FOCUS.removeInstance, index: 5 }, root);
  assert(
    focusedInHarness() === doc.querySelector(`.${UI_CLASS.screenTitle}`),
    "an out-of-range index must fall back to the screen title",
  );
});

Deno.test("focusGroupTarget: focuses the add button for controls", () => {
  const doc = createPreactDocument();
  const root = buildGroupDom(doc, {
    instances: 1,
    addButton: true,
    screenTitle: true,
  });

  focus({ kind: GROUP_FOCUS.controls }, root);
  assert(
    focusedInHarness() === root.querySelector(`.${UI_CLASS.groupAdd}`),
    "the add button must be focused when present",
  );
});

Deno.test("focusGroupTarget: focuses the last remove button without an add button", () => {
  const doc = createPreactDocument();
  const root = buildGroupDom(doc, {
    instances: 2,
    addButton: false,
    screenTitle: true,
  });

  focus({ kind: GROUP_FOCUS.controls }, root);
  assert(
    focusedInHarness() === root.querySelector(`.remove-1`),
    "the last remove button must be focused without an add button",
  );
});

Deno.test("focusGroupTarget: falls back to the title without any control", () => {
  const doc = createPreactDocument();
  const root = buildGroupDom(doc, {
    instances: 0,
    addButton: false,
    screenTitle: true,
  });

  focus({ kind: GROUP_FOCUS.controls }, root);
  assert(
    focusedInHarness() === doc.querySelector(`.${UI_CLASS.screenTitle}`),
    "the screen title must be focused without any control",
  );
});

Deno.test("focusGroupTarget: does nothing without a root", () => {
  const doc = createPreactDocument();
  const root = buildGroupDom(doc, {
    instances: 1,
    addButton: true,
    screenTitle: true,
  });
  const field = root.querySelector(`.field-0`);
  focusIn(field);

  focus({ kind: GROUP_FOCUS.controls }, null);
  assert(
    focusedInHarness() === field,
    "a null root must not move the focus",
  );
});
