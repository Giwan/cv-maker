import { render } from "preact";
import { createSessionController } from "../application/session-controller.ts";
import { PROBE_ROOT_ID } from "../constants/probe.ts";
import { assert, isPresent } from "../guards.ts";
import { defaultQuestions } from "../questions.ts";
import type { SessionController } from "../types/application.ts";
import { APP_VERSION } from "../version.ts";
import { profileStepIndex } from "./probe-state.ts";
import { WizardSlice } from "./wizard-slice.tsx";

function createProbeController(): SessionController {
  const questions = defaultQuestions();
  const controller = createSessionController({
    questions,
    appVersion: APP_VERSION,
  });
  controller.startNewConcept();
  controller.goToStep(profileStepIndex(questions));
  return controller;
}

function probeRoot(): HTMLElement {
  const root = document.getElementById(PROBE_ROOT_ID);
  assert(isPresent(root), "De probe-root ontbreekt.");
  return root;
}

function bootProbe(): void {
  render(<WizardSlice controller={createProbeController()} />, probeRoot());
}

bootProbe();
