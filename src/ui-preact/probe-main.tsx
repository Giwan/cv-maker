import { render } from "preact";
import { useState } from "preact/hooks";
import { createSaveCoordinator } from "../application/save-coordinator.ts";
import { createSessionController } from "../application/session-controller.ts";
import { PROBE_ROOT_ID } from "../constants/probe.ts";
import { WIZARD_COPY } from "../constants/wizard.ts";
import { assert, isPresent } from "../guards.ts";
import { defaultQuestions } from "../questions.ts";
import { createBindingsSavePort } from "../runtime/desktop/bindings-save-port.ts";
import type {
  SaveCoordinator,
  SessionController,
} from "../types/application.ts";
import { APP_VERSION } from "../version.ts";
import { WizardSlice } from "./wizard-slice.tsx";

function connectProbeSave(
  controller: SessionController,
  onSaved: () => void,
  onSaveError: () => void,
): SaveCoordinator | null {
  const savePort = createBindingsSavePort();
  if (!isPresent(savePort)) return null;
  return createSaveCoordinator({
    controller,
    savePort,
    onSaved,
    onError: onSaveError,
  });
}

function createProbeSession(
  onSaved: () => void,
  onSaveError: () => void,
) {
  const controller = createSessionController({
    questions: defaultQuestions(),
    appVersion: APP_VERSION,
  });
  controller.startNewConcept();
  const saveCoordinator = connectProbeSave(controller, onSaved, onSaveError);
  return { controller, saveCoordinator };
}

function probeRoot(): HTMLElement {
  const root = document.getElementById(PROBE_ROOT_ID);
  assert(isPresent(root), "De probe-root ontbreekt.");
  return root;
}

function ProbeApp() {
  const [saveFailed, setSaveFailed] = useState(false);
  const [probe] = useState(() =>
    createProbeSession(
      () => setSaveFailed(false),
      () => setSaveFailed(true),
    )
  );
  return (
    <>
      {saveFailed
        ? <p class="field-error" role="alert">{WIZARD_COPY.saveFailedNotice}</p>
        : null}
      <WizardSlice
        controller={probe.controller}
        saveNow={probe.saveCoordinator?.saveNow}
      />
    </>
  );
}

function bootProbe(): void {
  render(<ProbeApp />, probeRoot());
}

bootProbe();
