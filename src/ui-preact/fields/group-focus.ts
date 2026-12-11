import { GROUP_FOCUS } from "../../constants/fields.ts";
import { UI_CLASS } from "../../constants/ui.ts";
import { cssClassSelector } from "../../css-selectors.ts";
import { isPresent } from "../../guards.ts";
import type {
  GroupFocusKind,
  GroupFocusRequest,
} from "../../types/ui/fields.ts";

function isNewInstanceFocus(kind: GroupFocusKind): boolean {
  return kind === GROUP_FOCUS.newInstance;
}

function isRemoveInstanceFocus(kind: GroupFocusKind): boolean {
  return kind === GROUP_FOCUS.removeInstance;
}

function instanceBlocks(root: HTMLElement): Element[] {
  return [...root.children].filter((element) =>
    element.classList.contains(UI_CLASS.groupInstance)
  );
}

function asFocusable(element: Element | null | undefined): HTMLElement | null {
  return isPresent(element) ? element as HTMLElement : null;
}

function firstFieldOf(block: Element): HTMLElement | null {
  return asFocusable(
    block.querySelector("input, select, textarea") ??
      block.querySelector("button"),
  );
}

function addButtonOf(root: HTMLElement): HTMLElement | null {
  return asFocusable(
    [...root.children].find((element) =>
      element.classList.contains(UI_CLASS.groupAdd)
    ),
  );
}

function removeButtonOf(block: Element): HTMLElement | null {
  return asFocusable(
    block.querySelector(
      `${cssClassSelector(UI_CLASS.groupInstanceHead)} button`,
    ),
  );
}

function lastRemoveButtonOf(root: HTMLElement): HTMLElement | null {
  const blocks = instanceBlocks(root);
  const last = blocks[blocks.length - 1];
  if (!isPresent(last)) return null;
  return removeButtonOf(last);
}

function focusScreenTitle(): void {
  const title = document.querySelector(cssClassSelector(UI_CLASS.screenTitle));
  if (isPresent(title)) (title as HTMLElement).focus({ preventScroll: true });
}

function focusOrTitle(target: HTMLElement | null): void {
  if (isPresent(target)) target.focus();
  else focusScreenTitle();
}

function focusNewInstance(root: HTMLElement): void {
  const blocks = instanceBlocks(root);
  const last = blocks[blocks.length - 1];
  focusOrTitle(isPresent(last) ? firstFieldOf(last) : null);
}

function focusControls(root: HTMLElement): void {
  focusOrTitle(addButtonOf(root) ?? lastRemoveButtonOf(root));
}

function focusRemoveInstance(root: HTMLElement, index?: number): void {
  const blocks = instanceBlocks(root);
  const block = isPresent(index) ? blocks[index] : undefined;
  focusOrTitle(isPresent(block) ? removeButtonOf(block) : null);
}

export function focusGroupTarget(
  root: HTMLElement | null,
  request: GroupFocusRequest,
): void {
  if (!isPresent(root)) return;
  if (isNewInstanceFocus(request.kind)) focusNewInstance(root);
  else if (isRemoveInstanceFocus(request.kind)) {
    focusRemoveInstance(root, request.index);
  } else focusControls(root);
}
