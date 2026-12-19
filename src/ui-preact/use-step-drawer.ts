import { useEffect, useRef, useState } from "preact/hooks";
import type { StepDrawer, StepDrawerOptions } from "../types/ui/panels.ts";
import { trapTabKey } from "./focus-trap.ts";
import { useEscapeClose } from "./use-escape-close.ts";
import { useFocusFollow } from "./use-focus-follow.ts";
import { isPresent } from "../guards.ts";

function canTrapPanelKeys(
  open: boolean,
  panel: HTMLElement | null,
): panel is HTMLElement {
  return open && isPresent(panel);
}

export function useStepDrawer(
  { narrow, onGoToStep }: StepDrawerOptions,
): StepDrawer {
  const [open, setOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!narrow) setOpen(false);
  }, [narrow]);

  useFocusFollow({
    open,
    triggerRef: toggleRef,
    panelRef,
    openTargetRef: closeRef,
  });
  useEscapeClose({ active: open, onClose: () => setOpen(false) });

  const close = () => setOpen(false);
  const toggle = () => setOpen((current) => !current);
  const goToStepAndClose = (stepIndex: number) => {
    setOpen(false);
    onGoToStep(stepIndex);
  };
  const panelKeyDown = (event: KeyboardEvent) => {
    const panel = panelRef.current;
    if (!canTrapPanelKeys(open, panel)) return;
    trapTabKey(event, panel);
  };

  return {
    open,
    toggle,
    close,
    goToStepAndClose,
    panelKeyDown,
    toggleRef,
    closeRef,
    panelRef,
  };
}
