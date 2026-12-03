import { render } from "preact";
import { APP_ROOT_ID } from "../constants/ui.ts";
import { assert, isPresent } from "../guards.ts";
import { WizardApp } from "./wizard-app.tsx";

function wizardRoot(): HTMLElement {
  const root = document.getElementById(APP_ROOT_ID);
  assert(isPresent(root), "De wizard-root ontbreekt.");
  return root;
}

function bootWizard(): void {
  render(<WizardApp />, wizardRoot());
}

bootWizard();
