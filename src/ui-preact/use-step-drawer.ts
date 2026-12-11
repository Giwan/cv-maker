import { useEffect, useRef, useState } from "preact/hooks";
import type { StepDrawer, StepDrawerOptions } from "../types/ui/panels.ts";
import { trapTabKey } from "./focus-trap.ts";
import { useEscapeClose } from "./use-escape-close.ts";
import { useFocusFollow } from "./use-focus-follow.ts";
import { isPresent } from "../guards.ts";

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
    if (!open || !isPresent(panelRef.current)) return;
    trapTabKey(event, panelRef.current);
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
