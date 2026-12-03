import { GROUP_FOCUS } from "../../constants/fields.ts";
import { isPresent } from "../../guards.ts";
import type { GroupFocusKind } from "../../types/ui/fields.ts";

function isNewInstanceFocus(kind: GroupFocusKind): boolean {
  return kind === GROUP_FOCUS.newInstance;
}

function instanceBlocks(root: HTMLElement): Element[] {
  return [...root.children].filter((element) =>
    element.classList.contains("group-instance")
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
      element.classList.contains("group-add")
    ),
  );
}

function lastRemoveButtonOf(root: HTMLElement): HTMLElement | null {
  const blocks = instanceBlocks(root);
  const last = blocks[blocks.length - 1];
  if (!isPresent(last)) return null;
  return asFocusable(last.querySelector(".group-instance-head button"));
}

function focusScreenTitle(): void {
  const title = document.querySelector(".screen-title");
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

export function focusGroupTarget(
  root: HTMLElement | null,
  kind: GroupFocusKind,
): void {
  if (!isPresent(root)) return;
  if (isNewInstanceFocus(kind)) focusNewInstance(root);
  else focusControls(root);
}
